import { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { collection, query, where, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useLiveStudents, useExamInfo, sendCommand, reactivateSession } from '../hooks/useMonitor';
import { StudentTableRow } from '../components/monitor/StudentTableRow';
import { ViolationSidebar } from '../components/monitor/ViolationSidebar';
import { AudioNotifier } from '../components/ui/AudioNotifier';
import { PageGuide } from '../components/ui/PageGuide';
import { Search, Users, Clock, BookOpen, User, MapPin, GraduationCap, FileText, Timer, CheckCircle2, X } from 'lucide-react';

export const LiveMonitorPage = () => {
  const [searchParams] = useSearchParams();
  const [examId, setExamId] = useState<string>(searchParams.get('examId') || '');
  const [loadingExam, setLoadingExam] = useState(!searchParams.get('examId'));

  // Auto-detect exam aktif jika tidak ada di URL
  useEffect(() => {
    const paramId = searchParams.get('examId');
    if (paramId) { setExamId(paramId); setLoadingExam(false); return; }

    const fetchActiveExam = async () => {
      try {
        const q = query(
          collection(db, 'exams'),
          where('status', '==', 'active'),
          orderBy('start_time', 'desc'),
          limit(1)
        );
        const snap = await getDocs(q);
        if (!snap.empty) setExamId(snap.docs[0].id);
      } catch (err) {
        console.error('Gagal mengambil exam aktif:', err);
      } finally {
        setLoadingExam(false);
      }
    };
    fetchActiveExam();
  }, [searchParams]);

  const { examInfo } = useExamInfo(examId);
  const { students, violations, loading } = useLiveStudents(examId);
  const [search, setSearch] = useState('');

  // Toast notifications for completed exams
  interface ToastMessage {
    id: string;
    name: string;
    nim: string;
    className?: string;
  }
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const prevStudentsRef = useRef<any[]>([]);
  const isInitialRef = useRef(true);

  const playCompletionSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const now = ctx.currentTime;
      
      // Tone C5
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.frequency.setValueAtTime(523.25, now);
      gain1.gain.setValueAtTime(0.15, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc1.start(now);
      osc1.stop(now + 0.15);

      // Tone E5
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.frequency.setValueAtTime(659.25, now + 0.1);
      gain2.gain.setValueAtTime(0.15, now + 0.1);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
      osc2.start(now + 0.1);
      osc2.stop(now + 0.4);
    } catch (err) {
      console.warn("Audio completion sound failed to play:", err);
    }
  };

  useEffect(() => {
    if (students.length === 0) return;
    if (isInitialRef.current) {
      prevStudentsRef.current = students;
      isInitialRef.current = false;
      return;
    }

    const prevMap = new Map(prevStudentsRef.current.map(s => [s.sessionId, s.status]));
    
    students.forEach(s => {
      const prevStatus = prevMap.get(s.sessionId);
      if (s.status === 'completed' && prevStatus !== 'completed') {
        // Play sound chime
        playCompletionSound();
        // Trigger Toast
        const newToast: ToastMessage = {
          id: Date.now().toString() + Math.random(),
          name: s.name,
          nim: s.nim,
          className: s.className || '',
        };
        setToasts(prev => [...prev, newToast]);
        setTimeout(() => {
          setToasts(prev => prev.filter(t => t.id !== newToast.id));
        }, 6000);
      }
    });

    prevStudentsRef.current = students;
  }, [students]);

  const stats = {
    total: students.length,
    online: students.filter(s => s.online && s.status !== 'kicked').length,
    offline: students.filter(s => !s.online && s.status !== 'kicked' && s.status !== 'completed').length,
    violations: students.filter(s => s.level > 0).length,
    submitted: students.filter(s => s.status === 'completed').length,
    kicked: students.filter(s => s.status === 'kicked').length,
  };

  const filteredStudents = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.nim.includes(search) ||
    s.userId.includes(search) ||
    s.className.toLowerCase().includes(search.toLowerCase())
  );

  // Format waktu mulai
  const formatTime = (date: Date | null) => {
    if (!date) return '-';
    return date.toLocaleString('id-ID', {
      weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  };

  const headerStatsNode = (
    <div className="flex items-center gap-5 font-medium text-sm flex-wrap">
      {examInfo?.title && (
        <div className="text-slate-800 font-bold truncate max-w-[200px]" title={examInfo.title}>
          📚 {examInfo.title}
        </div>
      )}
      <div className="text-slate-600">Peserta: <span className="font-bold text-slate-800">{stats.total}</span></div>
      <div className="text-emerald-600">Online: <span className="font-bold">{stats.online} 🟢</span></div>
      <div className="text-gray-500">Offline: <span className="font-bold">{stats.offline} ⚫</span></div>
      <div className="text-orange-600">Pelanggaran: <span className="font-bold">{stats.violations} 🟠</span></div>
      <div className="text-blue-600">Submit: <span className="font-bold">{stats.submitted} ✅</span></div>
      {stats.kicked > 0 && <div className="text-red-600">Dikeluarkan: <span className="font-bold">{stats.kicked} 🔴</span></div>}
    </div>
  );

  if (loadingExam) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center h-full">
          <p className="text-slate-500 animate-pulse">Mencari ujian yang sedang berlangsung...</p>
        </div>
      </AdminLayout>
    );
  }

  if (!examId) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center h-full gap-4 text-slate-500">
          <p className="text-lg font-medium">Tidak ada ujian yang sedang berlangsung.</p>
          <p className="text-sm text-center">
            Aktifkan ujian dari halaman Jadwal Ujian,<br />
            atau buka dengan parameter <code className="bg-slate-100 px-1 rounded">?examId=ID_UJIAN</code>
          </p>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout headerContent={headerStatsNode}>
      <AudioNotifier violations={violations} />
      <div className="px-2 md:px-6 pt-4">
        <PageGuide text="Halaman ini digunakan untuk mengawasi berjalannya ujian secara real-time. Anda bisa melihat status mahasiswa (Online/Offline), sisa waktu, dan pelanggaran. Jika mahasiswa melakukan pelanggaran berat (misal: keluar aplikasi), sistem akan otomatis menghentikan ujiannya (Auto-Kill)." />
      </div>

      <div className="flex flex-col lg:flex-row h-full relative overflow-hidden">
        {/* Main Area */}
        <div className="flex-1 flex flex-col overflow-hidden">

          {/* ── Card Info Ujian ── */}
          {examInfo && (
            <div className="mx-2 md:mx-6 mt-4 mb-2 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden shrink-0">
              <div className="bg-gradient-to-r from-blue-700 to-blue-500 px-5 py-3">
                <h2 className="text-white font-bold text-lg leading-tight">{examInfo.title}</h2>
                {examInfo.courseName && examInfo.courseName !== examInfo.title && (
                  <p className="text-blue-100 text-sm">{examInfo.courseName}</p>
                )}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-0 divide-x divide-y divide-slate-100">
                <InfoCell
                  icon={<BookOpen size={15} />}
                  label="Mata Kuliah"
                  value={examInfo.courseName || examInfo.title || '—'}
                />
                <InfoCell
                  icon={<GraduationCap size={15} />}
                  label="Prodi & Semester"
                  value={examInfo.prodi || '—'}
                  sub={`Semester ${examInfo.semester || '-'}`}
                />
                <InfoCell
                  icon={<FileText size={15} />}
                  label="SKS & Sifat"
                  value={`${examInfo.sks || '-'} SKS`}
                  sub={examInfo.sifatUjian || '—'}
                />
                <InfoCell
                  icon={<Users size={15} />}
                  label="Kelas"
                  value={examInfo.className || '—'}
                />
                <InfoCell
                  icon={<User size={15} />}
                  label="Dosen Pengampu"
                  value={examInfo.supervisorName || '—'}
                />
                <InfoCell
                  icon={<MapPin size={15} />}
                  label="Ruangan Ujian"
                  value={examInfo.room || '—'}
                />
                <InfoCell
                  icon={<Clock size={15} />}
                  label="Jadwal Ujian"
                  value={examInfo.startTime ? formatTime(examInfo.startTime) : '—'}
                />
                <InfoCell
                  icon={<Timer size={15} />}
                  label="Durasi Ujian"
                  value={`${examInfo.durationMinutes} Menit`}
                />
              </div>
            </div>
          )}

          {/* ── Search Bar ── */}
          <div className="mx-2 md:mx-6 mb-3 flex flex-col sm:flex-row gap-3 items-center bg-white p-3 rounded-lg shadow-sm border border-slate-200 shrink-0">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                type="text"
                placeholder="Cari NIM, Nama, atau Kelas..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition text-sm"
              />
            </div>
            <div className="flex gap-2 text-xs text-slate-500 whitespace-nowrap">
              <span className="bg-slate-100 px-2 py-1 rounded">{filteredStudents.length} peserta ditampilkan</span>
            </div>
          </div>

          {/* ── Tabel Mahasiswa ── */}
          <div className="mx-2 md:mx-6 mb-4 bg-white rounded-xl shadow-sm border border-slate-200 flex-1 flex flex-col overflow-hidden">
            <div className="overflow-auto flex-1">
              <table className="w-full text-left border-collapse min-w-[900px]">
                <thead className="bg-slate-50 sticky top-0 z-10 shadow-sm">
                  <tr>
                    <th className="p-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">NIM & Kelas</th>
                    <th className="p-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Nama Mahasiswa</th>
                    <th className="p-3 font-semibold text-slate-600 text-xs uppercase tracking-wide">Status</th>
                    <th className="p-3 font-semibold text-slate-600 text-xs uppercase tracking-wide text-center">Progress</th>
                    <th className="p-3 font-semibold text-slate-600 text-xs uppercase tracking-wide text-center">Vio</th>
                    <th className="p-3 font-semibold text-slate-600 text-xs uppercase tracking-wide text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr><td colSpan={6} className="p-10 text-center text-slate-400">
                      <div className="animate-pulse">Memuat data real-time...</div>
                    </td></tr>
                  ) : filteredStudents.length === 0 ? (
                    <tr><td colSpan={6} className="p-10 text-center text-slate-400">
                      <BookOpen className="mx-auto mb-2 opacity-30" size={32} />
                      <p>Belum ada mahasiswa yang mengerjakan ujian ini.</p>
                    </td></tr>
                  ) : (
                    filteredStudents.map(student => (
                      <StudentTableRow
                        key={student.sessionId}
                        student={student}
                        onCommand={sendCommand}
                        onReactivate={reactivateSession}
                      />
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>

        {/* Sidebar pelanggaran */}
        <ViolationSidebar violations={violations as any} />
      </div>

      {/* Toast Notification Container */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full">
        {toasts.map(t => (
          <div 
            key={t.id} 
            className="flex gap-3 bg-white/95 border border-slate-100 shadow-xl rounded-xl p-4 animate-slide-in backdrop-blur-md transform transition-all duration-300 hover:scale-[1.02]"
          >
            <div className="bg-emerald-100 text-emerald-600 rounded-full p-2 h-10 w-10 flex items-center justify-center shrink-0 shadow-inner">
              <CheckCircle2 size={20} className="animate-bounce" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="font-bold text-slate-800 text-sm leading-snug">Ujian Terkumpul!</h4>
              <p className="text-xs text-slate-600 mt-0.5 truncate font-semibold">{t.name}</p>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">NIM: {t.nim} • {t.className || 'Kelas -'}</p>
            </div>
            <button 
              onClick={() => setToasts(prev => prev.filter(x => x.id !== t.id))}
              className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-50 rounded-lg shrink-0 self-start"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>

      <style>{`
        @keyframes slideIn {
          from { transform: translateX(120%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
        .animate-slide-in {
          animation: slideIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
      `}</style>
    </AdminLayout>
  );
};

// ── Helper component ────────────────────────────────────────────
const InfoCell = ({
  icon, label, value, sub
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
}) => (
  <div className="flex items-start gap-2 px-4 py-3">
    <span className="text-blue-500 mt-0.5 shrink-0">{icon}</span>
    <div className="min-w-0">
      <p className="text-xs text-slate-400 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-sm font-semibold text-slate-800 truncate" title={value}>{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  </div>
);
