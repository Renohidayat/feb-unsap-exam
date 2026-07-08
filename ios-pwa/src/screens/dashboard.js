import { AuthService } from '../services/auth.js';
import { db, rtdb } from '../services/firebase.js';
import {
    collection, query, where, getDocs, Timestamp, onSnapshot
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
let _examsUnsub = null;
let _sessionsUnsub = null;

export async function render() {
    const profile = AuthService.getProfile();
    if (!profile) {
        window.appRouter.navigate('/login');
        return null;
    }

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.paddingBottom = 'calc(80px + env(safe-area-inset-bottom))'; // space for bottom nav
    container.innerHTML = `
        <!-- Header Gradasi Bulat -->
        <header class="app-header" style="background: linear-gradient(135deg, #090722, #ee9108); color: white; padding: 24px 20px 48px !important; margin: -16px -16px -40px; border-bottom: none !important; border-radius: 0 0 30px 30px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);">
            <!-- Diagonal Background Pills inside Header -->
            <div class="diagonal-pill" style="width: 250px; height: 35px; top: -10px; left: -50px; opacity: 0.08;"></div>
            <div class="diagonal-pill" style="width: 300px; height: 45px; top: 80px; right: -50px; opacity: 0.08;"></div>
            <div class="diagonal-pill" style="width: 150px; height: 25px; top: 140px; left: 20px; opacity: 0.08;"></div>

            <div style="display:flex; align-items:center; width:100%; justify-content:space-between; z-index:2; position:relative;">
                <div style="display:flex; align-items:center; gap:12px;">
                    <div style="width:50px; height:50px; border-radius:50%; border:2px solid white; background:white; display:flex; align-items:center; justify-content:center; overflow:hidden;">
                        <img src="/logo_final.png" alt="Logo Campus" style="width:100%; height:100%; object-fit:contain;">
                    </div>
                    <div>
                        <h2 style="margin:0; font-size:16.5px; font-weight:700; color:white; text-transform:none; letter-spacing: -0.3px;">Hi, ${profile.displayName || 'Mahasiswa'}</h2>
                        <p style="margin:2px 0 0; font-size:11.5px; opacity:0.8; color:white;">Temukan Jadwal Ujian Anda</p>
                    </div>
                </div>
                <button id="notif-btn" style="background:rgba(255,255,255,0.15); border:none; width:38px; height:38px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:white; font-size:18px; cursor:pointer; -webkit-tap-highlight-color: transparent;">🔔</button>
            </div>
        </header>

        <!-- Stats Card -->
        <div class="card" style="margin: 0 4px 16px; padding: 16px; border-radius:16px; box-shadow:0 8px 24px rgba(0,0,0,0.06); border:none; z-index:5; position:relative;">
            <div style="display:flex; justify-content:center; gap:6px; align-items:center; font-weight:700; font-size:13px; color:#1E293B; margin-bottom:14px;">
                <span>⭐</span>
                <span>Ayo Kejar Prestasimu!</span>
                <span>🎓</span>
            </div>
            <div style="display:flex; justify-content:space-around; text-align:center;">
                <div>
                    <div style="font-size:10.5px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Berlangsung</div>
                    <div id="stat-active" style="font-size:20px; font-weight:bold; color:#22c55e;">0</div>
                </div>
                <div style="width:1px; height:32px; background:#e2e8f0; align-self:center;"></div>
                <div>
                    <div style="font-size:10.5px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Menunggu</div>
                    <div id="stat-upcoming" style="font-size:20px; font-weight:bold; color:#f59e0b;">0</div>
                </div>
                <div style="width:1px; height:32px; background:#e2e8f0; align-self:center;"></div>
                <div>
                    <div style="font-size:10.5px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Selesai</div>
                    <div id="stat-completed" style="font-size:20px; font-weight:bold; color:#3b82f6;">0</div>
                </div>
            </div>
        </div>

        <!-- Filter Chips -->
        <div class="filter-chips-container" style="display:flex; gap:8px; overflow-x:auto; margin: 0 4px 16px; padding:4px 0; -webkit-overflow-scrolling:touch;">
            <button class="filter-chip active" data-filter="Semua">Semua</button>
            <button class="filter-chip" data-filter="Hari Ini">Hari Ini</button>
            <button class="filter-chip" data-filter="Mendatang">Mendatang</button>
            <button class="filter-chip" data-filter="Selesai">Selesai</button>
        </div>

        <h3 style="margin: 0 4px 12px; font-size:14px; font-weight:700; color:#1e293b; text-transform:uppercase; letter-spacing:0.5px;">Daftar Ujian</h3>
        <div id="exam-list" style="padding: 0 4px;">
            <div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat ujian...</div>
        </div>

        <!-- Late access dialog -->
        <div id="late-code-dialog" style="display:none; position:fixed; inset:0; background:rgba(9,7,34,0.65); backdrop-filter:blur(6px); z-index:1000; align-items:center; justify-content:center; padding:20px;">
            <div class="dialog-card" style="width:100%; max-width:360px; text-align:center;">
                <div style="font-size:48px; margin-bottom:12px;"></div>
                <h3 style="margin-bottom:8px; color:var(--primary-color); font-size:18px;">Akses Terlambat</h3>
                <p style="font-size:13px; color:#64748b; margin-bottom:16px; line-height:1.5;">Waktu toleransi masuk sudah habis.<br>Minta kode 6 digit dari pengawas ujian.</p>
                <input id="late-code-input" type="number" maxlength="6"
                    style="width:100%; padding:12px; font-size:26px; text-align:center; letter-spacing:8px; border:2px solid #cbd5e1; border-radius:12px; outline:none; margin-bottom:16px; font-weight:bold; color:var(--primary-color);"
                    placeholder="000000">
                <p id="late-code-error" style="color:var(--error-color); font-size:13px; margin-bottom:12px; display:none; font-weight:500;"></p>
                <button id="late-code-verify" class="btn btn-primary" style="margin-bottom:10px;">Verifikasi</button>
                <button id="late-code-cancel" class="btn btn-secondary" style="text-transform:none;">Batal</button>
            </div>
        </div>
    `;

    const examList = container.querySelector('#exam-list');
    const notifBtn = container.querySelector('#notif-btn');
    const lateDialog = container.querySelector('#late-code-dialog');
    const lateInput = container.querySelector('#late-code-input');
    const lateError = container.querySelector('#late-code-error');
    const lateVerifyBtn = container.querySelector('#late-code-verify');
    const lateCancelBtn = container.querySelector('#late-code-cancel');

    let _pendingExamParams = null;
    let _allExams = [];
    let _finishedSessionIds = new Set();
    let _activeFilter = 'Semua';
    let _rawExamsDocs = [];
    let _rawSessionsDocs = [];

    // Bell notification navigates to /notifications
    notifBtn.addEventListener('click', () => {
        window.appRouter.navigate('/notifications');
    });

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

    // Render list based on the active filter
    const renderFilteredList = () => {
        const now = new Date();
        
        const displayList = _allExams.filter(exam => {
            const startTime = exam._parsedStartTime;
            const endTime = new Date(startTime.getTime() + exam._parsedDuration * 60000);
            const isCompleted = _finishedSessionIds.has(exam.id) || now >= endTime;

            if (_activeFilter === 'Semua') {
                return true;
            } else if (_activeFilter === 'Hari Ini') {
                return now >= new Date(startTime.getTime() - TOLERANSI_MENIT * 60000) && !isCompleted;
            } else if (_activeFilter === 'Mendatang') {
                return now < new Date(startTime.getTime() - TOLERANSI_MENIT * 60000) && !isCompleted;
            } else if (_activeFilter === 'Selesai') {
                return isCompleted;
            }
            return true;
        });

        // Sort: Active (1) -> Upcoming (2) -> Completed (3)
        displayList.sort((a, b) => {
            const getPriority = (exam) => {
                const startTime = exam._parsedStartTime;
                const endTime = new Date(startTime.getTime() + exam._parsedDuration * 60000);
                if (_finishedSessionIds.has(exam.id) || now >= endTime) return 3;
                if (now >= new Date(startTime.getTime() - TOLERANSI_MENIT * 60000)) return 1;
                return 2;
            };

            const pA = getPriority(a);
            const pB = getPriority(b);
            if (pA !== pB) return pA - pB;

            return a._parsedStartTime.getTime() - b._parsedStartTime.getTime();
        });

        if (displayList.length === 0) {
            examList.innerHTML = `
                <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                    <div style="font-size:44px; margin-bottom:8px;">📅</div>
                    <p style="font-size:13.5px; font-weight:500;">Tidak ada jadwal ujian untuk kategori ini.</p>
                </div>
            `;
            return;
        }

        examList.innerHTML = '';
        displayList.forEach(exam => {
            const startTime = exam._parsedStartTime;
            const endTime = new Date(startTime.getTime() + exam._parsedDuration * 60000);
            const toleranceEnd = new Date(startTime.getTime() + TOLERANSI_MENIT * 60000);
            
            const status = exam.status || '';
            const isActive = status === 'active';
            const isCompleted = _finishedSessionIds.has(exam.id) || now >= endTime || status === 'completed' || status === 'ended';
            const canStart = isActive && now >= new Date(startTime.getTime() - TOLERANSI_MENIT * 60000) && !isCompleted;
            const isLate = canStart && now > toleranceEnd;

            let btnText = 'Mulai Ujian';
            let btnClass = 'btn-primary';
            let btnDisabled = false;
            let btnBgOverride = '';

            if (isCompleted) {
                btnText = 'Sudah Selesai';
                btnDisabled = true;
                btnClass = 'btn-secondary';
                btnBgOverride = 'background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;';
            } else if (!canStart) {
                btnText = now < new Date(startTime.getTime() - TOLERANSI_MENIT * 60000) ? 'Belum Waktunya' : 'Menunggu Dimulai';
                btnDisabled = true;
                btnClass = 'btn-secondary';
                btnBgOverride = 'background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;';
            } else if (isLate) {
                btnText = 'Masuk (Terlambat)';
                btnBgOverride = 'background: linear-gradient(135deg, #e65100, #ff8f00) !important; box-shadow: 0 4px 12px rgba(230,81,0,0.25);';
            }

            let statusBadge = '';
            if (isCompleted) {
                statusBadge = '<span style="background:#f1f5f9; color:#64748b; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Selesai</span>';
            } else if (canStart) {
                statusBadge = '<span style="background:#e8f5e9; color:#10b981; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Berlangsung</span>';
            } else if (now < new Date(startTime.getTime() - TOLERANSI_MENIT * 60000)) {
                statusBadge = '<span style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Mendatang</span>';
            } else {
                statusBadge = '<span style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Menunggu</span>';
            }

            const tingkat = exam.tingkat || buildTingkat(exam.semester);
            const prodi = exam.jurusan || exam.prodi || '-';
            const sifat = exam.sifat_ujian || 'Tutup Buku';
            const dosen = exam.lecturer_name || '-';
            const pengawas = exam.supervisor_name || 'Belum Ditentukan';
            const sks = exam.sks || '-';
            const kelas = Array.isArray(exam.kelas) ? exam.kelas.join(', ') : (exam.kelas || '-');

            const card = document.createElement('div');
            card.className = 'card';
            card.style.cssText = 'margin-bottom:14px; padding:16px; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03);';
            card.innerHTML = `
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; gap: 8px;">
                    <div style="flex:1;">
                        <h3 style="margin:0 0 3px; font-size:15px; font-weight:700; color:#1e293b; line-height:1.4;">${exam.course_name || exam.title}</h3>
                        <p style="margin:0; font-size:11.5px; color:#64748b; font-weight:500;">${exam.course_code || ''}</p>
                    </div>
                    ${statusBadge}
                </div>
                <div style="background:#f8fafc; border-radius:12px; padding:12px; margin-bottom:14px; font-size:12.5px; border:1px solid #f1f5f9;">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px 8px; line-height:1.4; color:var(--text-primary);">
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Prog. Studi/Kelas</span><strong>${prodi} / ${kelas}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Tingkat/Semester</span><strong>${tingkat}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Hari/Tanggal</span><strong>${formatHari(startTime)}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Waktu/SKS</span><strong>${formatWaktu(startTime, exam.duration_minutes)} / ${sks} SKS</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Sifat Ujian</span><strong>${sifat}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Dosen Pengampu</span><strong>${dosen}</strong></div>
                        <div style="grid-column: 1 / -1;"><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Dosen Pengawas Ruangan</span><strong>${pengawas}</strong></div>
                    </div>
                </div>
                <button class="btn start-exam-btn ${btnClass}"
                    data-exam-id="${exam.id}"
                    data-is-late="${isLate}"
                    style="${btnBgOverride}"
                    ${btnDisabled ? 'disabled' : ''}>
                    ${btnText}
                </button>
            `;

            const startBtn = card.querySelector('.start-exam-btn');
            startBtn.addEventListener('click', () => {
                const params = {
                    examId: exam.id,
                    name: exam.course_name || exam.title,
                    duration: exam._parsedDuration,
                    courseId: exam.course_id || '',
                    courseName: exam.course_name || exam.title,
                    totalQuestions: exam.totalQuestions || 0,
                    sks: String(exam.sks || '-'),
                    semester: String(exam.semester || '-'),
                    prodi: prodi,
                    tingkat: tingkat,
                    startTime: startTime.toISOString(),
                    sifatUjian: sifat,
                    dosenName: dosen,
                    supervisorName: pengawas,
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
    };

    // ── Load exams from Firestore (Realtime) ──
    const processData = () => {
        try {
            const now = new Date();
            const studentJurusan = (profile.jurusan || '').toLowerCase().trim();
            const studentSemester = parseInt(profile.semester || '0');
            const studentKelas = (profile.className || '').trim().toUpperCase();
            const isS2 = studentJurusan.includes('magister') || studentJurusan.includes('pasca') || studentJurusan.includes('s2') || studentJurusan === 'magister manajemen' || studentJurusan === 'magister management';

            // Process sessions
            _finishedSessionIds.clear();
            _rawSessionsDocs.forEach(d => {
                const s = d.data();
                const st = s.status || '';
                if (st === 'submitted' || st === 'completed' || st === 'kicked') {
                    if (s.examId) _finishedSessionIds.add(s.examId);
                }
            });

            // Filter exams based on student profile
            _allExams = _rawExamsDocs.map(d => ({ id: d.id, ...d.data() })).filter(exam => {
                const status = exam.status || '';
                if (status !== 'active' && status !== 'scheduled' && status !== 'completed' && status !== 'ended' && status !== 'standby') return false;

                // Filter prodi/jurusan
                const studentJurusanFixed = (profile.jurusan || profile.prodi || '').toLowerCase().trim();
                const examJurusan = (exam.jurusan || exam.prodi || '').toLowerCase().trim();
                
                if (examJurusan && studentJurusanFixed) {
                    if (isS2) {
                        if (!examJurusan.includes('magister') && !examJurusan.includes('pasca') && !examJurusan.includes('s2')) {
                            return false;
                        }
                    } else if (examJurusan !== studentJurusanFixed && !examJurusan.includes(studentJurusanFixed) && !studentJurusanFixed.includes(examJurusan)) {
                        return false;
                    }
                }

                // Filter semester (skip S2)
                if (!isS2 && studentSemester > 0) {
                    const examSemester = parseInt(exam.semester || '0');
                    if (examSemester && examSemester !== studentSemester) return false;
                }

                // Filter kelas
                if (studentKelas) {
                    let examKelas = [];
                    if (Array.isArray(exam.kelas)) {
                        examKelas = exam.kelas.map(k => String(k).trim().toUpperCase()).filter(k => k);
                    } else if (exam.kelas) {
                        examKelas = [String(exam.kelas).trim().toUpperCase()].filter(k => k);
                    }
                    
                    if (examKelas.length > 0) {
                        let classMatch = false;
                        for (let ek of examKelas) {
                            if (studentKelas === ek || 
                                studentKelas.includes(' ' + ek) || 
                                studentKelas.endsWith('-' + ek) || 
                                studentKelas.endsWith(ek) ||
                                ek.includes(studentKelas)) {
                                classMatch = true;
                                break;
                            }
                        }
                        if (!classMatch) return false;
                    }
                }

                return true;
            });

            // Normalize fields inside _allExams for consistent usage
            _allExams = _allExams.map(exam => {
                const rawStart = exam.start_time || exam.startTime;
                exam._parsedStartTime = rawStart?.toDate ? rawStart.toDate() : new Date();
                
                const rawDuration = exam.duration_minutes ?? exam.duration;
                exam._parsedDuration = (typeof rawDuration === 'number' && !isNaN(rawDuration)) ? rawDuration : 120;
                
                return exam;
            });

            // Calculate statistics
            let berlangsung = 0;
            let belum = 0;
            let selesai = 0;

            _allExams.forEach(exam => {
                const startTime = exam._parsedStartTime;
                const endTime = new Date(startTime.getTime() + exam._parsedDuration * 60000);
                const status = exam.status || '';
                const isCompleted = _finishedSessionIds.has(exam.id) || now >= endTime || status === 'completed' || status === 'ended';

                if (isCompleted) {
                    selesai++;
                } else if (now >= new Date(startTime.getTime() - TOLERANSI_MENIT * 60000)) {
                    berlangsung++;
                } else {
                    belum++;
                }
            });

            // Update statistics in UI
            container.querySelector('#stat-active').textContent = berlangsung;
            container.querySelector('#stat-upcoming').textContent = belum;
            container.querySelector('#stat-completed').textContent = selesai;

            // Render active list
            renderFilteredList();

        } catch(e) {
            console.error(e);
            examList.innerHTML = `<div style="color:red; padding:16px; text-align:center; font-weight:500;">Gagal memproses data ujian: ${e.message}</div>`;
        }
    };

    const loadExams = () => {
        try {
            const now = new Date();
            const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
            const fetchStart = new Date(todayStart.getTime() - 7 * 24 * 60 * 60 * 1000); // 7 hari lalu

            const qExams = query(
                collection(db, 'exams'),
                where('start_time', '>=', Timestamp.fromDate(fetchStart))
            );

            _examsUnsub = onSnapshot(qExams, (snap) => {
                _rawExamsDocs = snap.docs;
                processData();
            }, (err) => {
                console.error("Error fetching exams:", err);
            });

            const qSessions = query(
                collection(db, 'exam_sessions'),
                where('userId', '==', profile.nim)
            );

            _sessionsUnsub = onSnapshot(qSessions, (snap) => {
                _rawSessionsDocs = snap.docs;
                processData();
            }, (err) => {
                console.error("Error fetching sessions:", err);
            });

        } catch(e) {
            console.error(e);
            examList.innerHTML = `<div style="color:red; padding:16px; text-align:center; font-weight:500;">Gagal memulai listener: ${e.message}</div>`;
        }
    };

    // Setup chip filtering event listeners (Instant, flicker-free!)
    const chips = container.querySelectorAll('.filter-chip');
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            chips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            _activeFilter = chip.getAttribute('data-filter');
            renderFilteredList();
        });
    });

    loadExams();

    // ── Listen RTDB untuk notifikasi ujian dimulai ──
    const notifRef = dbRef(rtdb, 'notifications/exam_started');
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
        banner.style.cssText = 'position:fixed;top:16px;left:16px;right:16px;background:#2e7d32;color:white;padding:14px 16px;border-radius:12px;z-index:200;font-size:14px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,0.3);animation: slideUpFade 0.3s;';
        banner.innerHTML = `&#128226; ${data.title || 'Sesi Ujian Dimulai!'}<br><span style="font-weight:normal;font-size:12px;">${data.body || 'Segera masuk ke ujian Anda.'}</span>`;
        document.body.appendChild(banner);
        setTimeout(() => { banner.remove(); }, 6000);
    });

    return container;
}

export function onUnmount() {
    if (_rtdbListener) {
        const notifRef = dbRef(rtdb, 'notifications/exam_started');
        off(notifRef, 'child_added', _rtdbListener);
        _rtdbListener = null;
    }
    if (_examsUnsub) {
        _examsUnsub();
        _examsUnsub = null;
    }
    if (_sessionsUnsub) {
        _sessionsUnsub();
        _sessionsUnsub = null;
    }
}
