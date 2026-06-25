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
            } else if (st === 'locked' && !isBackFromSubmit) {
                // locked = sedang dikerjakan, tapi izinkan jika balik dari submit screen
                blockAccess = true;
                blockReason = 'locked';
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
        const msg = blockReason === 'locked'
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
        // Tulis session baru dengan status 'locked'
        // 'locked' berarti sedang dikerjakan — jika keluar dan masuk lagi akan diblokir
        await fsSetDoc(fsDoc(db, 'exam_sessions', sessionId), {
            examId,
            userId: nim,
            nim,
            studentName: profile?.displayName || nim,
            className: profile?.className || '',
            jurusan: profile?.jurusan || '',
            courseName: examTitle,
            platform: 'ios_seb',
            status: 'locked',  // KUNCI: siapapun yang masuk lagi akan diblokir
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

        // Kirim heartbeat setiap 10 detik dengan Unix timestamp
        heartbeatInterval = setInterval(async () => {
            try {
                const nowMs = Date.now();
                await rtdbSet(rtdbRef(rtdb, `live_sessions/${sessionId}/last_seen`), nowMs);
                // Update progress sekaligus
                const answeredNow = Object.values(answers).filter(v => typeof v === 'string' ? v.trim() !== '' : v !== null && v !== undefined).length;
                await rtdbUpdate(rtdbRef(rtdb, `live_sessions/${sessionId}`), {
                    last_seen: nowMs,
                    progress: answeredNow,
                    totalQuestions: questions.length,
                    status: 'active',
                }).catch(() => {});
                // Juga sync progress ke Firestore exam_sessions agar admin panel bisa baca
                await fsUpdateDoc(fsDoc(db, 'exam_sessions', sessionId), {
                    progress: answeredNow,
                    totalQuestions: questions.length,
                }).catch(() => {});
            } catch(e) { console.warn('Heartbeat error:', e); }
        }, 10000);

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

    // Watermark
    const watermark = document.createElement('div');
    watermark.className = 'watermark-overlay';
    for (let i = 0; i < 6; i++) {
        watermark.innerHTML += `<div class="watermark-text">${nim} - ${new Date().toLocaleDateString('id-ID')}</div>`;
    }
    container.appendChild(watermark);

    const layout = document.createElement('div');
    layout.style.cssText = 'display:flex; flex-direction:column; height:100vh; position:relative; z-index:1;';
    layout.innerHTML = `
        <header style="background:#1A237E; color:white; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 4px rgba(0,0,0,0.15); flex-shrink:0;">
            <div>
                <h3 style="margin:0; font-size:15px;">${courseName}</h3>
                <span id="q-counter" style="font-size:12px; opacity:0.85;">Soal 1 dari ${questions.length}</span>
            </div>
            <div style="text-align:right;">
                <div id="timer" style="font-size:22px; font-weight:bold; font-family:monospace;">--:--</div>
                <span style="font-size:11px; opacity:0.8;">Sisa Waktu</span>
            </div>
        </header>

        <!-- Navigator soal -->
        <div id="q-nav" style="background:#E8EAF6; padding:8px 12px; display:flex; gap:6px; flex-wrap:wrap; flex-shrink:0; overflow-x:auto;"></div>

        <main style="flex:1; overflow-y:auto; padding:16px;">
            <!-- Nomor soal -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span id="q-nomor" style="font-size:13px; font-weight:bold; color:#1A237E;">Soal 1</span>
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

        <footer style="background:white; border-top:1px solid #e0e0e0; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-shrink:0;">
            <button id="prev-btn" class="btn btn-secondary" style="width:auto; padding:10px 20px;" disabled>&#8592; Sebelumnya</button>
            <button id="submit-btn" class="btn" style="width:auto; padding:10px 20px; background:#e53935; color:white; border:none; display:none;">Kumpulkan</button>
            <button id="next-btn" class="btn btn-primary" style="width:auto; padding:10px 20px;">Selanjutnya &#8594;</button>
        </footer>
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

    // ── Navigator tombol soal ──
    const renderNav = () => {
        qNav.innerHTML = '';
        questions.forEach((_, i) => {
            const btn = document.createElement('button');
            btn.textContent = i + 1;
            const answered = answers[i] !== undefined && answers[i] !== '' &&
                (typeof answers[i] !== 'object' || answers[i] !== null);
            btn.style.cssText = `width:32px; height:32px; border-radius:6px; border:1.5px solid #1A237E;
                background:${i === currentQIndex ? '#1A237E' : answered ? '#C5CAE9' : 'white'};
                color:${i === currentQIndex ? 'white' : '#1A237E'}; font-size:13px; font-weight:bold;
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
                    border:2px solid ${savedAnswer === opt ? '#1A237E' : '#e0e0e0'};
                    border-radius:10px; margin-bottom:8px; cursor:pointer;
                    background:${savedAnswer === opt ? '#E8EAF6' : 'white'}; transition:all 0.15s;`;
                label.innerHTML = `
                    <input type="radio" name="pilgan_${index}" value="${opt}"
                        ${savedAnswer === opt ? 'checked' : ''}
                        style="margin-top:3px; flex-shrink:0; width:16px; height:16px;">
                    <span><strong style="color:#1A237E; text-transform:uppercase;">${opt}.</strong>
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
            // Essay / perhitungan / uraian — textarea
            const textarea = document.createElement('textarea');
            textarea.className = 'form-input';
            textarea.style.cssText = 'height:220px; resize:none; font-family:inherit; font-size:14px; line-height:1.6;';
            textarea.placeholder = tipe === 'perhitungan'
                ? 'Tuliskan langkah-langkah perhitungan di sini...'
                : 'Ketik jawaban Anda di sini...';
            textarea.value = savedAnswer || '';
            textarea.addEventListener('input', () => {
                answers[index] = textarea.value;
                saveStatus.textContent = 'Mengetik...';
                renderNav();
            });
            answerContainer.appendChild(textarea);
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
        timerEl.textContent = `${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`;
        timerEl.style.color = remaining < 300000 ? '#ffcdd2' : 'white';
        if (remaining === 0) {
            clearInterval(timerInterval);
            timerEl.textContent = '00:00:00';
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
                status: 'submitted',
                endTime: fsServerTimestamp(),
                submittedAt: fsServerTimestamp(),
                answeredCount,
                violationCount: violations,
                answers: allAnswers,
            });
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
                status: 'submitted',
                answers: allAnswers,
                answeredCount: answeredNow,
                totalQuestions: questions.length,
                violationCount: violations,
                autoSubmitted: true,
                autoSubmitReason: reason,
                endTime: fsServerTimestamp(),
                submittedAt: fsServerTimestamp(),
            }, { merge: true });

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
    if (autoSaveInterval) clearInterval(autoSaveInterval);
    if (timerInterval) clearInterval(timerInterval);
    if (proctorListener) {
        proctorListener = null;
    }
    document.getElementById('proctor-blur')?.remove();
    pasteHandler = null;
    visibilityHandler = null;
    autoSaveInterval = null;
    timerInterval = null;
    _autoSubmitOnUnmount = null;
}
