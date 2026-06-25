import { useState } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { Search, AlertTriangle, User as UserIcon, Calendar, Monitor, Smartphone } from 'lucide-react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from 'recharts';

export const ViolationDetailPage = () => {
  useAuth();
  const [searchNim, setSearchNim] = useState('');
  const [student, setStudent] = useState<any>(null);
  const [violations, setViolations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchNim) return;

    setLoading(true);
    setHasSearched(true);
    setStudent(null);
    setViolations([]);

    try {
      // Find user by NIM
      const userQ = query(collection(db, 'users'), where('nim', '==', searchNim));
      const userSnap = await getDocs(userQ);
      
      if (!userSnap.empty) {
        const userData = { id: userSnap.docs[0].id, ...userSnap.docs[0].data() };
        setStudent(userData);

        // Fetch violations for this uid
        const vioQ = query(collection(db, 'violation_logs'), where('student_uid', '==', userData.id));
        const vioSnap = await getDocs(vioQ);
        // Note: Firestore requires a composite index if combining where(==) and orderBy() on different fields
        // To avoid index error for now, we sort locally.
        const vioData = vioSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a: any, b: any) => b.timestamp - a.timestamp);
        setViolations(vioData);
      }
    } catch (err) {
      console.error(err);
      alert('Gagal mencari data');
    } finally {
      setLoading(false);
    }
  };

  const getChartData = () => {
    const counts: Record<string, number> = {};
    violations.forEach(v => {
      counts[v.violation_type] = (counts[v.violation_type] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };

  const COLORS = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#8b5cf6'];

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Detail Pelanggaran Mahasiswa</h1>
          <p className="text-slate-500">Cari berdasarkan NIM untuk melihat riwayat lengkap pelanggaran.</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 mb-6">
          <form onSubmit={handleSearch} className="flex gap-4 max-w-lg">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="Masukkan NIM Mahasiswa..."
                className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#aa3bff] outline-none"
                value={searchNim}
                onChange={e => setSearchNim(e.target.value)}
                required
              />
            </div>
            <button type="submit" disabled={loading} className="bg-[#aa3bff] text-white px-6 py-3 rounded-lg font-bold hover:bg-opacity-90 transition disabled:opacity-50">
              {loading ? 'Mencari...' : 'Cari'}
            </button>
          </form>
        </div>

        {hasSearched && !loading && !student && (
          <div className="bg-orange-50 text-orange-700 p-6 rounded-xl border border-orange-200 text-center">
            Mahasiswa dengan NIM <strong>{searchNim}</strong> tidak ditemukan.
          </div>
        )}

        {student && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1 space-y-6">
              {/* Profil Card */}
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-center">
                <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                  <UserIcon size={40} />
                </div>
                <h2 className="text-xl font-bold text-slate-800">{student.full_name}</h2>
                <p className="text-slate-500 mb-4">{student.nim} • {student.prodi}</p>
                
                <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg border border-red-100 mb-2">
                  <span className="text-sm font-medium text-red-800">Total Pelanggaran (All-Time)</span>
                  <span className="text-xl font-bold text-red-600">{student.total_violations_alltime}</span>
                </div>
                <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="text-sm font-medium text-slate-600">Status Akun</span>
                  <span className={`text-sm font-bold ${student.is_active ? 'text-emerald-600' : 'text-red-600'}`}>
                    {student.is_active ? 'Aktif' : 'Nonaktif'}
                  </span>
                </div>
              </div>

              {/* Chart Card */}
              {violations.length > 0 && (
                <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
                  <h3 className="font-bold text-slate-800 mb-4">Distribusi Pelanggaran</h3>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={getChartData()} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                          {getChartData().map((_entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
            </div>

            <div className="lg:col-span-2">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden h-[calc(100vh-280px)] flex flex-col">
                <div className="p-4 border-b border-slate-200 bg-slate-50">
                  <h3 className="font-bold text-slate-800">Timeline Pelanggaran Sesi Ujian ({violations.length})</h3>
                </div>
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {violations.length === 0 ? (
                    <div className="text-center text-slate-500 py-12">Tidak ada catatan pelanggaran untuk mahasiswa ini.</div>
                  ) : (
                    <div className="relative border-l-2 border-slate-200 ml-4 space-y-8">
                      {violations.map((vio) => {
                        const date = vio.timestamp?.toDate ? vio.timestamp.toDate() : new Date();
                        return (
                          <div key={vio.id} className="relative pl-6">
                            <div className={`absolute -left-[9px] top-1 w-4 h-4 rounded-full border-2 border-white ${vio.severity === 'critical' ? 'bg-red-500' : vio.severity === 'high' ? 'bg-orange-500' : vio.severity === 'medium' ? 'bg-yellow-500' : 'bg-slate-500'}`}></div>
                            <div className="bg-white border border-slate-200 rounded-lg p-4 shadow-sm">
                              <div className="flex justify-between items-start mb-2">
                                <div className="flex items-center gap-2">
                                  <span className={`px-2 py-1 rounded text-xs font-bold text-white uppercase ${vio.severity === 'critical' ? 'bg-red-500' : vio.severity === 'high' ? 'bg-orange-500' : vio.severity === 'medium' ? 'bg-yellow-500' : 'bg-slate-500'}`}>
                                    {vio.severity}
                                  </span>
                                  <span className="font-bold text-slate-800">{vio.violation_type}</span>
                                </div>
                                <span className="text-xs text-slate-500 flex items-center gap-1">
                                  <Calendar size={12} /> {date.toLocaleString('id-ID')}
                                </span>
                              </div>
                              <p className="text-sm text-slate-600 mb-3">{vio.description || 'Tidak ada deskripsi'}</p>
                              <div className="flex gap-4 text-xs">
                                <span className="flex items-center gap-1 text-slate-500 bg-slate-50 px-2 py-1 rounded border border-slate-100">
                                  {vio.platform === 'android' ? <Smartphone size={12} /> : <Monitor size={12} />}
                                  {vio.platform} ({vio.detection_method})
                                </span>
                                {vio.auto_action_taken && (
                                  <span className="flex items-center gap-1 text-red-600 bg-red-50 px-2 py-1 rounded border border-red-100">
                                    <AlertTriangle size={12} /> {vio.auto_action_taken}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
