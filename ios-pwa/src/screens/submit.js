import { AuthService } from '../services/auth.js';
import { db } from '../services/firebase.js';
import { collection, doc, setDoc, Timestamp } from 'firebase/firestore';
import { LocalDB } from '../services/indexeddb.js';

export async function render(params) {
    const examId = params?.examId || '';
    const courseName = params?.courseName || 'Ujian';
    const totalQuestions = parseInt(params?.totalQuestions || '0');
    const answeredCount = parseInt(params?.answeredCount || '0');
    const violations = parseInt(params?.violations || '0');
    const answers = params?.answers || {};
    const profile = AuthService.getProfile();
    const nim = profile?.nim || AuthService.getCurrentUser() || '';

    const unanswered = totalQuestions - answeredCount;
    const isConfirmDisabled = unanswered > 0;

    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <div class="card" style="width:100%; max-width:420px; padding:24px;">
            <div style="text-align:center; margin-bottom:20px;">
                <div style="font-size:56px; margin-bottom:12px;">&#10067;</div>
                <h2 style="margin:0 0 8px;">Kumpulkan Ujian?</h2>
                <p style="color:#666; font-size:14px; margin:0;">Anda tidak bisa kembali mengerjakan soal setelah dikumpulkan.</p>
            </div>

            <div style="background:#fff8e1; border:1px solid #ffe082; border-radius:10px; padding:16px; margin-bottom:20px;">
                <p style="margin:0 0 8px; font-weight:bold; font-size:14px;">Ringkasan Jawaban:</p>
                <div style="font-size:14px; color:#555; line-height:1.9;">
                    <div>&#128221; Soal Terjawab: <strong>${answeredCount} dari ${totalQuestions}</strong></div>
                    <div>&#128683; Soal Belum Dijawab: <strong>${unanswered}</strong></div>
                    <div>&#9888;&#65039; Pelanggaran Tercatat: <strong>${violations}</strong></div>
                </div>
            </div>

            ${unanswered > 0 ? `
                <div style="background:#ffebee; border:1px solid #ffcdd2; border-radius:10px; padding:12px; margin-bottom:16px; text-align:center; color:#c62828; font-size:13px; font-weight:bold;">
                    ⚠️ Semua soal harus dijawab sebelum mengumpulkan ujian!
                </div>
            ` : ''}

            <p id="submit-error" style="color:red; font-size:13px; display:none; margin-bottom:12px;"></p>

            <button id="confirm-btn" class="btn btn-primary" style="margin-bottom:10px; background:${isConfirmDisabled ? '#9e9e9e' : '#1A237E'};" ${isConfirmDisabled ? 'disabled' : ''}>&#128228; Kumpulkan Sekarang</button>
            <button id="back-btn" class="btn btn-secondary">Kembali ke Soal</button>
        </div>
    `;

    const confirmBtn = container.querySelector('#confirm-btn');
    const backBtn = container.querySelector('#back-btn');
    const submitError = container.querySelector('#submit-error');

    confirmBtn.addEventListener('click', async () => {
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = '<span class="spinner" style="width:18px; height:18px; border-width:2px; margin-right:8px;"></span> Mengumpulkan...';
        submitError.style.display = 'none';

        try {
            const now = Timestamp.now();
            // sessionId KONSISTEN: examId_nim (sama dengan yang dipakai exam.js)
            const sessionId = params?.sessionId || `${examId}_${nim}`;

            // Format jawaban untuk Firestore
            const formattedAnswers = {};
            Object.entries(answers).forEach(([key, val]) => {
                formattedAnswers[key] = val || '';
            });

            // Update session yang sudah ada (bukan buat baru)
            // Gunakan setDoc dengan merge agar data sebelumnya tidak hilang
            await setDoc(doc(db, 'exam_sessions', sessionId), {
                examId,
                userId: nim,
                nim,
                studentName: profile?.displayName || nim,
                jurusan: profile?.jurusan || '',
                className: profile?.className || '',
                platform: 'ios_seb',
                status: 'completed',  // Kunci blokir re-entry dan tandai selesai
                examTitle: courseName,
                totalQuestions,
                totalAnswered: answeredCount, // Gunakan penamaan field yang sama dengan Android
                violationCount: violations,
                endTime: now,
                submittedAt: now,
            }, { merge: true });

            // Simpan setiap jawaban ke sub-collection 'answers' agar bisa dibaca panel dosen
            const batchPromises = Object.entries(answers).map(([key, val]) => {
                const answerDoc = doc(db, 'exam_sessions', sessionId, 'answers', `${nim}_${key}`);
                return setDoc(answerDoc, {
                    question_id: key,
                    answer: val || '',
                    timestamp: now
                });
            });
            await Promise.all(batchPromises);

            // Bersihkan jawaban dari IndexedDB
            try { await LocalDB.clearExamAnswers(examId); } catch(e) {}

            // Simpan sessionId ke localStorage agar post-exam tahu ujian sudah selesai
            localStorage.setItem(`exam_submitted_${examId}`, 'true');

            window.appRouter.navigate('/post-exam', { examId, courseName });
        } catch(e) {
            console.error('Submit error:', e);
            submitError.textContent = 'Gagal mengumpulkan. Periksa koneksi dan coba lagi.';
            submitError.style.display = 'block';
            confirmBtn.disabled = false;
            confirmBtn.textContent = '\uD83D\uDCE4 Kumpulkan Sekarang';
        }
    });

    backBtn.addEventListener('click', () => {
        // Set flag bahwa kembali dari submit screen (bukan re-entry dari luar)
        sessionStorage.setItem(`back_to_exam_${examId}`, 'true');
        window.appRouter.goBack();
    });

    return container;
}

export function onUnmount() {}
