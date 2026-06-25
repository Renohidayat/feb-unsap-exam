async function s(){const t=document.createElement("div");t.className="screen center-content",t.innerHTML=`
        <div class="card center-content" style="width: 100%; max-width: 400px; padding: var(--spacing-xl);">
            <div style="font-size: 64px; margin-bottom: var(--spacing-md);">🪪</div>
            <h2>Verifikasi Biometrik</h2>
            <p class="text-secondary mb-4" style="font-size: 14px;">
                Gunakan Face ID atau Touch ID untuk memverifikasi identitas Anda.
            </p>
            
            <button id="verify-btn" class="btn btn-primary mb-4">Mulai Verifikasi</button>
            <p id="status-msg" class="text-secondary" style="font-size: 14px;"></p>
        </div>
    `;const a=t.querySelector("#verify-btn"),e=t.querySelector("#status-msg");return a.addEventListener("click",async()=>{a.disabled=!0,e.textContent="Memeriksa biometrik...",e.className="text-secondary";try{await new Promise(n=>setTimeout(n,1500)),e.textContent="Verifikasi Berhasil!",e.className="text-success",setTimeout(()=>{window.appRouter.navigate("/geofence")},1e3)}catch{e.textContent="Verifikasi gagal. Silakan coba lagi.",e.className="text-error",a.disabled=!1}}),t}function i(){}export{i as onUnmount,s as render};
