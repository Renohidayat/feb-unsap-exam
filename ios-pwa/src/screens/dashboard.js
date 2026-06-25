import { AuthService } from '../services/auth.js';
import { db, rtdb } from '../services/firebase.js';
import {
    collection, query, where, orderBy,
    getDocs, Timestamp, onSnapshot
} from 'firebase/firestore';
import { ref as dbRef, onChildAdded, off } from 'firebase/database';

const TOLERANSI_MENIT = 10;

function semesterToTingkat(semester) {
    const s = parseInt(semester) || 0;
    if (s <= 0) return '-';
    if (s <= 2) return 'I';
    if (s <= 4) return 'II';
    if (s <= 6) return 'III';
    return 'IV';
}

function buildTingkat(semester) {
    const t = semesterToTingkat(semester);
    if (t === '-') return '-';
    return `${t} / ${semester}`;
}

function formatHari(date) {
    const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
    const BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];
    return `${HARI[date.getDay()]}, ${date.getDate()} ${BULAN[date.getMonth()]} ${date.getFullYear()}`;
}

function formatJam(date) {
    return `${date.getHours().toString().padStart(2,'0')}.${date.getMinutes().toString().padStart(2,'0')}`;
}

function formatWaktu(startDate, durasiMenit) {
    const end = new Date(startDate.getTime() + durasiMenit * 60000);
    return `${formatJam(startDate)} - ${formatJam(end)} WIB`;
}

let _rtdbListener = null;
let _unsubFirestore = null;

export async function render() {
    const profile = AuthService.getProfile();
    if (!profile) {
        window.appRouter.navigate('/login');
        return null;
    }

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.paddingBottom = '70px'; // space for bottom nav
    container.innerHTML = `
        <header style="background: #1A237E; color: white; padding: 16px; margin: -16px -16px 16px;">
            <h2 style="margin: 0; font-size: 18px;">Dashboard Ujian</h2>
            <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.8;">Selamat datang, ${profile.displayName}</p>
        </header>

        <h3 style="margin-bottom: 12px;">Ujian Hari Ini</h3>
        <div id="exam-list"><div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat ujian...</div></div>

        <div id="late-code-dialog" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:100; display:none; align-items:center; justify-content:center;">
            <div style="background:white; border-radius:16px; padding:24px; width:90%; max-width:360px; text-align:center;">
                <div style="font-size:48px; margin-bottom:12px;">&#128274;</div>
                <h3 style="margin-bottom:8px;">Akses Terlambat</h3>
                <p style="font-size:13px; color:#666; margin-bottom:16px;">Waktu toleransi masuk sudah habis.<br>Minta kode 6 digit dari pengawas.</p>
                <input id="late-code-input" type="number" maxlength="6"
                    style="width:100%; padding:12px; font-size:28px; text-align:center; letter-spacing:10px; border:2px solid #ddd; border-radius:8px; outline:none; margin-bottom:12px;"
                    placeholder="000000">
                <p id="late-code-error" style="color:red; font-size:13px; margin-bottom:12px; display:none;"></p>
                <button id="late-code-verify" class="btn btn-primary" style="margin-bottom:8px;">Verifikasi</button>
                <button id="late-code-cancel" class="btn btn-secondary">Batal</button>
            </div>
        </div>
    `;

    const examList = container.querySelector('#exam-list');
    const lateDialog = container.querySelector('#late-code-dialog');
    const lateInput = container.querySelector('#late-code-input');
    const lateError = container.querySelector('#late-code-error');
    const lateVerifyBtn = container.querySelector('#late-code-verify');
    const lateCancelBtn = container.querySelector('#late-code-cancel');

    let _pendingExamParams = null;

    // ── Late code dialog ──
    lateCancelBtn.addEventListener('click', () => {
        lateDialog.style.display = 'none';
        _pendingExamParams = null;
    });

    lateVerifyBtn.addEventListener('click', async () => {
        const code = lateInput.value.trim();
        if (code.length !== 6) {
            lateError.textContent = 'Kode harus 6 digit.';
            lateError.style.display = 'block';
            return;
        }
        lateVerifyBtn.disabled = true;
        lateVerifyBtn.textContent = 'Memverifikasi...';
        lateError.style.display = 'none';

        try {
            const { doc: fsDoc, getDoc } = await import('firebase/firestore');
            const snap = await getDoc(fsDoc(db, 'exams', _pendingExamParams.examId));
            const data = snap.data();
            if (!data || data.status !== 'active') {
                lateError.textContent = 'Ujian tidak sedang berlangsung.';
                lateError.style.display = 'block';
            } else if (!data.late_access_code) {
                lateError.textContent = 'Kode belum dibuat pengawas. Hubungi pengawas.';
                lateError.style.display = 'block';
            } else if (data.late_access_code.trim() === code) {
                lateDialog.style.display = 'none';
                window.appRouter.navigate('/pre-exam', _pendingExamParams);
            } else {
                lateError.textContent = 'Kode salah. Hubungi pengawas.';
                lateError.style.display = 'block';
            }
        } catch(e) {
            lateError.textContent = 'Gagal verifikasi. Periksa koneksi.';
            lateError.style.display = 'block';
        }
        lateVerifyBtn.disabled = false;
        lateVerifyBtn.textContent = 'Verifikasi';
    });

    // ── Load exams from Firestore ──
    const loadExams = async () => {
        try {
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
            const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);

            const q = query(
                collection(db, 'exams'),
                where('start_time', '>=', Timestamp.fromDate(todayStart)),
                where('start_time', '<=', Timestamp.fromDate(todayEnd))
            );
            const snap = await getDocs(q);

            const studentJurusan = (profile.jurusan || '').toLowerCase().trim();
            const studentSemester = parseInt(profile.semester || '0');
            const studentKelas = (profile.className || '').trim().toUpperCase();
            const isS2 = studentJurusan.includes('magister') || studentJurusan.includes('pasca') || studentJurusan === 'magister manajemen';

            let exams = snap.docs.map(d => ({ id: d.id, ...d.data() })).filter(exam => {
                const status = exam.status || '';
                // Hanya tampil ke mahasiswa saat active
                // completed/ended tidak ditampilkan (lihat di riwayat)
                if (status !== 'active') return false;

                // Filter jurusan
                const examJurusan = (exam.jurusan || exam.prodi || '').toLowerCase().trim();
                if (examJurusan && studentJurusan && examJurusan !== studentJurusan) return false;

                // Filter semester (skip S2)
                if (!isS2 && studentSemester > 0) {
                    const examSemester = parseInt(exam.semester || '0');
                    if (examSemester && examSemester !== studentSemester) return false;
                }

                // Filter kelas
                if (studentKelas) {
                    const examKelas = Array.isArray(exam.kelas)
                        ? exam.kelas.map(k => k.trim().toUpperCase())
                        : [String(exam.kelas || '').trim().toUpperCase()];
                    if (examKelas.length > 0 && !examKelas.includes(studentKelas)) return false;
                }

                return true;
            });

            if (exams.length === 0) {
                examList.innerHTML = `<div style="text-align:center; padding:40px 16px; color:#888;">
                    <div style="font-size:48px; margin-bottom:12px;">&#128197;</div>
                    <p>Tidak ada ujian untuk hari ini.</p>
                </div>`;
                return;
            }

            examList.innerHTML = '';
            for (const exam of exams) {
                const startTime = exam.start_time?.toDate ? exam.start_time.toDate() : new Date();
                const endTime = new Date(startTime.getTime() + (exam.duration_minutes || 0) * 60000);
                const toleranceEnd = new Date(startTime.getTime() + TOLERANSI_MENIT * 60000);
                const now2 = new Date();

                const canStart = exam.status === 'active' && now2 >= startTime && now2 < endTime;
                const isLate = canStart && now2 > toleranceEnd;
                let isCompleted = exam.status === 'completed' || exam.status === 'ended' || now2 >= endTime;

                // ── Check if student has already completed this exam ──
                if (!isCompleted) {
                    try {
                        const sessionQ = query(
                            collection(db, 'exam_sessions'),
                            where('examId', '==', exam.id),
                            where('userId', '==', profile.nim)
                        );
                        const sessionSnap = await getDocs(sessionQ);
                        for (let d of sessionSnap.docs) {
                            const sData = d.data();
                            if (sData.status === 'completed' || sData.status === 'submitted') {
                                isCompleted = true;
                                break;
                            }
                        }
                    } catch (e) {
                        console.error('Failed to check student session:', e);
                    }
                }

                const tingkat = exam.tingkat || buildTingkat(exam.semester);
                const jurusan = exam.jurusan || exam.prodi || '-';
                const sifat = exam.sifat_ujian || 'Tutup Buku';
                const dosen = exam.lecturer_name || '-';
                const sks = exam.sks || '-';
                const kelas = Array.isArray(exam.kelas) ? exam.kelas.join(', ') : (exam.kelas || '-');

                let btnColor = '#1A237E';
                let btnText = 'Mulai Ujian';
                let btnDisabled = false;

                if (isCompleted) {
                    btnColor = '#9e9e9e'; btnText = 'Sudah Selesai'; btnDisabled = true;
                } else if (!canStart) {
                    btnColor = '#9e9e9e'; btnText = 'Belum Dimulai'; btnDisabled = true;
                } else if (isLate) {
                    btnColor = '#e65100'; btnText = 'Masuk (Terlambat)';
                }

                let statusBadge = '';
                if (isCompleted) statusBadge = '<span style="background:#f5f5f5;color:#616161;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:bold;">SELESAI</span>';
                else if (exam.status === 'active') statusBadge = '<span style="background:#e8f5e9;color:#2e7d32;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:bold;">BERLANGSUNG</span>';
                else if (exam.status === 'scheduled') statusBadge = '<span style="background:#e3f2fd;color:#1565c0;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:bold;">TERJADWAL</span>';

                const card = document.createElement('div');
                card.className = 'card';
                card.style.marginBottom = '16px';
                card.innerHTML = `
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px;">
                        <div style="flex:1;">
                            <h3 style="margin:0 0 4px; font-size:16px;">${exam.course_name || exam.title}</h3>
                            <p style="margin:0; font-size:12px; color:#666;">${exam.course_code || ''}</p>
                        </div>
                        ${statusBadge}
                    </div>
                    <div style="background:#f8f9ff; border-radius:8px; padding:12px; margin-bottom:12px; font-size:13px;">
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                            <div><span style="color:#888;">Prog. Studi/Kelas</span><br><strong>${jurusan} / ${kelas}</strong></div>
                            <div><span style="color:#888;">Tingkat/Semester</span><br><strong>${tingkat}</strong></div>
                            <div><span style="color:#888;">Hari/Tanggal</span><br><strong>${formatHari(startTime)}</strong></div>
                            <div><span style="color:#888;">Waktu/SKS</span><br><strong>${formatWaktu(startTime, exam.duration_minutes)} / ${sks} SKS</strong></div>
                            <div><span style="color:#888;">Sifat Ujian</span><br><strong>${sifat}</strong></div>
                            <div><span style="color:#888;">Dosen</span><br><strong>${dosen}</strong></div>
                        </div>
                    </div>
                    <button class="btn start-exam-btn"
                        data-exam-id="${exam.id}"
                        data-is-late="${isLate}"
                        style="background:${btnColor}; color:white; border:none;"
                        ${btnDisabled ? 'disabled' : ''}>
                        ${btnText}
                    </button>
                `;

                const btn = card.querySelector('.start-exam-btn');
                btn.addEventListener('click', () => {
                    const params = {
                        examId: exam.id,
                        name: exam.course_name || exam.title,
                        duration: exam.duration_minutes,
                        courseId: exam.course_id || '',
                        courseName: exam.course_name || exam.title,
                        totalQuestions: exam.totalQuestions || 0,
                        sks: String(exam.sks || '-'),
                        semester: String(exam.semester || '-'),
                        prodi: exam.jurusan || exam.prodi || '-',
                        tingkat: tingkat,
                        startTime: startTime.toISOString(),
                        sifatUjian: sifat,
                        dosenName: dosen,
                        kelas: kelas,
                    };

                    if (isLate) {
                        _pendingExamParams = params;
                        lateInput.value = '';
                        lateError.style.display = 'none';
                        lateDialog.style.display = 'flex';
                    } else {
                        window.appRouter.navigate('/pre-exam', params);
                    }
                });

                examList.appendChild(card);
            });
        } catch(e) {
            console.error(e);
            examList.innerHTML = `<div style="color:red; padding:16px;">Gagal memuat ujian: ${e.message}</div>`;
        }
    };

    await loadExams();

    // ── Listen RTDB untuk notifikasi ujian dimulai ──
    const nim = profile.nim;
    const notifRef = dbRef(rtdb, 'notifications/exam_started');
    const listenStart = Date.now();
    _rtdbListener = onChildAdded(notifRef, (snapshot) => {
        const data = snapshot.val();
        if (!data) return;
        const startedAt = data.started_at || 0;
        if (Date.now() - startedAt > 2 * 60 * 1000) return; // abaikan notif > 2 menit lalu

        // Cek apakah notif untuk mahasiswa ini
        const notifJurusan = (data.jurusan || '').toLowerCase().trim();
        const profJurusan = (profile.jurusan || '').toLowerCase().trim();
        if (notifJurusan && profJurusan && notifJurusan !== profJurusan) return;

        // Tampilkan banner notifikasi
        const banner = document.createElement('div');
        banner.style.cssText = 'position:fixed;top:16px;left:16px;right:16px;background:#2e7d32;color:white;padding:14px 16px;border-radius:12px;z-index:200;font-size:14px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,0.3);';
        banner.innerHTML = `&#128226; ${data.title || 'Sesi Ujian Dimulai!'}<br><span style="font-weight:normal;font-size:12px;">${data.body || 'Segera masuk ke ujian Anda.'}</span>`;
        document.body.appendChild(banner);
        setTimeout(() => { banner.remove(); loadExams(); }, 6000);
    });

    return container;
}

export function onUnmount() {
    if (_rtdbListener) {
        const notifRef = dbRef(rtdb, 'notifications/exam_started');
        off(notifRef, 'child_added', _rtdbListener);
        _rtdbListener = null;
    }
    if (_unsubFirestore) {
        _unsubFirestore();
        _unsubFirestore = null;
    }
}
