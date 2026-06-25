export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <div class="card center-content" style="width: 100%; max-width: 400px; padding: var(--spacing-xl);">
            <div style="font-size: 64px; margin-bottom: var(--spacing-md);">🪪</div>
            <h2>Verifikasi Biometrik</h2>
            <p class="text-secondary mb-4" style="font-size: 14px;">
                Gunakan Face ID atau Touch ID untuk memverifikasi identitas Anda.
            </p>
            
            <button id="verify-btn" class="btn btn-primary mb-4">Mulai Verifikasi</button>
            <p id="status-msg" class="text-secondary" style="font-size: 14px;"></p>
        </div>
    `;

    const verifyBtn = container.querySelector('#verify-btn');
    const statusMsg = container.querySelector('#status-msg');

    verifyBtn.addEventListener('click', async () => {
        verifyBtn.disabled = true;
        statusMsg.textContent = 'Memeriksa biometrik...';
        statusMsg.className = 'text-secondary';
        
        try {
            // WebAuthn API Call would be here.
            // For now, we simulate success
            await new Promise(r => setTimeout(r, 1500));
            
            statusMsg.textContent = 'Verifikasi Berhasil!';
            statusMsg.className = 'text-success';
            
            setTimeout(() => {
                window.appRouter.navigate('/geofence');
            }, 1000);
            
        } catch (error) {
            statusMsg.textContent = 'Verifikasi gagal. Silakan coba lagi.';
            statusMsg.className = 'text-error';
            verifyBtn.disabled = false;
        }
    });

    return container;
}

export function onUnmount() {}
