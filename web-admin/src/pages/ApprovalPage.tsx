import { useEffect, useState } from 'react';
import { collection, query, where, doc, updateDoc, Timestamp, onSnapshot } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { CheckCircle2, XCircle, Eye, Loader2, X, Clock, BookOpen, Users, Calendar, FileText, AlertTriangle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { createNotification } from '../lib/notifications';
import Swal from 'sweetalert2';
import { PageGuide } from '../components/ui/PageGuide';

type FilterStatus = 'menunggu_approval' | 'scheduled' | 'ditolak' | 'all';

export const ApprovalPage = () => {
  const { profile } = useAuth();
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<FilterStatus>('menunggu_approval');
  const [searchTerm, setSearchTerm] = useState('');
  const [previewExam, setPreviewExam] = useState<any | null>(null);
  const [rejectModal, setRejectModal] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  useEffect(() => {
    setLoading(true);
    const q = filterStatus === 'all'
      ? query(collection(db, 'exams'))
      : query(collection(db, 'exams'), where('status', '==', filterStatus));
    const unsub = onSnapshot(q, (snap) => {
      let data = snap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];
      if (profile?.role === 'dosen') data = data.filter(e => e.lecturer_uid === profile.uid);
      data.sort((a, b) => {
        const order: Record<string, number> = { menunggu_approval: 0, scheduled: 1, approved: 2, ditolak: 3 };
        return (order[a.status] ?? 4) - (order[b.status] ?? 4);
      });
      setExams(data); setLoading(false);
    }, (err) => { console.error(err); setLoading(false); });
    return () => unsub();
  }, [filterStatus, profile]);

  const handleApprove = async (id: string) => {
    const result = await Swal.fire({
      title: 'Yakin menyetujui soal ujian ini?',
      text: 'Admin Fakultas perlu assign ruangan & pengawas sebelum sesi dimulai.',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#059669',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Setujui',
      cancelButtonText: 'Batal'
    });
    if (!result.isConfirmed) return;

    setActionLoading(id);
    try {
      await updateDoc(doc(db, 'exams', id), {
        status: 'approved',
        approved_by: profile?.uid,
        approved_by_name: profile?.name || '',
        approved_at: Timestamp.now(),
        catatan_penolakan: null,
      });

      // Kirim notifikasi ke dosen pembuat soal
      const exam = exams.find(e => e.id === id);
      if (exam) {
        await createNotification({
          title: 'Soal Ujian Disetujui',
          message: `Soal ujian Anda untuk mata kuliah "${exam.course_name || exam.title || ''}" telah disetujui oleh ${profile?.name || 'Admin'}.`,
          type: 'exam_approved',
          targetRoles: ['dosen'],
          targetUserId: exam.lecturer_uid,
          actionLink: '/approval-soal'
        });
      }
      Swal.fire('Berhasil', 'Ujian telah disetujui', 'success');
    } catch { Swal.fire('Gagal', 'Gagal menyetujui', 'error'); } finally { setActionLoading(null); }
  };

  const handleReject = async (id: string) => {
    if (!rejectReason.trim()) return Swal.fire('Perhatian', 'Catatan penolakan harus diisi.', 'warning');
    setActionLoading(id);
    try {
      await updateDoc(doc(db, 'exams', id), { status: 'ditolak', catatan_penolakan: rejectReason, rejected_by: profile?.uid, rejected_by_name: profile?.name || '', rejected_at: Timestamp.now() });
      
      // Kirim notifikasi ke dosen pembuat soal
      const exam = exams.find(e => e.id === id);
      if (exam) {
        await createNotification({
          title: 'Soal Ujian Memerlukan Revisi',
          message: `Soal ujian Anda untuk mata kuliah "${exam.course_name || exam.title || ''}" ditolak/memerlukan revisi: "${rejectReason}".`,
          type: 'exam_rejected',
          targetRoles: ['dosen'],
          targetUserId: exam.lecturer_uid,
          actionLink: '/approval-soal'
        });
      }

      setRejectModal(null); setRejectReason('');
      Swal.fire('Berhasil', 'Ujian telah ditolak', 'success');
    } catch { Swal.fire('Gagal', 'Gagal menolak', 'error'); } finally { setActionLoading(null); }
  };

  const handleRevisi = async (id: string) => {
    const result = await Swal.fire({
      title: 'Kembalikan ke status Menunggu Review?',
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#d97706',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Kembalikan',
      cancelButtonText: 'Batal'
    });
    if (!result.isConfirmed) return;

    setActionLoading(id);
    try {
      await updateDoc(doc(db, 'exams', id), { status: 'menunggu_approval', catatan_penolakan: null, approved_by: null, approved_at: null });
      Swal.fire('Berhasil', 'Status ujian dikembalikan', 'success');
    } catch { Swal.fire('Gagal', 'Gagal mengubah status', 'error'); } finally { setActionLoading(null); }
  };

  const totalBobot = (e: any) => (e.questions || []).reduce((a: number, q: any) => a + (Number(q.bobot) || 0), 0);
  const hasImages = (e: any) => (e.questions || []).some((q: any) => q.gambar_url);
  const canAct = ['super_admin', 'admin_fakultas', 'admin'].includes(profile?.role || '');

  const filtered = exams.filter(e => {
    if (!searchTerm) return true;
    const t = searchTerm.toLowerCase();
    return (e.course_name || '').toLowerCase().includes(t) || (e.title || '').toLowerCase().includes(t) || (e.lecturer_name || '').toLowerCase().includes(t) || (e.course_code || '').toLowerCase().includes(t);
  });

  const counts = {
    menunggu: exams.filter(e => e.status === 'menunggu_approval').length,
    approved: exams.filter(e => e.status === 'scheduled' || e.status === 'approved').length,
    ditolak: exams.filter(e => e.status === 'ditolak').length,
  };

  const statusBadge = (status: string) => {
    if (status === 'menunggu_approval') return <span className="bg-amber-100 text-amber-700 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1"><Clock size={10} />Menunggu</span>;
    if (status === 'scheduled' || status === 'approved') return <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1"><CheckCircle2 size={10} />Disetujui</span>;
    if (status === 'ditolak') return <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1"><XCircle size={10} />Ditolak</span>;
    if (status === 'active') return <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-full">Berlangsung</span>;
    return <span className="bg-slate-100 text-slate-600 text-xs font-bold px-2 py-1 rounded-full">{status}</span>;
  };

  return (
    <AdminLayout headerContent={<h1 className="text-xl font-bold text-slate-800">Approval Soal Ujian</h1>}>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <PageGuide text="Tinjau dan setujui soal ujian yang diajukan oleh Dosen. Anda dapat melihat preview soal secara lengkap sebelum menyetujuinya. Jika ada kesalahan, Anda bisa menolak dengan memberikan catatan perbaikan agar Dosen dapat merevisinya." />
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Review &amp; Persetujuan Ujian</h1>
          <p className="text-slate-500 text-sm">Tinjau soal ujian yang diajukan dosen sebelum dipublikasikan ke mahasiswa.</p>
        </div>

        {/* Statistik */}
        <div className="grid grid-cols-3 gap-4">
          <div onClick={() => setFilterStatus('menunggu_approval')} className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-center cursor-pointer hover:shadow-sm transition">
            <div className="text-3xl font-bold text-amber-700">{counts.menunggu}</div>
            <div className="text-xs text-amber-600 font-medium mt-1">Menunggu Review</div>
          </div>
          <div onClick={() => setFilterStatus('scheduled')} className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center cursor-pointer hover:shadow-sm transition">
            <div className="text-3xl font-bold text-emerald-700">{counts.approved}</div>
            <div className="text-xs text-emerald-600 font-medium mt-1">Disetujui</div>
          </div>
          <div onClick={() => setFilterStatus('ditolak')} className="bg-red-50 border border-red-200 rounded-xl p-4 text-center cursor-pointer hover:shadow-sm transition">
            <div className="text-3xl font-bold text-red-700">{counts.ditolak}</div>
            <div className="text-xs text-red-600 font-medium mt-1">Ditolak</div>
          </div>
        </div>

        {/* Filter & Search */}
        <div className="flex flex-col sm:flex-row gap-3">
          <input type="text" placeholder="Cari mata kuliah, dosen, kode..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
            className="flex-1 px-4 py-2 border border-slate-200 rounded-lg outline-none focus:border-[#aa3bff] text-sm" />
          <div className="flex gap-2">
            {([{ k: 'menunggu_approval', l: 'Menunggu' }, { k: 'scheduled', l: 'Disetujui' }, { k: 'ditolak', l: 'Ditolak' }, { k: 'all', l: 'Semua' }] as { k: FilterStatus, l: string }[]).map(f => (
              <button key={f.k} onClick={() => setFilterStatus(f.k)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition ${filterStatus === f.k ? 'bg-[#aa3bff] text-white' : 'bg-white border border-slate-200 text-slate-600 hover:border-[#aa3bff]'}`}>
                {f.l}
              </button>
            ))}
          </div>
        </div>

        {/* List */}
        {loading ? (
          <div className="py-16 text-center flex items-center justify-center gap-2 text-slate-500">
            <Loader2 className="animate-spin" /> Memuat data...
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <FileText size={48} className="mx-auto mb-4 opacity-30" />
            <p className="font-medium">Tidak ada ujian ditemukan.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map(exam => {
              const bobot = totalBobot(exam);
              const startDate = exam.start_time?.toDate ? exam.start_time.toDate() : null;
              const isMenunggu = exam.status === 'menunggu_approval';
              const isDitolak = exam.status === 'ditolak';
              const isApproved = exam.status === 'scheduled' || exam.status === 'approved';
              const border = isMenunggu ? 'border-amber-200' : isApproved ? 'border-emerald-200' : 'border-red-200';
              return (
                <div key={exam.id} className={`bg-white rounded-xl border-2 ${border} overflow-hidden shadow-sm`}>
                  <div className="p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        {exam.course_code && <span className="bg-blue-100 text-blue-800 text-xs font-bold px-2 py-1 rounded">{exam.course_code}</span>}
                        {statusBadge(exam.status)}
                        {hasImages(exam) && <span className="bg-purple-100 text-purple-700 text-xs font-medium px-2 py-1 rounded-full">&#128247; Gambar</span>}
                        {bobot !== 100 && isMenunggu && <span className="bg-red-100 text-red-700 text-xs font-bold px-2 py-1 rounded-full flex items-center gap-1"><AlertTriangle size={10} />Bobot {bobot}/100</span>}
                      </div>
                      <h3 className="font-bold text-slate-800 text-base truncate">{exam.title || exam.course_name}</h3>
                      <p className="text-sm text-slate-500 truncate">{exam.course_name}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button onClick={() => { setPreviewExam(exam); }} className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition">
                        <Eye size={15} /> Preview
                      </button>
                      {isMenunggu && canAct && <>
                        <button onClick={() => { setRejectModal(exam.id); setRejectReason(''); }} disabled={actionLoading === exam.id}
                          className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition disabled:opacity-50">
                          <XCircle size={15} /> Tolak
                        </button>
                        <button onClick={() => handleApprove(exam.id)} disabled={actionLoading === exam.id}
                          className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition disabled:opacity-50">
                          {actionLoading === exam.id ? <Loader2 size={15} className="animate-spin" /> : <CheckCircle2 size={15} />} Setujui
                        </button>
                      </>}
                      {(isDitolak || isApproved) && canAct &&
                        <button onClick={() => handleRevisi(exam.id)} disabled={actionLoading === exam.id}
                          className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded-lg transition disabled:opacity-50">
                          <Clock size={15} /> Revisi
                        </button>}
                    </div>
                  </div>
                  <div className="px-4 pb-3 border-t border-slate-100 pt-3 grid grid-cols-2 sm:grid-cols-4 gap-y-2 gap-x-4 text-sm">
                    <div className="flex items-center gap-2 text-slate-600"><Users size={13} className="text-slate-400" /><span>Kelas: <strong>{exam.kelas?.join(', ') || '-'}</strong></span></div>
                    <div className="flex items-center gap-2 text-slate-600"><BookOpen size={13} className="text-slate-400" /><span><strong>{exam.questions?.length || 0}</strong> Soal</span></div>
                    <div className="flex items-center gap-2 text-slate-600"><Calendar size={13} className="text-slate-400" /><span>{startDate ? startDate.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'}</span></div>
                    <div className="flex items-center gap-2"><FileText size={13} className="text-slate-400" /><span className={`font-bold ${bobot === 100 ? 'text-emerald-600' : 'text-red-600'}`}>Bobot: {bobot}/100</span></div>
                  </div>
                  <div className="px-4 pb-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>Dosen: <strong className="text-slate-700">{exam.lecturer_name || '-'}</strong></span>
                    <span>Prodi: <strong className="text-slate-700">{exam.jurusan || exam.prodi || '-'}</strong></span>
                    <span>Durasi: <strong className="text-slate-700">{exam.duration_minutes} menit</strong></span>
                    <span>Sifat: <strong className="text-slate-700">{exam.sifat_ujian || 'Tutup Buku'}</strong></span>
                    <span>Tingkat: <strong className="text-slate-700">{exam.tingkat || '-'}</strong></span>
                  </div>
                  {isDitolak && exam.catatan_penolakan && (
                    <div className="mx-4 mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-sm">
                      <span className="font-bold text-red-700">Alasan Penolakan: </span>
                      <span className="text-red-600">{exam.catatan_penolakan}</span>
                      {exam.rejected_by_name && <span className="text-xs text-red-400 block mt-0.5">— {exam.rejected_by_name}</span>}
                    </div>
                  )}
                  {isApproved && exam.approved_by_name && (
                    <div className="mx-4 mb-4 p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-700 flex items-center gap-2">
                      <CheckCircle2 size={13} /> Disetujui oleh <strong>{exam.approved_by_name}</strong>
                      {exam.approved_at?.toDate && <span className="text-emerald-500">pada {exam.approved_at.toDate().toLocaleDateString('id-ID')}</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Preview Modal */}
        {previewExam && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={e => { if (e.target === e.currentTarget) setPreviewExam(null); }}>
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col">
              <div className="p-4 border-b border-slate-100 bg-slate-50 rounded-t-xl flex justify-between items-start gap-4">
                <div className="flex-1 min-w-0">
                  <h2 className="text-lg font-bold text-slate-800 truncate">{previewExam.title || previewExam.course_name}</h2>
                  <p className="text-sm text-slate-500">{previewExam.course_name} &bull; Dosen: {previewExam.lecturer_name}</p>
                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded">Kelas: {previewExam.kelas?.join(', ')}</span>
                    <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded">{previewExam.questions?.length || 0} Soal</span>
                    <span className={`text-xs px-2 py-0.5 rounded font-bold ${totalBobot(previewExam) === 100 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>Bobot: {totalBobot(previewExam)}/100</span>
                    <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded">{previewExam.duration_minutes} menit</span>
                    <span className="text-xs bg-slate-200 text-slate-700 px-2 py-0.5 rounded">{previewExam.sifat_ujian || 'Tutup Buku'}</span>
                  </div>
                </div>
                <button onClick={() => setPreviewExam(null)} className="text-slate-400 hover:bg-slate-200 p-2 rounded-full flex-shrink-0"><X size={20} /></button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/50">
                {(previewExam.questions || []).length === 0 ? (
                  <div className="py-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200"><BookOpen size={40} className="mx-auto mb-3 opacity-30" /><p>Belum ada soal.</p></div>
                ) : (
                  (previewExam.questions || []).map((q: any, i: number) => (
                    <div key={i} className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm hover:shadow transition-shadow">
                      {/* Card Header */}
                      <div className="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="bg-[#aa3bff] text-white text-xs font-extrabold px-2.5 py-1 rounded shadow-sm">SOAL {q.nomor || i + 1}</span>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded uppercase ${q.tipe === 'pilgan' ? 'bg-blue-100 text-blue-700' : q.tipe === 'essay' ? 'bg-purple-100 text-purple-700' : q.tipe === 'perhitungan' ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-600'}`}>{q.tipe || 'essay'}</span>
                          {q.gambar_url && <span className="text-xs bg-purple-100 text-purple-700 font-medium px-2 py-0.5 rounded flex items-center gap-1">📷 Bergambar</span>}
                        </div>
                        <div className="text-xs text-slate-500">
                          Bobot Nilai: <strong className="text-[#aa3bff] font-bold text-sm">{q.bobot}</strong>
                        </div>
                      </div>

                      {/* Card Body */}
                      <div className="p-5 space-y-4">
                        <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed font-medium">{q.teks_soal}</p>
                        
                        {q.gambar_url && (
                          <div className="mt-3 p-3 bg-slate-50 rounded-xl border border-slate-200 inline-block max-w-full">
                            <p className="text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">Gambar Terlampir:</p>
                            <img 
                              src={q.gambar_url} 
                              alt={`Gambar Soal ${q.nomor || i + 1}`} 
                              className="max-h-80 max-w-full rounded-lg border border-slate-100 object-contain bg-white shadow-sm" 
                              onError={e => {
                                console.error("Failed to load question image:", q.gambar_url);
                                e.currentTarget.style.display = 'none';
                              }} 
                            />
                          </div>
                        )}

                        {/* Pilihan Jawaban (untuk Pilgan) */}
                        {q.tipe === 'pilgan' && q.pilihan && (
                          <div className="space-y-2 mt-4">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pilihan Jawaban:</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {['a', 'b', 'c', 'd'].map(opt => q.pilihan[opt] ? (
                                <div key={opt} className={`p-3.5 border rounded-lg text-sm flex items-start gap-2.5 transition-all ${q.kunci_jawaban === opt ? 'bg-emerald-50/70 border-emerald-300 text-emerald-900 font-medium shadow-sm' : 'border-slate-200 text-slate-600 bg-white'}`}>
                                  <strong className={`uppercase flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs ${q.kunci_jawaban === opt ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-500'}`}>{opt}</strong>
                                  <span className="flex-1 self-center">{q.pilihan[opt]}</span>
                                  {q.kunci_jawaban === opt && <CheckCircle2 size={16} className="text-emerald-600 flex-shrink-0 self-center" />}
                                </div>
                              ) : null)}
                            </div>
                            {q.kunci_jawaban && (
                              <p className="mt-2 text-xs font-bold text-emerald-700 flex items-center gap-1">
                                <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded font-mono">KUNCI JAWABAN: {q.kunci_jawaban.toUpperCase()}</span>
                              </p>
                            )}
                          </div>
                        )}

                        {/* Kunci Jawaban Uraian / Essay / Perhitungan */}
                        {q.tipe === 'uraian' && (q.kunci_jawaban_uraian || q.kunci_jawaban) && (
                          <div className="p-4 bg-slate-50/70 border border-slate-200 rounded-lg space-y-1">
                            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kunci Jawaban Uraian:</p>
                            <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{q.kunci_jawaban_uraian || q.kunci_jawaban}</p>
                          </div>
                        )}

                        {(q.tipe === 'essay' || q.tipe === 'perhitungan') && q.rubrik_penilaian && (
                          <div className="p-4 bg-purple-50/40 border border-purple-100 rounded-lg space-y-1">
                            <p className="text-xs font-bold text-purple-700 uppercase tracking-wider">Rubrik Penilaian:</p>
                            <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{q.rubrik_penilaian}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              {previewExam.status === 'menunggu_approval' && canAct && (
                <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 rounded-b-xl">
                  <button onClick={() => { setPreviewExam(null); setRejectModal(previewExam.id); setRejectReason(''); }} className="flex items-center gap-2 px-5 py-2 font-bold text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition">
                    <XCircle size={16} /> Tolak
                  </button>
                  <button onClick={() => { handleApprove(previewExam.id); setPreviewExam(null); }} disabled={actionLoading === previewExam.id}
                    className="flex items-center gap-2 px-5 py-2 font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition disabled:opacity-50">
                    {actionLoading === previewExam.id ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />} Setujui Ujian
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Reject Modal */}
        {rejectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
              <div className="p-4 border-b border-slate-100 bg-slate-50 flex justify-between items-center">
                <h2 className="text-lg font-bold text-red-600 flex items-center gap-2"><XCircle size={20} /> Tolak Ujian</h2>
                <button onClick={() => setRejectModal(null)} className="text-slate-400 hover:text-slate-600 p-1"><X size={20} /></button>
              </div>
              <div className="p-6 space-y-4">
                <p className="text-sm text-slate-600">Berikan alasan penolakan agar dosen dapat memperbaiki soal ujian.</p>
                <div className="flex flex-wrap gap-2">
                  {['Total bobot tidak 100', 'Soal kurang jelas', 'Kunci jawaban salah', 'Gambar tidak terbaca', 'Tipe soal tidak sesuai'].map(r => (
                    <button key={r} type="button" onClick={() => setRejectReason(p => p ? `${p}, ${r}` : r)}
                      className="text-xs px-3 py-1.5 bg-red-50 text-red-600 border border-red-200 rounded-full hover:bg-red-100 transition">
                      {r}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={4}
                  className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-red-400 focus:ring-1 focus:ring-red-400 text-sm"
                  placeholder="Tulis atau pilih alasan di atas, lalu sunting sesuai kebutuhan..."
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                />
              </div>
              <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3">
                <button onClick={() => setRejectModal(null)} className="px-4 py-2 font-medium text-slate-600 hover:bg-slate-200 rounded-lg transition">Batal</button>
                <button onClick={() => handleReject(rejectModal)} disabled={actionLoading === rejectModal || !rejectReason.trim()}
                  className="px-6 py-2 font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition disabled:opacity-50 flex items-center gap-2">
                  {actionLoading === rejectModal && <Loader2 size={16} className="animate-spin" />}
                  Kirim Penolakan
                </button>
              </div>
            </div>
          </div>
        )}

      </div>
    </AdminLayout>
  );
};