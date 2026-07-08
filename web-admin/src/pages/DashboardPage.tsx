import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { BookOpen, Users, AlertTriangle, CheckCircle, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageGuide } from '../components/ui/PageGuide';

export const DashboardPage = () => {
  const [stats, setStats] = useState({ activeExams: 0, onlineStudents: 0, violationsToday: 0, submitted: 0 });
  const [chartData, setChartData] = useState<{name: string, count: number}[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Active Exams
        const examsSnap = await getDocs(query(collection(db, 'exams'), where('status', '==', 'active')));
        const activeExams = examsSnap.size;

        // Active Sessions & Submitted
        const sessionsSnap = await getDocs(collection(db, 'exam_sessions'));
        let onlineStudents = 0;
        let submitted = 0;
        sessionsSnap.forEach(doc => {
          const data = doc.data();
          if (data.status === 'completed') submitted++;
          if (data.status === 'active') onlineStudents++;
        });

        // Violations Today
        const startOfDay = new Date();
        startOfDay.setHours(0,0,0,0);
        const vioSnap = await getDocs(query(collection(db, 'violation_logs'), where('timestamp', '>=', Timestamp.fromDate(startOfDay))));
        const violationsToday = vioSnap.size;

        setStats({ activeExams, onlineStudents, violationsToday, submitted });

        // Chart Data (Group violations by hour)
        const hours = Array.from({length: 24}, (_, i) => ({ name: `${i}:00`, count: 0 }));
        vioSnap.forEach(doc => {
          const date = doc.data().timestamp.toDate();
          hours[date.getHours()].count++;
        });
        
        // Show only last 8 active hours
        const currentHour = new Date().getHours();
        const startHour = Math.max(0, currentHour - 7);
        setChartData(hours.slice(startHour, currentHour + 1));

      } catch (err) {
        console.error("Dashboard error", err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <PageGuide text="Halaman ini menampilkan ringkasan aktivitas secara keseluruhan. Anda dapat melihat jumlah ujian yang sedang aktif, peserta yang sedang online mengerjakan soal, serta tren pelanggaran yang terjadi hari ini. Gunakan tautan akses cepat di bawah untuk navigasi instan." />
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-800">Dashboard Utama</h1>
          <p className="text-slate-500">Ringkasan aktivitas ujian dan pelanggaran hari ini.</p>
        </div>

        {loading ? (
           <div className="flex justify-center p-12"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#aa3bff]"></div></div>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Ujian Aktif</p>
                  <p className="text-3xl font-bold text-slate-800">{stats.activeExams}</p>
                </div>
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center"><BookOpen /></div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Peserta Online</p>
                  <p className="text-3xl font-bold text-emerald-600">{stats.onlineStudents}</p>
                </div>
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center"><Users /></div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Pelanggaran</p>
                  <p className="text-3xl font-bold text-orange-600">{stats.violationsToday}</p>
                </div>
                <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-full flex items-center justify-center"><AlertTriangle /></div>
              </div>
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500 mb-1">Sudah Submit</p>
                  <p className="text-3xl font-bold text-indigo-600">{stats.submitted}</p>
                </div>
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center"><CheckCircle /></div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Chart */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 lg:col-span-2">
                <h2 className="text-lg font-bold text-slate-800 mb-6">Tren Pelanggaran (Hari Ini)</h2>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b'}} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b'}} dx={-10} allowDecimals={false} />
                      <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                      <Line type="monotone" dataKey="count" name="Pelanggaran" stroke="#f97316" strokeWidth={3} dot={{r: 4, strokeWidth: 2}} activeDot={{r: 6}} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Quick Links */}
              <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
                <h2 className="text-lg font-bold text-slate-800 mb-6">Akses Cepat</h2>
                <div className="space-y-3">
                  <Link to="/live-monitoring" className="flex items-center justify-between p-4 rounded-lg bg-slate-50 hover:bg-[#aa3bff]/5 group transition">
                    <span className="font-medium text-slate-700 group-hover:text-[#aa3bff]">Live Monitoring</span>
                    <ArrowRight size={18} className="text-slate-400 group-hover:text-[#aa3bff]" />
                  </Link>
                  <Link to="/jadwal-ujian" className="flex items-center justify-between p-4 rounded-lg bg-slate-50 hover:bg-[#aa3bff]/5 group transition">
                    <span className="font-medium text-slate-700 group-hover:text-[#aa3bff]">Jadwal Ujian</span>
                    <ArrowRight size={18} className="text-slate-400 group-hover:text-[#aa3bff]" />
                  </Link>
                  <Link to="/buat-ujian" className="flex items-center justify-between p-4 rounded-lg bg-slate-50 hover:bg-[#aa3bff]/5 group transition">
                    <span className="font-medium text-slate-700 group-hover:text-[#aa3bff]">Buat Ujian Baru</span>
                    <ArrowRight size={18} className="text-slate-400 group-hover:text-[#aa3bff]" />
                  </Link>
                  <Link to="/laporan-integritas" className="flex items-center justify-between p-4 rounded-lg bg-slate-50 hover:bg-[#aa3bff]/5 group transition">
                    <span className="font-medium text-slate-700 group-hover:text-[#aa3bff]">Laporan Integritas</span>
                    <ArrowRight size={18} className="text-slate-400 group-hover:text-[#aa3bff]" />
                  </Link>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
};
