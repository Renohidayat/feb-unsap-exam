import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

interface Props {
  children: React.ReactNode;
  allowedRoles?: Array<"super_admin" | "admin_fakultas" | "admin" | "staff_pelayanan" | "dosen" | "pengawas">;
}

export const ProtectedRoute = ({ children, allowedRoles }: Props) => {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#aa3bff]"></div>
      </div>
    );
  }

  // Not logged in → go to login
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  // Logged in but profile not found in Firestore (e.g. UID mismatch or missing doc)
  if (!profile) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50 flex-col gap-4">
        <div className="text-center">
          <p className="text-xl font-bold text-red-600">Profil Tidak Ditemukan</p>
          <p className="text-slate-500 mt-2">Akun Anda tidak memiliki profil di database.<br/>Hubungi Super Admin untuk mendaftarkan akun Anda.</p>
          <button onClick={() => { import('firebase/auth').then(({ getAuth, signOut }) => signOut(getAuth())); }} className="mt-4 px-4 py-2 bg-slate-800 text-white rounded-lg text-sm">
            Logout
          </button>
        </div>
      </div>
    );
  }

  // Logged in, has profile, but role not allowed for this route
  if (allowedRoles && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

