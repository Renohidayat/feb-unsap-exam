import { useState } from 'react';
import { Lock } from 'lucide-react';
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

  // If already logged in, skip login page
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
      setError(err.message || 'Gagal login. Periksa email dan password Anda.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-[#aa3bff]/40 rounded-full blur-3xl mix-blend-multiply opacity-70"></div>
        <div className="absolute top-40 -left-20 w-72 h-72 bg-blue-200/40 rounded-full blur-3xl mix-blend-multiply opacity-70"></div>
      </div>

      <div className="relative z-10 w-full max-w-md bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <div className="p-8 text-center bg-slate-900 text-white">
          <h1 className="text-2xl font-bold mb-1">FEB UNSAP EXAM PORTAL</h1>
          <p className="text-slate-400 text-sm">Fakultas Ekonomi & Bisnis - Univ. UNSAP</p>
        </div>
        
        <div className="p-8">
          <div className="text-center mb-8">
            <h2 className="text-xl font-bold text-slate-800">MASUK PORTAL ADMIN</h2>
            <p className="text-sm text-slate-500">Super Admin, Dosen & Pengawas</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email Institusi</label>
              <input 
                type="email" 
                value={email}
                onChange={e => setEmail(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#aa3bff] focus:border-[#aa3bff] outline-none transition"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Kata Sandi</label>
              <input 
                type="password" 
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-[#aa3bff] focus:border-[#aa3bff] outline-none transition"
              />
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 bg-[#aa3bff] text-white font-bold rounded-lg hover:bg-opacity-90 transition shadow-lg shadow-[#aa3bff]/30 disabled:opacity-50"
            >
              {loading ? 'MEMPROSES...' : 'MASUK'}
            </button>
          </form>


        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 text-center flex items-center justify-center gap-2 text-xs text-slate-500">
          <Lock size={14} className="text-emerald-500" />
          <span>Secure SSL | Hak Cipta © 2026 FEB UNSAP. v1.0.0</span>
        </div>
      </div>
    </div>
  );
};
