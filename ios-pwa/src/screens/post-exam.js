import { LocalDB } from '../services/indexeddb.js';

export async function render(params) {
    const examId = params?.examId;
    
    // Clear local db on success submission
    if (examId) {
        await LocalDB.clearExamAnswers(examId);
    }

    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <div class="card center-content" style="width: 100%; max-width: 400px; padding: var(--spacing-xl);">
            <div style="font-size: 64px; margin-bottom: var(--spacing-md); color: var(--success-color);">✅</div>
            <h2>Ujian Selesai!</h2>
            <p class="text-secondary mb-4" style="font-size: 14px;">
                Jawaban Anda telah berhasil diunggah ke server. Terima kasih telah mengikuti ujian dengan jujur.
            </p>
            
            <p style="font-size: 12px; color: var(--text-secondary); margin-bottom: var(--spacing-lg);">
                Waktu pengumpulan: ${new Date().toLocaleString()}
            </p>
            
            <button id="dashboard-btn" class="btn btn-primary mb-4">Kembali ke Dashboard</button>
            
            <div style="font-size: 12px; color: var(--text-secondary); background: #f1f3f4; padding: 10px; border-radius: 8px;">
                <strong>Instruksi SEB:</strong><br/>
                Jika Anda menggunakan perangkat iPad/iPhone sekolah, silakan tekan tombol Quit di Safe Exam Browser untuk keluar dari mode Kiosk.
            </div>
        </div>
    `;

    const dashboardBtn = container.querySelector('#dashboard-btn');
    dashboardBtn.addEventListener('click', () => {
        window.appRouter.navigate('/exam-dashboard');
    });

    return container;
}

export function onUnmount() {}
