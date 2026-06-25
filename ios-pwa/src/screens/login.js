import { AuthService } from '../services/auth.js';

export async function render() {
    const container = document.createElement('div');
    container.className = 'screen center-content';
    container.innerHTML = `
        <div class="card" style="width: 100%; max-width: 400px; padding: var(--spacing-xl);">
            <div style="font-size: 48px; margin-bottom: var(--spacing-md);">🎓</div>
            <h2>Portal Ujian FEB</h2>
            <p class="text-secondary mb-4">Masuk untuk memulai ujian</p>
            
            <form id="login-form">
                <div class="form-group">
                    <label class="form-label">Nomor Induk Mahasiswa (NIM)</label>
                    <input type="text" id="nim" class="form-input" placeholder="Masukkan NIM" required autocomplete="off">
                </div>
                
                <div class="form-group">
                    <label class="form-label">Tanggal Lahir</label>
                    <input type="date" id="dob" class="form-input" required
                        max="2010-12-31" min="1970-01-01"
                        placeholder="DD/MM/YYYY">
                    <p style="font-size:11px; color:#888; margin-top:4px;">Format: YYYY-MM-DD (contoh: 2000-05-15)</p>
                </div>
                
                <div id="error-msg" class="text-error" style="font-size: 14px; margin-bottom: var(--spacing-md); display: none;"></div>
                
                <button type="submit" class="btn btn-primary" id="login-btn">Masuk Sistem</button>
            </form>
        </div>
    `;

    // Event listeners
    const form = container.querySelector('#login-form');
    const nimInput = container.querySelector('#nim');
    const dobInput = container.querySelector('#dob');
    const errorMsg = container.querySelector('#error-msg');
    const loginBtn = container.querySelector('#login-btn');

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const nim = nimInput.value.trim();
        const dob = dobInput.value;
        
        if (!nim || !dob) return;
        
        loginBtn.disabled = true;
        loginBtn.innerHTML = '<span class="spinner" style="width: 20px; height: 20px; border-width: 2px; margin: 0 10px 0 0;"></span> Memproses...';
        errorMsg.style.display = 'none';

        const result = await AuthService.loginWithNim(nim, dob);
        
        if (result.success) {
            // Login berhasil — lanjut ke geofence check
            window.appRouter.navigate('/geofence');
        } else {
            errorMsg.textContent = result.message || 'Login gagal. Periksa NIM dan Tanggal Lahir.';
            errorMsg.style.display = 'block';
            loginBtn.disabled = false;
            loginBtn.textContent = 'Masuk Sistem';
        }
    });

    return container;
}

export function onUnmount() {
}
