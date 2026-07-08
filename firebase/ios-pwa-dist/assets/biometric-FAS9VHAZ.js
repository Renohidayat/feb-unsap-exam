async function n(){const t=document.createElement("div");t.className="screen center-content",t.innerHTML=`
        <!-- Diagonal Background Pills -->
        <div class="diagonal-pill" style="width: 250px; height: 50px; top: -20px; left: -50px; height: 50px;"></div>
        <div class="diagonal-pill" style="width: 300px; height: 60px; top: 120px; right: -50px; height: 60px;"></div>
        <div class="diagonal-pill" style="width: 150px; height: 40px; top: 220px; left: -20px; height: 40px;"></div>

        <div class="security-card">
            <div class="security-icon-container">
                <span class="security-icon">🛡️</span>
            </div>
            <h2 style="margin-bottom: 8px; color: var(--primary-color);">Verifikasi Keamanan</h2>
            <p class="security-subtitle">Gunakan Face ID atau Touch ID untuk memverifikasi identitas Anda sebelum memulai sesi ujian.</p>
            
            <div class="scan-area">
                <div class="face-scanner">
                    <div class="scan-line" id="scan-line" style="display:none;"></div>
                    <span style="font-size: 52px; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.1));">👤</span>
                </div>
            </div>

            <button id="verify-btn" class="btn btn-primary" style="margin-top: 16px;">Mulai Verifikasi</button>
            <p id="status-msg" class="status-message" style="margin-top: 20px; min-height: 20px; color: var(--text-secondary);"></p>
        </div>
    `;const s=t.querySelector("#verify-btn"),e=t.querySelector("#status-msg"),a=t.querySelector("#scan-line");return s.addEventListener("click",async()=>{s.disabled=!0,a.style.display="block",e.textContent="Memeriksa biometrik...",e.className="status-message",e.style.color="var(--text-secondary)";try{await new Promise(i=>setTimeout(i,1800)),a.style.display="none",e.textContent="✓ Verifikasi Berhasil!",e.style.color="var(--success-color)",setTimeout(()=>{window.appRouter.navigate("/exam-dashboard")},1e3)}catch{a.style.display="none",e.textContent="❌ Verifikasi gagal. Silakan coba lagi.",e.style.color="var(--error-color)",s.disabled=!1}}),t}function l(){}export{l as onUnmount,n as render};
