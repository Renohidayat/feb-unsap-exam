import { AuthService } from '../services/auth.js';
import { db } from '../services/firebase.js';
import { collection, query, where, orderBy, getDocs } from 'firebase/firestore';

export async function render() {
    const profile = AuthService.getProfile();
    if (!profile) {
        window.appRouter.navigate('/login');
        return null;
    }

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.paddingBottom = '70px';
    container.innerHTML = `
        <header style="background:#1A237E; color:white; padding:16px; margin:-16px -16px 16px;">
            <h2 style="margin:0; font-size:18px;">Riwayat Ujian</h2>
            <p style="margin:4px 0 0; font-size:13px; opacity:0.8;">NIM: ${profile.nim}</p>
        </header>
        <div id="history-list"><div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat riwayat...</div></div>
    `;

    const historyList = container.querySelector('#history-list');

    try {
        // Query berdasarkan userId (NIM) + urutkan startTime desc
        // Index: userId ASC + startTime DESC sudah didaftarkan di firestore.indexes.json
        let snap;
        try {
            const q = query(
                collection(db, 'exam_sessions'),
                where('userId', '==', profile.nim),
                orderBy('startTime', 'desc')
            );
            snap = await getDocs(q);
        } catch(_) {
            // Fallback: query tanpa orderBy jika index belum siap
            const q2 = query(
                collection(db, 'exam_sessions'),
                where('userId', '==', profile.nim)
            );
            snap = await getDocs(q2);
        }

        if (snap.empty) {
            historyList.innerHTML = `<div style="text-align:center; padding:40px 16px; color:#888;">
                <div style="font-size:48px; margin-bottom:12px;">&#128196;</div>
                <p>Belum ada riwayat ujian.</p>
            </div>`;
            return container;
        }

        historyList.innerHTML = '';
        snap.docs.forEach(d => {
            const s = d.data();
            const startTime = s.startTime?.toDate ? s.startTime.toDate() : null;
            const endTime = s.endTime?.toDate ? s.endTime.toDate() : null;

            const HARI = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
            const BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];
            const tgl = startTime
                ? `${HARI[startTime.getDay()]}, ${startTime.getDate()} ${BULAN[startTime.getMonth()]} ${startTime.getFullYear()}`
                : '-';
            const jam = startTime && endTime
                ? `${startTime.getHours().toString().padStart(2,'0')}.${startTime.getMinutes().toString().padStart(2,'0')} - ${endTime.getHours().toString().padStart(2,'0')}.${endTime.getMinutes().toString().padStart(2,'0')} WIB`
                : '-';

            const statusText = s.status === 'submitted' || s.status === 'completed' ? 'Terkumpul' : (s.status || '-');
            const statusColor = s.status === 'submitted' || s.status === 'completed' ? '#2e7d32' : '#e65100';

            const violations = s.violationCount || 0;
            let integrityIcon = '&#128994;';
            let integrityText = 'Bersih';
            if (violations >= 3) { integrityIcon = '&#128308;'; integrityText = 'Kritis'; }
            else if (violations > 0) { integrityIcon = '&#128993;'; integrityText = 'Warning'; }

            // Nilai
            const nilaiPublished = s.nilai_published === true;
            const nilaiAkhir = s.nilai_akhir ?? s.total_score ?? null;
            const gradingStatus = s.grading_status || 'belum_dinilai';

            const toHuruf = (n) => {
                if (n == null) return '-';
                if (n >= 80) return 'A';
                if (n >= 70) return 'B';
                if (n >= 60) return 'C';
                if (n >= 50) return 'D';
                return 'E';
            };
            const hurufColor = (h) => {
                if (h === 'A') return '#2e7d32';
                if (h === 'B') return '#1565c0';
                if (h === 'C') return '#e65100';
                if (h === 'D') return '#bf360c';
                return '#c62828';
            };
            const huruf = toHuruf(nilaiAkhir);

            let nilaiHtml = '';
            if (nilaiPublished && nilaiAkhir != null) {
                nilaiHtml = `
                    <div style="background:#e8eaf6; border:1px solid #c5cae9; border-radius:10px; padding:12px; margin-top:10px; display:flex; justify-content:space-around; align-items:center;">
                        <div style="text-align:center;">
                            <div style="font-size:11px; color:#888;">Nilai Akhir</div>
                            <div style="font-size:26px; font-weight:bold; color:#1A237E;">${nilaiAkhir}</div>
                        </div>
                        <div style="width:1px; height:36px; background:#c5cae9;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:11px; color:#888;">Huruf</div>
                            <div style="font-size:26px; font-weight:bold; color:${hurufColor(huruf)};">${huruf}</div>
                        </div>
                        <div style="width:1px; height:36px; background:#c5cae9;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:11px; color:#888;">Status</div>
                            <div style="font-size:13px; font-weight:bold; color:${gradingStatus === 'finalized' ? '#2e7d32' : '#e65100'};">
                                ${gradingStatus === 'finalized' ? 'Final' : gradingStatus === 'graded' ? 'Draft' : 'Proses'}
                            </div>
                        </div>
                    </div>`;
            } else {
                const waitMsg = gradingStatus === 'finalized' ? 'Nilai belum dipublikasi' :
                    gradingStatus === 'graded' ? 'Sedang dikoreksi dosen' : 'Menunggu koreksi dosen';
                nilaiHtml = `<div style="background:#f5f5f5; border-radius:10px; padding:10px; margin-top:10px; text-align:center; font-size:12px; color:#9e9e9e;">⏳ ${waitMsg}</div>`;
            }

            const card = document.createElement('div');
            card.className = 'card';
            card.style.marginBottom = '12px';
            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
                    <h3 style="margin:0; font-size:15px; flex:1;">${s.examTitle || s.courseName || 'Ujian'}</h3>
                    <span style="color:${statusColor}; font-weight:bold; font-size:12px; flex-shrink:0; margin-left:8px;">${statusText}</span>
                </div>
                <p style="margin:0 0 6px; font-size:12px; color:#666;">${s.courseCode || ''} ${s.lecturerName ? '\u2022 ' + s.lecturerName : ''}</p>
                <div style="font-size:12px; color:#666; line-height:1.8;">
                    <div>&#128197; ${tgl}</div>
                    <div>&#128336; ${jam}</div>
                    <div>${integrityIcon} Integritas: ${integrityText} (${violations} Pelanggaran)</div>
                </div>
                ${nilaiHtml}
            `;
            historyList.appendChild(card);
        });
    } catch(e) {
        console.error(e);
        historyList.innerHTML = `<div style="color:red; padding:16px;">Gagal memuat riwayat: ${e.message}</div>`;
    }

    return container;
}

export function onUnmount() {}
