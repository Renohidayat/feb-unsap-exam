import { AuthService } from '../services/auth.js';
import { db } from '../services/firebase.js';
import { collection, query, where, limit, getDocs } from 'firebase/firestore';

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

    const initial = profile.displayName?.[0]?.toUpperCase() || 'M';
    const tingkat = semesterToTingkat(profile.semester);

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.paddingBottom = '70px';
    container.innerHTML = `
        <header style="background:#1A237E; color:white; padding:16px; margin:-16px -16px 16px;">
            <h2 style="margin:0; font-size:18px;">Profil Mahasiswa</h2>
        </header>

        <!-- Avatar -->
        <div style="text-align:center; margin-bottom:20px;">
            <div style="width:80px; height:80px; background:#1A237E; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:36px; font-weight:bold; color:white; margin-bottom:12px;">${initial}</div>
            <h2 style="margin:0 0 4px; font-size:18px;">${profile.displayName}</h2>
            <span style="background:#e8eaf6; color:#1A237E; padding:4px 14px; border-radius:20px; font-size:13px; font-weight:600;">NIM: ${profile.nim}</span>
        </div>

        <!-- Informasi Akademik -->
        <div style="margin-bottom:16px;">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px; padding:0 4px;">
                <span style="font-size:14px;">&#127979;</span>
                <span style="font-size:13px; font-weight:bold; color:#1A237E; letter-spacing:0.5px;">INFORMASI AKADEMIK</span>
            </div>
            <div style="background:white; border-radius:12px; border:1px solid #e0e0e0; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,0.06);">
                ${infoRow('Program Studi', profile.jurusan || '-')}
                ${divider()}
                ${infoRow('Semester', `Semester ${profile.semester || '-'}`)}
                ${divider()}
                ${infoRow('Tingkat', tingkat)}
                ${divider()}
                ${infoRow('Kelas', profile.className || '-')}
                ${divider()}
                ${infoRow('Angkatan', profile.angkatan || '-')}
                ${divider()}
                ${infoRow('Status', `<span style="color:${(profile.status||'aktif').toLowerCase()==='aktif'?'#2e7d32':'#c62828'}; font-weight:bold;">${profile.status || 'Aktif'}</span>`)}
            </div>
        </div>

        <!-- Informasi Akun -->
        <div style="margin-bottom:24px;">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px; padding:0 4px;">
                <span style="font-size:14px;">&#127981;</span>
                <span style="font-size:13px; font-weight:bold; color:#1A237E; letter-spacing:0.5px;">INFORMASI AKUN</span>
            </div>
            <div style="background:white; border-radius:12px; border:1px solid #e0e0e0; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,0.06);">
                ${infoRow('NIM', profile.nim)}
                ${divider()}
                ${infoRow('Tanggal Lahir', profile.tanggalLahir || '-')}
                ${divider()}
                ${infoRow('Email', profile.email || '-')}
            </div>
        </div>

        <!-- Logout -->
        <button id="logout-btn" style="width:100%; padding:14px; border:2px solid #c62828; border-radius:12px; background:white; color:#c62828; font-size:15px; font-weight:bold; cursor:pointer;">&#x1F6AA; Keluar</button>

        <p style="text-align:center; font-size:11px; color:#bbb; margin-top:20px;">FEB UNSAP Exam System v1.1.0</p>
    `;

    function infoRow(label, value) {
        return `<div style="display:flex; padding:13px 16px; font-size:13px; align-items:flex-start;">
            <span style="width:130px; flex-shrink:0; color:#888;">${label}</span>
            <span style="color:#555; margin:0 6px;">:</span>
            <span style="flex:1; font-weight:600; color:#212121;">${value}</span>
        </div>`;
    }

    function divider() {
        return '<div style="height:1px; background:#f5f5f5; margin:0 16px;"></div>';
    }

    const logoutBtn = container.querySelector('#logout-btn');
    logoutBtn.addEventListener('click', async () => {
        const confirmed = confirm('Apakah Anda yakin ingin keluar dari akun ini?');
        if (confirmed) await AuthService.logout();
    });

    return container;
}

export function onUnmount() {}
