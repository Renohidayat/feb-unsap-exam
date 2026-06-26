import { useEffect, useState } from 'react';
import {
  collection, query, getDocs, doc, setDoc,
  getDoc, updateDoc, Timestamp, where
} from 'firebase/firestore';
import { db, firebaseConfig } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import {
  Settings as SettingsIcon, Shield, Users, Save, Plus,
  CheckCircle, XCircle, Edit2, X, Loader2, KeyRound
} from 'lucide-react';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

// Use secondary app to create auth users without logging out admin
const secondaryApp = getApps().length > 1 ? getApp("SecondaryApp") : initializeApp(firebaseConfig, "SecondaryApp");
const secondaryAuth = getAuth(secondaryApp);

// ─── Types ──────────────────────────────────────────────────────
interface GlobalSettings {
  default_geofence_radius: number;
  lockout_duration_minutes: number;
  auto_kick_threshold: number;
  allow_late_submission: boolean;
  institution_name: string;
  exam_footer_text: string;
  exam_location_lat?: string;
  exam_location_lng?: string;
}

interface Room {
  id: string;
  room_name: string;
  capacity: number;
  building: string;
  floor: string;
}

interface AdminUser {
  id: string;
  full_name: string;
  name: string;
  email: string;
  nim_nip?: string;
  role: string;
  is_active: boolean;
}

const DEFAULT_SETTINGS: GlobalSettings = {
  default_geofence_radius: 500,
  lockout_duration_minutes: 15,
  auto_kick_threshold: 3,
  allow_late_submission: false,
  institution_name: 'FEB UNSAP',
  exam_footer_text: 'Kerjakan dengan jujur dan mandiri.',
};

const emptyAdminForm = () => ({
  full_name: '',
  email: '',
  nim_nip: '',
  password: '',
  role: 'dosen' as string,
});

// ─── Component ──────────────────────────────────────────────────
export const SettingsPage = () => {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<'global' | 'admins' | 'rooms'>('global');

  // ── Global Settings state ──
  const [settings, setSettings] = useState<GlobalSettings>(DEFAULT_SETTINGS);
  const [savingConfig, setSavingConfig] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  // ── Admin list state ──
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);

  const [modal, setModal] = useState<null | 'add' | AdminUser>(null);
  const [adminForm, setAdminForm] = useState(emptyAdminForm());
  const [savingAdmin, setSavingAdmin] = useState(false);

  // ── Room state ──
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [roomModal, setRoomModal] = useState<null | 'add' | Room>(null);
  const [roomForm, setRoomForm] = useState({ room_name: '', capacity: 30, building: '', floor: '' });
  const [savingRoom, setSavingRoom] = useState(false);

  // ── Load global settings on mount ──
  useEffect(() => {
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, 'global_settings', 'default'));
        if (snap.exists()) setSettings({ ...DEFAULT_SETTINGS, ...snap.data() });
      } catch (err) {
        console.error('Gagal load settings:', err);
      }
    };
    load();
  }, []);

  // ── Load admin list when tab active ──
  const fetchAdmins = async () => {
    setLoadingAdmins(true);
    try {
      const q = query(
        collection(db, 'users'),
        where('role', 'in', ['admin', 'admin_fakultas', 'staff_pelayanan', 'super_admin', 'dosen'])
      );
      const snap = await getDocs(q);
      setAdmins(snap.docs.map(d => ({ id: d.id, ...d.data() } as AdminUser)));
    } catch (err) {
      console.error('Gagal load admins:', err);
    } finally {
      setLoadingAdmins(false);
    }
  };

  const fetchRooms = async () => {
    setLoadingRooms(true);
    try {
      const q = query(collection(db, 'rooms'));
      const snap = await getDocs(q);
      setRooms(snap.docs.map(d => ({ id: d.id, ...d.data() } as Room)));
    } catch (err) {
      console.error('Gagal load rooms:', err);
    } finally {
      setLoadingRooms(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'admins') fetchAdmins();
    if (activeTab === 'rooms') fetchRooms();
  }, [activeTab]);

  // ── Save global settings ──
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    setSavedOk(false);
    try {
      await setDoc(doc(db, 'global_settings', 'default'), {
        ...settings,
        id: 'default',
        updated_at: Timestamp.now(),
        updated_by: profile?.uid ?? '',
      });
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 3000);
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan konfigurasi. Periksa koneksi atau izin Firestore.');
    } finally {
      setSavingConfig(false);
    }
  };

  // ── Open add / edit modal ──
  const openAdd = () => { setAdminForm(emptyAdminForm()); setModal('add'); };
  const openEdit = (u: AdminUser) => {
    setAdminForm({
      full_name: u.full_name || u.name || '',
      email: u.email || '',
      nim_nip: u.nim_nip || '',
      password: '',
      role: u.role,
    });
    setModal(u);
  };
  const closeModal = () => { setModal(null); setSavingAdmin(false); };

  // ── Save admin (add or edit) ──
  const handleSaveAdmin = async () => {
    if (!adminForm.full_name.trim()) return alert('Nama lengkap wajib diisi.');
    if (!adminForm.email.trim()) return alert('Email wajib diisi.');
    setSavingAdmin(true);
    try {
      const payload = {
        full_name: adminForm.full_name.trim(),
        name: adminForm.full_name.trim(),       // dipakai AdminLayout untuk inisial
        email: adminForm.email.trim(),
        nim_nip: adminForm.nim_nip.trim(),
        role: adminForm.role,
        is_active: true,
        updated_at: Timestamp.now(),
      };

      if (modal === 'add') {
        if (!adminForm.password.trim()) {
          setSavingAdmin(false);
          return alert('Kata sandi wajib diisi untuk pengguna baru.');
        }
        if (adminForm.password.trim().length < 6) {
          setSavingAdmin(false);
          return alert('Kata sandi minimal harus terdiri dari 6 karakter.');
        }

        // 1. Create user in Firebase Auth using secondary Auth reference
        const { user } = await createUserWithEmailAndPassword(
          secondaryAuth,
          adminForm.email.trim(),
          adminForm.password.trim()
        );

        // 2. Sign out from secondary Auth immediately
        await signOut(secondaryAuth);

        // 3. Write user document to Firestore using the Auth UID
        const ref = doc(db, 'users', user.uid);
        await setDoc(ref, { ...payload, uid: user.uid, created_at: Timestamp.now() });
      } else {
        const u = modal as AdminUser;
        await updateDoc(doc(db, 'users', u.id), payload);
      }
      closeModal();
      fetchAdmins();
    } catch (err: any) {
      console.error(err);
      alert(`Gagal menyimpan data pengguna: ${err.message || err}`);
    } finally {
      setSavingAdmin(false);
    }
  };

  const handleToggleActive = async (u: AdminUser) => {
    if (u.role === 'super_admin') {
      return alert('Super Admin tidak dapat dinonaktifkan dari sini.');
    }
    const action = u.is_active ? 'menonaktifkan' : 'mengaktifkan';
    if (!window.confirm(`Yakin ingin ${action} akun ${u.full_name || u.name}?`)) return;
    try {
      await updateDoc(doc(db, 'users', u.id), { is_active: !u.is_active });
      setAdmins(prev => prev.map(x => x.id === u.id ? { ...x, is_active: !x.is_active } : x));
    } catch (err) {
      console.error(err);
      alert('Gagal mengubah status pengguna.');
    }
  };

  const handleSaveRoom = async () => {
    if (!roomForm.room_name.trim()) return alert('Nama ruangan wajib diisi.');
    setSavingRoom(true);
    try {
      const payload = {
        room_name: roomForm.room_name,
        capacity: Number(roomForm.capacity),
        building: roomForm.building,
        floor: roomForm.floor,
        updated_at: Timestamp.now(),
      };
      if (roomModal === 'add') {
        const ref = doc(collection(db, 'rooms'));
        await setDoc(ref, { ...payload, created_at: Timestamp.now() });
      } else {
        const r = roomModal as Room;
        await updateDoc(doc(db, 'rooms', r.id), payload);
      }
      setRoomModal(null);
      fetchRooms();
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan ruangan');
    } finally {
      setSavingRoom(false);
    }
  };

  // ── Access guard ──
  if (profile?.role !== 'super_admin') {
    return (
      <AdminLayout>
        <div className="flex h-full items-center justify-center">
          <div className="text-center space-y-3">
            <Shield className="w-16 h-16 text-red-400 mx-auto" />
            <h2 className="text-2xl font-bold text-slate-800">Akses Ditolak</h2>
            <p className="text-slate-500">Halaman ini hanya untuk Super Admin.</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Pengaturan Sistem</h1>
          <p className="text-slate-500 text-sm">Konfigurasi global ujian dan manajemen akun admin/dosen.</p>
        </div>

        {/* ── Tabs ── */}
        <div className="flex border-b border-slate-200 gap-1">
          {[
            { key: 'global', label: 'Konfigurasi Ujian', icon: SettingsIcon },
            { key: 'admins', label: 'Admin & Dosen',     icon: Users },
            { key: 'rooms', label: 'Ruangan',     icon: Edit2 },
          ].map(({ key, label, icon: Icon }) => (
            <button key={key}
              onClick={() => setActiveTab(key as any)}
              className={`px-5 py-3 text-sm font-medium flex items-center gap-2 border-b-2 transition ${
                activeTab === key
                  ? 'border-[#aa3bff] text-[#aa3bff]'
                  : 'border-transparent text-slate-500 hover:text-slate-700'
              }`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>

        {/* ══════════ TAB: KONFIGURASI UJIAN ══════════ */}
        {activeTab === 'global' && (
          <form onSubmit={handleSaveConfig} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-6">
            <h3 className="font-bold text-slate-800">Parameter Default Ujian</h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <SField label="Nama Institusi" hint="Ditampilkan di header laporan dan APK.">
                <input className="input-field" value={settings.institution_name}
                  onChange={e => setSettings({ ...settings, institution_name: e.target.value })} />
              </SField>

              <SField label="Default Radius Geofence (Meter)" hint="Jarak maksimal mahasiswa dari titik pusat kampus.">
                <input type="number" min={50} step={50} className="input-field" value={settings.default_geofence_radius}
                  onChange={e => setSettings({ ...settings, default_geofence_radius: +e.target.value })} />
              </SField>

              <SField label="Latitude Pusat Kampus" hint="Garis lintang (contoh: -6.8378). Kosongkan jika tidak ada.">
                <input type="text" className="input-field" value={settings.exam_location_lat || ''} placeholder="-6.8378"
                  onChange={e => setSettings({ ...settings, exam_location_lat: e.target.value })} />
              </SField>

              <SField label="Longitude Pusat Kampus" hint="Garis bujur (contoh: 107.9255). Kosongkan jika tidak ada.">
                <input type="text" className="input-field" value={settings.exam_location_lng || ''} placeholder="107.9255"
                  onChange={e => setSettings({ ...settings, exam_location_lng: e.target.value })} />
              </SField>

              <SField label="Ambang Batas Pelanggaran (Auto-Kick)" hint="Jumlah peringatan sebelum mahasiswa di-kick otomatis.">
                <input type="number" min={1} max={10} className="input-field" value={settings.auto_kick_threshold}
                  onChange={e => setSettings({ ...settings, auto_kick_threshold: +e.target.value })} />
              </SField>

              <SField label="Durasi Lockout Setelah Kick (Menit)" hint="Berapa lama mahasiswa tidak bisa masuk setelah di-kick.">
                <input type="number" min={0} className="input-field" value={settings.lockout_duration_minutes}
                  onChange={e => setSettings({ ...settings, lockout_duration_minutes: +e.target.value })} />
              </SField>

              <SField label="Izinkan Keterlambatan Submission">
                <select className="input-field" value={settings.allow_late_submission ? 'true' : 'false'}
                  onChange={e => setSettings({ ...settings, allow_late_submission: e.target.value === 'true' })}>
                  <option value="false">Tidak — tolak otomatis setelah waktu habis</option>
                  <option value="true">Ya — terima tapi tandai sebagai terlambat</option>
                </select>
              </SField>

              <SField label="Footer Teks Lembar Ujian" hint="Tampil di bagian bawah setiap halaman soal.">
                <input className="input-field" value={settings.exam_footer_text}
                  onChange={e => setSettings({ ...settings, exam_footer_text: e.target.value })} />
              </SField>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              {savedOk && (
                <span className="text-emerald-600 text-sm font-medium flex items-center gap-1">
                  <CheckCircle size={16} /> Konfigurasi berhasil disimpan
                </span>
              )}
              <div className="ml-auto">
                <button type="submit" disabled={savingConfig}
                  className="px-6 py-2 bg-[#aa3bff] text-white rounded-lg font-bold flex items-center gap-2 hover:bg-[#9024e6] transition disabled:opacity-50">
                  {savingConfig ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  {savingConfig ? 'Menyimpan...' : 'Simpan Konfigurasi'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* ══════════ TAB: ADMIN & DOSEN ══════════ */}
        {activeTab === 'admins' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800">Daftar Admin & Dosen</h3>
                <p className="text-xs text-slate-400">{admins.length} pengguna terdaftar</p>
              </div>
              <button onClick={openAdd}
                className="px-4 py-2 bg-[#aa3bff] text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-[#9024e6] transition">
                <Plus size={15} /> Tambah Pengguna
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[650px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="p-4 font-semibold">Nama</th>
                    <th className="p-4 font-semibold">Email / NUPTK / NIP</th>
                    <th className="p-4 font-semibold">Role</th>
                    <th className="p-4 font-semibold text-center">Status</th>
                    <th className="p-4 font-semibold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingAdmins ? (
                    <tr><td colSpan={5} className="p-10 text-center text-slate-400 animate-pulse">Memuat data...</td></tr>
                  ) : admins.length === 0 ? (
                    <tr><td colSpan={5} className="p-10 text-center text-slate-400">
                      Belum ada pengguna. Klik "Tambah Pengguna" untuk menambahkan.
                    </td></tr>
                  ) : admins.map(u => (
                    <tr key={u.id} className={`hover:bg-slate-50 transition ${!u.is_active ? 'opacity-50' : ''}`}>
                      <td className="p-4">
                        <div className="font-semibold text-slate-800">{u.full_name || u.name || '—'}</div>
                      </td>
                      <td className="p-4 text-sm text-slate-600">
                        <div>{u.email || '—'}</div>
                        {u.nim_nip && <div className="text-xs text-slate-400">{u.role === 'dosen' ? 'NUPTK' : 'NIP'}: {u.nim_nip}</div>}
                      </td>
                      <td className="p-4">
                        <RoleBadge role={u.role} />
                      </td>
                      <td className="p-4 text-center">
                        {u.is_active
                          ? <span className="inline-flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full font-medium"><CheckCircle size={12} /> Aktif</span>
                          : <span className="inline-flex items-center gap-1 text-xs text-red-500 bg-red-50 px-2 py-0.5 rounded-full font-medium"><XCircle size={12} /> Nonaktif</span>
                        }
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => openEdit(u)}
                            className="p-1.5 text-slate-500 hover:text-[#aa3bff] hover:bg-[#aa3bff]/10 rounded transition" title="Edit">
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => handleToggleActive(u)}
                            disabled={u.role === 'super_admin'}
                            className={`text-xs font-medium px-2 py-1 rounded transition disabled:opacity-30 disabled:cursor-not-allowed ${
                              u.is_active ? 'text-red-600 hover:bg-red-50' : 'text-emerald-600 hover:bg-emerald-50'
                            }`}
                          >
                            {u.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ══════════ TAB: RUANGAN ══════════ */}
        {activeTab === 'rooms' && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-800">Daftar Ruangan</h3>
                <p className="text-xs text-slate-400">{rooms.length} ruangan terdaftar</p>
              </div>
              <button onClick={() => { setRoomForm({ room_name: '', capacity: 30, building: '', floor: '' }); setRoomModal('add'); }}
                className="px-4 py-2 bg-[#aa3bff] text-white rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-[#9024e6] transition">
                <Plus size={15} /> Tambah Ruangan
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left min-w-[650px]">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="p-4 font-semibold">Nama Ruangan</th>
                    <th className="p-4 font-semibold">Gedung</th>
                    <th className="p-4 font-semibold">Lantai</th>
                    <th className="p-4 font-semibold text-center">Kapasitas</th>
                    <th className="p-4 font-semibold text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loadingRooms ? (
                    <tr><td colSpan={5} className="p-10 text-center text-slate-400 animate-pulse">Memuat data...</td></tr>
                  ) : rooms.length === 0 ? (
                    <tr><td colSpan={5} className="p-10 text-center text-slate-400">Belum ada ruangan. Klik "Tambah Ruangan" untuk menambahkan.</td></tr>
                  ) : rooms.map(r => (
                    <tr key={r.id} className="hover:bg-slate-50 transition">
                      <td className="p-4 font-semibold text-slate-800">{r.room_name}</td>
                      <td className="p-4 text-sm text-slate-600">{r.building || '—'}</td>
                      <td className="p-4 text-sm text-slate-600">{r.floor || '—'}</td>
                      <td className="p-4 text-center text-sm text-slate-600">{r.capacity} kursi</td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <button onClick={() => { setRoomForm({ room_name: r.room_name, capacity: r.capacity, building: r.building, floor: r.floor }); setRoomModal(r); }}
                            className="p-1.5 text-slate-500 hover:text-[#aa3bff] hover:bg-[#aa3bff]/10 rounded transition" title="Edit">
                            <Edit2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ══════════ MODAL TAMBAH / EDIT ADMIN ══════════ */}
      {modal !== null && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">
                {modal === 'add' ? '➕ Tambah Pengguna' : '✏️ Edit Pengguna'}
              </h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 transition">
                <X size={20} />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <SField label="Nama Lengkap *">
                <input className="input-field" placeholder="contoh: Dr. Budi Santoso, M.Kom"
                  value={adminForm.full_name}
                  onChange={e => setAdminForm({ ...adminForm, full_name: e.target.value })} />
              </SField>

              <SField label="Email *">
                <input type="email" className="input-field" placeholder="contoh: budi@unsap.ac.id"
                  value={adminForm.email}
                  onChange={e => setAdminForm({ ...adminForm, email: e.target.value })} />
              </SField>

              <SField 
                label={adminForm.role === 'dosen' ? "NUPTK" : "NIP / Nomor Pegawai"} 
                hint={adminForm.role === 'dosen' ? "Opsional — untuk identifikasi dosen." : "Opsional — untuk identifikasi."}
              >
                <input className="input-field" placeholder={adminForm.role === 'dosen' ? "contoh: 9876543210123" : "contoh: 198501012010011001"}
                  value={adminForm.nim_nip}
                  onChange={e => setAdminForm({ ...adminForm, nim_nip: e.target.value })} />
              </SField>

              <SField label="Role Akses *">
                <select className="input-field"
                  value={adminForm.role}
                  onChange={e => setAdminForm({ ...adminForm, role: e.target.value })}>
                  <option value="dosen">Dosen (Kelola MK & Soal)</option>
                  <option value="admin">Admin Prodi (Kelola Mahasiswa)</option>
                  <option value="super_admin">Super Admin (Akses Penuh)</option>
                </select>
              </SField>

              {modal === 'add' && (
                <SField label="Kata Sandi (Password) *">
                  <input type="password" className="input-field" placeholder="Minimal 6 karakter"
                    value={adminForm.password}
                    onChange={e => setAdminForm({ ...adminForm, password: e.target.value })} />
                </SField>
              )}

              {modal === 'add' && (
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-3 text-xs text-purple-700 flex gap-2">
                  <KeyRound size={14} className="shrink-0 mt-0.5" />
                  <span>
                    Akun akan otomatis didaftarkan ke Firebase Authentication menggunakan email dan kata sandi di atas.
                  </span>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={closeModal}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition">
                Batal
              </button>
              <button onClick={handleSaveAdmin} disabled={savingAdmin}
                className="px-5 py-2 text-sm font-bold bg-[#aa3bff] text-white rounded-lg hover:bg-[#9024e6] transition disabled:opacity-50 flex items-center gap-2">
                {savingAdmin && <Loader2 size={14} className="animate-spin" />}
                {savingAdmin ? 'Menyimpan...' : modal === 'add' ? 'Tambah' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════ MODAL TAMBAH / EDIT RUANGAN ══════════ */}
      {roomModal !== null && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2 className="text-lg font-bold text-slate-800">
                {roomModal === 'add' ? '➕ Tambah Ruangan' : '✏️ Edit Ruangan'}
              </h2>
              <button onClick={() => setRoomModal(null)} className="text-slate-400 hover:text-slate-600 transition">
                <X size={20} />
              </button>
            </div>

            <div className="px-6 py-5 space-y-4">
              <SField label="Nama Ruangan *">
                <input className="input-field" placeholder="contoh: Ruangan 101"
                  value={roomForm.room_name}
                  onChange={e => setRoomForm({ ...roomForm, room_name: e.target.value })} />
              </SField>
              <SField label="Kapasitas *">
                <input type="number" min="1" className="input-field" placeholder="contoh: 30"
                  value={roomForm.capacity}
                  onChange={e => setRoomForm({ ...roomForm, capacity: Number(e.target.value) })} />
              </SField>
              <SField label="Gedung">
                <input className="input-field" placeholder="contoh: Gedung A"
                  value={roomForm.building}
                  onChange={e => setRoomForm({ ...roomForm, building: e.target.value })} />
              </SField>
              <SField label="Lantai">
                <input className="input-field" placeholder="contoh: Lantai 1"
                  value={roomForm.floor}
                  onChange={e => setRoomForm({ ...roomForm, floor: e.target.value })} />
              </SField>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-3">
              <button onClick={() => setRoomModal(null)}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 rounded-lg transition">
                Batal
              </button>
              <button onClick={handleSaveRoom} disabled={savingRoom}
                className="px-5 py-2 text-sm font-bold bg-[#aa3bff] text-white rounded-lg hover:bg-[#9024e6] transition disabled:opacity-50 flex items-center gap-2">
                {savingRoom && <Loader2 size={14} className="animate-spin" />}
                {savingRoom ? 'Menyimpan...' : roomModal === 'add' ? 'Tambah' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

// ─── Helper Components ─────────────────────────────────────────
const SField = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
  <div>
    <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
    {children}
    {hint && <p className="text-xs text-slate-400 mt-1">{hint}</p>}
  </div>
);

const RoleBadge = ({ role }: { role: string }) => {
  const map: Record<string, string> = {
    super_admin: 'bg-purple-100 text-purple-700',
    admin:       'bg-blue-100 text-blue-700',
    dosen:       'bg-emerald-100 text-emerald-700',
    pengawas:    'bg-amber-100 text-amber-700',
  };
  return (
    <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${map[role] ?? 'bg-slate-100 text-slate-600'}`}>
      {role.replace('_', ' ')}
    </span>
  );
};
