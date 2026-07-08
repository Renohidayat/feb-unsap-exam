import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, deleteDoc, Timestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Edit2, Trash2, Search, X } from 'lucide-react';
import Swal from 'sweetalert2';
import { PageGuide } from '../components/ui/PageGuide';

interface Course {
  id: string;
  course_code: string;
  course_name: string;
  sks: number;
  semester: number;
  prodi: string;
  lecturer_uid: string;
  lecturer_name: string;
  lecturer_uids?: string[];
  lecturer_names?: string[];
  enrolled_students: string[];
}

export const CourseManagementPage = () => {
  const { profile } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<Course | null>(null);
  
  // Form state
  const [dosens, setDosens] = useState<{uid: string, name: string, jurusan: string}[]>([]);
  const [formData, setFormData] = useState({
    course_code: '', 
    course_name: '', 
    sks: 3, 
    semester: 1, 
    prodi: '', 
    lecturer_uid: '', 
    lecturer_name: '',
    lecturer_uids: [] as string[],
    lecturer_names: [] as string[]
  });

  const fetchCourses = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'courses'));
      const snap = await getDocs(q);
      const data = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Course));
      // Dosen only sees their own courses
      if (profile?.role === 'dosen') {
        setCourses(data.filter(c => 
          c.lecturer_uid === profile.uid || 
          c.lecturer_name === profile.name ||
          (c.lecturer_uids && Array.isArray(c.lecturer_uids) && c.lecturer_uids.includes(profile.uid)) ||
          (c.lecturer_names && Array.isArray(c.lecturer_names) && c.lecturer_names.includes(profile.name))
        ));
      } else {
        setCourses(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDosens = async () => {
    try {
      const q = query(collection(db, 'users'), where('role', 'in', ['dosen', 'super_admin', 'admin_fakultas']));
      const snap = await getDocs(q);
      const data = snap.docs.map(doc => ({ 
        uid: doc.id, 
        name: doc.data().full_name || '', 
        jurusan: doc.data().jurusan || '' 
      }));
      setDosens(data);
    } catch (err) {
      console.error("Failed to fetch dosen", err);
    }
  };

  useEffect(() => {
    fetchCourses();
    if (profile?.role === 'super_admin' || profile?.role === 'admin_fakultas') {
      fetchDosens();
    }
  }, [profile]);

  const handleOpenModal = (course?: Course) => {
    if (course) {
      setEditingCourse(course);
      setFormData({
        course_code: course.course_code,
        course_name: course.course_name,
        sks: course.sks,
        semester: course.semester,
        prodi: course.prodi,
        lecturer_uid: course.lecturer_uid || '',
        lecturer_name: course.lecturer_name || '',
        lecturer_uids: course.lecturer_uids || (course.lecturer_uid ? [course.lecturer_uid] : []),
        lecturer_names: course.lecturer_names || (course.lecturer_name ? [course.lecturer_name] : [])
      });
    } else {
      setEditingCourse(null);
      setFormData({
        course_code: '', course_name: '', sks: 3, semester: 1, prodi: '', 
        lecturer_uid: profile?.role === 'dosen' ? profile.uid : '',
        lecturer_name: profile?.role === 'dosen' ? profile.name : '',
        lecturer_uids: profile?.role === 'dosen' && profile.uid ? [profile.uid] : [],
        lecturer_names: profile?.role === 'dosen' && profile.name ? [profile.name] : []
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingCourse(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCourse) {
        await updateDoc(doc(db, 'courses', editingCourse.id), {
          ...formData,
          updated_at: Timestamp.now()
        });
      } else {
        await addDoc(collection(db, 'courses'), {
          ...formData,
          enrolled_students: [],
          created_at: Timestamp.now(),
          updated_at: Timestamp.now()
        });
      }
      handleCloseModal();
      fetchCourses();
      Swal.fire('Berhasil', 'Data mata kuliah berhasil disimpan', 'success');
    } catch (err) {
      console.error(err);
      Swal.fire('Gagal', 'Gagal menyimpan data mata kuliah', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    const result = await Swal.fire({
      title: 'Hapus Mata Kuliah?',
      text: 'Mata kuliah yang dihapus tidak dapat dikembalikan.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#ef4444',
      cancelButtonColor: '#94a3b8',
      confirmButtonText: 'Ya, Hapus',
      cancelButtonText: 'Batal'
    });

    if (result.isConfirmed) {
      try {
        await deleteDoc(doc(db, 'courses', id));
        fetchCourses();
        Swal.fire('Terhapus!', 'Data berhasil dihapus.', 'success');
      } catch (err) {
        console.error(err);
        Swal.fire('Gagal', 'Gagal menghapus data', 'error');
      }
    }
  };

  const filteredCourses = courses.filter(c => 
    c.course_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    c.course_code.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <PageGuide text="Halaman ini digunakan untuk mengelola daftar mata kuliah beserta dosen pengampunya. Dosen pengampu yang ditugaskan akan memiliki akses untuk membuat soal ujian pada mata kuliah tersebut. Pastikan dosen yang bertugas sudah terdaftar." />
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Manajemen Mata Kuliah</h1>
            <p className="text-slate-500">Kelola data mata kuliah dan dosen pengampu.</p>
          </div>
          <button 
            onClick={() => handleOpenModal()}
            className="bg-[#aa3bff] text-white px-4 py-2 rounded-lg font-medium flex items-center gap-2 hover:bg-opacity-90 transition"
          >
            <Plus size={18} /> Tambah MK
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="Cari mata kuliah atau kode..."
                className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#aa3bff] outline-none"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-600 text-sm border-b border-slate-200">
                  <th className="p-4 font-medium">Kode</th>
                  <th className="p-4 font-medium">Mata Kuliah</th>
                  <th className="p-4 font-medium">SKS/Smt</th>
                  <th className="p-4 font-medium">Prodi</th>
                  <th className="p-4 font-medium">Dosen Pengampu</th>
                  <th className="p-4 font-medium text-center">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={6} className="p-8 text-center text-slate-500">Memuat data...</td></tr>
                ) : filteredCourses.length === 0 ? (
                  <tr><td colSpan={6} className="p-8 text-center text-slate-500">Tidak ada data mata kuliah.</td></tr>
                ) : (
                  filteredCourses.map(course => (
                    <tr key={course.id} className="border-b border-slate-100 hover:bg-slate-50">
                      <td className="p-4 font-medium text-slate-800">{course.course_code}</td>
                      <td className="p-4 text-slate-700">{course.course_name}</td>
                      <td className="p-4 text-slate-600">{course.sks} SKS / Smt {course.semester}</td>
                      <td className="p-4 text-slate-600">{course.prodi}</td>
                       <td className="p-4 text-slate-600">
                        {course.lecturer_names && course.lecturer_names.length > 0 
                          ? course.lecturer_names.join(', ') 
                          : (course.lecturer_name || 'Belum ditugaskan')}
                      </td>
                      <td className="p-4 flex items-center justify-center gap-2">
                        <button onClick={() => handleOpenModal(course)} className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition" title="Edit">
                          <Edit2 size={16} />
                        </button>
                        <button onClick={() => handleDelete(course.id)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition" title="Hapus">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Modal Form */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">{editingCourse ? 'Edit Mata Kuliah' : 'Tambah Mata Kuliah'}</h2>
              <button onClick={handleCloseModal} className="text-slate-400 hover:bg-slate-100 p-1 rounded-md">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Kode MK</label>
                  <input required type="text" className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" value={formData.course_code} onChange={e => setFormData({...formData, course_code: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Nama Mata Kuliah</label>
                  <input required type="text" className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" value={formData.course_name} onChange={e => setFormData({...formData, course_name: e.target.value})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">SKS</label>
                  <input required type="number" min="1" className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" value={formData.sks} onChange={e => setFormData({...formData, sks: parseInt(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Semester</label>
                  <input required type="number" min="1" className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none" value={formData.semester} onChange={e => setFormData({...formData, semester: parseInt(e.target.value)})} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Program Studi</label>
                  <select 
                    required 
                    className="w-full p-2 border border-slate-200 rounded-lg focus:border-[#aa3bff] outline-none bg-white"
                    value={formData.prodi}
                    onChange={e => setFormData({...formData, prodi: e.target.value})}
                  >
                    <option value="">-- Pilih Prodi --</option>
                    <option value="Akuntansi">Akuntansi</option>
                    <option value="Manajemen">Manajemen</option>
                    <option value="Magister Manajemen">Magister Manajemen (S2)</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Dosen Pengampu (Bisa pilih lebih dari satu)</label>
                  {profile?.role === 'dosen' ? (
                    <input required type="text" className="w-full p-2 border border-slate-200 rounded-lg bg-slate-50 focus:outline-none" value={formData.lecturer_name} readOnly />
                  ) : (
                    <div className="border border-slate-200 rounded-lg p-3 max-h-40 overflow-y-auto space-y-2">
                      {dosens.length === 0 ? (
                        <p className="text-sm text-slate-500">Tidak ada dosen ditemukan.</p>
                      ) : (
                        dosens.map(d => {
                          const isChecked = (formData.lecturer_uids || []).includes(d.uid);
                          return (
                            <label key={d.uid} className="flex items-center gap-2 hover:bg-slate-50 p-1 rounded cursor-pointer text-sm">
                              <input 
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  let newUids = [...(formData.lecturer_uids || [])];
                                  let newNames = [...(formData.lecturer_names || [])];
                                  if (isChecked) {
                                    newUids = newUids.filter(uid => uid !== d.uid);
                                    newNames = newNames.filter(name => name !== d.name);
                                  } else {
                                    newUids.push(d.uid);
                                    newNames.push(d.name);
                                  }
                                  setFormData({
                                    ...formData,
                                    lecturer_uids: newUids,
                                    lecturer_names: newNames,
                                    // Set legacy fields to the first selected lecturer for backward compatibility
                                    lecturer_uid: newUids[0] || '',
                                    lecturer_name: newNames[0] || '',
                                    // Auto-populate prodi if a lecturer is selected
                                    prodi: !formData.prodi && newUids.length === 1 && d.jurusan ? d.jurusan : formData.prodi
                                  });
                                }}
                                className="rounded text-[#aa3bff] focus:ring-[#aa3bff]"
                              />
                              <span className="text-slate-700 font-medium">{d.name}</span>
                              <span className="text-xs text-slate-400">({d.jurusan || 'Tanpa Jurusan'})</span>
                            </label>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>
              </div>
              <div className="pt-4 flex justify-end gap-2">
                <button type="button" onClick={handleCloseModal} className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg font-medium hover:bg-slate-50 transition">Batal</button>
                <button type="submit" className="px-4 py-2 bg-[#aa3bff] text-white rounded-lg font-medium hover:bg-opacity-90 transition">Simpan</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};
