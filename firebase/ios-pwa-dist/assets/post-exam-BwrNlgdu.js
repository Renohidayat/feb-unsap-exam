import{L as t}from"./indexeddb-BRZMScoD.js";async function i(n){const e=n==null?void 0:n.examId;e&&await t.clearExamAnswers(e);const a=document.createElement("div");return a.className="screen center-content",a.innerHTML=`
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
    `,a.querySelector("#dashboard-btn").addEventListener("click",()=>{window.appRouter.navigate("/exam-dashboard")}),a}function s(){}export{s as onUnmount,i as render};
