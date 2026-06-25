import { useEffect, useState } from 'react';
import { collection, query, getDocs, where, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { AlertTriangle, UserX, ShieldAlert } from 'lucide-react';

export const IntegrityReportPage = () => {
  const { profile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [violations, setViolations] = useState<any[]>([]);
  const [flaggedStudents, setFlaggedStudents] = useState<any[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        // Fetch all violations (in real app, use date range filter to avoid massive reads)
        // Here we just fetch a limited set or all if it's small for demo
        const vioQ = query(collection(db, 'violation_logs'), limit(1000));
        const vioSnap = await getDocs(vioQ);
        const vioData = vioSnap.docs.map(d => ({id: d.id, ...d.data()}));
        setViolations(vioData);

        // Fetch flagged students
        const flagQ = query(collection(db, 'users'), where('total_violations_alltime', '>=', 3));
        const flagSnap = await getDocs(flagQ);
        setFlaggedStudents(flagSnap.docs.map(d => ({id: d.id, ...d.data()})));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [profile]);

  // Chart 1: Distribution by Type
  const getTypeDistribution = () => {
    const counts: Record<string, number> = {};
    violations.forEach(v => {
      counts[v.violation_type] = (counts[v.violation_type] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value })).sort((a,b) => b.value - a.value).slice(0, 5); // top 5
  };

  // Chart 2: By Platform
  const getPlatformDistribution = () => {
    const counts = { android: 0, ios_seb: 0 };
    violations.forEach(v => {
      if (v.platform === 'android' || v.platform === 'android_apk') counts.android++;
      if (v.platform === 'ios_seb') counts.ios_seb++;
    });
    return [
      { name: 'Android APK', count: counts.android },
      { name: 'iOS SEB', count: counts.ios_seb }
    ];
  };

  const COLORS = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#8b5cf6'];

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Laporan Integritas Ujian</h1>
          <p className="text-slate-500">Agregat data pelanggaran dan indikasi kecurangan mahasiswa.</p>
        </div>

        {loading ? (
           <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#aa3bff]"></div></div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Total Insiden</p>
                  <p className="text-3xl font-bold text-slate-800">{violations.length}</p>
                </div>
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center"><ShieldAlert /></div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Mahasiswa Flagged (&gt;3 Pelanggaran)</p>
                  <p className="text-3xl font-bold text-red-600">{flaggedStudents.length}</p>
                </div>
                <div className="w-12 h-12 bg-red-50 text-red-600 rounded-full flex items-center justify-center"><UserX /></div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Platform Paling Rentan</p>
                  <p className="text-xl font-bold text-orange-600">
                    {getPlatformDistribution()[0].count > getPlatformDistribution()[1].count ? 'Android APK' : 'iOS SEB'}
                  </p>
                </div>
                <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center"><AlertTriangle /></div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Type Distribution */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-6">Top 5 Jenis Pelanggaran</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <PieChart>
                      <Pie data={getTypeDistribution()} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value">
                        {getTypeDistribution().map((_entry, index) => <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />)}
                      </Pie>
                      <Tooltip />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Platform Distribution */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-6">Pelanggaran Berdasarkan Platform</h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%" minWidth={0}>
                    <BarChart data={getPlatformDistribution()}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} />
                      <YAxis axisLine={false} tickLine={false} />
                      <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                      <Bar dataKey="count" fill="#aa3bff" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            {/* Flagged Students Table */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-red-50">
                <h3 className="font-bold text-red-800 flex items-center gap-2"><UserX size={18} /> Mahasiswa Flagged (Butuh Perhatian Khusus)</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-600 text-sm border-b border-slate-200">
                      <th className="p-4 font-medium">NIM & Nama</th>
                      <th className="p-4 font-medium">Prodi</th>
                      <th className="p-4 font-medium text-center">Total Pelanggaran</th>
                      <th className="p-4 font-medium text-center">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flaggedStudents.length === 0 ? (
                      <tr><td colSpan={4} className="p-8 text-center text-slate-500">Tidak ada mahasiswa yang flagged.</td></tr>
                    ) : (
                      flaggedStudents.map(s => (
                        <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="p-4">
                            <div className="font-bold text-slate-800">{s.full_name}</div>
                            <div className="text-xs text-slate-500">{s.nim}</div>
                          </td>
                          <td className="p-4 text-slate-600">{s.prodi}</td>
                          <td className="p-4 text-center">
                            <span className="bg-red-100 text-red-700 px-3 py-1 rounded-full text-xs font-bold border border-red-200">
                              {s.total_violations_alltime}
                            </span>
                          </td>
                          <td className="p-4 text-center">
                            <button className="text-sm font-medium text-blue-600 hover:text-blue-800">Lihat Detail</button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
};
