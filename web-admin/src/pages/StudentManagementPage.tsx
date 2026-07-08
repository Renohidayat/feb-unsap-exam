import { useEffect, useState, useRef } from 'react';
import {
  collection, query, where, getDocs, doc,
  Timestamp, updateDoc, setDoc, writeBatch
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { Search, Upload, Download, UserPlus, Edit2, ToggleLeft, ToggleRight, X } from 'lucide-react';
import { PageGuide } from '../components/ui/PageGuide';

interface Student {
  uid: string;
  nim_nip: string;
  full_name: string;
  class_name: string;
  prodi: string;
  semester: number;
  tanggal_lahir: string;  // Format: DD/MM/YYYY
  is_active: boolean;
  flagged: boolean;
  total_violations_alltime: number;
}

const emptyForm = (): Omit<Student, 'uid' | 'flagged' | 'total_violations_alltime' | 'is_active'> => ({
  nim_nip: '',
  full_name: '',
  class_name: '',
  prodi: '',
  semester: 1,
  tanggal_lahir: '',
});

export const StudentManagementPage = () => {
  const { profile } = useAuth();
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterProdi, setFilterProdi] = useState('');
  const [importing, setImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modal state — null = tutup, 'add' = tambah baru, Student = edit existing
  const [modal, setModal] = useState<null | 'add' | Student>(null);
  const [form, setForm] = useState(emptyForm());
  const [saving, setSaving] = useState(false);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'student'));
      const snap = await getDocs(q);
      setStudents(snap.docs.map(d => ({ uid: d.id, ...d.data() } as Student)));
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStudents(); }, []);

  const openAdd = () => { setForm(emptyForm()); setModal('add'); };
  const openEdit = (s: Student) => {
    setForm({
      nim_nip: s.nim_nip || '',
      full_name: s.full_name || '',
      class_name: s.class_name || '',
      prodi: s.prodi || '',
      semester: s.semester || 1,
      tanggal_lahir: s.tanggal_lahir || '',
    });
    setModal(s);
  };
  const closeModal = () => { setModal(null); setSaving(false); };

  const handleSave = async () => {
    if (!form.nim_nip.trim()) return alert('NIM wajib diisi');
    if (!form.full_name.trim()) return alert('Nama wajib diisi');
    if (!form.tanggal_lahir.trim()) return alert('Tanggal lahir wajib diisi (format: DD/MM/YYYY)');
    setSaving(true);
    try {
      const payload = {
        role: 'student',
        nim_nip: form.nim_nip.trim(),
        full_name: form.full_name.trim(),
        name: form.full_name.trim(),        // Android fallback
        class_name: form.class_name.trim(),
        kelas: form.class_name.trim(),      // Android fallback
        prodi: form.prodi.trim(),
        jurusan: form.prodi.trim(),         // Force update legacy field
        semester: form.semester,
        tanggal_lahir: form.tanggal_lahir.trim(),
        is_active: true,
        flagged: false,
        total_violations_alltime: 0,
      };

      if (modal === 'add') {
        // Gunakan NIM sebagai doc ID agar mudah dicari Android
        const docRef = doc(db, 'users', form.nim_nip.trim());
        await setDoc(docRef, { ...payload, created_at: Timestamp.now() }, { merge: true });
        alert(`✅ Mahasiswa ${form.full_name} berhasil ditambahkan.`);
      } else {
        const s = modal as Student;
        await updateDoc(doc(db, 'users', s.uid), payload);
        alert(`✅ Data mahasiswa ${form.full_name} berhasil diperbarui.`);
      }
      closeModal();
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan data mahasiswa.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (s: Student) => {
    try {
      await updateDoc(doc(db, 'users', s.uid), { is_active: !s.is_active });
      setStudents(prev => prev.map(x => x.uid === s.uid ? { ...x, is_active: !x.is_active } : x));
    } catch {
      alert('Gagal mengubah status');
    }
  };

  // Import CSV — format: nim,nama,kelas,prodi,semester,tanggal_lahir
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const text = await file.text();
      const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
      const startIndex = lines[0].toLowerCase().startsWith('nim') ? 1 : 0;
      const batch = writeBatch(db);
      let count = 0;
      for (let i = startIndex; i < lines.length; i++) {
        const [nim, name, className, prodi, semester, tglLahir] = lines[i].split(',').map(v => v.trim());
        if (!nim || !name) continue;
        const ref = doc(db, 'users', nim);
        batch.set(ref, {
          uid: nim,
          role: 'student',
          nim_nip: nim,
          full_name: name,
          name,
          class_name: className || '',
          kelas: className || '',
          prodi: prodi || '',
          jurusan: prodi || '',
          semester: parseInt(semester) || 1,
          tanggal_lahir: tglLahir || '',
          is_active: true,
          flagged: false,
          total_violations_alltime: 0,
          created_at: Timestamp.now(),
        }, { merge: true });
        count++;
      }
      if (count > 0) {
        await batch.commit();
        alert(`✅ Berhasil mengimpor ${count} mahasiswa.`);
        fetchStudents();
      } else {
        alert('Tidak ada data valid. Pastikan format CSV: nim,nama,kelas,prodi,semester,tanggal_lahir');
      }
    } catch (err) {
      console.error(err);
      alert('Gagal memproses file CSV');
    } finally {
      setImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const downloadTemplate = () => {
    const csv = 'nim,nama,kelas,prodi,semester,tanggal_lahir\n2021001234,Budi Santoso,AKB-6A,Akuntansi,6,01/01/2003\n2021001235,Ani Rahayu,AKB-6B,Akuntansi,6,15/03/2003';
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'template_mahasiswa.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const filteredStudents = students.filter(s => {
    const matchSearch = s.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.nim_nip?.includes(searchTerm) ||
      s.class_name?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchProdi = filterProdi ? s.prodi === filterProdi : true;
    return matchSearch && matchProdi;
  });
  const uniqueProdis = Array.from(new Set(students.map(s => s.prodi).filter(Boolean)));

  if (profile && profile.role !== 'super_admin' && profile.role !== 'admin') {
    return <AdminLayout><div className="p-8 text-center text-red-500 font-bold">Akses Ditolak.</div></AdminLayout>;
  }

  return (
    <AdminLayout>
      <div className="p-6 space-y-4">
        <PageGuide text="Halaman ini digunakan untuk mengelola data peserta ujian (mahasiswa). Anda dapat menambah secara manual atau import massal via file CSV. Jika mahasiswa mengganti HP dan gagal login, cari namanya di sini lalu edit dan klik 'Reset Device ID'." />
        {/* Header */}
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Manajemen Mahasiswa</h1>
            <p className="text-slate-500 text-sm">{students.length} mahasiswa terdaftar</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <input type="file" accept=".csv" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
            <button onClick={downloadTemplate} className="px-4 py-2 rounded-lg border border-slate-300 text-slate-600 text-sm font-medium flex items-center gap-2 hover:bg-slate-50 transition">
              <Download size={16} /> Template CSV
            </button>
            <button onClick={() => fileInputRef.current?.click()} disabled={importing}
              className="px-4 py-2 rounded-lg bg-slate-800 text-white text-sm font-medium flex items-center gap-2 hover:bg-slate-700 transition disabled:opacity-50">
              <Upload size={16} /> {importing ? 'Mengimpor...' : 'Import CSV'}
            </button>
            <button onClick={openAdd}
              className="px-4 py-2 rounded-lg bg-[#aa3bff] text-white text-sm font-bold flex items-center gap-2 hover:bg-[#9024e6] transition">
              <UserPlus size={16} /> Tambah Mahasiswa
            </button>
          </div>
        </div>

        {/* Info format CSV */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
          <strong>Format CSV:</strong> nim, nama, kelas, prodi, semester, tanggal_lahir (DD/MM/YYYY)
          &nbsp;—&nbsp; NIM digunakan sebagai <strong>username login</strong> dan tanggal_lahir sebagai <strong>password</strong> di Android APK.
        </div>

        {/* Filter & Search */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input type="text" placeholder="Cari NIM, Nama, atau Kelas..."
                className="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff] text-sm"
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>
            <select className="px-3 py-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff] text-sm"
              value={filterProdi} onChange={e => setFilterProdi(e.target.value)}>
              <option value="">Semua Prodi</option>
              {uniqueProdis.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left min-w-[750px]">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr className="text-xs uppercase tracking-wide text-slate-500 font-semibold">
                  <th className="p-4">NIM</th>
                  <th className="p-4">Nama Lengkap</th>
                  <th className="p-4">Kelas / Prodi</th>
                  <th className="p-4">Tgl Lahir (Password)</th>
                  <th className="p-4 text-center">Pelanggaran</th>
                  <th className="p-4 text-center">Status</th>
                  <th className="p-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={7} className="p-10 text-center text-slate-400 animate-pulse">Memuat data...</td></tr>
                ) : filteredStudents.length === 0 ? (
                  <tr><td colSpan={7} className="p-10 text-center text-slate-400">Belum ada mahasiswa. Tambah manual atau import CSV.</td></tr>
                ) : (
                  filteredStudents.map(s => (
                    <tr key={s.uid} className={`hover:bg-slate-50 transition ${!s.is_active ? 'opacity-60' : ''}`}>
                      <td className="p-4 font-mono font-bold text-sm text-slate-800">{s.nim_nip || '—'}</td>
                      <td className="p-4">
                        <div className="font-medium text-slate-800">{s.full_name || '—'}</div>
                        {s.flagged && <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded font-medium">⚑ Flagged</span>}
                      </td>
                      <td className="p-4 text-sm text-slate-600">
                        <div>{s.class_name || '—'}</div>
                        <div className="text-xs text-slate-400">{s.prodi} · Sem {s.semester}</div>
                      </td>
                      <td className="p-4 font-mono text-sm text-slate-600">{s.tanggal_lahir || '—'}</td>
                      <td className="p-4 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s.total_violations_alltime > 0 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>
                          {s.total_violations_alltime || 0}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <button onClick={() => handleToggleStatus(s)} title={s.is_active ? 'Nonaktifkan' : 'Aktifkan'}>
                          {s.is_active
                            ? <ToggleRight size={22} className="text-emerald-500" />
                            : <ToggleLeft size={22} className="text-slate-400" />}
                        </button>
                      </td>
                      <td className="p-4 text-center">
                        <button onClick={() => openEdit(s)}
                          className="px-3 py-1 border border-[#aa3bff] text-[#aa3bff] text-xs rounded-md hover:bg-[#aa3bff] hover:text-white transition inline-flex items-center gap-1">
                          <Edit2 size={12} /> Edit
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

      {/* ── Modal Tambah / Edit ── */}
      {modal !== null && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            {/* Header Modal */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">
                {modal === 'add' ? '➕ Tambah Mahasiswa' : '✏️ Edit Mahasiswa'}
              </h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 transition">
                <X size={20} />
              </button>
            </div>

            {/* Body Modal */}
            <div className="px-6 py-5 space-y-4">
              <Field label="NIM *" hint="Digunakan sebagai username login Android">
                <input
                  type="text"
                  placeholder="contoh: 2021001234"
                  value={form.nim_nip}
                  onChange={e => setForm({ ...form, nim_nip: e.target.value })}
                  disabled={modal !== 'add'}
                  className="input-field disabled:bg-slate-50 disabled:text-slate-500"
                />
              </Field>

              <Field label="Nama Lengkap *">
                <input
                  type="text"
                  placeholder="contoh: Budi Santoso"
                  value={form.full_name}
                  onChange={e => setForm({ ...form, full_name: e.target.value })}
                  className="input-field"
                />
              </Field>

              <Field label="Tanggal Lahir * (Password Login)" hint="Format: DD/MM/YYYY — dipakai sebagai password di Android">
                <input
                  type="text"
                  placeholder="contoh: 01/01/2003"
                  value={form.tanggal_lahir}
                  onChange={e => setForm({ ...form, tanggal_lahir: e.target.value })}
                  className="input-field font-mono"
                />
              </Field>

              <div className="grid grid-cols-2 gap-4">
                <Field label="Kelas">
                  <select
                    value={form.class_name}
                    onChange={e => setForm({ ...form, class_name: e.target.value })}
                    className="input-field bg-white"
                  >
                    <option value="">-- Pilih Kelas --</option>
                    <optgroup label="Reguler">
                      {['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].map(k => <option key={k} value={k}>Kelas {k}</option>)}
                    </optgroup>
                    <optgroup label="Konsentrasi">
                      {['PMS 1', 'PMS 2', 'MSDM 1', 'MSDM 2', 'KEU 1', 'KEU 2', 'OPR 1', 'OPR 2'].map(k => <option key={k} value={k}>{k}</option>)}
                    </optgroup>
                    <optgroup label="Pascasarjana (S2)">
                      {[14, 15, 16, 17, 18, 19, 20].map(k => <option key={`s2-${k}`} value={`Manajemen Angkatan ${k}`}>Manajemen Angkatan {k}</option>)}
                    </optgroup>
                  </select>
                </Field>
                <Field label="Semester">
                  <input
                    type="number"
                    min={1} max={14}
                    value={form.semester}
                    onChange={e => setForm({ ...form, semester: parseInt(e.target.value) || 1 })}
                    className="input-field"
                  />
                </Field>
              </div>

              <Field label="Program Studi">
                <select
                  value={form.prodi}
                  onChange={e => setForm({ ...form, prodi: e.target.value })}
                  className="input-field bg-white"
                >
                  <option value="">-- Pilih Program Studi --</option>
                  <option value="Akuntansi">Akuntansi</option>
                  <option value="Manajemen">Manajemen</option>
                  <option value="Magister Manajemen">Magister Manajemen (S2)</option>
                </select>
              </Field>
            </div>

            {/* Footer Modal */}
            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition">
                Batal
              </button>
              <button onClick={handleSave} disabled={saving}
                className="px-5 py-2 text-sm font-bold bg-[#aa3bff] text-white rounded-lg hover:bg-[#9024e6] transition disabled:opacity-50 flex items-center gap-2">
                {saving ? (
                  <span className="inline-block w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : null}
                {saving ? 'Menyimpan...' : modal === 'add' ? 'Tambah' : 'Simpan Perubahan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

// ── Helper components ──────────────────────────────────────────
const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
    {children}
    {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
  </div>
);
