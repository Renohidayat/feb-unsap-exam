export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <!-- Diagonal Background Pills -->
        <div class="diagonal-pill" style="width: 250px; height: 50px; top: -20px; left: -50px; height: 50px;"></div>
        <div class="diagonal-pill" style="width: 300px; height: 60px; top: 120px; right: -50px; height: 60px;"></div>
        <div class="diagonal-pill" style="width: 150px; height: 40px; top: 220px; left: -20px; height: 40px;"></div>

        <div style="display:flex; flex-direction:column; align-items:center; z-index:2; text-align:center; padding: 24px;">
            <img src="/logo_final.png" alt="SIPENA FEB" style="width: 220px; height: auto; margin-bottom: 20px; filter: drop-shadow(0 4px 12px rgba(0,0,0,0.35));" onerror="this.style.display='none'">
            <h1 style="color:white; margin: 0 0 6px; font-size:25px; font-weight:800; letter-spacing: -0.5px;">SIPENA FEB</h1>
            <p style="color:rgba(255,255,255,0.5); font-size:13.5px; margin-bottom:40px; font-weight:500;">Safe Exam Browser iOS Edition</p>
            
            <div class="spinner-gold" style="margin-bottom:16px;"></div>
            <p id="splash-status" style="color:rgba(255,255,255,0.8); font-size: 13.5px; font-weight: 500;">Memeriksa integritas sistem...</p>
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
}
