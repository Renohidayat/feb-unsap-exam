import { AuthService } from '../services/auth.js';
import { db } from '../services/firebase.js';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';

function toGradeLetter(nilai) {
    const n = typeof nilai === 'number' ? nilai : parseFloat(nilai);
    if (isNaN(n) || n < 0) return '-';
    if (n >= 80) return 'A';
    if (n >= 70) return 'B';
    if (n >= 60) return 'C';
    if (n >= 50) return 'D';
    return 'E';
}

function gradeColor(huruf) {
    switch (huruf) {
        case 'A': return '#16a34a'; // Green
        case 'B': return '#2563eb'; // Blue
        case 'C': return '#d97706'; // Amber
        case 'D': return '#ea580c'; // Orange
        case 'E': return '#dc2626'; // Red
        default: return '#64748b';
    }
}

let unsubscribeHistory = null;

export async function render() {
    const profile = AuthService.getProfile();
    if (!profile) {
        window.appRouter.navigate('/login');
        return null;
    }

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.paddingBottom = 'calc(80px + env(safe-area-inset-bottom))';
    container.innerHTML = `
        <!-- Header Gradasi Bulat -->
        <header class="app-header" style="background: linear-gradient(135deg, #090722, #ee9108); color: white; padding: 24px 20px 48px !important; margin: -16px -16px -40px; border-bottom: none !important; border-radius: 0 0 30px 30px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);">
            <!-- Diagonal Background Pills inside Header -->
            <div class="diagonal-pill" style="width: 250px; height: 35px; top: -10px; left: -50px; opacity: 0.08;"></div>
            <div class="diagonal-pill" style="width: 300px; height: 45px; top: 80px; right: -50px; opacity: 0.08;"></div>

            <div style="z-index:2; position:relative;">
                <p style="margin:0 0 2px; font-size:11px; opacity:0.7; color:white; font-weight:500;">${profile.displayName || 'Mahasiswa'} · NIM: ${profile.nim}</p>
                <h2 style="margin:0; font-size:18px; font-weight:800; color:white; text-transform:none; letter-spacing: -0.3px;">Riwayat Ujian</h2>
            </div>
        </header>

        <!-- Stats Card -->
        <div class="card" style="margin: 0 4px 16px; padding: 16px; border-radius:16px; box-shadow:0 8px 24px rgba(0,0,0,0.06); border:none; z-index:5; position:relative;">
            <div style="display:flex; justify-content:space-around; text-align:center;">
                <div style="flex:1;">
                    <div style="font-size:10px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Rata-rata</div>
                    <div id="stat-avg" style="font-size:18px; font-weight:bold; color:#16a34a;">-</div>
                    <div style="font-size:9.5px; color:#94a3b8; margin-top:2px;">nilai</div>
                </div>
                <div style="width:1px; height:40px; background:#e2e8f0; align-self:center;"></div>
                <div style="flex:1;">
                    <div style="font-size:10px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Terkumpul</div>
                    <div id="stat-total" style="font-size:18px; font-weight:bold; color:#ee9108;">0</div>
                    <div style="font-size:9.5px; color:#94a3b8; margin-top:2px;">ujian</div>
                </div>
                <div style="width:1px; height:40px; background:#e2e8f0; align-self:center;"></div>
                <div style="flex:1;">
                    <div style="font-size:10px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Bersih</div>
                    <div id="stat-clean" style="font-size:18px; font-weight:bold; color:#3b82f6;">0</div>
                    <div style="font-size:9.5px; color:#94a3b8; margin-top:2px;">tanpa pelanggaran</div>
                </div>
            </div>
        </div>

        <div id="history-list" style="padding: 0 4px;">
            <div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat riwayat...</div>
        </div>
    `;

    const historyList = container.querySelector('#history-list');

    const renderList = (snap) => {
        if (snap.empty) {
            historyList.innerHTML = `
                <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                    <div style="font-size:48px; margin-bottom:12px;">📄</div>
                    <p style="font-size:14px; font-weight:500;">Belum ada riwayat ujian.</p>
                </div>
            `;
            return;
        }

        // Calculate statistics
        let totalScore = 0;
        let gradedCount = 0;
        let cleanCount = 0;
        const totalExams = snap.docs.length;

        snap.docs.forEach(d => {
            const s = d.data();
            const violations = s.violationCount || s.total_violations || 0;
            const scoreRaw = s.nilai_akhir ?? s.total_score;

            if (violations === 0) {
                cleanCount++;
            }

            if (scoreRaw != null) {
                const val = parseFloat(scoreRaw);
                if (!isNaN(val) && val >= 0) {
                    totalScore += val;
                    gradedCount++;
                }
            }
        });

        const avgScore = gradedCount > 0 ? Math.round(totalScore / gradedCount) : 0;

        // Update statistics in UI
        container.querySelector('#stat-avg').textContent = gradedCount > 0 ? avgScore : '-';
        container.querySelector('#stat-total').textContent = totalExams;
        container.querySelector('#stat-clean').textContent = cleanCount;

        historyList.innerHTML = '';
        snap.docs.forEach(d => {
            const s = d.data();
            let submittedAtTime = null;
            if (s.submittedAt?.toDate) submittedAtTime = s.submittedAt.toDate();
            else if (s.endTime?.toDate) submittedAtTime = s.endTime.toDate();
            else if (s.startTime?.toDate) submittedAtTime = s.startTime.toDate();

            const HARI = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
            const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agt', 'Sep', 'Okt', 'Nov', 'Des'];
            
            let displayDate = '-';
            let displayWaktu = '-';
            if (submittedAtTime) {
                displayDate = `${HARI[submittedAtTime.getDay()]}, ${submittedAtTime.getDate()} ${BULAN[submittedAtTime.getMonth()]} ${submittedAtTime.getFullYear()}`;
                displayWaktu = `${submittedAtTime.getHours().toString().padStart(2, '0')}.${submittedAtTime.getMinutes().toString().padStart(2, '0')} WIB`;
            }

            const statusText = s.status === 'submitted' || s.status === 'completed' ? 'Terkumpul' : (s.status || '-');
            const statusColor = s.status === 'submitted' || s.status === 'completed' ? '#16a34a' : '#ea580c';

            const violations = s.violationCount || s.total_violations || 0;
            let integrityIcon = '🟢';
            let integrityText = 'Bersih';
            let integrityColor = '#16a34a';
            if (violations >= 3) {
                integrityIcon = '🔴';
                integrityText = 'Kritis';
                integrityColor = '#dc2626';
            } else if (violations > 0) {
                integrityIcon = '🟡';
                integrityText = 'Warning';
                integrityColor = '#d97706';
            }

            const nilaiPublished = s.nilai_published === true;
            const nilaiAkhir = s.nilai_akhir ?? s.total_score ?? null;
            const gradingStatus = s.grading_status || 'belum_dinilai';

            const huruf = toGradeLetter(nilaiAkhir);
            const displayHuruf = (nilaiPublished && nilaiAkhir != null) ? huruf : '-';
            const displayColor = (nilaiPublished && nilaiAkhir != null) ? gradeColor(huruf) : '#64748b';

            let nilaiHtml = '';
            if (nilaiPublished && nilaiAkhir != null) {
                nilaiHtml = `
                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px; margin-top:12px; display:flex; justify-content:space-around; align-items:center;">
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Nilai Akhir</div>
                            <div style="font-size:22px; font-weight:bold; color:var(--primary-color);">${nilaiAkhir}</div>
                        </div>
                        <div style="width:1px; height:32px; background:#e2e8f0;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Huruf</div>
                            <div style="font-size:22px; font-weight:bold; color:${displayColor};">${huruf}</div>
                        </div>
                        <div style="width:1px; height:32px; background:#e2e8f0;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Status</div>
                            <div style="font-size:12px; font-weight:bold; color:${gradingStatus === 'finalized' ? '#16a34a' : '#d97706'};">
                                ${gradingStatus === 'finalized' ? 'Final' : gradingStatus === 'graded' ? 'Draft' : 'Proses'}
                            </div>
                        </div>
                    </div>`;
            } else {
                const waitMsg = gradingStatus === 'finalized' ? 'Nilai belum dipublikasi' :
                    gradingStatus === 'graded' ? 'Sedang dikoreksi dosen' : 'Menunggu koreksi dosen';
                nilaiHtml = `<div style="background:#f8fafc; border-radius:10px; padding:10px; margin-top:12px; text-align:center; font-size:11.5px; color:#94a3b8; border:1px dashed #e2e8f0;">⏳ ${waitMsg}</div>`;
            }

            const card = document.createElement('div');
            card.className = 'card';
            card.style.cssText = 'margin-bottom:14px; padding:0; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03); overflow:hidden;';
            card.innerHTML = `
                <!-- Top Color Indicator line -->
                <div style="height:4px; background:linear-gradient(to right, ${violations > 0 ? '#f97316, #fdba74' : '#10b981, #6ee7b7'});"></div>
                
                <div style="padding:16px;">
                    <div style="display:flex; gap:12px; align-items:flex-start;">
                        <!-- Grade circle badge -->
                        <div style="width:48px; height:48px; border-radius:50%; border:2px solid ${displayColor}; background:${displayColor}10; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:18px; font-weight:bold; color:${displayColor};">
                            ${displayHuruf}
                        </div>
                        
                        <div style="flex:1;">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                                <h3 style="margin:0 0 3px; font-size:14.5px; font-weight:700; color:#1e293b; line-height:1.4;">${s.examTitle || s.courseName || 'Ujian'}</h3>
                                <span style="color:${statusColor}; font-weight:bold; font-size:11.5px; flex-shrink:0; text-transform:uppercase; letter-spacing:0.5px;">${statusText}</span>
                            </div>
                            <p style="margin:0 0 8px; font-size:11.5px; color:#64748b; font-weight:500;">${s.courseCode || ''} ${s.lecturerName ? '\u2022 ' + s.lecturerName : ''}</p>
                            
                            <div style="font-size:12px; color:#475569; line-height:1.8;">
                                <div>📅 ${displayDate}</div>
                                <div>⏱️ ${displayWaktu}</div>
                                <div style="color:${integrityColor}; font-weight:500;">${integrityIcon} Integritas: ${integrityText} (${violations} Pelanggaran)</div>
                            </div>
                        </div>
                    </div>
                    ${nilaiHtml}
                </div>
            `;
            historyList.appendChild(card);
        });
    };

    try {
        const q = query(
            collection(db, 'exam_sessions'),
            where('userId', '==', profile.nim),
            orderBy('submittedAt', 'desc')
        );
        unsubscribeHistory = onSnapshot(q, (snap) => {
            renderList(snap);
        }, (error) => {
            console.warn('[History] OrderBy submittedAt failed, fallback to nim:', error);
            const qFallback = query(
                collection(db, 'exam_sessions'),
                where('nim', '==', profile.nim)
            );
            if (unsubscribeHistory) unsubscribeHistory();
            unsubscribeHistory = onSnapshot(qFallback, (snapFallback) => {
                renderList(snapFallback);
            }, (err) => {
                historyList.innerHTML = `<div style="color:var(--error-color); padding:16px; text-align:center; font-weight:500;">Gagal memuat riwayat: ${err.message}</div>`;
            });
        });
    } catch (e) {
        console.error(e);
        historyList.innerHTML = `<div style="color:var(--error-color); padding:16px; text-align:center; font-weight:500;">Gagal memuat riwayat: ${e.message}</div>`;
    }

    return container;
}

export function onUnmount() {
    if (unsubscribeHistory) {
        unsubscribeHistory();
        unsubscribeHistory = null;
    }
}

