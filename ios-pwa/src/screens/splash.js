export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <div class="card" style="width: 100%; max-width: 400px; padding: var(--spacing-xl);">
            <!-- Logo placeholder -->
            <div style="font-size: 48px; margin-bottom: var(--spacing-md);">🎓</div>
            <h1>FEB UNSAP</h1>
            <p class="text-secondary">Safe Exam Browser iOS Edition</p>
            <div class="spinner mt-4"></div>
            <p id="splash-status" style="font-size: 14px; font-weight: 500;">Memeriksa integritas sistem...</p>
        </div>
    `;

    // Simulate loading and checks
    setTimeout(() => {
        const statusEl = container.querySelector('#splash-status');
        if (statusEl) statusEl.textContent = 'Memverifikasi lingkungan ujian...';

        setTimeout(() => {
            window.appRouter.navigate('/integrity');
        }, 1500);
    }, 1500);

    return container;
}

export function onUnmount() {
    // cleanup if needed
}
