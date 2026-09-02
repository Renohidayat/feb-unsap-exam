import { AdminLayout } from '../components/layout/AdminLayout';
import { PageGuide } from '../components/ui/PageGuide';
import { Code2, Palette, Server, Github, Mail, Globe, Heart, Star, GitBranch, Users } from 'lucide-react';

/**
 * AboutTeamPage — Halaman informasi tentang tim pengembang
 * Menampilkan profil tim, peran, tech stack, dan statistik proyek.
 * 
 * Kontribusi oleh: Osewa Palyama Sultan Khadir (Frontend Engineer)
 * @since v1.2.0
 */

interface TeamMember {
  name: string;
  role: string;
  jabatan: string;
  avatar: string;
  color: string;
  bgColor: string;
  borderColor: string;
  icon: typeof Code2;
  skills: string[];
  contributions: string[];
  github?: string;
  email?: string;
}

const teamMembers: TeamMember[] = [
  {
    name: 'M. Reno Hidayat',
    role: 'System Analyst & Lead Backend',
    jabatan: 'System Analyst, System Architect, & Lead Backend Developer',
    avatar: 'MR',
    color: 'text-blue-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    icon: Server,
    skills: ['Firebase', 'Cloud Functions', 'Node.js', 'System Design', 'Security'],
    contributions: [
      'Arsitektur sistem terdistribusi (Firestore + RTDB)',
      'Custom Authentication & Role-based Access',
      'Cloud Functions untuk FCM Push Notification',
      'Rate Limiter anti brute-force',
      'Firestore Security Rules & Composite Indexes',
      'Database schema design & optimization',
    ],
  },
  {
    name: 'Osewa Palyama Sultan Khadir',
    role: 'Frontend Engineer (Mobile & Web)',
    jabatan: 'Frontend Engineer (Mobile & Web)',
    avatar: 'OP',
    color: 'text-amber-700',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    icon: Code2,
    skills: ['React.js', 'TypeScript', 'Flutter', 'Dart', 'PWA', 'Tailwind CSS'],
    contributions: [
      'Seluruh halaman Web Admin Portal (20+ halaman)',
      'Integrasi Firebase Auth + Firestore di Frontend',
      'Aplikasi Android dengan Flutter & Riverpod',
      'Progressive Web App (PWA) untuk iOS',
      'Generator PDF Berita Acara Ujian (jsPDF)',
      'Halaman Tentang Tim & dokumentasi proyek',
    ],
    github: 'pallyamasultan',
    email: 'pallyamasultan@gmail.com',
  },
  {
    name: 'Ferdy Rafi Fauzy',
    role: 'UI/UX Designer',
    jabatan: 'UI/UX Designer',
    avatar: 'FR',
    color: 'text-purple-700',
    bgColor: 'bg-purple-50',
    borderColor: 'border-purple-200',
    icon: Palette,
    skills: ['UI Design', 'UX Research', 'Wireframing', 'Prototyping', 'Design System'],
    contributions: [
      'Riset pengguna dan user flow analysis',
      'Wireframing seluruh halaman (Mobile & Web)',
      'Visual design & color palette FEB UNSAP',
      'Typography system & design tokens',
      'Responsive design cross-platform',
    ],
  },
];

const techStack = [
  { category: 'Backend', items: ['Firebase Firestore', 'Realtime Database', 'Cloud Functions (Node.js)', 'Firebase Auth'] },
  { category: 'Frontend Web', items: ['React 18', 'Vite', 'TypeScript', 'Tailwind CSS', 'Recharts'] },
  { category: 'Mobile Android', items: ['Flutter', 'Dart', 'Riverpod', 'Firebase SDK'] },
  { category: 'Mobile iOS', items: ['React JS (PWA)', 'Service Worker', 'IndexedDB'] },
  { category: 'Tools & Reporting', items: ['jsPDF', 'autoTable', 'SweetAlert2', 'Lucide Icons'] },
];

const projectStats = [
  { label: 'Total Halaman Web', value: '20+', icon: Globe },
  { label: 'Tim Pengembang', value: '3', icon: Users },
  { label: 'Teknologi Digunakan', value: '15+', icon: Code2 },
  { label: 'Modul Fitur', value: '25+', icon: GitBranch },
];

export const AboutTeamPage = () => {
  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <PageGuide text="Halaman ini menampilkan informasi tentang tim pengembang Sistem Informasi Ujian & Absensi FEB UNSAP. Anda dapat melihat profil, peran, dan kontribusi setiap anggota tim." />

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-3">
            <Heart className="text-red-500" size={28} />
            Tentang Tim Pengembang
          </h1>
          <p className="text-slate-500 mt-1">
            Proyek ini dibangun oleh tim mahasiswa FEB UNSAP dengan semangat inovasi pendidikan digital.
          </p>
        </div>

        {/* Project Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {projectStats.map((stat) => (
            <div key={stat.label} className="bg-white p-5 rounded-xl shadow-sm border border-slate-100 text-center">
              <div className="w-10 h-10 bg-[#ee9108]/10 text-[#ee9108] rounded-full flex items-center justify-center mx-auto mb-3">
                <stat.icon size={20} />
              </div>
              <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
              <p className="text-xs font-medium text-slate-500 mt-1">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Team Members */}
        <div className="space-y-6 mb-8">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Star className="text-amber-500" size={20} />
            Anggota Tim
          </h2>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {teamMembers.map((member) => (
              <div
                key={member.name}
                className={`bg-white rounded-xl shadow-sm border ${member.borderColor} overflow-hidden hover:shadow-md transition-shadow`}
              >
                {/* Card Header */}
                <div className={`${member.bgColor} px-6 py-5 border-b ${member.borderColor}`}>
                  <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 rounded-full ${member.bgColor} border-2 ${member.borderColor} flex items-center justify-center font-bold ${member.color} text-lg`}>
                      {member.avatar}
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{member.name}</h3>
                      <p className={`text-sm font-medium ${member.color}`}>{member.role}</p>
                    </div>
                  </div>
                </div>

                {/* Card Body */}
                <div className="px-6 py-5 space-y-4">
                  {/* Skills */}
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Keahlian</p>
                    <div className="flex flex-wrap gap-1.5">
                      {member.skills.map((skill) => (
                        <span
                          key={skill}
                          className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${member.bgColor} ${member.color} border ${member.borderColor}`}
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Contributions */}
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Kontribusi</p>
                    <ul className="space-y-1.5">
                      {member.contributions.map((contrib, i) => (
                        <li key={i} className="text-xs text-slate-600 flex items-start gap-2">
                          <span className={`mt-1 h-1.5 w-1.5 rounded-full ${member.color.replace('text-', 'bg-')} shrink-0`} />
                          {contrib}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Social Links */}
                  {(member.github || member.email) && (
                    <div className="pt-3 border-t border-slate-100 flex items-center gap-3">
                      {member.github && (
                        <a
                          href={`https://github.com/${member.github}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition"
                        >
                          <Github size={14} />
                          @{member.github}
                        </a>
                      )}
                      {member.email && (
                        <a
                          href={`mailto:${member.email}`}
                          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition"
                        >
                          <Mail size={14} />
                          Email
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Tech Stack */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-100 p-6 mb-8">
          <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2">
            <Code2 className="text-indigo-500" size={20} />
            Teknologi yang Digunakan
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {techStack.map((stack) => (
              <div key={stack.category} className="bg-slate-50 rounded-lg p-4">
                <p className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-3">{stack.category}</p>
                <ul className="space-y-1.5">
                  {stack.items.map((item) => (
                    <li key={item} className="text-xs text-slate-600 flex items-center gap-2">
                      <span className="h-1 w-1 bg-[#ee9108] rounded-full shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="text-center py-6 text-slate-400 text-xs">
          <p className="font-semibold">Hak Cipta © 2026 — Fakultas Ekonomi dan Bisnis, Universitas Sebelas April (FEB UNSAP)</p>
          <p className="mt-1">Dibangun dengan ❤️ untuk Inovasi Sistem Pendidikan Digital</p>
        </div>
      </div>
    </AdminLayout>
  );
};
