export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <!-- Diagonal Background Pills -->
        <div class="diagonal-pill" style="width: 250px; height: 50px; top: -20px; left: -50px; height: 50px;"></div>
        <div class="diagonal-pill" style="width: 300px; height: 60px; top: 120px; right: -50px; height: 60px;"></div>
        <div class="diagonal-pill" style="width: 150px; height: 40px; top: 220px; left: -20px; height: 40px;"></div>

        <div class="security-card">
            <div class="security-icon-container">
                <span class="security-icon">🛡️</span>
            </div>
            <h2 style="margin-bottom: 8px; color: var(--primary-color);">Verifikasi Keamanan</h2>
            <p class="security-subtitle">Gunakan Face ID atau Touch ID untuk memverifikasi identitas Anda sebelum memulai sesi ujian.</p>
            
            <div class="scan-area">
                <div class="face-scanner">
                    <div class="scan-line" id="scan-line" style="display:none;"></div>
                    <span style="font-size: 52px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1));">👤</span>
                </div>
            </div>

            <button id="verify-btn" class="btn btn-primary" style="margin-top: 16px;">Mulai Verifikasi</button>
            <p id="status-msg" class="status-message" style="margin-top: 20px; min-height: 20px; color: var(--text-secondary);"></p>
        </div>
    `;

    const verifyBtn = container.querySelector('#verify-btn');
    const statusMsg = container.querySelector('#status-msg');
    const scanLine = container.querySelector('#scan-line');

    verifyBtn.addEventListener('click', async () => {
        verifyBtn.disabled = true;
        scanLine.style.display = 'block';
        statusMsg.textContent = 'Memeriksa biometrik...';
        statusMsg.className = 'status-message';
        statusMsg.style.color = 'var(--text-secondary)';
        
        try {
            // Simulate WebAuthn/FaceID check
            await new Promise(r => setTimeout(r, 1800));
            
            scanLine.style.display = 'none';
            statusMsg.textContent = '✓ Verifikasi Berhasil!';
            statusMsg.style.color = 'var(--success-color)';
            
            setTimeout(() => {
                window.appRouter.navigate('/exam-dashboard');
            }, 1000);
            
        } catch (error) {
            scanLine.style.display = 'none';
            statusMsg.textContent = '❌ Verifikasi gagal. Silakan coba lagi.';
            statusMsg.style.color = 'var(--error-color)';
            verifyBtn.disabled = false;
        }
    });

    return container;
}

export function onUnmount() {}
