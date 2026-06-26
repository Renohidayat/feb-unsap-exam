import { useState } from 'react';
import { Mail, KeyRound } from 'lucide-react';
import { useNavigate, Navigate } from 'react-router-dom';
import { getAuth, signInWithEmailAndPassword } from 'firebase/auth';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const auth = getAuth();
      await signInWithEmailAndPassword(auth, email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError('Email atau kata sandi tidak valid. Silakan periksa kembali.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex">
      {/* Left Panel - Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-[#f97316] flex-col items-center justify-center p-12 relative overflow-hidden">
        {/* Subtle pattern circles */}
        <div className="absolute top-0 right-0 w-72 h-72 bg-white/10 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-56 h-56 bg-white/10 rounded-full translate-y-1/2 -translate-x-1/2" />
        <div className="absolute bottom-24 right-12 w-32 h-32 bg-white/5 rounded-full" />

        <div className="relative z-10 text-center">
          <div className="w-28 h-28 bg-white rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-lg shadow-orange-900/20">
            <img src="/logo_final.png" alt="SIPENA UNSAP" className="w-22 h-22 object-contain p-2" />
          </div>
          <h1 className="text-4xl font-black text-white mb-3 tracking-tight">SIPENA UNSAP</h1>
          <p className="text-white/80 text-lg font-medium mb-10">Sistem Penilaian & Ujian Online</p>

          <div className="space-y-4 text-left">
            {[
              { title: 'Keamanan Tinggi', desc: 'Autentikasi multi-layer dengan Firebase' },
              { title: 'Monitoring Real-Time', desc: 'Pantau ujian langsung secara live' },
              { title: 'Manajemen Terpadu', desc: 'Kelola soal, jadwal, dan nilai dalam satu sistem' },
            ].map((feat) => (
              <div key={feat.title} className="flex items-start gap-3 bg-white/15 rounded-xl px-4 py-3">
                <div>
                  <div className="text-white font-bold text-sm">{feat.title}</div>
                  <div className="text-white/70 text-xs mt-0.5">{feat.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Panel - Login Form */}
      <div className="flex-1 flex items-center justify-center p-8 bg-white">
        <div className="w-full max-w-sm">
          {/* Mobile Logo */}
          <div className="flex items-center gap-3 mb-10 lg:hidden">
            <img src="/logo_final.png" alt="Logo" className="w-10 h-10 object-contain" />
            <div>
              <div className="font-black text-slate-800 text-lg leading-none">SIPENA UNSAP</div>
              <div className="text-xs text-orange-500 font-medium">Sistem Ujian Online</div>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-2xl font-black text-slate-800">Masuk ke Portal</h2>
            <p className="text-slate-500 text-sm mt-1">Admin, Dosen & Pengawas UNSAP</p>
          </div>

          {error && (
            <div className="mb-5 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex items-center gap-2">
              <span className="text-base">⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Email Institusi
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                  placeholder="admin@unsap.ac.id"
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-100 outline-none transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-1.5">
                Kata Sandi
              </label>
              <div className="relative">
                <KeyRound size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-lg text-sm bg-slate-50 focus:bg-white focus:border-orange-400 focus:ring-2 focus:ring-orange-100 outline-none transition"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#f97316] hover:bg-orange-600 text-white font-bold rounded-lg transition-colors text-sm mt-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                  </svg>
                  Memproses...
                </span>
              ) : (
                'Masuk'
              )}
            </button>
          </form>
          <div className="mt-12 flex flex-col items-center justify-center text-[10px] text-slate-400 font-medium tracking-wider space-y-0.5">
            <span>© 2026 SIPENA FEB. All Rights Reserved.</span>
            <span>Fakultas Ekonomi dan Bisnis</span>
            <span>Universitas Sebelas April</span>
          </div>
        </div>
      </div>
    </div>
  );
};
