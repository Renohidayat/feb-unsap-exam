import { useEffect, useState } from 'react';
import { collection, query, orderBy, updateDoc, doc, onSnapshot, getDocs, where, getDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { Calendar, Search, Play, Square, Users, Building, X, Save, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import Swal from 'sweetalert2';
import { sendExamStartedNotification } from '../lib/fcm_service';
import { PageGuide } from '../components/ui/PageGuide';

interface Exam {
  id: string;
  title: string;
  course_id: string;
  course_name: string;
  course_code?: string;
  lecturer_uid: string;
  start_time: any;
  duration_minutes: number;
  status: string;
  room?: string;
  supervisor_name?: string;
  kelas?: string[];
  late_access_code?: string;
  catatan_penolakan?: string;
  jurusan?: string;
  prodi?: string;
  semester?: number;
  lecturer_name?: string;
}

export const ExamSchedulePage = () => {
  const { profile } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  const [filterStatus, setFilterStatus] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  // Assign modal state
  const [assignModal, setAssignModal] = useState<Exam | null>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [pengawas, setPengawas] = useState<any[]>([]);
  const [assignData, setAssignData] = useState({ room_name: '', supervisor_name: '' });
  const [savingAssign, setSavingAssign] = useState(false);

  useEffect(() => {
    if (!profile) return;

    setLoading(true);
    const q = query(collection(db, 'exams'), orderBy('start_time', 'desc'));

    const unsubscribe = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() } as Exam));
      if (profile?.role === 'dosen') {
        data = data.filter(e => 
          e.lecturer_uid === profile.uid || 
          e.lecturer_name === profile.name || 
          e.supervisor_name === profile.name
        );
      }
      setExams(data);
      setLoading(false);
    }, (err) => {
      console.error('Gagal memuat jadwal ujian:', err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [profile]);

  // Auto-complete ujian yang sudah melewati end_time
  useEffect(() => {
    const autoComplete = async () => {
      const now = new Date();
      const activeExams = exams.filter(e => e.status === 'active');
      for (const exam of activeExams) {
        const endTime = exam.start_time?.toDate
          ? new Date(exam.start_time.toDate().getTime() + (exam.duration_minutes || 0) * 60000)
          : null;
        if (endTime && now > endTime) {
          try {
            await updateDoc(doc(db, 'exams', exam.id), {
              status: 'completed',
              ended_at: now,
              late_access_code: null,
            });
            console.log(`[AutoComplete] Ujian ${exam.id} otomatis diselesaikan.`);
          } catch (e) {
            console.error('[AutoComplete] Gagal update:', e);
          }
        }
      }
    };

    // Jalankan sekali saat data berubah
    if (exams.length > 0) autoComplete();

    // Jalankan ulang setiap 1 menit
    const interval = setInterval(autoComplete, 60 * 1000);
    return () => clearInterval(interval);
  }, [exams]);

  // Auto-start ujian yang sudah mencapai waktunya (Hanya jika admin sedang membuka halaman ini)
  useEffect(() => {
    const autoStart = async () => {
      const now = new Date();
      const scheduledExams = exams.filter(e => e.status === 'standby');
      for (const exam of scheduledExams) {
        const startTime = exam.start_time?.toDate ? exam.start_time.toDate() : null;
        // Mulai otomatis TEPAT pada waktunya (tanpa toleransi)
        if (startTime && now >= startTime) {
          try {
            await updateDoc(doc(db, 'exams', exam.id), {
              status: 'active',
              late_access_code: generateLateCode(), 
              started_at: new Date() 
            });
            
            // Kirim notifikasi
            const result = await sendExamStartedNotification({
              examId: exam.id,
              examTitle: exam.title ?? exam.course_name ?? 'Ujian',
              jurusan: exam.jurusan ?? exam.prodi ?? '',
              semester: exam.semester ?? null,
              kelas: Array.isArray(exam.kelas) ? exam.kelas : [],
              startTimeMs: startTime.getTime(),
            });
            console.log(`[AutoStart] Ujian ${exam.id} otomatis dimulai. Notif: ${result.sent}`);
          } catch (e) {
            console.error('[AutoStart] Gagal auto start:', e);
          }
        }
      }
    };

    if (exams.length > 0) autoStart();
    const interval = setInterval(autoStart, 10 * 1000); // Cek setiap 10 detik
    return () => clearInterval(interval);
  }, [exams]);

  // Fetch rooms and pengawas when admin opens modal
  const fetchAssignData = async () => {
    try {
      const roomSnap = await getDocs(query(collection(db, 'rooms')));
      setRooms(roomSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const pSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'dosen')));
      setPengawas(pSnap.docs.map(d => ({ id: d.id, ...d.data() })));
    } catch (e) {
      console.error(e);
    }
  };

  const openAssignModal = (e: Exam) => {
    setAssignData({
      room_name: e.room || '',
      supervisor_name: e.supervisor_name || ''
    });
    setAssignModal(e);
    if (rooms.length === 0) fetchAssignData();
  };

  const handleSaveAssign = async () => {
    if (!assignData.room_name || !assignData.supervisor_name) {
      return Swal.fire('Perhatian', 'Ruangan dan Pengawas harus dipilih.', 'warning');
    }
    setSavingAssign(true);
    try {
      const currentStatus = assignModal!.status;
      // Jika masih 'approved' ubah ke 'scheduled', jika sudah 'scheduled'/'active' jangan ubah status
      const newStatus = currentStatus === 'approved' ? 'scheduled' : currentStatus;
      await updateDoc(doc(db, 'exams', assignModal!.id), {
        room: assignData.room_name,
        supervisor_name: assignData.supervisor_name,
        status: newStatus,
      });
      setAssignModal(null);
      Swal.fire({
        title: 'Berhasil!',
        text: 'Penugasan ruangan dan pengawas tersimpan.',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Gagal menyimpan penugasan.', 'error');
    } finally {
      setSavingAssign(false);
    }
  };

  const handleDeleteExam = async (id: string) => {
    const result = await Swal.fire({
      title: 'Hapus Jadwal Ujian?',
      text: 'Tindakan ini tidak dapat dibatalkan.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Hapus!',
      cancelButtonText: 'Batal'
    });

    if (!result.isConfirmed) return;

    try {
      await deleteDoc(doc(db, 'exams', id));
      Swal.fire('Terhapus!', 'Jadwal ujian berhasil dihapus.', 'success');
    } catch (err) {
      console.error('Gagal menghapus ujian:', err);
      Swal.fire('Gagal', 'Terjadi kesalahan saat menghapus jadwal ujian.', 'error');
    }
  };

  const generateLateCode = () => Math.floor(100000 + Math.random() * 900000).toString();

  const updateStatus = async (id: string, newStatus: string, silent = false) => {
    let msg = `Akhiri sesi ujian ini?`;
    let title = 'Konfirmasi';
    let icon: 'warning'|'info'|'question' = 'warning';

    if (newStatus === 'active') {
      title = 'Mulai Ujian Manual';
      msg = `Mulai sesi ujian ini secara manual SEKARANG?`;
      icon = 'question';
    }
    if (newStatus === 'standby') {
      title = 'Aktifkan Mode Siaga';
      msg = `Ujian akan otomatis dimulai TEPAT pada jam yang ditentukan.`;
      icon = 'info';
    }
    if (newStatus === 'scheduled') {
      title = 'Batalkan Siaga';
      msg = `Ujian dikembalikan ke mode Terjadwal (tidak akan mulai otomatis).`;
      icon = 'warning';
    }
    
    let isConfirmed = silent;
    if (!silent) {
      const result = await Swal.fire({
        title,
        text: msg,
        icon,
        showCancelButton: true,
        confirmButtonColor: '#aa3bff',
        cancelButtonColor: '#94a3b8',
        confirmButtonText: 'Ya, Lanjutkan',
        cancelButtonText: 'Batal'
      });
      isConfirmed = result.isConfirmed;
    }

    if (isConfirmed) {
      try {
        await updateDoc(doc(db, 'exams', id), {
          status: newStatus,
          ...(newStatus === 'active' ? { late_access_code: generateLateCode(), started_at: new Date() } : {}),
          ...(newStatus === 'completed' ? { ended_at: new Date(), late_access_code: null } : {}),
        });

        if (newStatus === 'active') {
          const examSnap = await getDoc(doc(db, 'exams', id));
          const examData = examSnap.data() as any;
          const startTime = examData?.start_time?.toDate?.() ?? null;
          await sendExamStartedNotification({
            examId: id,
            examTitle: examData?.title ?? examData?.course_name ?? 'Ujian',
            jurusan: examData?.jurusan ?? examData?.prodi ?? '',
            semester: examData?.semester ?? null,
            kelas: Array.isArray(examData?.kelas) ? examData.kelas : [],
            startTimeMs: startTime ? startTime.getTime() : null,
          });
        }
        
        if (!silent) {
          Swal.fire({
            title: 'Berhasil!',
            text: 'Status ujian diperbarui.',
            icon: 'success',
            timer: 1500,
            showConfirmButton: false
          });
        }
      } catch (err) {
        Swal.fire('Error', 'Gagal mengupdate status ujian.', 'error');
        console.error(err);
      }
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'draft': return <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-medium uppercase">Draft</span>;
      case 'menunggu_approval': return <span className="bg-orange-100 text-orange-700 px-2 py-1 rounded text-xs font-medium uppercase">Menunggu Review</span>;
      case 'approved': return <span className="bg-blue-100 text-blue-700 px-2 py-1 rounded text-xs font-medium uppercase border border-blue-200">Disetujui</span>;
      case 'ditolak': return <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-medium uppercase border border-red-200">Ditolak</span>;
      case 'scheduled': return <span className="bg-indigo-100 text-indigo-700 px-2 py-1 rounded text-xs font-medium uppercase border border-indigo-200">Terjadwal</span>;
      case 'standby': return <span className="bg-amber-100 text-amber-700 px-2 py-1 rounded text-xs font-bold uppercase animate-pulse border border-amber-200">Siaga (Menunggu Waktu)</span>;
      case 'active': return <span className="bg-emerald-100 text-emerald-700 px-2 py-1 rounded text-xs font-bold uppercase animate-pulse border border-emerald-200">Berlangsung</span>;
      case 'completed': return <span className="bg-slate-800 text-white px-2 py-1 rounded text-xs font-medium uppercase">Selesai</span>;
      default: return <span className="bg-slate-100 text-slate-600 px-2 py-1 rounded text-xs font-medium uppercase">{status}</span>;
    }
  };

  const filteredExams = exams.filter(e => {
    const matchSearch = e.title.toLowerCase().includes(searchTerm.toLowerCase()) || (e.course_name && e.course_name.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchStatus = filterStatus ? e.status === filterStatus : true;
    return matchSearch && matchStatus;
  });

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <PageGuide text="Setelah soal disetujui, Admin harus memilih Ruangan dan Pengawas untuk sesi tersebut. Setelah ditugaskan, Anda bisa mengatur status ujian menjadi 'Siaga' agar otomatis berjalan sesuai waktu, atau memulai sesi secara manual." />
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Jadwal & Penugasan Ujian</h1>
            <p className="text-slate-500">Kelola jadwal, ruangan, pengawas, dan status sesi ujian.</p>
          </div>
          {(profile?.role === 'super_admin' || profile?.role === 'admin_fakultas' || profile?.role === 'dosen') && (
            <Link to="/buat-ujian" className="bg-[#aa3bff] text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-opacity-90 transition">
              <Calendar size={18} /> Buat Ujian Baru
            </Link>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="Cari judul ujian atau mata kuliah..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#aa3bff] outline-none"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
            <select
              className="px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff]"
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
            >
              <option value="">Semua Status</option>
              <option value="menunggu_approval">Menunggu Review</option>
              <option value="approved">Disetujui (Belum Publish)</option>
              <option value="scheduled">Terjadwal</option>
              <option value="standby">Siaga (Menunggu Waktu)</option>
              <option value="active">Berlangsung</option>
              <option value="completed">Selesai</option>
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[800px]">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-sm border-b border-slate-200">
                  <th className="p-4 font-medium">Judul Ujian & MK</th>
                  <th className="p-4 font-medium">Tanggal & Waktu</th>
                  <th className="p-4 font-medium">Penugasan</th>
                  <th className="p-4 font-medium">Status</th>
                  <th className="p-4 font-medium text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-500">Memuat jadwal...</td></tr>
                ) : filteredExams.length === 0 ? (
                  <tr><td colSpan={5} className="p-8 text-center text-slate-500">Tidak ada jadwal ujian.</td></tr>
                ) : (
                  filteredExams.map(exam => {
                    const date = exam.start_time?.toDate ? exam.start_time.toDate() : new Date();
                    return (
                      <tr key={exam.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-4">
                          <div className="font-bold text-slate-800 mb-1">{exam.title}</div>
                          <div className="text-xs text-slate-500">{exam.course_name} • Kelas {exam.kelas?.join(', ')}</div>
                        </td>
                        <td className="p-4 text-slate-700 font-medium">
                          {date.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' })}
                          <div className="text-xs text-slate-500 mt-1">{date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} • {exam.duration_minutes} Menit</div>
                        </td>
                         <td className="p-4 text-slate-600 text-sm">
                           <div className="flex items-center gap-1 mb-1" title="Ruangan"><Building size={14} className="text-slate-400"/> {exam.room || <span className="text-red-400 italic">Belum di-assign</span>}</div>
                           <div className="flex items-center gap-1 mb-1" title="Pengawas"><Users size={14} className="text-slate-400"/> {exam.supervisor_name || <span className="text-red-400 italic">Belum di-assign</span>}</div>
                           {exam.status === 'active' && exam.late_access_code && (
                             <div className="mt-1 flex items-center gap-1">
                               <span className="text-slate-400 text-xs">Kode Terlambat:</span>
                               <span className="bg-amber-100 text-amber-800 font-mono font-bold text-sm px-2 py-0.5 rounded border border-amber-300 tracking-widest">{exam.late_access_code}</span>
                             </div>
                           )}
                         </td>
                        <td className="p-4">
                          {getStatusBadge(exam.status)}
                          {exam.status === 'ditolak' && exam.catatan_penolakan && (
                            <div className="mt-2 text-xs bg-red-50 text-red-700 p-2 rounded border border-red-200 font-medium leading-relaxed">
                              <span className="font-bold text-red-800">Alasan Penolakan:</span><br/>
                              {exam.catatan_penolakan}
                            </div>
                          )}
                        </td>
                         <td className="p-4">
                           <div className="flex flex-col gap-1.5">
                             {/* Assign Ruangan — muncul jika approved, harus assign dulu sebelum mulai */}
                             {(profile?.role === 'super_admin' || profile?.role === 'admin_fakultas') &&
                              exam.status === 'approved' && (
                                <button onClick={() => openAssignModal(exam)}
                                  className="bg-blue-50 text-blue-600 px-3 py-1.5 rounded-md text-xs font-bold hover:bg-blue-100 border border-blue-200 transition flex items-center gap-1">
                                  <Building size={13}/> Pilih Ruangan &amp; Pengawas
                                </button>
                              )}

                             {/* Siaga Sesi — hanya muncul setelah assigned (scheduled) */}
                             {(profile?.role === 'super_admin' || profile?.role === 'admin_fakultas' || profile?.role === 'dosen') &&
                              exam.status === 'scheduled' && (
                                <button 
                                  onClick={() => {
                                    const st = exam.start_time?.toDate ? exam.start_time.toDate() : null;
                                    const now = new Date();
                                    if (st && now >= new Date(st.getTime() - 60000)) {
                                      updateStatus(exam.id, 'active');
                                    } else {
                                      updateStatus(exam.id, 'standby');
                                    }
                                  }}
                                  className="bg-emerald-600 text-white px-3 py-1.5 rounded-md text-xs font-bold hover:bg-emerald-700 transition flex items-center gap-1">
                                  <Play size={14}/> Mulai Sesi (Aktifkan Siaga)
                                </button>
                              )}

                             {/* Batal Siaga — hanya muncul jika status standby */}
                             {(profile?.role === 'super_admin' || profile?.role === 'admin_fakultas' || profile?.role === 'dosen') &&
                              exam.status === 'standby' && (
                                <button 
                                  onClick={() => updateStatus(exam.id, 'scheduled')}
                                  className="bg-amber-50 text-amber-600 px-3 py-1.5 rounded-md text-xs font-bold hover:bg-amber-100 border border-amber-200 transition flex items-center gap-1">
                                  <Square size={14}/> Batalkan Siaga
                                </button>
                              )}

                             {/* Akhiri Sesi */}
                             {(profile?.role === 'super_admin' || profile?.role === 'admin_fakultas' || profile?.role === 'dosen') &&
                              exam.status === 'active' && (
                                <button onClick={() => updateStatus(exam.id, 'completed')}
                                  className="bg-slate-800 text-white px-3 py-1.5 rounded-md text-xs font-bold hover:bg-slate-700 transition flex items-center gap-1">
                                  <Square size={14}/> Akhiri Sesi
                                </button>
                              )}

                             <Link to={`/live-monitoring?examId=${exam.id}`}
                               className="bg-[#aa3bff]/10 text-[#aa3bff] px-3 py-1.5 rounded-md text-xs font-bold hover:bg-[#aa3bff]/20 transition text-center">
                               Monitor
                             </Link>

                             {/* Hapus Sesi Ujian */}
                             {(profile?.role === 'super_admin' || 
                                profile?.role === 'admin_fakultas' || 
                                (profile?.role === 'dosen' && ['draft', 'menunggu_approval', 'approved', 'ditolak', 'scheduled'].includes(exam.status))) && (
                                  <button onClick={() => handleDeleteExam(exam.id)}
                                    className="bg-red-50 text-red-600 px-3 py-1.5 rounded-md text-xs font-bold hover:bg-red-100 border border-red-200 transition flex items-center gap-1 justify-center">
                                    <Trash2 size={13}/> Hapus Sesi
                                  </button>
                             )}
                           </div>
                         </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Assign Ruangan & Pengawas */}
      {assignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Assign Ruangan & Pengawas</h2>
              <button onClick={() => setAssignModal(null)} className="text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-blue-50 text-blue-800 p-3 rounded-lg text-sm mb-2 border border-blue-200">
                Menugaskan ruangan dan pengawas akan merubah status ujian ini menjadi <strong>Terjadwal</strong> dan siap dilaksanakan.
              </div>
              
              {assignModal && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-sm mb-2">
                  <div className="font-bold text-slate-700">{assignModal.title}</div>
                  <div className="text-slate-500 text-xs">{assignModal.course_name} • Kelas {assignModal.kelas?.join(', ')}</div>
                  <div className="text-xs mt-1 font-medium">
                    Status saat ini: <span className="text-indigo-600">{assignModal.status}</span>
                    {assignModal.status === 'scheduled' && <span className="ml-2 text-amber-600">(Hanya update ruangan/pengawas, status tidak berubah)</span>}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Ruangan Ujian *</label>
                <select className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-[#aa3bff]"
                  value={assignData.room_name} onChange={e => setAssignData({...assignData, room_name: e.target.value})}>
                  <option value="">Pilih Ruangan...</option>
                  {rooms.length === 0 && <option disabled>Memuat ruangan...</option>}
                  {rooms.map(r => <option key={r.id} value={r.room_name}>{r.room_name} {r.capacity ? `(Kapasitas: ${r.capacity})` : ''}</option>)}
                </select>
                {rooms.length === 0 && (
                  <p className="text-xs text-amber-600 mt-1">Tidak ada ruangan terdaftar. Tambah ruangan di menu Manajemen Ruangan atau ketik manual:</p>
                )}
                {rooms.length === 0 && (
                  <input className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-[#aa3bff] mt-1"
                    placeholder="Ketik nama ruangan (contoh: Ruang A101)"
                    value={assignData.room_name}
                    onChange={e => setAssignData({...assignData, room_name: e.target.value})}
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Pengawas *</label>
                <select className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-[#aa3bff]"
                  value={assignData.supervisor_name} onChange={e => setAssignData({...assignData, supervisor_name: e.target.value})}>
                  <option value="">Pilih Pengawas...</option>
                  {pengawas.length === 0 && <option disabled>Memuat pengawas...</option>}
                  {pengawas.map(p => <option key={p.id} value={p.full_name || p.name}>{p.full_name || p.name} ({p.role})</option>)}
                </select>
                {pengawas.length === 0 && (
                  <input className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-[#aa3bff] mt-1"
                    placeholder="Ketik nama pengawas manual"
                    value={assignData.supervisor_name}
                    onChange={e => setAssignData({...assignData, supervisor_name: e.target.value})}
                  />
                )}
              </div>
            </div>
            <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-slate-50">
              <button onClick={() => setAssignModal(null)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition">Batal</button>
              <button onClick={handleSaveAssign} disabled={savingAssign} className="px-6 py-2 font-bold text-white bg-[#aa3bff] hover:bg-[#9024e6] rounded-lg transition disabled:opacity-50 flex items-center gap-2">
                <Save size={18} /> Simpan & Publikasikan
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
