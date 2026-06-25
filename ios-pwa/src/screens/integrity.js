import { SEBChecker } from '../services/seb-checker.js';

export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <div class="spinner"></div>
        <h2>Memverifikasi Safe Exam Browser...</h2>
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
    }, 1000);

    return container;
}

export function onUnmount() {
}
