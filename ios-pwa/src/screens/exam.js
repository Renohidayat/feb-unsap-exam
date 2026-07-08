import { LocalDB } from '../services/indexeddb.js';
import { AuthService } from '../services/auth.js';
import { db, rtdb } from '../services/firebase.js';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { ref as dbRef, onValue, off } from 'firebase/database';

let visibilityHandler = null;
let pasteHandler = null;
let autoSaveInterval = null;
let timerInterval = null;
let proctorListener = null;
let _autoSubmitOnUnmount = null;

// Cek apakah sudah submitted via sessionStorage (bertahan selama SEB tidak direstart)
function isAlreadySubmitted(examId) {
    return sessionStorage.getItem(`submitted_${examId}`) === 'true' ||
           localStorage.getItem(`exam_submitted_${examId}`) === 'true';
}

function markSubmitted(examId) {
    sessionStorage.setItem(`submitted_${examId}`, 'true');
    localStorage.setItem(`exam_submitted_${examId}`, 'true');
}

export async function render(params) {
    const examId = params?.examId || '';
    const profile = AuthService.getProfile();
    const nim = profile?.nim || AuthService.getCurrentUser() || 'Unknown';
    const courseName = params?.courseName || params?.name || 'Ujian';
    const durasiMenit = parseInt(params?.duration || '90');
    const examCode = params?.examCode || params?.courseCode || '';

    // ── Ambil soal dari Firestore ──
    let questions = [];
    let examTitle = courseName;
    let examKelas = params?.kelas || '';
    try {
        const examSnap = await getDoc(doc(db, 'exams', examId));
        if (examSnap.exists()) {
            const examData = examSnap.data();
            questions = examData.questions || [];
            examTitle = examData.course_name || examData.title || courseName;
            if (Array.isArray(examData.kelas)) examKelas = examData.kelas.join(', ');
            else if (examData.kelas) examKelas = examData.kelas;
        }
    } catch(e) {
        console.error('Gagal ambil soal:', e);
    }

    // ── Session ID konsisten: examId_nim (tidak pakai timestamp) ──
    // Ini memastikan re-entry terdeteksi dan session yang sama digunakan
    const sessionId = `${examId}_${nim}`;
    let heartbeatInterval = null;
    const { setDoc: fsSetDoc, doc: fsDoc, updateDoc: fsUpdateDoc, serverTimestamp: fsServerTimestamp, getDoc: fsGetDoc } = await import('firebase/firestore');
    const { ref: rtdbRef, set: rtdbSet, serverTimestamp: rtdbTimestamp, update: rtdbUpdate } = await import('firebase/database');

    // Cek apakah mahasiswa kembali dari submit screen (tombol Kembali ke Soal)
    const isBackFromSubmit = sessionStorage.getItem(`back_to_exam_${examId}`) === 'true';
    if (isBackFromSubmit) {
        // Hapus flag agar hanya berlaku sekali
        sessionStorage.removeItem(`back_to_exam_${examId}`);
    }

    // ── CEK FIRESTORE DULU sebelum apapun ──
    let blockAccess = false;
    let blockReason = '';
    try {
        const existingSnap = await fsGetDoc(fsDoc(db, 'exam_sessions', sessionId));
        if (existingSnap.exists()) {
            const st = existingSnap.data().status || '';
            if (st === 'submitted' || st === 'completed' || st === 'kicked') {
                blockAccess = true;
                blockReason = 'submitted';
            } else if (st === 'active' && !isBackFromSubmit) {
                // active = sedang dikerjakan, tapi izinkan jika balik dari submit screen
                blockAccess = true;
                blockReason = 'active';
            }
        }
    } catch(e) {
        console.warn('[Exam] Cek server status error:', e);
    }

    // Cek localStorage sebagai fallback (skip jika kembali dari submit)
    if (!blockAccess && !isBackFromSubmit && isAlreadySubmitted(examId)) {
        blockAccess = true;
        blockReason = 'local';
    }

    const showBlockedScreen = (msg = 'Ujian Anda sudah dikumpulkan secara otomatis.') => {
        const blockedEl = document.createElement('div');
        blockedEl.style.cssText = 'position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;';
        blockedEl.innerHTML = `
            <div style="font-size:64px;margin-bottom:16px;">&#x1F512;</div>
            <h2 style="margin-bottom:12px;font-size:22px;">Akses Ditolak</h2>
            <p style="font-size:14px;opacity:0.9;max-width:320px;margin-bottom:24px;line-height:1.6;">
                ${msg}<br><br>
                <strong>Tidak diizinkan masuk kembali ke ujian ini.</strong>
            </p>
            <button onclick="window.appRouter.navigate('/exam-dashboard')" 
                style="background:white;color:#b71c1c;border:none;padding:14px 32px;border-radius:8px;font-size:16px;font-weight:bold;cursor:pointer;">
                Kembali ke Dashboard
            </button>
        `;
        document.body.appendChild(blockedEl);
        return blockedEl;
    };

    if (blockAccess) {
        const msg = blockReason === 'active'
            ? 'Anda keluar dari ujian sebelum selesai. Jawaban yang sudah diisi telah dikumpulkan otomatis.'
            : 'Anda sudah mengumpulkan jawaban ujian ini.';
        const blockedEl = showBlockedScreen(msg);
        // Catat percobaan re-entry
        fsUpdateDoc(fsDoc(db, 'exam_sessions', sessionId), {
            reEntryAttempts: fsServerTimestamp() ? 1 : 1,
            lastReEntryAt: fsServerTimestamp(),
        }).catch(() => {});
        return blockedEl;
    }

    // Cek lama (backup - hapus jika sudah tidak diperlukan)
    try {
        const existingSnap = await fsGetDoc(fsDoc(db, 'exam_sessions', sessionId));
        if (existingSnap.exists()) {
            const existingData = existingSnap.data();
            const existingStatus = existingData.status || '';
            if (existingStatus === 'submitted' || existingStatus === 'completed' || existingStatus === 'kicked') {
                // Tampilkan halaman blokir - jangan lanjutkan ke soal
                const blockedEl = document.createElement('div');
                blockedEl.style.cssText = 'position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;';
                blockedEl.innerHTML = `
                    <div style="font-size:64px;margin-bottom:16px;">&#x1F512;</div>
                    <h2 style="margin-bottom:12px;font-size:22px;">Akses Ditolak</h2>
                    <p style="font-size:14px;opacity:0.9;max-width:320px;margin-bottom:24px;line-height:1.6;">
                        Anda sudah mengumpulkan jawaban ujian ini.<br>
                        <strong>Tidak diizinkan masuk kembali.</strong><br><br>
                        Aktivitas ini dicatat sebagai pelanggaran integritas.
                    </p>
                    <button onclick="window.appRouter.navigate('/exam-dashboard')" 
                        style="background:white;color:#b71c1c;border:none;padding:14px 32px;border-radius:8px;font-size:16px;font-weight:bold;cursor:pointer;">
                        Kembali ke Dashboard
                    </button>
                `;
                document.body.appendChild(blockedEl);
                // Catat percobaan re-entry ke Firestore
                fsUpdateDoc(fsDoc(db, 'exam_sessions', sessionId), {
                    reEntryAttempts: (existingData.reEntryAttempts || 0) + 1,
                    lastReEntryAt: fsServerTimestamp(),
                }).catch(() => {});
                return blockedEl;
            }
        }
    } catch(e) {
        console.warn('[Exam] Cek existing session error:', e);
    }

    try {
        // Tulis session baru dengan status 'active' (sesuai dengan Android)
        // 'active' berarti sedang dikerjakan — jika keluar dan masuk lagi akan diblokir
        await fsSetDoc(fsDoc(db, 'exam_sessions', sessionId), {
            examId,
            userId: nim,
            nim,
            studentName: profile?.displayName || nim,
            className: profile?.className || '',
            jurusan: profile?.jurusan || '',
            courseName: examTitle,
            platform: 'ios_seb',
            status: 'active',  // KUNCI: siapapun yang masuk lagi akan diblokir (disamakan dengan Android)
            startTime: fsServerTimestamp(),
            progress: 0,
            totalQuestions: questions.length,
            violationCount: 0,
            reEntryAttempts: 0,
        });

        // Tulis ke RTDB live_sessions untuk heartbeat
        await rtdbUpdate(rtdbRef(rtdb, `live_sessions/${sessionId}`), {
            userId: nim,
            examId,
            courseName: examTitle,
            platform: 'ios_seb',
            status: 'active',
            last_seen: rtdbTimestamp(),
        });

        // Inisialisasi violation_stream
        await rtdbUpdate(rtdbRef(rtdb, `violation_stream/${sessionId}/${nim}`), {
            level: 0,
            last_violation: '',
            timestamp: rtdbTimestamp(),
        });

        // Kirim heartbeat setiap 5 detik agar tidak terdeteksi offline
        let lastHeartbeatMs = 0;
        let lastFsSyncMs = 0;
        
        window._sendHeartbeatExam = async () => {
            const nowMs = Date.now();
            if (nowMs - lastHeartbeatMs < 4000) return; // Throttle 4 detik
            lastHeartbeatMs = nowMs;
            
            try {
                const answeredNow = Object.values(answers).filter(v => typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined).length;
                
                // Update RTDB (Ringan)
                rtdbUpdate(rtdbRef(rtdb, `live_sessions/${sessionId}`), {
                    last_seen: nowMs,
                    progress: answeredNow,
                    totalQuestions: questions.length,
                    status: 'active',
                }).catch(() => {});
                
                // Update Firestore (Hemat kuota, tiap 15 detik saja)
                if (nowMs - lastFsSyncMs > 15000) {
                    lastFsSyncMs = nowMs;
                    fsUpdateDoc(fsDoc(db, 'exam_sessions', sessionId), {
                        progress: answeredNow,
                        totalQuestions: questions.length,
                    }).catch(() => {});
                }
            } catch(e) { console.warn('Heartbeat error:', e); }
        };

        heartbeatInterval = setInterval(window._sendHeartbeatExam, 5000);
        
        // Pemicu interaksi agar iOS Safari tidak menidurkan interval
        document.addEventListener('touchstart', window._sendHeartbeatExam, { passive: true });
        document.addEventListener('scroll', window._sendHeartbeatExam, { passive: true, capture: true });

        console.log('[Exam] Session registered to live monitoring:', sessionId);
    } catch(e) {
        console.error('Gagal daftarkan session ke monitoring:', e);
    }

    if (questions.length === 0) {
        const errEl = document.createElement('div');
        errEl.className = 'screen center-content';
        errEl.innerHTML = `<div class="card" style="text-align:center; padding:32px;">
            <div style="font-size:48px; margin-bottom:12px;">&#128683;</div>
            <h3>Soal tidak tersedia</h3>
            <p style="color:#666;">Ujian belum memiliki soal atau gagal dimuat.</p>
            <button class="btn btn-secondary" onclick="window.appRouter.goBack()">Kembali</button>
        </div>`;
        return errEl;
    }

    let currentQIndex = 0;
    let answers = {}; // { questionIndex: value }
    let violations = 0;
    let sessionStartTime = Date.now();

    // ── Load jawaban tersimpan dari IndexedDB ──
    try {
        for (let i = 0; i < questions.length; i++) {
            const saved = await LocalDB.getAnswer(examId, `q_${i}`);
            if (saved !== null && saved !== undefined) answers[i] = saved;
        }
    } catch(e) { console.warn('IndexedDB load error:', e); }

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.padding = '0';
    container.style.backgroundColor = '#f8fafc';
    container.style.overflowY = 'hidden'; // Mencegah konten utama terdorong ke bawah layar

    // Watermark
    const watermark = document.createElement('div');
    watermark.className = 'watermark-overlay';
    for (let i = 0; i < 6; i++) {
        watermark.innerHTML += `<div class="watermark-text">${profile?.displayName || 'Mahasiswa'} - ${nim}</div>`;
    }
    container.appendChild(watermark);

    // Generate badge HTML dynamically
    let badgeHtml = '';
    if (examCode) {
        badgeHtml = `
            <div style="padding:4px 8px; background:rgba(238, 145, 8, 0.12); border:1px solid rgba(238, 145, 8, 0.25); border-radius:8px; color:#EE9108; font-size:11px; font-weight:bold; text-transform:uppercase; flex-shrink:0;">
                ${examCode}
            </div>
        `;
    }

    const layout = document.createElement('div');
    layout.style.cssText = 'display:flex; flex-direction:column; height:100vh; position:relative; z-index:1; background:#f8fafc;';
    layout.innerHTML = `
        <header style="background:#090722; color:white; padding:16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 8px rgba(0,0,0,0.15); flex-shrink:0; position:relative; z-index:10;">
            <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:0; margin-right:12px;">
                <div id="course-badge-container">${badgeHtml}</div>
                <h3 style="margin:0; font-size:14px; color:white; font-weight:bold; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1;">${examTitle}</h3>
            </div>
            <div style="display:flex; align-items:center; gap:14px; flex-shrink:0;">
                <!-- Calculator Button -->
                <button id="calc-toggle-btn" style="background:none; border:none; color:white; font-size:22px; cursor:pointer; display:flex; align-items:center; padding:4px; -webkit-tap-highlight-color:transparent;" title="Buka Kalkulator">🎛️</button>
                
                <!-- Timer -->
                <div style="display:flex; align-items:center; gap:4px;">
                    <span style="color:#ee9108; font-size:16px; display:flex; align-items:center;">⏱️</span>
                    <span id="timer" style="font-size:18px; font-weight:bold; color:#ee9108; font-family:monospace; line-height:1;">--:--:--</span>
                </div>
            </div>
        </header>

        <!-- Navigator soal -->
        <div id="q-nav" style="background:#E8EAF6; padding:8px 12px; display:flex; gap:6px; flex-shrink:0; overflow-x:auto; border-bottom:1px solid #d2d4e4;"></div>

        <main style="flex:1; overflow-y:auto; padding:16px; background:#f8fafc;">
            <!-- Nomor soal -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span id="q-nomor" style="font-size:13px; font-weight:bold; color:#090722;">Soal 1</span>
                    <span id="q-counter" style="font-size:12px; color:#64748b; font-weight:500;">(Soal 1 dari ${questions.length})</span>
                </div>
                <span id="q-bobot" style="font-size:12px; color:#888;"></span>
            </div>

            <!-- Teks soal -->
            <div class="card" style="margin-bottom:12px; padding:16px;">
                <p id="q-text" style="font-size:15px; line-height:1.7; user-select:none; -webkit-user-select:none; margin:0;"></p>
                <!-- Gambar soal (Cloudinary) -->
                <div id="q-image-container" style="margin-top:12px; display:none;">
                    <img id="q-image" src="" alt="Gambar soal"
                        style="max-width:100%; border-radius:8px; border:1px solid #e0e0e0; object-fit:contain; max-height:300px;"
                        onerror="this.style.display='none'">
                </div>
            </div>

            <!-- Area jawaban (pilgan atau essay) -->
            <div id="answer-container"></div>

            <div id="save-status" style="font-size:12px; color:#4caf50; text-align:right; min-height:16px; margin-top:4px;"></div>
        </main>

        <footer style="background:white; border-top:1px solid #e0e0e0; padding:12px 16px; padding-bottom:calc(12px + env(safe-area-inset-bottom)); display:flex; justify-content:space-between; align-items:center; flex-shrink:0; position:relative; z-index:10;">
            <button id="prev-btn" class="btn btn-secondary" style="width:auto; padding:10px 20px; text-transform:none; border-color:#090722; color:#090722;" disabled>← Sebelumnya</button>
            <button id="submit-btn" class="btn" style="width:auto; padding:10px 20px; background:#e53935; color:white; border:none; display:none; text-transform:none;">Kumpulkan</button>
            <button id="next-btn" class="btn btn-primary" style="width:auto; padding:10px 20px; text-transform:none; background:linear-gradient(135deg, #090722, #ee9108);">Selanjutnya →</button>
        </footer>

        <!-- Floating Calculator Overlay -->
        <div id="calculator-overlay" style="display:none; position:absolute; left:20px; top:80px; width:260px; background:#1e1e2f; border:1.5px solid #3a3a4f; border-radius:14px; box-shadow:0 8px 32px rgba(0,0,0,0.5); z-index:9999; font-family:sans-serif; user-select:none; -webkit-user-select:none;">
            <!-- Header/Draggable Bar -->
            <div id="calc-header" style="background:#2d2d3f; padding:10px 14px; border-top-left-radius:12px; border-top-right-radius:12px; display:flex; justify-content:space-between; align-items:center; cursor:move; color:white; font-size:13px; font-weight:bold;">
                <span style="display:flex; align-items:center; gap:6px;">🎛️ Kalkulator</span>
                <button id="calc-close-btn" style="background:none; border:none; color:#ff5252; font-size:18px; cursor:pointer; font-weight:bold; padding:0 4px; display:flex; align-items:center; -webkit-tap-highlight-color:transparent;">✕</button>
            </div>
            <!-- Screen Display -->
            <div style="padding:14px;">
                <div id="calc-display" style="background:#0f0f15; color:#00ff66; padding:12px; text-align:right; font-size:24px; font-weight:bold; border-radius:8px; overflow-x:auto; font-family:monospace; min-height:48px; border:1px solid #2d2d3f; direction:ltr; white-space:nowrap;">0</div>
            </div>
            <!-- Keypad Buttons -->
            <div style="padding:8px 12px 14px; display:grid; grid-template-columns: repeat(4, 1fr); gap:8px;">
                <button class="calc-btn fn" data-val="sin">sin</button>
                <button class="calc-btn fn" data-val="cos">cos</button>
                <button class="calc-btn fn" data-val="tan">tan</button>
                <button class="calc-btn" data-val="C" style="background:#d32f2f; color:white;">C</button>
                
                <button class="calc-btn" data-val="7">7</button>
                <button class="calc-btn" data-val="8">8</button>
                <button class="calc-btn" data-val="9">9</button>
                <button class="calc-btn" data-val="÷" style="background:#ee9108; color:white;">÷</button>
                
                <button class="calc-btn" data-val="4">4</button>
                <button class="calc-btn" data-val="5">5</button>
                <button class="calc-btn" data-val="6">6</button>
                <button class="calc-btn" data-val="×" style="background:#ee9108; color:white;">×</button>
                
                <button class="calc-btn" data-val="1">1</button>
                <button class="calc-btn" data-val="2">2</button>
                <button class="calc-btn" data-val="3">3</button>
                <button class="calc-btn" data-val="-" style="background:#ee9108; color:white;">-</button>
                
                <button class="calc-btn" data-val="0">0</button>
                <button class="calc-btn" data-val=".">.</button>
                <button class="calc-btn" data-val="=" style="background:#4caf50; color:white;">=</button>
                <button class="calc-btn" data-val="+" style="background:#ee9108; color:white;">+</button>
            </div>
        </div>
    `;
    container.appendChild(layout);

    const qCounter = layout.querySelector('#q-counter');
    const qNomor = layout.querySelector('#q-nomor');
    const qBobot = layout.querySelector('#q-bobot');
    const qText = layout.querySelector('#q-text');
    const qImageContainer = layout.querySelector('#q-image-container');
    const qImage = layout.querySelector('#q-image');
    const answerContainer = layout.querySelector('#answer-container');
    const saveStatus = layout.querySelector('#save-status');
    const prevBtn = layout.querySelector('#prev-btn');
    const nextBtn = layout.querySelector('#next-btn');
    const submitBtn = layout.querySelector('#submit-btn');
    const qNav = layout.querySelector('#q-nav');
    const timerEl = layout.querySelector('#timer');
    const calcToggleBtn = layout.querySelector('#calc-toggle-btn');
    const calcCloseBtn = layout.querySelector('#calc-close-btn');
    const calcOverlay = layout.querySelector('#calculator-overlay');

    // ── Toggle calculator visibility ──
    calcToggleBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (calcOverlay.style.display === 'none') {
            calcOverlay.style.display = 'block';
            if (!calcOverlay.style.left) {
                calcOverlay.style.left = '20px';
                calcOverlay.style.top = '80px';
            }
        } else {
            calcOverlay.style.display = 'none';
        }
    });

    calcCloseBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        calcOverlay.style.display = 'none';
    });

    // ── Dragging logic for calculator ──
    const calcHeader = layout.querySelector('#calc-header');
    let isDragging = false;
    let startX = 0, startY = 0;
    let initialX = 0, initialY = 0;

    const dragStart = (e) => {
        isDragging = true;
        const clientX = e.type === 'touchstart' ? e.touches[0].clientX : e.clientX;
        const clientY = e.type === 'touchstart' ? e.touches[0].clientY : e.clientY;
        startX = clientX;
        startY = clientY;
        initialX = calcOverlay.offsetLeft;
        initialY = calcOverlay.offsetTop;
    };

    const dragMove = (e) => {
        if (!isDragging) return;
        if (e.cancelable) e.preventDefault();
        const clientX = e.type === 'touchmove' ? e.touches[0].clientX : e.clientX;
        const clientY = e.type === 'touchmove' ? e.touches[0].clientY : e.clientY;
        const dx = clientX - startX;
        const dy = clientY - startY;
        calcOverlay.style.left = `${initialX + dx}px`;
        calcOverlay.style.top = `${initialY + dy}px`;
    };

    const dragEnd = () => {
        isDragging = false;
    };

    calcHeader.addEventListener('mousedown', dragStart);
    document.addEventListener('mousemove', dragMove);
    document.addEventListener('mouseup', dragEnd);

    calcHeader.addEventListener('touchstart', dragStart, { passive: true });
    document.addEventListener('touchmove', dragMove, { passive: false });
    document.addEventListener('touchend', dragEnd);

    // ── Calculator Arithmetic/Evaluation Logic ──
    let calcDisplayVal = '0';
    const calcDisplay = layout.querySelector('#calc-display');

    const updateCalcDisplay = () => {
        calcDisplay.textContent = calcDisplayVal;
    };

    const evaluateExpression = (expr) => {
        let s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/\s+/g, '');
        
        // Auto-close unclosed parentheses
        let openBrackets = 0;
        let closeBrackets = 0;
        for (let i = 0; i < s.length; i++) {
            if (s[i] === '(') openBrackets++;
            if (s[i] === ')') closeBrackets++;
        }
        if (openBrackets > closeBrackets) {
            s += ')'.repeat(openBrackets - closeBrackets);
        }

        try {
            const parseMath = (str) => {
                let temp = str;
                let pattern = /(sin|cos|tan)\(([^()]+)\)/g;
                let matches = true;
                let limit = 0;
                while (matches && limit < 10) {
                    matches = false;
                    temp = temp.replace(pattern, (match, func, valExpr) => {
                        matches = true;
                        const val = evalSafe(valExpr);
                        if (val === null) return 'NaN';
                        const rad = val * Math.PI / 180;
                        if (func === 'sin') return Math.sin(rad);
                        if (func === 'cos') return Math.cos(rad);
                        if (func === 'tan') {
                            if (Math.abs((val - 90) % 180) < 0.0001) return 'Infinity';
                            return Math.tan(rad);
                        }
                        return '0';
                    });
                    limit++;
                }
                return evalSafe(temp);
            };

            const evalSafe = (mathStr) => {
                const clean = mathStr.replace(/[^0-9+\-*/.()]/g, '');
                if (clean !== mathStr) return null;
                try {
                    const fn = new Function(`return (${clean})`);
                    return fn();
                } catch {
                    return null;
                }
            };

            const res = parseMath(s);
            if (res === null || isNaN(res) || !isFinite(res)) {
                return 'Error';
            }
            if (Number.isInteger(res)) {
                return res.toString();
            } else {
                return parseFloat(res.toFixed(4)).toString();
            }
        } catch {
            return 'Error';
        }
    };

    layout.querySelectorAll('.calc-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const val = btn.getAttribute('data-val');
            if (val === 'C') {
                calcDisplayVal = '0';
            } else if (val === '=') {
                calcDisplayVal = evaluateExpression(calcDisplayVal);
            } else if (val === 'sin' || val === 'cos' || val === 'tan') {
                if (calcDisplayVal === '0' || calcDisplayVal === 'Error') {
                    calcDisplayVal = val + '(';
                } else {
                    calcDisplayVal += val + '(';
                }
            } else {
                if (calcDisplayVal === '0' || calcDisplayVal === 'Error') {
                    if (val === '+' || val === '-' || val === '×' || val === '÷') {
                        calcDisplayVal = '0' + val;
                    } else {
                        calcDisplayVal = val;
                    }
                } else {
                    calcDisplayVal += val;
                }
            }
            updateCalcDisplay();
        });
    });

    // ── Dismiss keyboard when tapping outside input fields ──
    layout.addEventListener('click', (e) => {
        if (e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'INPUT' && !e.target.closest('#calculator-overlay') && !e.target.closest('.dismiss-kbd-btn')) {
            if (document.activeElement && (document.activeElement.tagName === 'TEXTAREA' || document.activeElement.tagName === 'INPUT')) {
                document.activeElement.blur();
            }
        }
    });

    // ── Navigator tombol soal ──
    const renderNav = () => {
        qNav.innerHTML = '';
        questions.forEach((_, i) => {
            const btn = document.createElement('button');
            btn.textContent = i + 1;
            const answered = answers[i] !== undefined && answers[i] !== '' &&
                (typeof answers[i] !== 'object' || answers[i] !== null);
            btn.style.cssText = `width:32px; height:32px; border-radius:6px; border:1.5px solid #090722;
                background:${i === currentQIndex ? '#090722' : answered ? '#C5CAE9' : 'white'};
                color:${i === currentQIndex ? 'white' : '#090722'}; font-size:13px; font-weight:bold;
                cursor:pointer; flex-shrink:0;`;
            btn.addEventListener('click', () => loadQuestion(i));
            qNav.appendChild(btn);
        });
    };

    // ── Render area jawaban berdasarkan tipe soal ──
    const renderAnswerArea = (q, index) => {
        answerContainer.innerHTML = '';
        const tipe = q.tipe || 'essay';
        const savedAnswer = answers[index];

        if (tipe === 'pilgan') {
            const pilihan = q.pilihan || {};
            const opts = ['a', 'b', 'c', 'd'];
            opts.forEach(opt => {
                if (!pilihan[opt]) return;
                const label = document.createElement('label');
                label.style.cssText = `display:flex; align-items:flex-start; gap:12px; padding:12px 16px;
                    border:2px solid ${savedAnswer === opt ? '#ee9108' : '#e0e0e0'};
                    border-radius:10px; margin-bottom:8px; cursor:pointer;
                    background:${savedAnswer === opt ? '#fffdf5' : 'white'}; transition:all 0.15s;`;
                label.innerHTML = `
                    <input type="radio" name="pilgan_${index}" value="${opt}"
                        ${savedAnswer === opt ? 'checked' : ''}
                        style="margin-top:3px; flex-shrink:0; width:16px; height:16px;">
                    <span><strong style="color:#ee9108; text-transform:uppercase;">${opt}.</strong>
                    ${pilihan[opt]}</span>`;
                label.addEventListener('change', () => {
                    answers[index] = opt;
                    renderAnswerArea(q, index);
                    renderNav();
                    saveCurrentAnswer();
                });
                answerContainer.appendChild(label);
            });
        } else {
            // Essay / perhitungan / uraian — textarea dengan tombol sembunyikan keyboard
            const textareaWrapper = document.createElement('div');
            textareaWrapper.style.cssText = 'position:relative; width:100%; display:block;';
            
            const textarea = document.createElement('textarea');
            textarea.className = 'form-input';
            textarea.style.cssText = 'height:220px; resize:none; font-family:inherit; font-size:14px; line-height:1.6; padding-bottom:44px; width:100%; display:block;';
            textarea.placeholder = tipe === 'perhitungan'
                ? 'Tuliskan langkah-langkah perhitungan di sini...'
                : 'Ketik jawaban Anda di sini...';
            textarea.value = savedAnswer || '';
            
            const dismissKbdBtn = document.createElement('button');
            dismissKbdBtn.className = 'dismiss-kbd-btn';
            dismissKbdBtn.style.cssText = 'position:absolute; bottom:10px; right:10px; background:#ee9108; color:white; border:none; padding:6px 12px; border-radius:8px; font-size:12px; font-weight:bold; cursor:pointer; box-shadow:0 2px 6px rgba(238,145,8,0.3); display:flex; align-items:center; gap:4px; z-index:5; -webkit-tap-highlight-color:transparent;';
            dismissKbdBtn.innerHTML = '✓ Selesai';
            
            textarea.addEventListener('input', () => {
                answers[index] = textarea.value;
                saveStatus.textContent = 'Mengetik...';
                renderNav();
            });
            
            dismissKbdBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                textarea.blur();
            });
            
            textareaWrapper.appendChild(textarea);
            textareaWrapper.appendChild(dismissKbdBtn);
            answerContainer.appendChild(textareaWrapper);
        }
    };

    // ── Load soal ──
    const loadQuestion = async (index) => {
        await saveCurrentAnswer();
        currentQIndex = index;
        const q = questions[index];

        qCounter.textContent = `Soal ${index + 1} dari ${questions.length}`;
        qNomor.textContent = `Soal ${q.nomor || (index + 1)}`;
        qBobot.textContent = q.bobot ? `Bobot: ${q.bobot}` : '';
        qText.textContent = q.teks_soal || '';

        // Gambar soal dari Cloudinary
        if (q.gambar_url) {
            qImage.src = q.gambar_url;
            qImageContainer.style.display = 'block';
        } else {
            qImageContainer.style.display = 'none';
            qImage.src = '';
        }

        renderAnswerArea(q, index);
        renderNav();

        prevBtn.disabled = index === 0;
        if (index === questions.length - 1) {
            nextBtn.style.display = 'none';
            submitBtn.style.display = 'inline-flex';
        } else {
            nextBtn.style.display = 'inline-flex';
            submitBtn.style.display = 'none';
        }
        saveStatus.textContent = '';
    };

    // ── Simpan jawaban ke IndexedDB ──
    const saveCurrentAnswer = async () => {
        const q = questions[currentQIndex];
        if (!q) return;
        const val = answers[currentQIndex];
        if (val !== undefined) {
            try {
                await LocalDB.saveAnswer(examId, `q_${currentQIndex}`, val);
                saveStatus.textContent = '&#128190; Tersimpan otomatis';
                setTimeout(() => { if (saveStatus) saveStatus.textContent = ''; }, 2000);

                // Sinkronisasi progress real-time ke dosen (hemat fs)
                const answeredNow = Object.values(answers).filter(v => typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined).length;
                rtdbUpdate(rtdbRef(rtdb, `live_sessions/${sessionId}`), {
                    progress: answeredNow,
                    last_seen: Date.now(),
                }).catch(() => {});
                // Panggil heartbeat utama untuk atur sinkronisasi fs yang di-throttle
                if (window._sendHeartbeatExam) window._sendHeartbeatExam();

            } catch(e) { console.warn('Simpan gagal:', e); }
        }
    };

    // ── Timer countdown ──
    const endTime = Date.now() + durasiMenit * 60 * 1000;
    const updateTimer = () => {
        const remaining = Math.max(0, endTime - Date.now());
        const h = Math.floor(remaining / 3600000);
        const m = Math.floor((remaining % 3600000) / 60000);
        const s = Math.floor((remaining % 60000) / 1000);
        
        let displayStr;
        if (h > 0) {
            displayStr = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
        } else {
            displayStr = `${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
        }
        timerEl.textContent = displayStr;
        timerEl.style.color = remaining < 300000 ? '#f44336' : '#ee9108';
        if (remaining === 0) {
            clearInterval(timerInterval);
            timerEl.textContent = '00:00';
            // Auto-submit
            submitExam();
        }
    };
    timerInterval = setInterval(updateTimer, 1000);
    updateTimer();

    // ── Submit ke Firestore ──
    const submitExam = async () => {
        if (isAlreadySubmitted(examId)) return; // Jangan dobel
        markSubmitted(examId);
        await saveCurrentAnswer();
        clearInterval(heartbeatInterval);
        const allAnswers = {};
        for (let i = 0; i < questions.length; i++) {
            allAnswers[`q_${i}`] = answers[i] || '';
        }
        const answeredCount = Object.values(allAnswers).filter(v => typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined).length;

        try {
            await fsUpdateDoc(fsDoc(db, 'exam_sessions', sessionId), {
                status: 'completed',
                endTime: fsServerTimestamp(),
                submittedAt: fsServerTimestamp(),
                totalAnswered: answeredCount,
                violationCount: violations,
            });
            
            const answerPromises = Object.entries(allAnswers).map(([qId, val]) => {
                return fsSetDoc(fsDoc(db, 'exam_sessions', sessionId, 'answers', `${nim}_${qId}`), {
                    question_id: qId,
                    answer: val || '',
                    timestamp: fsServerTimestamp()
                });
            });
            await Promise.all(answerPromises);
            await rtdbUpdate(rtdbRef(rtdb, `live_sessions/${sessionId}`), {
                status: 'completed',
                last_seen: rtdbTimestamp(),
            });
        } catch(e) { console.warn('Update session error:', e); }

        window.appRouter.navigate('/submit', {
            examId,
            sessionId,
            courseName: examTitle,
            totalQuestions: questions.length,
            answeredCount,
            violations,
            answers: allAnswers,
            duration: durasiMenit,
        });
    };

    // ── Fungsi doAutoSubmit — submit tanpa navigasi ke /submit screen ──
    const doAutoSubmit = async (reason = 'seb_exit') => {
        if (isAlreadySubmitted(examId)) return;
        markSubmitted(examId); // Set dulu sebelum async agar tidak race condition

        await saveCurrentAnswer();
        const allAnswers = {};
        for (let i = 0; i < questions.length; i++) {
            allAnswers[`q_${i}`] = answers[i] || '';
        }
        const answeredNow = Object.values(allAnswers).filter(v => typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined).length;

        try {
            await fsSetDoc(fsDoc(db, 'exam_sessions', sessionId), {
                examId,
                userId: nim,
                nim,
                studentName: profile?.displayName || nim,
                className: profile?.className || '',
                jurusan: profile?.jurusan || '',
                courseName: examTitle,
                platform: 'ios_seb',
                status: 'completed',
                totalAnswered: answeredNow,
                totalQuestions: questions.length,
                violationCount: violations,
                autoSubmitted: true,
                autoSubmitReason: reason,
                endTime: fsServerTimestamp(),
                submittedAt: fsServerTimestamp(),
            }, { merge: true });
            
            const answerPromises = Object.entries(allAnswers).map(([qId, val]) => {
                return fsSetDoc(fsDoc(db, 'exam_sessions', sessionId, 'answers', `${nim}_${qId}`), {
                    question_id: qId,
                    answer: val || '',
                    timestamp: fsServerTimestamp()
                });
            });
            await Promise.all(answerPromises);

            clearInterval(heartbeatInterval);
            await rtdbUpdate(rtdbRef(rtdb, `live_sessions/${sessionId}`), {
                status: 'completed',
                last_seen: rtdbTimestamp(),
            }).catch(() => {});
            console.log(`[Exam] Auto-submit berhasil: ${reason}`);
        } catch(e) {
            console.error('[Exam] Auto-submit gagal:', e);
        }
    };

    // Expose untuk onUnmount
    _autoSubmitOnUnmount = () => doAutoSubmit('unmount_exit');

    // Events
    prevBtn.addEventListener('click', () => loadQuestion(currentQIndex - 1));
    nextBtn.addEventListener('click', () => loadQuestion(currentQIndex + 1));
    submitBtn.addEventListener('click', submitExam);

    // ── Security: blokir paste ──
    pasteHandler = (e) => {
        e.preventDefault();
        alert('\u26A0\uFE0F Copy-Paste dinonaktifkan saat ujian!');
        violations++;
        logViolation('paste_attempt');
    };
    document.addEventListener('paste', pasteHandler);

    // ── AUTO-SUBMIT saat keluar SEB / swap app / minimize ──
    visibilityHandler = () => {
        if (document.hidden) {
            violations++;
            logViolation('seb_exit_autosubmit', 'Auto-submit: mahasiswa keluar SEB saat ujian berlangsung');
            doAutoSubmit('seb_exit');
        } else {
            // Mahasiswa kembali ke SEB setelah keluar
            // Selalu blokir - karena status sudah locked/submitted
            showBlockedScreen('Anda keluar dari ujian. Jawaban telah dikumpulkan otomatis.');
        }
    };
    document.addEventListener('visibilitychange', visibilityHandler);

    // ── Auto-save tiap 10 detik ──
    autoSaveInterval = setInterval(saveCurrentAnswer, 10000);

    // ── Proctor Commands: WARN / BLUR / KILL via RTDB ──
    const proctorRef = dbRef(rtdb, `proctor_commands/${examId}/${nim}`);
    proctorListener = onValue(proctorRef, (snapshot) => {
        const cmd = snapshot.val();
        if (!cmd || !cmd.command) return;

        const cmdTime = cmd.timestamp || 0;
        // Abaikan perintah lama (> 30 detik sebelum page load)
        if (Date.now() - cmdTime > 30000) return;

        console.log('[Proctor] Command received:', cmd.command);

        switch (cmd.command) {
            case 'WARN': {
                // Tampilkan peringatan dari pengawas
                const warnBanner = document.createElement('div');
                warnBanner.style.cssText = `
                    position:fixed; top:0; left:0; right:0; z-index:9999;
                    background:#e53935; color:white; padding:16px;
                    text-align:center; font-size:15px; font-weight:bold;
                    box-shadow:0 4px 12px rgba(0,0,0,0.3);
                `;
                warnBanner.innerHTML = `
                    \u26A0\uFE0F PERINGATAN DARI PENGAWAS: ${cmd.message || 'Harap perhatikan aturan ujian!'}
                    <button onclick="this.parentElement.remove()" style="margin-left:16px; background:rgba(255,255,255,0.3); border:none; color:white; padding:4px 12px; border-radius:4px; cursor:pointer;">OK</button>
                `;
                document.body.appendChild(warnBanner);
                violations++;
                logViolation('proctor_warn', cmd.message);
                break;
            }
            case 'BLUR': {
                // Blur/sembunyikan layar ujian
                const blurOverlay = document.createElement('div');
                blurOverlay.id = 'proctor-blur';
                blurOverlay.style.cssText = `
                    position:fixed; inset:0; z-index:9998;
                    background:rgba(0,0,0,0.85);
                    display:flex; align-items:center; justify-content:center;
                    color:white; font-size:18px; text-align:center;
                `;
                blurOverlay.innerHTML = `
                    <div>
                        <div style="font-size:48px; margin-bottom:16px;">\u26D4</div>
                        <p style="font-weight:bold;">Akses Diblokir Sementara</p>
                        <p style="font-size:14px; opacity:0.8;">Pengawas sedang meninjau aktivitas Anda.<br>Tunggu hingga pengawas mengaktifkan kembali.</p>
                    </div>
                `;
                // Hapus overlay blur yang ada sebelumnya
                document.getElementById('proctor-blur')?.remove();
                document.body.appendChild(blurOverlay);
                violations++;
                logViolation('proctor_blur', cmd.message);
                break;
            }
            case 'UNBLUR': {
                document.getElementById('proctor-blur')?.remove();
                break;
            }
            case 'KILL': {
                // Hentikan ujian paksa
                clearInterval(timerInterval);
                clearInterval(autoSaveInterval);
                document.getElementById('proctor-blur')?.remove();
                const killOverlay = document.createElement('div');
                killOverlay.style.cssText = `
                    position:fixed; inset:0; z-index:9999;
                    background:#b71c1c; color:white;
                    display:flex; align-items:center; justify-content:center;
                    flex-direction:column; text-align:center; padding:32px;
                `;
                killOverlay.innerHTML = `
                    <div style="font-size:64px; margin-bottom:16px;">\u274C</div>
                    <h2>Ujian Dihentikan</h2>
                    <p style="font-size:14px; opacity:0.9; margin-bottom:24px;">
                        ${cmd.message || 'Ujian Anda telah dihentikan oleh pengawas karena pelanggaran.'}
                    </p>
                    <p style="font-size:12px; opacity:0.7;">Hubungi pengawas untuk informasi lebih lanjut.</p>
                `;
                document.body.appendChild(killOverlay);
                logViolation('proctor_kill', cmd.message);
                break;
            }
        }
    });

    // Log ke Firestore + update violation level di RTDB
    const logViolation = async (type, message = '') => {
        try {
            const { collection, addDoc } = await import('firebase/firestore');
            await addDoc(collection(db, 'violations'), {
                examId,
                sessionId,
                nim,
                type,
                message: message || '',
                timestamp: Timestamp.now(),
                platform: 'ios_seb',
            });

            // Update violation level di RTDB agar muncul di live monitoring
            const level = Math.min(violations, 3);
            await rtdbUpdate(rtdbRef(rtdb, `violation_stream/${sessionId}/${nim}`), {
                level,
                last_violation: type,
                timestamp: rtdbTimestamp(),
            });

            // Update progress di exam_sessions Firestore
            const answeredNow = Object.values(answers).filter(v => v !== '' && v !== null && v !== undefined).length;
            await fsUpdateDoc(fsDoc(db, 'exam_sessions', sessionId), {
                violationCount: violations,
                progress: answeredNow,
            }).catch(() => {});
        } catch(e) { console.warn('Log violation error:', e); }
    };

    // Muat soal pertama
    await loadQuestion(0);

    return container;
}

export function onUnmount() {
    // Saat halaman soal di-unmount (navigasi ke luar /exam tanpa submit)
    // Trigger auto-submit jika belum submitted
    if (typeof _autoSubmitOnUnmount === 'function') {
        _autoSubmitOnUnmount();
    }

    if (pasteHandler) document.removeEventListener('paste', pasteHandler);
    if (visibilityHandler) document.removeEventListener('visibilitychange', visibilityHandler);
    if (window._sendHeartbeatExam) {
        document.removeEventListener('touchstart', window._sendHeartbeatExam);
        document.removeEventListener('scroll', window._sendHeartbeatExam, { capture: true });
        delete window._sendHeartbeatExam;
    }
    if (autoSaveInterval) clearInterval(autoSaveInterval);
    if (timerInterval) clearInterval(timerInterval);
    if (heartbeatInterval) clearInterval(heartbeatInterval);
    if (proctorListener) {
        proctorListener();
        proctorListener = null;
    }
    document.getElementById('proctor-blur')?.remove();
    pasteHandler = null;
    visibilityHandler = null;
    autoSaveInterval = null;
    timerInterval = null;
    heartbeatInterval = null;
    _autoSubmitOnUnmount = null;
}
