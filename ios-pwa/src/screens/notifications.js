import { AuthService } from '../services/auth.js';
import { rtdb } from '../services/firebase.js';
import { ref as dbRef, get, child } from 'firebase/database';

function formatWaktu(ms) {
    if (!ms) return '-';
    const date = new Date(ms);
    const HARI = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
    const BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];
    const jam = `${date.getHours().toString().padStart(2,'0')}:${date.getMinutes().toString().padStart(2,'0')}`;
    return `${HARI[date.getDay()]}, ${date.getDate()} ${BULAN[date.getMonth()]} ${date.getFullYear()} - ${jam} WIB`;
}

export async function render() {
    const profile = AuthService.getProfile();
    if (!profile) {
        window.appRouter.navigate('/login');
        return null;
    }

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.paddingBottom = '30px';
    container.innerHTML = `
        <!-- Header Gradasi Bulat -->
        <header class="app-header" style="background: linear-gradient(135deg, #090722, #ee9108); color: white; padding: 24px 20px 24px !important; margin: -16px -16px 20px !important; border-bottom: none !important; border-radius: 0 0 30px 30px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12); display:flex; align-items:center; gap: 16px;">
            <!-- Diagonal Background Pills inside Header -->
            <div class="diagonal-pill" style="width: 150px; height: 30px; top: -10px; left: -30px; opacity: 0.08;"></div>
            
            <button id="back-btn" style="background:none; border:none; color:white; font-size:24px; cursor:pointer; padding: 4px; display:flex; align-items:center; justify-content:center; -webkit-tap-highlight-color: transparent;">&larr;</button>
            <div style="z-index:2; position:relative;">
                <h2 style="margin:0; font-size:18px; font-weight:800; color:white; text-transform:none; letter-spacing: -0.3px;">📢 Notifikasi Ujian</h2>
            </div>
        </header>

        <div id="notifications-list" style="padding: 0 4px;">
            <div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat notifikasi...</div>
        </div>
    `;

    const backBtn = container.querySelector('#back-btn');
    const notifList = container.querySelector('#notifications-list');

    backBtn.addEventListener('click', () => {
        window.appRouter.navigate('/exam-dashboard');
    });

    const loadNotifications = async () => {
        try {
            const dbRefRoot = dbRef(rtdb);
            const snapshot = await get(child(dbRefRoot, 'notifications/exam_started'));
            
            if (!snapshot.exists()) {
                notifList.innerHTML = `
                    <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                        <div style="font-size:48px; margin-bottom:12px;">🔔</div>
                        <p style="font-size:14px; font-weight:500;">Belum ada notifikasi baru.</p>
                    </div>
                `;
                return;
            }

            const dataVal = snapshot.val();
            const studentJurusan = (profile.jurusan || '').toLowerCase().trim();
            const studentSemester = parseInt(profile.semester || '0');
            const studentKelas = (profile.className || '').trim().toUpperCase();
            const isS2 = studentJurusan.includes('magister') || studentJurusan.includes('pasca') || studentJurusan === 'magister manajemen';

            // Convert map to list and filter for this specific student
            const list = [];
            Object.entries(dataVal).forEach(([key, val]) => {
                if (val && typeof val === 'object') {
                    const notif = { id: key, ...val };

                    // Apply filter logic
                    const notifJurusan = (notif.jurusan || '').toLowerCase().trim();
                    if (notifJurusan && notifJurusan !== studentJurusan) return;

                    // Semester filter (skip for S2)
                    if (!isS2 && studentSemester > 0 && notif.semester) {
                        const ns = parseInt(notif.semester);
                        if (!isNaN(ns) && ns !== studentSemester) return;
                    }

                    // Class filter
                    if (studentKelas && notif.kelas) {
                        let kelasList = [];
                        if (Array.isArray(notif.kelas)) {
                            kelasList = notif.kelas.map(k => String(k).trim().toUpperCase());
                        } else {
                            kelasList = [String(notif.kelas).trim().toUpperCase()];
                        }
                        if (kelasList.length > 0 && !kelasList.includes(studentKelas)) return;
                    }

                    list.push(notif);
                }
            });

            if (list.length === 0) {
                notifList.innerHTML = `
                    <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                        <div style="font-size:48px; margin-bottom:12px;">🔔</div>
                        <p style="font-size:14px; font-weight:500;">Belum ada notifikasi baru.</p>
                    </div>
                `;
                return;
            }

            // Sort: Newest first
            list.sort((a, b) => {
                const timeA = parseInt(a.started_at) || 0;
                const timeB = parseInt(b.started_at) || 0;
                return timeB - timeA;
            });

            notifList.innerHTML = '';
            list.forEach(item => {
                const timeStr = formatWaktu(item.started_at);
                const card = document.createElement('div');
                card.className = 'card';
                card.style.cssText = 'margin-bottom:12px; padding:16px; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03); position:relative; overflow:hidden;';
                card.innerHTML = `
                    <div style="display:flex; gap:12px; align-items:flex-start;">
                        <div style="width:36px; height:36px; border-radius:50%; background:rgba(26,35,126,0.08); display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:16px; color:var(--primary-color);">
                            📢
                        </div>
                        <div style="flex:1;">
                            <h3 style="margin:0 0 4px; font-size:14px; font-weight:700; color:#1e293b; line-height:1.4;">${item.title || 'Sesi Ujian Dimulai!'}</h3>
                            <p style="margin:0 0 10px; font-size:13px; color:#475569; line-height:1.5;">${item.body || 'Silakan mulai pengerjaan ujian Anda.'}</p>
                            <span style="font-size:10px; color:#94a3b8; font-weight:600; display:block;">⏱️ ${timeStr}</span>
                        </div>
                    </div>
                `;
                notifList.appendChild(card);
            });

        } catch(e) {
            console.error(e);
            notifList.innerHTML = `<div style="color:var(--error-color); padding:16px; text-align:center; font-weight:500;">Gagal memuat notifikasi: ${e.message}</div>`;
        }
    };

    loadNotifications();

    return container;
}

export function onUnmount() {}
