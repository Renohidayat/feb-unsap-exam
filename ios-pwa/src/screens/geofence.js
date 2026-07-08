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
                <span class="security-icon">📍</span>
            </div>
            <h2 style="margin-bottom: 8px; color: var(--primary-color);">Validasi Lokasi</h2>
            <p class="security-subtitle">Sistem mendeteksi posisi GPS Anda untuk memastikan Anda berada di dalam area kampus FEB UNSAP.</p>
            
            <div class="map-mockup">
                <div class="radar" id="radar-animation"></div>
                <div class="map-pin">📍</div>
            </div>

            <div class="geofence-check-item">
                <span id="gps-status" class="status-dot-loading">⏳</span>
                <span class="status-label">Validasi Koordinat GPS</span>
            </div>
            
            <button id="next-btn" class="btn btn-primary" style="display: none; margin-top:24px;">Lanjutkan</button>
            <button id="retry-btn" class="btn btn-secondary" style="display: none; margin-top: 24px; text-transform:none;">Coba Lagi</button>
            <p id="error-msg" class="text-error" style="font-size: 13.5px; margin-top: 16px; display: none; text-align: center; line-height: 1.5; font-weight: 500;"></p>
        </div>
    `;

    const gpsStatus = container.querySelector('#gps-status');
    const radarAnim = container.querySelector('#radar-animation');
    const nextBtn = container.querySelector('#next-btn');
    const retryBtn = container.querySelector('#retry-btn');
    const errorMsg = container.querySelector('#error-msg');

    const checkLocation = async () => {
        gpsStatus.innerHTML = '<span class="spinner-gold" style="width: 16px; height: 16px; border-width: 2px; display: inline-block;"></span>';
        gpsStatus.className = 'status-dot-loading';
        radarAnim.style.display = 'block';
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
                await new Promise(r => setTimeout(r, 1200)); // nice delay feel
                gpsOk = true;
                gpsStatus.textContent = '✅';
                gpsStatus.className = 'status-dot-success';
            } else {
                const pos = await new Promise((resolve, reject) => {
                    if (!navigator.geolocation) {
                        reject({ code: 0, message: 'Geolocation not supported by browser' });
                        return;
                    }
                    const safetyTimeout = setTimeout(() => {
                        reject({ code: 3, message: 'Pencarian lokasi timeout (15 detik). Pastikan GPS aktif dan coba lagi.' });
                    }, 15000);
                    let watchId;
                    watchId = navigator.geolocation.watchPosition(
                        (pos) => {
                            navigator.geolocation.clearWatch(watchId);
                            clearTimeout(safetyTimeout);
                            resolve(pos);
                        },
                        (err) => {
                            navigator.geolocation.clearWatch(watchId);
                            clearTimeout(safetyTimeout);
                            reject(err);
                        },
                        { timeout: 14000, enableHighAccuracy: false, maximumAge: 300000 }
                    );
                });

                const distance = getDistance(pos.coords.latitude, pos.coords.longitude, FEB_LAT, FEB_LNG);
                if (distance <= RADIUS_METERS) {
                    gpsOk = true;
                    gpsStatus.textContent = '✅';
                    gpsStatus.className = 'status-dot-success';
                } else {
                    gpsStatus.textContent = '❌';
                    gpsStatus.className = 'status-dot-error';
                    errorMsg.innerHTML = `Anda berada ${Math.round(distance)} meter dari kampus. Jarak maksimal: ${RADIUS_METERS} meter.`;
                }
            }
        } catch (e) {
            console.warn('GPS error:', e);
            gpsStatus.textContent = '❌';
            gpsStatus.className = 'status-dot-error';
            if (e.code === 1) {
                errorMsg.innerHTML = 'Akses lokasi ditolak. Harap izinkan akses lokasi di pengaturan browser iOS/perangkat Anda.';
            } else if (e.code === 2) {
                errorMsg.innerHTML = 'Posisi tidak tersedia. Pastikan GPS aktif dan sinyal tidak terhalang.';
            } else if (e.code === 3) {
                errorMsg.innerHTML = e.message || 'Pencarian lokasi timeout. Pastikan GPS aktif dan coba lagi.';
            } else {
                errorMsg.innerHTML = e.message || 'Lokasi di luar jangkauan atau GPS mati.';
            }
        }

        radarAnim.style.display = gpsOk ? 'block' : 'none';
        if (gpsOk) {
            nextBtn.style.display = 'inline-flex';
            document.getElementById('proctor-btn')?.remove();
        } else {
            retryBtn.textContent = 'Coba Lagi';
            retryBtn.style.display = 'inline-flex';
            errorMsg.style.display = 'block';
            
            // Tampilkan tombol bantuan pengawas
            if (!container.querySelector('#proctor-btn')) {
                const proctorBtn = document.createElement('button');
                proctorBtn.id = 'proctor-btn';
                proctorBtn.className = 'btn btn-secondary';
                proctorBtn.style.cssText = 'display: inline-flex; margin-top: 12px; text-transform:none; border-color: #f59e0b; color: #f59e0b;';
                proctorBtn.innerHTML = '🛡️ Bantuan Pengawas';
                proctorBtn.addEventListener('click', () => {
                    const pin = prompt('Masukkan PIN Pengawas untuk bypass GPS (Tanya Pengawas Ruangan):');
                    if (pin === '123456' || pin === 'FEB2026') {
                        alert('Bypass GPS Berhasil!');
                        window.appRouter.navigate('/exam-dashboard');
                    } else if (pin) {
                        alert('PIN Salah!');
                    }
                });
                retryBtn.parentElement.appendChild(proctorBtn);
            }
        }
    };

    nextBtn.addEventListener('click', () => {
        window.appRouter.navigate('/exam-dashboard');
    });

    retryBtn.textContent = 'Mulai Pemindaian GPS';
    retryBtn.style.display = 'inline-flex';
    retryBtn.addEventListener('click', checkLocation);

    // Dihapus: setTimeout(checkLocation, 500); agar iOS Safari mendeteksi User Gesture

    return container;
}

export function onUnmount() { }
