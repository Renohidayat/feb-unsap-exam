export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <div class="card center-content" style="width: 100%; max-width: 400px; padding: var(--spacing-xl);">
            <div style="font-size: 64px; margin-bottom: var(--spacing-md);">📍</div>
            <h2>Validasi Lokasi</h2>
            <p class="text-secondary mb-4" style="font-size: 14px;">
                Memastikan Anda berada di area kampus FEB UNSAP.<br>
                <span style="color: var(--success-color);">Jaringan bebas — WiFi atau data seluler.</span>
            </p>
            
            <div id="check-list" style="text-align: left; width: 100%; margin-bottom: var(--spacing-lg);">
                <div style="display: flex; align-items: center; margin-bottom: 10px;">
                    <span id="gps-status" style="margin-right: 10px; width: 24px; text-align: center;">⏳</span>
                    <span>Validasi GPS</span>
                </div>
            </div>
            
            <button id="next-btn" class="btn btn-primary" style="display: none;">Lanjutkan</button>
            <button id="retry-btn" class="btn btn-secondary" style="display: none; margin-top: 10px;">Coba Lagi</button>
            <p id="error-msg" class="text-error mt-4" style="font-size: 14px; display: none;"></p>
        </div>
    `;

    const gpsStatus = container.querySelector('#gps-status');
    const nextBtn = container.querySelector('#next-btn');
    const retryBtn = container.querySelector('#retry-btn');
    const errorMsg = container.querySelector('#error-msg');

    const checkLocation = async () => {
        gpsStatus.innerHTML = '<span class="spinner" style="width: 16px; height: 16px; border-width: 2px; display: inline-block; margin-top: 4px;"></span>';
        retryBtn.style.display = 'none';
        nextBtn.style.display = 'none';
        errorMsg.style.display = 'none';

        let gpsOk = false;

        // Ambil koordinat dari Firestore geofence_config, fallback ke default
        let FEB_LAT = -6.5634;
        let FEB_LNG = 107.7533;
        let RADIUS_METERS = 500;
        try {
            const { db } = await import('../services/firebase.js');
            const { collection, getDocs } = await import('firebase/firestore');
            const snap = await getDocs(collection(db, 'geofence_config'));
            if (!snap.empty) {
                const cfg = snap.docs[0].data();
                if (cfg.latitude) FEB_LAT = Number(cfg.latitude);
                if (cfg.longitude) FEB_LNG = Number(cfg.longitude);
                if (cfg.radius_meters) RADIUS_METERS = Number(cfg.radius_meters);
                console.log('[Geofence] Config dari Firestore:', FEB_LAT, FEB_LNG, RADIUS_METERS);
            }
        } catch(e) {
            console.warn('[Geofence] Gagal ambil config Firestore, pakai default:', e);
        }

        function getDistance(lat1, lon1, lat2, lon2) {
            const R = 6371e3;
            const φ1 = lat1 * Math.PI / 180;
            const φ2 = lat2 * Math.PI / 180;
            const Δφ = (lat2 - lat1) * Math.PI / 180;
            const Δλ = (lon2 - lon1) * Math.PI / 180;
            const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
                Math.cos(φ1) * Math.cos(φ2) *
                Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
            const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
            return R * c;
        }

        const urlParams = new URLSearchParams(window.location.search);
        const isLocal = window.location.hostname === 'localhost' ||
            window.location.hostname === '127.0.0.1' ||
            window.location.hostname.startsWith('192.168.') ||
            window.location.hostname.startsWith('10.');
        const isSEBWindows = navigator.userAgent.includes('SEB') &&
            (navigator.userAgent.includes('Windows') ||
                navigator.userAgent.includes('Win64') ||
                navigator.userAgent.includes('Win32'));
        const isDebug = urlParams.get('debug') === 'true' || isLocal || isSEBWindows;

        try {
            if (isDebug) {
                console.log('Bypassing GPS check (debug mode)');
                gpsOk = true;
                gpsStatus.textContent = '✅';
            } else {
                const pos = await new Promise((resolve, reject) => {
                    if (!navigator.geolocation) {
                        reject({ code: 0, message: 'Geolocation not supported by browser' });
                        return;
                    }
                    const safetyTimeout = setTimeout(() => {
                        reject({ code: 3, message: 'Safety timeout: GPS response took too long.' });
                    }, 5000);
                    navigator.geolocation.getCurrentPosition(
                        (pos) => { clearTimeout(safetyTimeout); resolve(pos); },
                        (err) => { clearTimeout(safetyTimeout); reject(err); },
                        { timeout: 4000, enableHighAccuracy: true, maximumAge: 0 }
                    );
                });

                const distance = getDistance(pos.coords.latitude, pos.coords.longitude, FEB_LAT, FEB_LNG);
                if (distance <= RADIUS_METERS) {
                    gpsOk = true;
                    gpsStatus.textContent = '✅';
                } else {
                    gpsStatus.textContent = '❌';
                    errorMsg.innerHTML = `Anda berada ${Math.round(distance)} meter dari kampus. Jarak maksimal: ${RADIUS_METERS} meter.`;
                }
            }
        } catch (e) {
            console.warn('GPS error:', e);
            gpsStatus.textContent = '❌';
            if (e.code === 1) {
                errorMsg.innerHTML = 'Akses lokasi ditolak. Harap izinkan akses lokasi di pengaturan browser iOS/perangkat Anda.';
            } else if (e.code === 2) {
                errorMsg.innerHTML = 'Posisi tidak tersedia. Pastikan GPS aktif dan sinyal tidak terhalang.';
            } else if (e.code === 3) {
                errorMsg.innerHTML = 'Pencarian lokasi timeout. Pastikan GPS aktif dan coba lagi.';
            } else {
                errorMsg.innerHTML = e.message || 'Lokasi di luar jangkauan atau GPS mati.';
            }
        }

        if (gpsOk) {
            nextBtn.style.display = 'inline-flex';
        } else {
            retryBtn.style.display = 'inline-flex';
            errorMsg.style.display = 'block';
        }
    };

    nextBtn.addEventListener('click', () => {
        // Setelah geofence lulus — langsung ke dashboard
        window.appRouter.navigate('/exam-dashboard');
    });

    retryBtn.addEventListener('click', checkLocation);

    // Auto-start check
    setTimeout(checkLocation, 500);

    return container;
}

export function onUnmount() { }
