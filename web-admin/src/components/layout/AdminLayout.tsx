import type { ReactNode } from 'react';
import { LayoutDashboard, Users, BookOpen, Calendar, Radio, FileCheck, ShieldAlert, Settings, GraduationCap, ClipboardList, BarChart3, AlertTriangle, LogOut } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

interface Props {
  children: ReactNode;
  headerContent?: ReactNode;
}

export const AdminLayout = ({ children, headerContent }: Props) => {
  const location = useLocation();
  const { profile, logout } = useAuth();

  const allMenuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', roles: ['super_admin', 'admin_fakultas', 'staff_pelayanan', 'dosen', 'pengawas'] },
    { label: 'Import Data', icon: Users, path: '/import-data', roles: ['super_admin'] },
    { label: 'Mata Kuliah', icon: BookOpen, path: '/manajemen-matkul', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Mahasiswa', icon: Users, path: '/manajemen-mahasiswa', roles: ['super_admin', 'admin_fakultas'] },
    { label: 'Bank Soal', icon: GraduationCap, path: '/bank-soal', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Buat Ujian', icon: ClipboardList, path: '/buat-ujian', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Approval Soal', icon: FileCheck, path: '/approval-soal', roles: ['super_admin', 'admin_fakultas'] },
    { label: 'Jadwal Ujian', icon: Calendar, path: '/jadwal-ujian', roles: ['super_admin', 'admin_fakultas', 'staff_pelayanan', 'dosen', 'pengawas'] },
    { label: 'Absensi & Berita Acara', icon: ClipboardList, path: '/absensi', roles: ['super_admin', 'admin_fakultas', 'staff_pelayanan'] },
    { label: 'Live Monitor', icon: Radio, path: '/live-monitoring', roles: ['super_admin', 'admin_fakultas', 'dosen', 'pengawas'], activeColor: 'text-red-500 bg-red-50 border-r-4 border-red-500' },
    { label: 'Detail Pelanggaran', icon: AlertTriangle, path: '/detail-pelanggaran', roles: ['super_admin', 'admin_fakultas', 'dosen', 'pengawas'] },
    { label: 'Penilaian & Koreksi', icon: FileCheck, path: '/penilaian', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Rekapitulasi', icon: BarChart3, path: '/rekapitulasi', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Laporan Integritas', icon: ShieldAlert, path: '/laporan-integritas', roles: ['super_admin', 'admin_fakultas', 'dosen', 'pengawas'] },
    { label: 'Pengaturan', icon: Settings, path: '/pengaturan', roles: ['super_admin'] },
  ];

  // Filter menu based on current user's role
  const menuItems = profile
    ? allMenuItems.filter(item => item.roles.includes(profile.role))
    : allMenuItems.filter(item => item.roles.includes('pengawas')); // default minimal access

  const userInitials = profile?.name
    ? profile.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : 'SA';

  const handleLogout = async () => {
    if (window.confirm('Apakah Anda yakin ingin keluar?')) {
      await logout();
    }
  };

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col">
        <div className="p-6 border-b border-slate-200">
          <h1 className="text-xl font-bold text-slate-800 leading-tight">FEB UNSAP<br /><span className="text-[#aa3bff] text-sm">Exam Portal</span></h1>
        </div>

        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              const activeClass = item.activeColor || 'text-[#aa3bff] bg-[#aa3bff]/10 border-r-4 border-[#aa3bff]';

              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors ${isActive
                        ? activeClass
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                  >
                    <item.icon size={18} className={isActive && !item.activeColor ? 'text-[#aa3bff]' : ''} />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User info + Logout */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <Link to="/profil" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-50 transition w-full">
            <div className="h-8 w-8 bg-[#aa3bff] rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0">
              {userInitials}
            </div>
            <div className="overflow-hidden">
              <div className="text-sm font-bold text-slate-800 truncate">{profile?.name || 'Admin'}</div>
              <div className="text-xs text-slate-500 capitalize truncate">{profile?.role?.replace('_', ' ') || ''}</div>
            </div>
          </Link>
          <button onClick={handleLogout} className="flex items-center gap-3 text-sm font-medium text-slate-600 hover:text-red-600 px-2 py-2 w-full rounded-lg hover:bg-red-50 transition">
            <LogOut size={18} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 shadow-sm z-10">
          <div className="flex-1">
            {headerContent}
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <span>{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}</span>
            <div className="h-8 w-8 bg-[#aa3bff] rounded-full flex items-center justify-center font-bold text-white text-xs">
              {userInitials}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 overflow-y-auto bg-slate-50">
          {children}
        </main>
      </div>
    </div>
  );
};