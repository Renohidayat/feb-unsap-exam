export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <div class="card center-content" style="width: 100%; max-width: 400px; padding: var(--spacing-xl);">
            <div style="font-size: 64px; margin-bottom: var(--spacing-md); color: var(--success-color);">🔒</div>
            <h2>SEB Aktif</h2>
            <p class="text-secondary mb-4" style="font-size: 14px;">
                Mode ujian aman (Kiosk Mode) telah diaktifkan otomatis oleh Safe Exam Browser.
            </p>
            
            <ul style="text-align: left; margin-bottom: var(--spacing-lg); font-size: 14px; color: var(--text-secondary); padding-left: 20px;">
                <li>Screenshot diblokir</li>
                <li>Copy-paste dinonaktifkan</li>
                <li>Perpindahan aplikasi dilarang</li>
            </ul>
            
            <button id="continue-btn" class="btn btn-primary">Masuk Dashboard</button>
        </div>
    `;

    const continueBtn = container.querySelector('#continue-btn');
    continueBtn.addEventListener('click', () => {
        window.appRouter.navigate('/dashboard');
    });

    return container;
}

export function onUnmount() {}
