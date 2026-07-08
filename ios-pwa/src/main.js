import './index.css';
import { Router } from './router.js';
import { AuthService } from './services/auth.js';

// Inject bottom navigation bar CSS
const style = document.createElement('style');
style.textContent = `
  #bottom-nav {
    position: fixed;
    bottom: 0; left: 0; right: 0;
    padding-bottom: env(safe-area-inset-bottom);
    background: white;
    border-top: 1px solid #e0e0e0;
    display: none;
    align-items: stretch;
    justify-content: space-around;
    z-index: 50;
    box-shadow: 0 -2px 8px rgba(0,0,0,0.08);
  }
  .nav-item {
    flex: 1;
    height: 60px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    padding: 6px 0;
    color: #9e9e9e;
    font-size: 11px;
    gap: 3px;
    transition: color 0.2s;
    border: none;
    background: none;
    -webkit-tap-highlight-color: transparent;
  }
  .nav-item.active {
    color: #1A237E;
  }
  .nav-item svg {
    width: 22px;
    height: 22px;
    stroke-width: 1.8;
  }
`;
document.head.appendChild(style);

// Bottom nav HTML
const navEl = document.createElement('div');
navEl.id = 'bottom-nav';
navEl.innerHTML = `
  <button class="nav-item" data-route="/exam-dashboard" id="nav-home">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
      <polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
    Beranda
  </button>
  <button class="nav-item" data-route="/history" id="nav-history">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <circle cx="12" cy="12" r="10"/>
      <polyline points="12 6 12 12 16 14"/>
    </svg>
    Riwayat
  </button>
  <button class="nav-item" data-route="/profile" id="nav-profile">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
      <circle cx="12" cy="7" r="4"/>
    </svg>
    Profil
  </button>
`;
document.body.appendChild(navEl);

// Routes yang menampilkan bottom nav
const NAV_ROUTES = ['/exam-dashboard', '/history', '/profile'];

// Routes yang TIDAK butuh bottom nav (ujian, login, splash, dll)
const HIDDEN_NAV_ROUTES = ['/exam', '/pre-exam', '/submit', '/post-exam',
    '/login', '/splash', '/biometric', '/geofence',
    '/geofence-failure', '/integrity', '/blocked', '/seb-entry'];

document.addEventListener('DOMContentLoaded', () => {
    const router = new Router('app');
    window.appRouter = router;

    // Patch navigate untuk update bottom nav
    const originalNavigate = router.navigate.bind(router);
    router.navigate = async function(path, params) {
        await originalNavigate(path, params);
        updateBottomNav(path);
    };

    function updateBottomNav(path) {
        const show = NAV_ROUTES.includes(path);
        navEl.style.display = show ? 'flex' : 'none';

        // Update active state
        navEl.querySelectorAll('.nav-item').forEach(btn => {
            btn.classList.toggle('active', btn.getAttribute('data-route') === path);
        });
    }

    // Bottom nav click handlers
    navEl.querySelectorAll('.nav-item').forEach(btn => {
        btn.addEventListener('click', () => {
            const route = btn.getAttribute('data-route');
            // Pastikan user sudah login sebelum navigasi ke tab
            if (!AuthService.getCurrentUser() && route !== '/login') {
                router.navigate('/login');
                return;
            }
            router.navigate(route);
        });
    });

    // Mulai dari splash
    router.navigate('/splash');
});
