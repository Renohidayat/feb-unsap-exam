import { useEffect, useState } from 'react';
import { collection, query, getDocs, addDoc, updateDoc, doc, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Edit2, Trash2, X } from 'lucide-react';
import Swal from 'sweetalert2';
import { PageGuide } from '../components/ui/PageGuide';

interface Course {
  id: string;
  course_name: string;
  course_code: string;
}

interface Question {
  id: string;
  course_id: string;
  course_name?: string;
  created_by: string;
  question_text: string;
  question_type: string;
  max_score: number;
  rubric_guide: string;
  difficulty: string;
  is_active: boolean;
  pilihan?: { a: string, b: string, c: string, d: string };
  kunci_jawaban?: string;
  rubrik_penilaian?: string;
  gambar_url?: string;
}

export const QuestionBankPage = () => {
  const { profile } = useAuth();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterCourse, setFilterCourse] = useState('');
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  
  const [formData, setFormData] = useState({
    course_id: '',
    question_text: '',
    question_type: 'essay',
    max_score: 10,
    rubric_guide: '',
    difficulty: 'sedang',
    pilihan: { a: '', b: '', c: '', d: '' },
    kunci_jawaban: 'a'
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch Courses
      const courseSnap = await getDocs(query(collection(db, 'courses')));
      const allCourses = courseSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as { id: string; course_name: string; course_code: string; [key: string]: any }));
      
      let courseData = allCourses;
      if (profile?.role === 'dosen') {
        courseData = allCourses.filter((c: any) => 
          c.lecturer_uid === profile.uid || 
          c.lecturer_name === profile.name ||
          (c.lecturer_uids && Array.isArray(c.lecturer_uids) && c.lecturer_uids.includes(profile.uid)) ||
          (c.lecturer_names && Array.isArray(c.lecturer_names) && c.lecturer_names.includes(profile.name))
        );
      }
      
      const finalCourses = courseData.map(c => ({ id: c.id, course_name: c.course_name, course_code: c.course_code }));
      setCourses(finalCourses);
      
      const allowedCourseIds = courseData.map(c => c.id);

      // Fetch Questions
      const qSnap = await getDocs(query(collection(db, 'question_banks')));
      let qData = qSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Question));
      
      // Map course name
      qData = qData.map(q => ({
        ...q,
        course_name: courseData.find(c => c.id === q.course_id)?.course_name || 'Mata Kuliah Dihapus'
      }));

      // Filter for dosen
      if (profile?.role === 'dosen') {
        qData = qData.filter(q => allowedCourseIds.includes(q.course_id));
      }
      
      setQuestions(qData);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [profile]);

  const handleOpenModal = (q?: Question) => {
    if (q) {
      setEditingQuestion(q);
      setFormData({
        course_id: q.course_id,
        question_text: q.question_text,
        question_type: q.question_type,
        max_score: q.max_score,
        rubric_guide: q.rubric_guide || q.rubrik_penilaian || '',
        difficulty: q.difficulty,
        pilihan: q.pilihan || { a: '', b: '', c: '', d: '' },
        kunci_jawaban: q.kunci_jawaban || 'a'
      });
    } else {
      setEditingQuestion(null);
      setFormData({
        course_id: courses.length > 0 ? courses[0].id : '',
        question_text: '',
        question_type: 'essay',
        max_score: 10,
        rubric_guide: '',
        difficulty: 'sedang',
        pilihan: { a: '', b: '', c: '', d: '' },
        kunci_jawaban: 'a'
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingQuestion(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.course_id) {
      Swal.fire('Perhatian', 'Pilih mata kuliah terlebih dahulu', 'warning');
      return;
    }
    
    try {
      const submitData = {
        ...formData,
        max_score: Number(formData.max_score) || 0
      };
      if (editingQuestion) {
        await updateDoc(doc(db, 'question_banks', editingQuestion.id), {
          ...submitData,
          updated_at: Timestamp.now()
        });
      } else {
        await addDoc(collection(db, 'question_banks'), {
          ...submitData,
          created_by: profile?.uid,
          is_active: true,
          tags: [],
          created_at: Timestamp.now(),
          updated_at: Timestamp.now()
        });
      }
      handleCloseModal();
      fetchData();
    } catch (err) {
      console.error(err);
      Swal.fire('Gagal', 'Gagal menyimpan data', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Hapus Soal?',
      text: 'Soal ujian yang dihapus tidak dapat dikembalikan.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      try {
        await deleteDoc(doc(db, 'question_banks', id));
        fetchData();
        Swal.fire('Terhapus!', 'Soal berhasil dihapus.', 'success');
      } catch (err) {
        console.error(err);
        Swal.fire('Gagal', 'Gagal menghapus data', 'error');
      }
    }
  };

  const filteredQuestions = filterCourse ? questions.filter(q => q.course_id === filterCourse) : questions;

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <PageGuide text="Simpan dan kelola koleksi soal ujian Anda di sini. Anda dapat membuat soal Pilihan Ganda, Essay, Perhitungan, atau Uraian Singkat. Soal yang disimpan di Bank Soal dapat digunakan kembali saat Anda membuat sesi ujian baru." />
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Bank Soal</h1>
            <p className="text-slate-500">Kelola soal ujian untuk setiap mata kuliah.</p>
          </div>
          <button 
            onClick={() => handleOpenModal()}
            className="bg-[#aa3bff] text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-opacity-90 transition"
          >
            <Plus size={18} /> Buat Soal
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex gap-4">
            <select 
              className="px-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff] min-w-[250px]"
              value={filterCourse}
              onChange={e => setFilterCourse(e.target.value)}
            >
              <option value="">Semua Mata Kuliah</option>
              {courses.map(c => <option key={c.id} value={c.id}>{c.course_code} - {c.course_name}</option>)}
            </select>
          </div>

          <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              <div className="col-span-full p-8 text-center text-slate-500">Memuat data...</div>
            ) : filteredQuestions.length === 0 ? (
              <div className="col-span-full p-8 text-center text-slate-500">Belum ada soal. Silakan buat baru.</div>
            ) : (
              filteredQuestions.map(q => (
                <div key={q.id} className="border border-slate-200 rounded-xl p-5 hover:shadow-md transition bg-slate-50">
                  <div className="flex justify-between items-start mb-3">
                    <span className="text-xs font-semibold text-white bg-slate-800 px-2 py-1 rounded-md">{q.course_name}</span>
                    <div className="flex gap-2">
                      <button onClick={() => handleOpenModal(q)} className="text-blue-600 hover:text-blue-800"><Edit2 size={16} /></button>
                      <button onClick={() => handleDelete(q.id)} className="text-red-600 hover:text-red-800"><Trash2 size={16} /></button>
                    </div>
                  </div>
                  <div className="mb-4">
                    <p className="text-slate-800 font-medium line-clamp-3 leading-snug">{q.question_text}</p>
                  </div>
                  <div className="flex justify-between items-center text-xs text-slate-500 pt-4 border-t border-slate-200">
                    <span className="capitalize bg-white px-2 py-1 rounded border border-slate-200">{q.question_type}</span>
                    <span className={`px-2 py-1 rounded capitalize font-medium ${
                      q.difficulty === 'mudah' ? 'bg-emerald-100 text-emerald-700' :
                      q.difficulty === 'sedang' ? 'bg-orange-100 text-orange-700' :
                      'bg-red-100 text-red-700'
                    }`}>{q.difficulty}</span>
                    <span className="font-medium text-slate-700">{q.max_score} Poin</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">{editingQuestion ? 'Edit Soal' : 'Tambah Soal'}</h2>
              <button onClick={handleCloseModal} className="text-slate-400 hover:bg-slate-100 p-1 rounded-md">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Mata Kuliah</label>
                <select required className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none bg-white" value={formData.course_id} onChange={e => setFormData({...formData, course_id: e.target.value})}>
                  <option value="" disabled>Pilih MK...</option>
                  {courses.map(c => <option key={c.id} value={c.id}>{c.course_name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Teks Soal</label>
                <textarea required rows={4} className="w-full p-3 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" placeholder="Ketik soal di sini..." value={formData.question_text} onChange={e => setFormData({...formData, question_text: e.target.value})}></textarea>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tipe Soal</label>
                  <select required className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none bg-white" value={formData.question_type} onChange={e => setFormData({...formData, question_type: e.target.value})}>
                    <option value="essay">Essay</option>
                    <option value="pilgan">Pilihan Ganda</option>
                    <option value="uraian">Uraian Singkat</option>
                    <option value="perhitungan">Perhitungan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Tingkat Kesulitan</label>
                  <select required className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none bg-white" value={formData.difficulty} onChange={e => setFormData({...formData, difficulty: e.target.value})}>
                    <option value="mudah">Mudah</option>
                    <option value="sedang">Sedang</option>
                    <option value="sulit">Sulit</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Bobot Nilai</label>
                  <input required type="number" min="1" max="100" className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" value={formData.max_score} onChange={e => setFormData({...formData, max_score: e.target.value === '' ? '' as any : parseInt(e.target.value) || 0})} />
                </div>
              </div>
              {formData.question_type === 'pilgan' ? (
                <div className="space-y-2">
                  <div className="text-sm font-medium text-slate-700 mb-1">Pilih kunci jawaban yang benar:</div>
                  <div className="grid grid-cols-2 gap-4">
                    {['a','b','c','d'].map(opt => (
                      <div key={opt} className="flex gap-2 items-center bg-white p-2 rounded-lg border border-slate-100">
                        <input 
                          type="radio" 
                          name="kunci_jawaban_bank" 
                          checked={formData.kunci_jawaban === opt} 
                          onChange={() => setFormData({...formData, kunci_jawaban: opt})} 
                          className="w-4 h-4 cursor-pointer accent-[#aa3bff]" 
                          title={`Jadikan ${opt.toUpperCase()} sebagai kunci jawaban`}
                        />
                        <span className="font-bold uppercase text-slate-500 w-5">{opt}.</span>
                        <input className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" value={formData.pilihan[opt as keyof typeof formData.pilihan]} onChange={e => setFormData({...formData, pilihan: {...formData.pilihan, [opt]: e.target.value}})} required placeholder={`Pilihan ${opt.toUpperCase()}`} />
                      </div>
                    ))}
                  </div>
                </div>
              ) : formData.question_type === 'uraian' ? (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Kunci Jawaban Singkat</label>
                  <input required className="w-full p-3 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" value={formData.kunci_jawaban} onChange={e => setFormData({...formData, kunci_jawaban: e.target.value})} />
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Panduan Penilaian / Rubrik</label>
                  <textarea required rows={3} className="w-full p-3 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" placeholder="Jawaban yang benar mengandung..." value={formData.rubric_guide} onChange={e => setFormData({...formData, rubric_guide: e.target.value})}></textarea>
                </div>
              )}
            </form>
            <div className="p-4 border-t border-slate-100 flex justify-end gap-2 bg-slate-50">
              <button type="button" onClick={handleCloseModal} className="px-4 py-2 border border-slate-200 bg-white text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition">Batal</button>
              <button type="submit" onClick={handleSubmit} className="px-4 py-2 bg-[#aa3bff] text-white rounded-lg font-medium hover:bg-opacity-90 transition">Simpan Soal</button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
