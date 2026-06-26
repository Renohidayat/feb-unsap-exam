import { SEBChecker } from '../services/seb-checker.js';

export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <!-- Diagonal Background Pills -->
        <div class="diagonal-pill" style="width: 250px; height: 50px; top: -20px; left: -50px; height: 50px;"></div>
        <div class="diagonal-pill" style="width: 300px; height: 60px; top: 120px; right: -50px; height: 60px;"></div>
        <div class="diagonal-pill" style="width: 150px; height: 40px; top: 220px; left: -20px; height: 40px;"></div>

        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; z-index:2; padding: 24px;">
            <div class="spinner-gold" style="margin-bottom: 24px; width: 44px; height: 44px; border-width: 3.5px;"></div>
            <h2 style="color:white; font-size: 19px; font-weight:600; letter-spacing: -0.3px; margin: 0 0 8px;">Memverifikasi Safe Exam Browser...</h2>
            <p style="color:rgba(255,255,255,0.5); font-size:13.5px;">Memastikan lingkungan iOS aman untuk jalannya ujian</p>
        </div>
    `;

    // Run verification on mount
    setTimeout(() => {
        const isSecure = SEBChecker.isSEB();
        
        if (isSecure) {
            // Cek apakah sudah login — kalau iya langsung ke dashboard
            const nim = localStorage.getItem('user_nim');
            if (nim) {
                window.appRouter.navigate('/exam-dashboard');
            } else {
                window.appRouter.navigate('/login');
            }
        } else {
            window.appRouter.navigate('/blocked');
        }
    }, 1200);

    return container;
}

export function onUnmount() {
}
