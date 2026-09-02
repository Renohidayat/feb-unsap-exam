import { useState, useEffect, type ReactNode } from 'react';
import { LayoutDashboard, Users, BookOpen, Calendar, Radio, FileCheck, ShieldAlert, Settings, GraduationCap, ClipboardList, BarChart3, AlertTriangle, LogOut, Bell, Clock, CheckCircle2, Menu, X, HelpCircle, Heart } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { collection, query, orderBy, limit, onSnapshot, where } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import { markAsRead, markAllAsRead } from '../../lib/notifications';

interface Props {
  children: ReactNode;
  headerContent?: ReactNode;
}

export const AdminLayout = ({ children, headerContent }: Props) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { profile, logout } = useAuth();

  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifPopover, setShowNotifPopover] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  const playNotificationSound = () => {
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      const now = ctx.currentTime;
      
      // Tone G5 (notification chime)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.frequency.setValueAtTime(783.99, now); // G5
      gain1.gain.setValueAtTime(0.1, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc1.start(now);
      osc1.stop(now + 0.12);

      // Tone B5
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.frequency.setValueAtTime(987.77, now + 0.08); // B5
      gain2.gain.setValueAtTime(0.1, now + 0.08);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc2.start(now + 0.08);
      osc2.stop(now + 0.3);
    } catch (err) {
      console.warn("Audio notification sound failed:", err);
    }
  };

  useEffect(() => {
    if (!profile) return;

    // Listen to latest 50 notifications in the system
    const q = query(
      collection(db, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsub = onSnapshot(q, (snap) => {
      const allNotifs = snap.docs.map(doc => ({ id: doc.id, ...doc.data() })) as any[];
      
      // Filter in-memory by user's role or specific user ID
      const filtered = allNotifs.filter(n => {
        const isRoleTarget = n.targetRoles?.includes(profile.role);
        const isUserTarget = n.targetUserId === profile.uid;
        return isRoleTarget || isUserTarget;
      });

      const unread = filtered.filter(n => !n.readBy?.includes(profile.uid));
      
      if (unread.length > 0) {
        const newestNotif = unread[0]; // sorted by createdAt desc
        const newestId = newestNotif.id;
        const lastNotifiedId = localStorage.getItem(`last_notified_${profile.uid}`);
        
        if (lastNotifiedId) {
          if (lastNotifiedId !== newestId) {
            // Check if the notification was created very recently (within last 15 seconds)
            // to avoid playing sound on page load/reload for old notifications
            const createdTime = newestNotif.createdAt?.toDate ? newestNotif.createdAt.toDate().getTime() : Date.now();
            const timeDiff = Date.now() - createdTime;
            
            if (timeDiff < 15000) {
              playNotificationSound();
            }
            localStorage.setItem(`last_notified_${profile.uid}`, newestId);
          }
        } else {
          // Initial baseline (do not play sound, just save the ID)
          localStorage.setItem(`last_notified_${profile.uid}`, newestId);
        }
      }

      setNotifications(filtered);
    }, (err) => {
      console.error('Error fetching notifications:', err);
    });

    return () => unsub();
  }, [profile]);

  const [pendingExamsCount, setPendingExamsCount] = useState(0);

  useEffect(() => {
    if (!profile) return;
    
    if (['super_admin', 'admin_fakultas'].includes(profile.role)) {
      const q = query(collection(db, 'exams'), where('status', '==', 'menunggu_approval'));
      const unsub = onSnapshot(q, (snap) => {
        setPendingExamsCount(snap.docs.length);
      });
      return () => unsub();
    }
  }, [profile]);

  const unreadNotifications = notifications.filter(n => !n.readBy?.includes(profile?.uid));
  const unreadCount = unreadNotifications.length;

  const handleNotificationClick = async (notif: any) => {
    setShowNotifPopover(false);
    if (profile) {
      await markAsRead(notif.id, profile.uid);
    }
    navigate(notif.actionLink);
  };

  const handleMarkAllRead = async () => {
    if (profile) {
      await markAllAsRead(profile.uid, notifications);
    }
  };

  const allMenuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard', roles: ['super_admin', 'admin_fakultas', 'staff_pelayanan', 'dosen'] },
    { label: 'Import Data', icon: Users, path: '/import-data', roles: ['super_admin'] },
    { label: 'Mata Kuliah', icon: BookOpen, path: '/manajemen-matkul', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Mahasiswa', icon: Users, path: '/manajemen-mahasiswa', roles: ['super_admin', 'admin_fakultas'] },
    { label: 'Bank Soal', icon: GraduationCap, path: '/bank-soal', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Buat Ujian', icon: ClipboardList, path: '/buat-ujian', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Approval Soal', icon: FileCheck, path: '/approval-soal', roles: ['super_admin', 'admin_fakultas'] },
    { label: 'Jadwal Ujian', icon: Calendar, path: '/jadwal-ujian', roles: ['super_admin', 'admin_fakultas', 'staff_pelayanan', 'dosen'] },
    { label: 'Absensi & Berita Acara', icon: ClipboardList, path: '/absensi', roles: ['super_admin', 'admin_fakultas', 'staff_pelayanan', 'dosen'] },
    { label: 'Live Monitor', icon: Radio, path: '/live-monitoring', roles: ['super_admin', 'admin_fakultas', 'dosen'], activeColor: 'text-red-500 bg-red-50 border-r-4 border-red-500' },
    { label: 'Detail Pelanggaran', icon: AlertTriangle, path: '/detail-pelanggaran', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Penilaian & Koreksi', icon: FileCheck, path: '/penilaian', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Rekapitulasi', icon: BarChart3, path: '/rekapitulasi', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Laporan Integritas', icon: ShieldAlert, path: '/laporan-integritas', roles: ['super_admin', 'admin_fakultas', 'dosen'] },
    { label: 'Pengaturan', icon: Settings, path: '/pengaturan', roles: ['super_admin'] },
    { label: 'Panduan Penggunaan', icon: HelpCircle, path: '/panduan', roles: ['super_admin', 'admin_fakultas', 'staff_pelayanan', 'dosen'] },
    { label: 'Tentang Tim', icon: Heart, path: '/tentang-tim', roles: ['super_admin', 'admin_fakultas', 'staff_pelayanan', 'dosen'] },
  ];

  // Filter menu based on current user's role
  const menuItems = profile
    ? allMenuItems.filter(item => item.roles.includes(profile.role))
    : []; // default minimal access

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
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/50 z-20 md:hidden transition-opacity"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed md:static inset-y-0 left-0 z-30
        w-64 bg-white border-r border-slate-200 flex flex-col
        transform transition-transform duration-300 ease-in-out
        ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div className="p-5 border-b border-slate-200 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-50 border border-orange-100 rounded-xl flex items-center justify-center shrink-0">
              <img src="/logo_final.png" alt="SIPENA" className="w-10 h-10 object-contain" />
            </div>
            <div className="leading-tight">
              <h1 className="text-sm font-black text-slate-800">SIPENA UNSAP</h1>
              <span className="text-[#f97316] text-[11px] font-semibold">Exam Portal</span>
            </div>
          </div>
          {/* Close button for mobile */}
          <button 
            className="md:hidden text-slate-500 hover:bg-slate-100 p-2 rounded-lg"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X size={20} />
          </button>
        </div>


        <nav className="flex-1 overflow-y-auto py-4">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const isActive = location.pathname === item.path || location.pathname.startsWith(item.path + '/');
              const activeClass = item.activeColor || 'text-[#ee9108] bg-[#ee9108]/10 border-r-4 border-[#ee9108]';

              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className={`flex items-center gap-3 px-6 py-3 text-sm font-medium transition-colors ${isActive
                        ? activeClass
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                      }`}
                  >
                    <item.icon size={18} className={isActive && !item.activeColor ? 'text-[#ee9108]' : ''} />
                    <span className="flex-1">{item.label}</span>
                    {item.path === '/approval-soal' && pendingExamsCount > 0 && (
                      <span className="bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                        {pendingExamsCount}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User info + Logout */}
        <div className="p-4 border-t border-slate-200 space-y-3">
          <Link to="/profil" className="flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-slate-50 transition w-full">
            <div className="h-8 w-8 bg-[#ee9108] rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0">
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
      <div className="flex-1 flex flex-col overflow-hidden bg-slate-50 relative">
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-4 sm:px-8 shrink-0 shadow-sm z-10 relative">
          <div className="flex items-center gap-3">
            {/* Hamburger button for mobile */}
            <button 
              className="md:hidden p-2 -ml-2 text-slate-500 hover:bg-slate-100 rounded-lg transition-colors"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu size={24} />
            </button>
            <h2 className="text-xl font-bold text-slate-800 tracking-tight hidden sm:block">
              {headerContent || 'Admin Panel'}
            </h2>
          </div>
          <div className="flex items-center gap-4 text-sm text-slate-600">
            <span>{new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}</span>
            
            {/* Lonceng Notifikasi */}
            <div className="relative flex items-center">
              <button 
                onClick={() => setShowNotifPopover(!showNotifPopover)}
                className="p-2 hover:bg-slate-100 rounded-full text-slate-500 hover:text-slate-700 transition relative focus:outline-none"
                title="Notifikasi"
              >
                <Bell size={20} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 h-5 w-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold border-2 border-white">
                    {unreadCount}
                  </span>
                )}
              </button>

              {showNotifPopover && (
                <>
                  {/* Backdrop click catcher */}
                  <div className="fixed inset-0 z-40" onClick={() => setShowNotifPopover(false)}></div>
                  
                  <div className="absolute right-0 top-10 w-80 bg-white border border-slate-200 rounded-xl shadow-xl z-50 overflow-hidden flex flex-col font-sans">
                    <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                      <span className="font-bold text-slate-800">Notifikasi</span>
                      {unreadCount > 0 && (
                        <button 
                          onClick={handleMarkAllRead}
                          className="text-xs text-[#ee9108] hover:text-[#d97706] font-semibold transition"
                        >
                          Tandai semua dibaca
                        </button>
                      )}
                    </div>
                    
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="p-6 text-center text-slate-400">
                          <Bell size={28} className="mx-auto mb-2 text-slate-300 animate-pulse" />
                          <p className="text-sm font-medium">Belum ada notifikasi</p>
                          <p className="text-xs">Pemberitahuan penting akan muncul di sini.</p>
                        </div>
                      ) : (
                        notifications.map((notif) => {
                          const isUnread = !notif.readBy?.includes(profile?.uid);
                          
                          let iconBg = 'bg-slate-100 text-slate-500';
                          let Icon = Bell;
                          if (notif.type === 'exam_submitted') {
                            iconBg = 'bg-amber-50 text-amber-600 border border-amber-200';
                            Icon = Clock;
                          } else if (notif.type === 'exam_approved') {
                            iconBg = 'bg-emerald-50 text-emerald-600 border border-emerald-200';
                            Icon = CheckCircle2;
                          } else if (notif.type === 'exam_rejected') {
                            iconBg = 'bg-red-50 text-red-600 border border-red-200';
                            Icon = AlertTriangle;
                          }
                          
                          const dateObj = notif.createdAt?.toDate ? notif.createdAt.toDate() : new Date();
                          const timeStr = dateObj.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
                          const dateStr = dateObj.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

                          return (
                            <div 
                              key={notif.id}
                              onClick={() => handleNotificationClick(notif)}
                              className={`p-4 flex gap-3 cursor-pointer hover:bg-slate-50 transition relative ${isUnread ? 'bg-indigo-50/10' : ''}`}
                            >
                              {isUnread && (
                                <span className="absolute top-4 right-4 h-2 w-2 bg-[#ee9108] rounded-full"></span>
                              )}
                              
                              <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 ${iconBg}`}>
                                <Icon size={18} />
                              </div>
                              
                              <div className="flex-1 min-w-0 pr-2 text-left">
                                <p className={`text-xs ${isUnread ? 'font-bold text-slate-800' : 'font-medium text-slate-700'}`}>
                                  {notif.title}
                                </p>
                                <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5 leading-relaxed">
                                  {notif.message}
                                </p>
                                <p className="text-[9px] text-slate-400 font-mono mt-1">
                                  {dateStr} pukul {timeStr}
                                </p>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="h-8 w-8 bg-[#ee9108] rounded-full flex items-center justify-center font-bold text-white text-xs shrink-0">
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