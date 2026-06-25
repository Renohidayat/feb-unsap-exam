import{A as d}from"./index-C9uGEmnd.js";async function p(){const e=document.createElement("div");e.className="screen center-content",e.innerHTML=`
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
    `;const i=e.querySelector("#login-form"),s=e.querySelector("#nim"),l=e.querySelector("#dob"),n=e.querySelector("#error-msg"),t=e.querySelector("#login-btn");return i.addEventListener("submit",async c=>{c.preventDefault();const o=s.value.trim(),a=l.value;if(!o||!a)return;t.disabled=!0,t.innerHTML='<span class="spinner" style="width: 20px; height: 20px; border-width: 2px; margin: 0 10px 0 0;"></span> Memproses...',n.style.display="none";const r=await d.loginWithNim(o,a);r.success?window.appRouter.navigate("/geofence"):(n.textContent=r.message||"Login gagal. Periksa NIM dan Tanggal Lahir.",n.style.display="block",t.disabled=!1,t.textContent="Masuk Sistem")}),e}function u(){}export{u as onUnmount,p as render};
