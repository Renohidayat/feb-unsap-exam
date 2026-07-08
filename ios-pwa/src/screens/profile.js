import { AuthService } from '../services/auth.js';
import { db } from '../services/firebase.js';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';

function semesterToTingkat(semester) {
    const s = parseInt(semester) || 0;
    if (s <= 0) return '-';
    if (s <= 2) return 'I';
    if (s <= 4) return 'II';
    if (s <= 6) return 'III';
    return 'IV';
}

export async function render() {
    const profile = AuthService.getProfile();
    if (!profile) {
        window.appRouter.navigate('/login');
        return null;
    }

    let extraData = {};
    try {
        const qUser = query(collection(db, 'users'), where('nim_nip', '==', profile.nim), where('role', '==', 'student'), limit(1));
        const snap = await getDocs(qUser);
        if (!snap.empty) {
            extraData = snap.docs[0].data();
        }
    } catch(e) {
        console.warn('Failed to fetch extra profile data:', e);
    }

    const statusMhs = extraData.status || 'Aktif';
    let angkatan = extraData.angkatan || profile.angkatan || '';
    if (!angkatan || angkatan === '-') {
        const semInt = parseInt(profile.semester) || 0;
        if (semInt > 0) {
            const tahunMasuk = new Date().getFullYear() - Math.floor((semInt - 1) / 2);
            angkatan = tahunMasuk.toString();
        } else {
            angkatan = '-';
        }
    }
    const tanggalLahir = extraData.tanggal_lahir || profile.tanggalLahir || '-';

    const tingkat = semesterToTingkat(profile.semester);

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.paddingBottom = 'calc(80px + env(safe-area-inset-bottom))';
    container.innerHTML = `
        <!-- Header Gradasi Bulat -->
        <header class="app-header" style="background: linear-gradient(135deg, #090722, #ee9108); color: white; padding: 24px 20px 28px !important; margin: -16px -16px 20px !important; border-bottom: none !important; border-radius: 0 0 30px 30px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);">
            <!-- Diagonal Background Pills inside Header -->
            <div class="diagonal-pill" style="width: 200px; height: 35px; top: -15px; left: -40px; opacity: 0.08;"></div>
            <div class="diagonal-pill" style="width: 250px; height: 45px; top: 100px; right: -40px; opacity: 0.08;"></div>

            <div style="z-index:2; position:relative; display:flex; align-items:center; gap:16px;">
                <div style="width:66px; height:66px; border-radius:50%; border:2.5px solid white; background:white; display:flex; align-items:center; justify-content:center; overflow:hidden; flex-shrink:0;">
                    <img src="/logo_final.png" alt="Logo" style="width:100%; height:100%; object-fit:contain;">
                </div>
                <div style="flex:1;">
                    <h2 style="margin:0; font-size:18px; font-weight:800; color:white; text-transform:none; letter-spacing: -0.3px; line-height:1.3;">Hi, ${profile.displayName}</h2>
                    <p style="margin:2px 0 6px; font-size:11.5px; opacity:0.6; color:white; font-weight:500;">NIM: ${profile.nim}</p>
                    
                    <div style="display:flex; gap:6px; align-items:center;">
                        <span style="background:${statusMhs.toLowerCase() === 'aktif' ? '#10b981' : '#f59e0b'}; color:white; padding:3px 10px; border-radius:20px; font-size:10.5px; font-weight:700; text-transform:uppercase; letter-spacing:0.5px;">${statusMhs}</span>
                        <span style="background:rgba(255,255,255,0.15); border:1px solid rgba(255,255,255,0.25); color:white; padding:2px 10px; border-radius:20px; font-size:10.5px; font-weight:600; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; max-width:180px;">${profile.jurusan || '-'} · Sem ${profile.semester}</span>
                    </div>
                </div>
            </div>
            
            <div style="display:flex; gap:8px; margin-top:20px; position:relative; z-index:2;">
                <div style="flex:1; background:rgba(255,255,255,0.12); backdrop-filter:blur(4px); border-radius:12px; padding:10px 14px; color:white; border:1px solid rgba(255,255,255,0.1);">
                    <div id="quick-stat-exams" style="font-size:18px; font-weight:bold; line-height:1.2;">-</div>
                    <div style="font-size:10.5px; opacity:0.7; font-weight:500;">Ujian Diikuti</div>
                </div>
                <div style="flex:1; background:rgba(255,255,255,0.12); backdrop-filter:blur(4px); border-radius:12px; padding:10px 14px; color:white; border:1px solid rgba(255,255,255,0.1);">
                    <div id="quick-stat-passed" style="font-size:18px; font-weight:bold; line-height:1.2;">-</div>
                    <div style="font-size:10.5px; opacity:0.7; font-weight:500;">Ujian Lulus</div>
                </div>
            </div>
        </header>

        <!-- Informasi Akademik -->
        <div style="margin: 0 4px 16px;">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px; padding:0 4px;">
                <span style="font-size:14px;">🏫</span>
                <span style="font-size:12px; font-weight:700; color:var(--primary-color); letter-spacing:0.5px; text-transform:uppercase;">Informasi Akademik</span>
            </div>
            <div class="card" style="padding:0; margin-bottom:0; overflow:hidden;">
                ${infoRow('Program Studi', profile.jurusan || '-')}
                ${divider()}
                ${infoRow('Tingkat', tingkat)}
                ${divider()}
                ${infoRow('Semester & Kelas', `Semester ${profile.semester || '-'} · Kelas ${profile.className || '-'}`)}
                ${divider()}
                ${infoRow('Angkatan', angkatan)}
            </div>
        </div>

        <!-- Informasi Akun -->
        <div style="margin: 0 4px 20px;">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px; padding:0 4px;">
                <span style="font-size:14px;">👤</span>
                <span style="font-size:12px; font-weight:700; color:var(--primary-color); letter-spacing:0.5px; text-transform:uppercase;">Informasi Akun</span>
            </div>
            <div class="card" style="padding:0; margin-bottom:0; overflow:hidden;">
                ${infoRow('Nama Lengkap', profile.displayName || '-')}
                ${divider()}
                ${infoRow('NIM / Tgl Lahir', `${profile.nim} · ${tanggalLahir}`)}
            </div>
        </div>


        <!-- Logout -->
        <div style="padding: 0 4px;">
            <button id="logout-btn" style="width:100%; padding:14px; border:2px solid var(--error-color); border-radius:14px; background:white; color:var(--error-color); font-size:14.5px; font-weight:700; cursor:pointer; text-transform:uppercase; letter-spacing:0.5px; display:flex; align-items:center; justify-content:center; gap:8px; transition: background 0.2s;">
                <span>🚪</span> Keluar Sesi Ujian
            </button>
        </div>

        <p style="text-align:center; font-size:11px; color:#94a3b8; margin-top:28px; font-weight:500;">SIPENA FEB Exam System v1.2.0</p>
    `;

    function infoRow(label, value) {
        return `<div style="display:flex; padding:13px 16px; font-size:13px; align-items:flex-start;">
            <span style="width:130px; flex-shrink:0; color:#64748b; font-weight:500;">${label}</span>
            <span style="color:#cbd5e1; margin:0 6px;">:</span>
            <span style="flex:1; font-weight:600; color:#1e293b;">${value}</span>
        </div>`;
    }

    function divider() {
        return '<div style="height:1px; background:#f1f5f9; margin:0 16px;"></div>';
    }

    // ── Fetch statistics from Firestore ──
    const fetchExamsCount = async () => {
        try {
            const q = query(
                collection(db, 'exam_sessions'),
                where('userId', '==', profile.nim)
            );
            const snap = await getDocs(q);
            const count = snap.docs.length;
            container.querySelector('#quick-stat-exams').textContent = count;
            container.querySelector('#quick-stat-passed').textContent = count > 0 ? count : '-';
        } catch (e) {
            console.warn('[Profile] Failed to fetch exam count:', e);
            container.querySelector('#quick-stat-exams').textContent = '-';
            container.querySelector('#quick-stat-passed').textContent = '-';
        }
    };

    fetchExamsCount();

    const logoutBtn = container.querySelector('#logout-btn');
    logoutBtn.addEventListener('click', async () => {
        const confirmed = confirm('Apakah Anda yakin ingin keluar dari akun ini?');
        if (confirmed) await AuthService.logout();
    });

    return container;
}

export function onUnmount() {}
