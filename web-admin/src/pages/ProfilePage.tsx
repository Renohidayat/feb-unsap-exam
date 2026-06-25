import { useState } from 'react';
import { updatePassword, getAuth } from 'firebase/auth';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { User, Lock, Save, Shield } from 'lucide-react';

export const ProfilePage = () => {
  const { profile } = useAuth();
  const [passwords, setPasswords] = useState({ new: '', confirm: '' });
  const [loading, setLoading] = useState(false);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (passwords.new !== passwords.confirm) {
      alert("Password baru tidak cocok.");
      return;
    }
    if (passwords.new.length < 6) {
      alert("Password minimal 6 karakter.");
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      if (auth.currentUser) {
        await updatePassword(auth.currentUser, passwords.new);
        alert('Password berhasil diperbarui.');
        setPasswords({ new: '', confirm: '' });
      } else {
        alert('Session habis. Silakan login kembali.');
      }
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/requires-recent-login') {
        alert('Demi keamanan, silakan logout dan login kembali sebelum mengubah password.');
      } else {
        alert('Gagal mengubah password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Profil & Keamanan</h1>
          <p className="text-slate-500">Kelola informasi akun dan kata sandi Anda.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Profile Info */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
              <User size={18} className="text-slate-500" />
              <h3 className="font-bold text-slate-800">Informasi Pribadi</h3>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Nama Lengkap</label>
                <div className="text-slate-800 font-medium text-lg">{profile?.name || profile?.full_name || 'Tidak ada nama'}</div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Email</label>
                <div className="text-slate-800 font-medium">{profile?.email || '-'}</div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Role Akses</label>
                <div className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase mt-1">
                  <Shield size={12} /> {profile?.role?.replace('_', ' ') || 'User'}
                </div>
              </div>
            </div>
          </div>

          {/* Security */}
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
              <Lock size={18} className="text-slate-500" />
              <h3 className="font-bold text-slate-800">Ubah Kata Sandi</h3>
            </div>
            <form onSubmit={handleUpdatePassword} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Kata Sandi Baru</label>
                <input 
                  type="password" 
                  className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff]" 
                  value={passwords.new} 
                  onChange={e => setPasswords({...passwords, new: e.target.value})} 
                  placeholder="Minimal 6 karakter"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">Konfirmasi Kata Sandi Baru</label>
                <input 
                  type="password" 
                  className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff]" 
                  value={passwords.confirm} 
                  onChange={e => setPasswords({...passwords, confirm: e.target.value})} 
                  placeholder="Ketik ulang kata sandi baru"
                  required
                />
              </div>
              <div className="pt-2">
                <button 
                  type="submit" 
                  disabled={loading}
                  className="w-full bg-[#aa3bff] text-white py-3 rounded-lg font-bold flex items-center justify-center gap-2 hover:bg-opacity-90 transition disabled:opacity-50"
                >
                  <Save size={18} /> {loading ? 'Menyimpan...' : 'Perbarui Kata Sandi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};
