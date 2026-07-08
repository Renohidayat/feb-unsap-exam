import { useEffect, useState } from 'react';
import { collection, query, getDocs, Timestamp, doc, writeBatch } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { ChevronRight, ChevronLeft, Trash2, ArrowUp, ArrowDown, Send, ImagePlus, X, Loader } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { createNotification } from '../lib/notifications';
import { PageGuide } from '../components/ui/PageGuide';

// === KONFIGURASI CLOUDINARY ===
const CLOUDINARY_CLOUD_NAME = 'djd8wpxuu';
const CLOUDINARY_UPLOAD_PRESET = 'uas_exam_preset';

async function uploadToCloudinary(file: File): Promise<string | null> {
  const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/image/upload`;
  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET);
  formData.append('folder', 'feb_unsap_exam/soal');
  try {
    const res = await fetch(url, { method: 'POST', body: formData });
    if (!res.ok) return null;
    const data = await res.json();
    return data.secure_url ?? null;
  } catch {
    return null;
  }
}

type QuestionType = 'pilgan' | 'essay' | 'perhitungan' | 'uraian';

interface Question {
  id: string; // temp id for UI
  tipe: QuestionType;
  nomor: number;
  teks_soal: string;
  bobot: number | string;
  // pilgan
  pilihan?: { a: string; b: string; c: string; d: string };
  kunci_jawaban_pilgan?: 'a' | 'b' | 'c' | 'd';
  // essay & perhitungan
  rubrik_penilaian?: string;
  // gambar soal (semua tipe)
  gambar_url?: string;
  gambar_uploading?: boolean;
  // uraian
  kunci_jawaban_uraian?: string;
}

/** Konversi nomor semester ke tingkat (angka Romawi) */
const semesterToTingkat = (semester: number | string | null | undefined): string => {
  const s = Number(semester);
  if (!s || isNaN(s)) return '';
  if (s <= 2) return 'I';
  if (s <= 4) return 'II';
  if (s <= 6) return 'III';
  if (s <= 8) return 'IV';
  return 'IV';
};

/** Buat label tingkat/semester: misal 'II / 4' */
const buildTingkat = (semester: number | string | null | undefined): string => {
  const tingkat = semesterToTingkat(semester);
  if (!tingkat) return '';
  return `${tingkat} / ${semester}`;
};

export const ExamFormPage = () => {
  const { profile } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<any[]>([]);
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Step 1: Info
  const [info, setInfo] = useState({
    course_id: '',
    title: '',
    prodi: '',
    jenjang: 'S1' as 'S1' | 'S2',
    kelas: [] as string[],
    angkatanInput: '', // for S2 custom angkatan input
    tingkat: '',
    start_time: '',
    duration_minutes: 100,
    sks: '',
    sifat_ujian: 'Tutup Buku',
    max_violations: 3,
    catatan_dosen: '',
    lecturer_name: ''
  });

  useEffect(() => {
    if (profile?.name && !info.lecturer_name) {
      setInfo(prev => ({ ...prev, lecturer_name: profile.name }));
    }
  }, [profile]);

  // Step 2: Questions
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [bankQuestions, setBankQuestions] = useState<any[]>([]);

  useEffect(() => {
    const fetchCoursesAndQuestions = async () => {
      try {
        const q = query(collection(db, 'courses'));
        const snap = await getDocs(q);
        const allCourses = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        if (profile?.role === 'dosen') {
          setCourses(allCourses.filter((c: any) =>
            c.lecturer_uid === profile.uid ||
            c.lecturer_name === profile.name ||
            (c.lecturer_uids && Array.isArray(c.lecturer_uids) && c.lecturer_uids.includes(profile.uid)) ||
            (c.lecturer_names && Array.isArray(c.lecturer_names) && c.lecturer_names.includes(profile.name)) ||
            (c.classes && Array.isArray(c.classes) && c.classes.some((cls: any) => cls.lecturer_uid === profile.uid || cls.lecturer_name === profile.name))
          ));
        } else {
          setCourses(allCourses);
        }

        const bankSnap = await getDocs(query(collection(db, 'question_banks')));
        setBankQuestions(bankSnap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchCoursesAndQuestions();
  }, [profile]);

  // Derived info
  const selectedCourse = courses.find(c => c.id === info.course_id);
  const totalWeight = questions.reduce((sum, q) => sum + (Number(q.bobot) || 0), 0);

  const handleNextStep1 = () => {
    if (!info.course_id || !info.title || !info.start_time || info.kelas.length === 0 || !info.prodi) {
      Swal.fire('Data Belum Lengkap', 'Harap lengkapi semua informasi ujian yang wajib diisi (Mata Kuliah, Program Studi, Kelas, dan Waktu).', 'warning');
      return;
    }
    setStep(2);
  };

  const handleNextStep2 = () => {
    if (questions.length === 0) return Swal.fire('Belum Ada Soal', 'Silakan buat minimal satu soal terlebih dahulu.', 'warning');
    if (totalWeight !== 100) return Swal.fire('Bobot Tidak Valid', `Total bobot soal harus tepat 100 (saat ini ${totalWeight}). Silakan sesuaikan bobot setiap soal.`, 'error');
    setStep(3);
  };

  const handleAddQuestion = (type: QuestionType) => {
    const newQ: Question = {
      id: Date.now().toString(),
      tipe: type,
      nomor: questions.length + 1,
      teks_soal: '',
      bobot: 10,
    };
    if (type === 'pilgan') {
      newQ.pilihan = { a: '', b: '', c: '', d: '' };
      newQ.kunci_jawaban_pilgan = 'a';
    } else if (type === 'essay' || type === 'perhitungan') {
      newQ.rubrik_penilaian = '';
    } else if (type === 'uraian') {
      newQ.kunci_jawaban_uraian = '';
    }
    setQuestions([...questions, newQ]);
  };

  const updateQuestion = (id: string, updates: Partial<Question>) => {
    setQuestions(questions.map(q => q.id === id ? { ...q, ...updates } : q));
  };

  const moveQuestion = (index: number, dir: 'up' | 'down') => {
    if (dir === 'up' && index > 0) {
      const qs = [...questions];
      [qs[index], qs[index - 1]] = [qs[index - 1], qs[index]];
      qs.forEach((q, i) => q.nomor = i + 1);
      setQuestions(qs);
    } else if (dir === 'down' && index < questions.length - 1) {
      const qs = [...questions];
      [qs[index], qs[index + 1]] = [qs[index + 1], qs[index]];
      qs.forEach((q, i) => q.nomor = i + 1);
      setQuestions(qs);
    }
  };

  const removeQuestion = (id: string) => {
    const qs = questions.filter(q => q.id !== id);
    qs.forEach((q, i) => q.nomor = i + 1);
    setQuestions(qs);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const startTimestamp = Timestamp.fromDate(new Date(info.start_time));
      const endTimestamp = Timestamp.fromDate(new Date(new Date(info.start_time).getTime() + info.duration_minutes * 60000));

      const batch = writeBatch(db);

      const examRef = doc(collection(db, 'exams'));

      const examData = {
        title: info.title,
        course_id: info.course_id,
        course_name: selectedCourse?.course_name || null,
        course_code: selectedCourse?.course_code || null,
        prodi: info.prodi || null,
        kelas: info.kelas,
        tingkat: info.tingkat || null,
        sks: info.sks || selectedCourse?.sks || null,
        semester: selectedCourse?.semester || null,
        jurusan: selectedCourse?.jurusan || null,
        sifat_ujian: info.sifat_ujian || "Tutup Buku",
        lecturer_uid: profile?.uid || null,
        lecturer_name: profile?.name || null,
        start_time: startTimestamp,
        end_time: endTimestamp,
        duration_minutes: info.duration_minutes,
        status: "menunggu_approval",
        max_violations: info.max_violations,
        catatan_dosen: info.catatan_dosen || "",
        questions: questions.map(q => ({
          tipe: q.tipe,
          nomor: q.nomor,
          teks_soal: q.teks_soal || "",
          bobot: Number(q.bobot) || 0,
          gambar_url: q.gambar_url || null,
          ...(q.tipe === 'pilgan' && { pilihan: q.pilihan || null, kunci_jawaban: q.kunci_jawaban_pilgan || null }),
          ...((q.tipe === 'essay' || q.tipe === 'perhitungan') && { rubrik_penilaian: q.rubrik_penilaian || null }),
          ...(q.tipe === 'uraian' && { kunci_jawaban: q.kunci_jawaban_uraian || null }),
        })),
        created_at: Timestamp.now()
      };

      batch.set(examRef, examData);

      // Save to question banks
      for (const q of questions) {
        const qBankRef = doc(collection(db, 'question_banks'));
        batch.set(qBankRef, {
          course_id: info.course_id,
          exam_id: examRef.id,
          created_by: profile?.uid || null,
          semester_year: `${selectedCourse?.semester || ""} - ${new Date().getFullYear()}`,
          tipe: q.tipe,
          teks_soal: q.teks_soal || "",
          bobot: Number(q.bobot) || 0,
          ...(q.tipe === 'pilgan' && { pilihan: q.pilihan || null, kunci_jawaban: q.kunci_jawaban_pilgan || null }),
          ...((q.tipe === 'essay' || q.tipe === 'perhitungan') && { rubrik_penilaian: q.rubrik_penilaian || null }),
          ...(q.tipe === 'uraian' && { kunci_jawaban: q.kunci_jawaban_uraian || null }),
          is_active: true,
          created_at: Timestamp.now()
        });
      }

      await batch.commit();

      // Kirim notifikasi ke Admin Fakultas / Super Admin
      await createNotification({
        title: 'Soal Ujian Baru Menunggu Persetujuan',
        message: `Dosen ${profile?.name || 'Dosen'} telah mengunggah soal untuk mata kuliah "${selectedCourse?.course_name || info.title || ''}" dan menunggu persetujuan.`,
        type: 'exam_submitted',
        targetRoles: ['super_admin', 'admin_fakultas'],
        actionLink: '/approval-soal'
      });

      await Swal.fire({
        title: 'Berhasil!',
        text: 'Soal ujian telah dikirim ke Admin Fakultas untuk direview.',
        icon: 'success',
        timer: 2000,
        showConfirmButton: false
      });
      navigate('/jadwal-ujian');
    } catch (e) {
      console.error(e);
      Swal.fire('Gagal', 'Terjadi kesalahan saat menyimpan data ujian.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const calculateEndTime = () => {
    if (!info.start_time) return '-';
    const d = new Date(info.start_time);
    d.setMinutes(d.getMinutes() + info.duration_minutes);
    return d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <AdminLayout headerContent={<h1 className="text-xl font-bold text-slate-800">Buat Ujian Baru</h1>}>
      <div className="p-6 max-w-5xl mx-auto h-full flex flex-col">
        <PageGuide text="Pembuatan ujian dilakukan dalam 3 langkah. Pertama, isi info jadwal dan pengaturan ujian. Kedua, buat soal secara manual atau ambil dari Bank Soal (pastikan total bobot persis 100). Ketiga, tinjau kembali lalu kirim ke Admin Fakultas untuk mendapat persetujuan." />
        {/* Wizard Header */}
        <div className="flex items-center justify-between mb-8">
          {[1, 2, 3].map(s => (
            <div key={s} className={`flex items-center ${s < 3 ? 'flex-1' : ''}`}>
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${step >= s ? 'bg-[#aa3bff] text-white' : 'bg-slate-200 text-slate-500'}`}>
                {s}
              </div>
              {s < 3 && <div className={`flex-1 h-1 mx-4 ${step > s ? 'bg-[#aa3bff]' : 'bg-slate-200'}`} />}
            </div>
          ))}
        </div>
        <div className="flex justify-between text-xs font-bold text-slate-500 mb-6 px-1">
          <span>Info Ujian</span>
          <span className="text-center">Input Soal</span>
          <span className="text-right">Kirim Review</span>
        </div>

        {/* Wizard Content */}
        <div className="flex-1 overflow-y-auto bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          {loading ? (
            <div className="text-center py-10">Memuat data...</div>
          ) : (
            <>
              {/* STEP 1 */}
              {step === 1 && (
                <div className="space-y-5">
                  <h2 className="text-lg font-bold text-slate-800 border-b pb-2">Informasi Ujian</h2>
                  <div className="grid grid-cols-2 gap-5">

                    {/* Mata Kuliah */}
                    <div className="col-span-2">
                      <label className="block text-sm font-medium mb-1">Mata Kuliah *</label>
                      <select className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]"
                        value={info.course_id} onChange={e => {
                          const c = courses.find(x => x.id === e.target.value);
                          const newProdi = c?.jurusan || c?.prodi || info.prodi;
                          const isS2 = /magister|pasca|\bMM\b/i.test(newProdi);
                          setInfo({
                            ...info,
                            course_id: e.target.value,
                            title: c ? `UAS ${c.course_name}` : '',
                            sks: c?.sks ? String(c.sks) : '',
                            tingkat: buildTingkat(c?.semester),
                            prodi: newProdi,
                            jenjang: isS2 ? 'S2' : 'S1',
                            kelas: [],
                            angkatanInput: '',
                            lecturer_name: c?.lecturer_name || profile?.name || '',
                          });
                        }}>
                        <option value="">Pilih Mata Kuliah</option>
                        {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name}</option>)}
                      </select>
                    </div>

                    {/* Program Studi / Kelas */}
                    <div>
                      <label className="block text-sm font-medium mb-1">Program Studi *</label>
                      <input className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]"
                        placeholder="Contoh: Manajemen atau Magister Manajemen"
                        value={info.prodi} onChange={e => {
                          const val = e.target.value;
                          const isS2 = /magister|pasca|\bMM\b/i.test(val);
                          setInfo({ ...info, prodi: val, jenjang: isS2 ? 'S2' : 'S1', kelas: [], angkatanInput: '' });
                        }} />
                    </div>
                    <div className="col-span-2">
                      <label className="block text-sm font-medium mb-1">Kelas *</label>
                      {info.jenjang === 'S1' ? (
                        <div className="space-y-3">
                          {/* Kelas Reguler */}
                          <div>
                            <p className="text-xs text-slate-500 mb-1 font-medium">Reguler</p>
                            <div className="flex flex-wrap gap-3">
                              {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(k => (
                                <label key={k} className="flex items-center gap-1.5 text-sm">
                                  <input type="checkbox" checked={info.kelas.includes(k)} onChange={e => {
                                    if (e.target.checked) setInfo({ ...info, kelas: [...info.kelas, k] });
                                    else setInfo({ ...info, kelas: info.kelas.filter(x => x !== k) });
                                  }} /> {k}
                                </label>
                              ))}
                            </div>
                          </div>
                          {/* Kelas Konsentrasi */}
                          <div>
                            <p className="text-xs text-slate-500 mb-1 font-medium">Konsentrasi</p>
                            <div className="flex flex-wrap gap-3">
                              {['PMS 1', 'PMS 2', 'MSDM 1', 'MSDM 2', 'KEU 1', 'KEU 2', 'OPR 1', 'OPR 2'].map(k => (
                                <label key={k} className="flex items-center gap-1.5 text-sm">
                                  <input type="checkbox" checked={info.kelas.includes(k)} onChange={e => {
                                    if (e.target.checked) setInfo({ ...info, kelas: [...info.kelas, k] });
                                    else setInfo({ ...info, kelas: info.kelas.filter(x => x !== k) });
                                  }} />
                                  <span title={k === 'PMS 1' || k === 'PMS 2' ? 'Pemasaran' : k.startsWith('MSDM') ? 'Manajemen SDM' : k.startsWith('KEU') ? 'Keuangan' : 'Operasional'}>{k}</span>
                                </label>
                              ))}
                            </div>
                          </div>
                        </div>
                      ) : (
                        // S2 — Pasca Sarjana Magister Manajemen
                        <div className="space-y-3">
                          <p className="text-xs text-slate-500">Pilih angkatan atau ketik manual (misal: Manajemen Angkatan 17)</p>
                          {/* Quick select angkatan */}
                          <div className="flex flex-wrap gap-2">
                            {[15, 16, 17, 18, 19, 20].map(ang => {
                              const label = `Manajemen Angkatan ${ang}`;
                              return (
                                <button
                                  key={ang}
                                  type="button"
                                  onClick={() => {
                                    if (info.kelas.includes(label)) {
                                      setInfo({ ...info, kelas: info.kelas.filter(k => k !== label) });
                                    } else {
                                      setInfo({ ...info, kelas: [...info.kelas, label] });
                                    }
                                  }}
                                  className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition ${info.kelas.includes(label)
                                      ? 'bg-[#aa3bff] text-white border-[#aa3bff]'
                                      : 'bg-white text-slate-600 border-slate-200 hover:border-[#aa3bff]'
                                    }`}
                                >
                                  Angkatan {ang}
                                </button>
                              );
                            })}
                          </div>
                          {/* Custom angkatan input */}
                          <div className="flex gap-2">
                            <input
                              className="flex-1 p-2 border rounded-lg outline-none focus:border-[#aa3bff] text-sm"
                              placeholder="Ketik angkatan lain, misal: Manajemen Angkatan 14"
                              value={info.angkatanInput}
                              onChange={e => setInfo({ ...info, angkatanInput: e.target.value })}
                              onKeyDown={e => {
                                if (e.key === 'Enter' && info.angkatanInput.trim()) {
                                  e.preventDefault();
                                  const val = info.angkatanInput.trim();
                                  if (!info.kelas.includes(val)) {
                                    setInfo({ ...info, kelas: [...info.kelas, val], angkatanInput: '' });
                                  }
                                }
                              }}
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const val = info.angkatanInput.trim();
                                if (val && !info.kelas.includes(val)) {
                                  setInfo({ ...info, kelas: [...info.kelas, val], angkatanInput: '' });
                                }
                              }}
                              className="px-4 py-2 bg-slate-700 text-white rounded-lg text-sm font-medium hover:bg-slate-600"
                            >Tambah</button>
                          </div>
                          {/* Kelas terpilih */}
                          {info.kelas.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {info.kelas.map(k => (
                                <span key={k} className="flex items-center gap-1 bg-[#aa3bff]/10 text-[#aa3bff] text-xs font-medium px-2 py-1 rounded-full">
                                  {k}
                                  <button type="button" onClick={() => setInfo({ ...info, kelas: info.kelas.filter(x => x !== k) })} className="ml-1 hover:text-red-500">&times;</button>
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Tingkat / Semester (otomatis dari mata kuliah) */}
                    <div>
                      <label className="block text-sm font-medium mb-1">Tingkat / Semester</label>
                      <div className="w-full p-2 border rounded-lg bg-slate-50 text-slate-700 text-sm flex items-center gap-2">
                        {info.tingkat ? (
                          <><span className="font-bold text-[#aa3bff]">{info.tingkat}</span><span className="text-slate-400 text-xs ml-1">(otomatis dari mata kuliah)</span></>
                        ) : (
                          <span className="text-slate-400">Pilih mata kuliah terlebih dahulu</span>
                        )}
                      </div>
                    </div>

                    {/* Hari / Tanggal & Waktu */}
                    <div>
                      <label className="block text-sm font-medium mb-1">Hari / Tanggal & Waktu *</label>
                      <input type="datetime-local" className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]"
                        value={info.start_time} onChange={e => setInfo({ ...info, start_time: e.target.value })} />
                    </div>

                    {/* Waktu Selesai / SKS */}
                    <div>
                      <label className="block text-sm font-medium mb-1">Durasi (Menit) *</label>
                      <input type="number" min={10} className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]"
                        value={info.duration_minutes} onChange={e => setInfo({ ...info, duration_minutes: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-1">Jam Selesai / SKS</label>
                      <div className="flex gap-2">
                        <div className="flex-1 p-2 border rounded-lg bg-slate-50 text-slate-500 text-sm">{calculateEndTime()}</div>
                        <input className="w-20 p-2 border rounded-lg outline-none focus:border-[#aa3bff] text-sm"
                          placeholder="SKS"
                          value={info.sks} onChange={e => setInfo({ ...info, sks: e.target.value })} />
                      </div>
                    </div>

                    {/* Nama Dosen Pengampu */}
                    <div className="sm:col-span-2">
                      <label className="block text-sm font-medium mb-1">Dosen Pengampu *</label>
                      <input
                        className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]"
                        placeholder="Masukkan nama lengkap dosen beserta gelar"
                        value={info.lecturer_name}
                        onChange={e => setInfo({ ...info, lecturer_name: e.target.value })}
                      />
                      <p className="text-[11px] text-slate-500 mt-1">Nama ini akan muncul di layar konfirmasi ujian mahasiswa.</p>
                    </div>

                    {/* Sifat Ujian */}
                    <div>
                      <label className="block text-sm font-medium mb-1">Sifat Ujian</label>
                      <select className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]"
                        value={info.sifat_ujian} onChange={e => setInfo({ ...info, sifat_ujian: e.target.value })}>
                        <option value="Tutup Buku">Tutup Buku</option>
                        <option value="Buka Buku">Buka Buku</option>
                        <option value="Take Home">Take Home</option>
                        <option value="Online">Online</option>
                      </select>
                    </div>

                    {/* Judul Ujian */}
                    <div className="col-span-2">
                      <label className="block text-sm font-medium mb-1">Judul Ujian *</label>
                      <input className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]"
                        value={info.title} onChange={e => setInfo({ ...info, title: e.target.value })} />
                    </div>

                    {/* Max Pelanggaran */}
                    <div>
                      <label className="block text-sm font-medium mb-1">Max Pelanggaran (Auto-Kill)</label>
                      <input type="number" min={1} className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]"
                        value={info.max_violations} onChange={e => setInfo({ ...info, max_violations: Number(e.target.value) })} />
                    </div>

                    {/* Catatan */}
                    <div className="col-span-2">
                      <label className="block text-sm font-medium mb-1">Catatan untuk Admin (Opsional)</label>
                      <textarea className="w-full p-2 border rounded-lg outline-none focus:border-[#aa3bff]" rows={2}
                        value={info.catatan_dosen} onChange={e => setInfo({ ...info, catatan_dosen: e.target.value })} />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2 */}
              {step === 2 && (
                <div className="space-y-5 h-full flex flex-col">
                  <div className="flex justify-between items-center border-b pb-2">
                    <h2 className="text-lg font-bold text-slate-800">Daftar Soal</h2>
                    <div className={`font-bold px-3 py-1 rounded-full text-sm ${totalWeight === 100 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      Total Bobot: {totalWeight} / 100 {totalWeight === 100 && '✅'}
                    </div>
                  </div>

                  <div className="flex gap-2 mb-4 justify-between items-center">
                    <div className="flex gap-2">
                      <button onClick={() => handleAddQuestion('pilgan')} className="px-3 py-1.5 bg-blue-50 text-blue-600 rounded font-medium text-sm hover:bg-blue-100">+ Pilihan Ganda</button>
                      <button onClick={() => handleAddQuestion('essay')} className="px-3 py-1.5 bg-purple-50 text-purple-600 rounded font-medium text-sm hover:bg-purple-100">+ Essay</button>
                      <button onClick={() => handleAddQuestion('perhitungan')} className="px-3 py-1.5 bg-orange-50 text-orange-600 rounded font-medium text-sm hover:bg-orange-100">+ Perhitungan</button>
                      <button onClick={() => handleAddQuestion('uraian')} className="px-3 py-1.5 bg-teal-50 text-teal-600 rounded font-medium text-sm hover:bg-teal-100">+ Uraian Singkat</button>
                    </div>
                    <button onClick={() => setIsBankModalOpen(true)} className="px-4 py-1.5 bg-slate-800 text-white rounded-lg font-medium text-sm hover:bg-slate-700">Pilih dari Bank Soal</button>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-4">
                    {questions.map((q, i) => (
                      <div key={q.id} className="border rounded-lg p-4 bg-slate-50 relative">
                        <div className="flex justify-between mb-3">
                          <h4 className="font-bold text-slate-700 uppercase text-xs tracking-wider">Soal #{q.nomor} — {q.tipe}</h4>
                          <div className="flex items-center gap-2">
                            <label className="text-xs font-bold">Bobot:</label>
                            <input type="number" min={1} max={100} className="w-16 p-1 text-sm border rounded" value={q.bobot} onChange={e => updateQuestion(q.id, { bobot: e.target.value === '' ? '' : parseInt(e.target.value) || 0 })} />
                            <div className="flex flex-col ml-2 border-l pl-2">
                              <button onClick={() => moveQuestion(i, 'up')} className="text-slate-400 hover:text-slate-700"><ArrowUp size={14} /></button>
                              <button onClick={() => moveQuestion(i, 'down')} className="text-slate-400 hover:text-slate-700"><ArrowDown size={14} /></button>
                            </div>
                            <button onClick={() => removeQuestion(q.id)} className="text-red-400 hover:text-red-600 ml-2"><Trash2 size={16} /></button>
                          </div>
                        </div>

                        <textarea placeholder="Teks pertanyaan..." rows={2} className="w-full p-2 mb-3 border rounded text-sm outline-none focus:border-[#aa3bff]"
                          value={q.teks_soal} onChange={e => updateQuestion(q.id, { teks_soal: e.target.value })} />

                        {/* ── Upload Gambar Soal (semua tipe) ── */}
                        <div className="mb-3">
                          {q.gambar_url ? (
                            <div className="relative inline-block">
                              <img src={q.gambar_url} alt="Gambar soal" className="max-h-48 rounded-lg border border-slate-200 object-contain" />
                              <button
                                type="button"
                                onClick={() => updateQuestion(q.id, { gambar_url: undefined })}
                                className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center hover:bg-red-600"
                              ><X size={12} /></button>
                            </div>
                          ) : (
                            <label className={`flex items-center gap-2 px-3 py-1.5 border border-dashed border-slate-300 rounded-lg cursor-pointer text-sm text-slate-500 hover:border-[#aa3bff] hover:text-[#aa3bff] w-fit ${q.gambar_uploading ? 'opacity-50 pointer-events-none' : ''}`}>
                              {q.gambar_uploading ? <Loader size={14} className="animate-spin" /> : <ImagePlus size={14} />}
                              {q.gambar_uploading ? 'Mengupload...' : 'Tambah Gambar'}
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={async e => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  updateQuestion(q.id, { gambar_uploading: true });
                                  const url = await uploadToCloudinary(file);
                                  updateQuestion(q.id, { gambar_url: url ?? undefined, gambar_uploading: false });
                                  if (!url) Swal.fire('Upload Gagal', 'Gagal mengunggah gambar. Periksa koneksi atau konfigurasi.', 'error');
                                }}
                              />
                            </label>
                          )}
                        </div>

                        {q.tipe === 'pilgan' && (
                          <div className="space-y-2">
                            <div className="text-xs font-semibold text-slate-600 mb-1">Pilih kunci jawaban yang benar:</div>
                            <div className="grid grid-cols-2 gap-2 text-sm">
                              {['a', 'b', 'c', 'd'].map(opt => (
                                <div key={opt} className="flex items-center gap-2 bg-white p-1 rounded border border-slate-100">
                                  <input 
                                    type="radio" 
                                    name={`kunci-${q.id}`} 
                                    checked={q.kunci_jawaban_pilgan === opt} 
                                    onChange={() => updateQuestion(q.id, { kunci_jawaban_pilgan: opt as any })} 
                                    className="w-4 h-4 cursor-pointer accent-[#aa3bff]" 
                                    title={`Jadikan ${opt.toUpperCase()} sebagai kunci jawaban`}
                                  />
                                  <span className="uppercase font-bold text-slate-500 w-5">{opt}.</span>
                                  <input className="flex-1 p-1 border rounded" placeholder={`Pilihan ${opt}`} value={q.pilihan?.[opt as keyof typeof q.pilihan]} onChange={e => updateQuestion(q.id, { pilihan: { ...q.pilihan, [opt]: e.target.value } as any })} />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {(q.tipe === 'essay' || q.tipe === 'perhitungan') && (
                          <div className="mt-2 text-sm">
                            <textarea placeholder="Rubrik Penilaian (Petunjuk untuk koreksi)" rows={2} className="w-full p-2 border rounded outline-none focus:border-[#aa3bff]"
                              value={q.rubrik_penilaian} onChange={e => updateQuestion(q.id, { rubrik_penilaian: e.target.value })} />
                          </div>
                        )}

                        {q.tipe === 'uraian' && (
                          <div className="mt-2 text-sm flex gap-2 items-center">
                            <span className="font-bold text-slate-600">Kunci Jawaban:</span>
                            <input className="flex-1 p-2 border rounded outline-none focus:border-[#aa3bff]" placeholder="Jawaban singkat"
                              value={q.kunci_jawaban_uraian} onChange={e => updateQuestion(q.id, { kunci_jawaban_uraian: e.target.value })} />
                          </div>
                        )}
                      </div>
                    ))}
                    {questions.length === 0 && <div className="text-center text-slate-400 py-10">Pilih tipe soal di atas untuk mulai membuat soal.</div>}
                  </div>
                </div>
              )}

              {/* STEP 3 */}
              {step === 3 && (
                <div className="space-y-6">
                  <div className="text-center">
                    <h2 className="text-2xl font-bold text-slate-800">Ringkasan Ujian</h2>
                    <p className="text-slate-500 mt-2">Pastikan semua data sudah benar sebelum mengirim ke Admin Fakultas.</p>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-6 grid grid-cols-2 gap-4 text-sm border border-slate-200">
                    <div><span className="text-slate-500 block">Mata Kuliah</span><span className="font-bold text-slate-800">{selectedCourse?.course_name} ({selectedCourse?.course_code})</span></div>
                    <div><span className="text-slate-500 block">Program Studi / Kelas</span><span className="font-bold text-slate-800">{info.prodi} / {info.kelas.join(', ')}</span></div>
                    <div><span className="text-slate-500 block">Tingkat / Semester</span><span className="font-bold text-slate-800">{info.tingkat}</span></div>
                    <div><span className="text-slate-500 block">Hari / Tanggal</span><span className="font-bold text-slate-800">{info.start_time ? new Date(info.start_time).toLocaleDateString('id-ID', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }) : '-'}</span></div>
                    <div><span className="text-slate-500 block">Waktu / SKS</span><span className="font-bold text-slate-800">{info.start_time ? new Date(info.start_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) : '-'} — {calculateEndTime()} / {info.sks} SKS</span></div>
                    <div><span className="text-slate-500 block">Sifat Ujian</span><span className="font-bold text-slate-800">{info.sifat_ujian}</span></div>
                    <div><span className="text-slate-500 block">Dosen</span><span className="font-bold text-slate-800">{profile?.name || '-'}</span></div>
                    <div><span className="text-slate-500 block">Total Soal</span><span className="font-bold text-slate-800">{questions.length} Soal (Bobot 100)</span></div>
                    {info.catatan_dosen && <div className="col-span-2"><span className="text-slate-500 block">Catatan</span><span className="font-medium text-amber-700 italic">{info.catatan_dosen}</span></div>}
                  </div>

                  <div className="p-4 bg-blue-50 border border-blue-200 rounded-xl text-blue-800 text-sm">
                    <strong>Status:</strong> Setelah dikirim, soal akan masuk antrean untuk ditinjau oleh Admin Fakultas. Anda tidak dapat mengedit soal setelah dikirim.
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Wizard Footer */}
        <div className="mt-6 flex justify-between items-center bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          {step > 1 ? (
            <button onClick={() => setStep(step - 1)} className="px-6 py-2 border rounded-lg font-bold flex items-center gap-2 hover:bg-slate-50 text-slate-700"><ChevronLeft size={18} /> Kembali</button>
          ) : <div></div>}

          {step === 1 && <button onClick={handleNextStep1} className="px-6 py-2 bg-[#aa3bff] text-white rounded-lg font-bold flex items-center gap-2 hover:bg-[#9024e6]">Selanjutnya <ChevronRight size={18} /></button>}
          {step === 2 && <button onClick={handleNextStep2} className="px-6 py-2 bg-[#aa3bff] text-white rounded-lg font-bold flex items-center gap-2 hover:bg-[#9024e6]">Review <ChevronRight size={18} /></button>}
          {step === 3 && <button onClick={handleSubmit} disabled={saving} className="px-8 py-2 bg-emerald-600 text-white rounded-lg font-bold flex items-center gap-2 hover:bg-emerald-700 disabled:opacity-50">{saving ? 'Mengirim...' : 'Kirim ke Admin Fakultas'} <Send size={18} /></button>}
        </div>
      </div>

      {/* Modal Bank Soal */}
      {isBankModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-3xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="text-lg font-bold text-slate-800">Bank Soal</h2>
              <button onClick={() => setIsBankModalOpen(false)} className="text-slate-500 hover:text-slate-700 font-bold">X</button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {bankQuestions.filter(bq => bq.course_id === info.course_id).length === 0 ? (
                <div className="text-center py-8 text-slate-500">Tidak ada soal tersedia untuk mata kuliah ini di Bank Soal.</div>
              ) : (
                bankQuestions.filter(bq => bq.course_id === info.course_id).map(bq => (
                  <div key={bq.id} className="flex gap-3 border p-3 rounded-lg border-slate-200">
                    <div className="flex-1">
                      <div className="text-sm font-bold text-slate-800 mb-1">{bq.teks_soal || bq.question_text}</div>
                      <div className="text-xs text-slate-500 capitalize">{bq.tipe || bq.question_type} • Bobot: {bq.bobot || bq.max_score}</div>
                    </div>
                    <button onClick={() => {
                      setQuestions([...questions, {
                        id: Date.now().toString() + Math.random(),
                        tipe: (bq.tipe || bq.question_type) as QuestionType,
                        nomor: questions.length + 1,
                        teks_soal: bq.teks_soal || bq.question_text,
                        bobot: bq.bobot || bq.max_score,
                        pilihan: bq.pilihan,
                        kunci_jawaban_pilgan: bq.kunci_jawaban_pilgan || bq.kunci_jawaban,
                        kunci_jawaban_uraian: bq.kunci_jawaban_uraian || bq.kunci_jawaban,
                        rubrik_penilaian: bq.rubrik_penilaian || bq.rubric_guide
                      }]);
                      setIsBankModalOpen(false);
                    }} className="px-3 py-1 h-fit bg-[#aa3bff]/10 text-[#aa3bff] rounded font-bold text-xs hover:bg-[#aa3bff]/20">Gunakan Soal</button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
