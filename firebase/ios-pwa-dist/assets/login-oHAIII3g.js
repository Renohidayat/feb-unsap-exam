import{A as h}from"./index-Do_3chKZ.js";async function v(){const a=document.createElement("div");a.className="screen center-content",a.style.backgroundColor="#f97316",a.innerHTML=`
        <!-- Diagonal Background Pills -->
        <div class="diagonal-pill" style="width: 250px; height: 50px; top: -20px; left: -50px; height: 50px;"></div>
        <div class="diagonal-pill" style="width: 300px; height: 60px; top: 120px; right: -50px; height: 60px;"></div>
        <div class="diagonal-pill" style="width: 150px; height: 40px; top: 220px; left: -20px; height: 40px;"></div>

        <div class="login-wrapper">
            <!-- Top Header with Logo -->
            <div class="login-header">
                <img src="/logo_final.png" alt="SIPENA FEB Logo" class="login-logo" onerror="this.style.display='none'">
                <p class="login-subtitle">Masuk dengan akun mahasiswa</p>
            </div>

            <!-- White Form Panel rising from bottom -->
            <div class="login-panel">
                <h2 class="panel-title">Portal Ujian FEB</h2>
                <p class="panel-subtitle">Silakan masukkan NIM dan tanggal lahir Anda untuk memulai sesi ujian.</p>
                
                <form id="login-form">
                    <div class="form-group">
                        <label class="form-label">Nomor Induk Mahasiswa (NIM)</label>
                        <div class="input-container">
                            <span class="input-icon">👤</span>
                            <input type="text" id="nim" class="form-input" placeholder="Masukkan NIM Anda" required autocomplete="off">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label class="form-label">Tanggal Lahir</label>
                        <div class="input-container">
                            <span class="input-icon">📅</span>
                            <input type="date" id="dob" class="form-input" required max="2010-12-31" min="1970-01-01">
                        </div>
                        <p class="input-hint">Format tanggal lahir (contoh: 15/05/2000)</p>
                    </div>
                    
                    <div id="error-msg" class="text-error" style="font-size: 13.5px; margin-bottom: var(--spacing-md); display: none; line-height: 1.5; font-weight: 500;"></div>
                    
                    <button type="submit" class="btn btn-primary" id="login-btn" style="margin-top: 8px;">Masuk Sistem</button>
                </form>

                <div class="login-footer">
                    <button type="button" class="btn-help" id="help-btn">ℹ️ Bantuan Login</button>
                </div>
            </div>
        </div>

        <div style="text-align: center; color: var(--text-secondary); font-size: 11px; margin-top: 24px; margin-bottom: 24px; line-height: 1.5; opacity: 0.7; font-weight: 500; z-index: 10;">
            © 2026 SIPENA FEB. All Rights Reserved.<br>
            Fakultas Ekonomi dan Bisnis<br>
            Universitas Sebelas April<br>
            <span style="display:inline-block; margin-top:8px; padding:2px 6px; background:rgba(0,0,0,0.1); border-radius:4px; font-weight:bold; color:red;">Versi 2.2 (Sistem Anti-Cache)</span>
        </div>

        <!-- Bantuan Dialog -->
        <div id="help-dialog" class="dialog-overlay" style="display:none;">
            <div class="dialog-card">
                <div class="dialog-header">
                    <span class="dialog-icon">ℹ️</span>
                    <h3 style="margin: 0;">Bantuan Login</h3>
                </div>
                <div class="dialog-body">
                    <p style="margin-bottom: 12px; color: var(--text-primary);">Jika Anda mengalami kesulitan login, silakan hubungi pengawas ujian:</p>
                    <div class="help-item">
                        <span class="help-item-icon">👤</span>
                        <div class="help-item-text">
                            <strong>Pengawas Ruangan</strong>
                            <p>Tanyakan langsung kepada pengawas di ruangan Anda.</p>
                        </div>
                    </div>
                    <div class="help-item" style="margin-top: 12px;">
                        <span class="help-item-icon">📞</span>
                        <div class="help-item-text">
                            <strong>Layanan IT / Panitia</strong>
                            <p>Hubungi panitia ujian di loket bantuan.</p>
                        </div>
                    </div>
                </div>
                <button type="button" class="btn btn-secondary" id="help-close-btn" style="text-transform:none; width: 100%;">Tutup</button>
            </div>
        </div>
    `;const p=a.querySelector("#login-form"),d=a.querySelector("#nim"),c=a.querySelector("#dob"),e=a.querySelector("#error-msg"),n=a.querySelector("#login-btn"),g=a.querySelector("#help-btn"),l=a.querySelector("#help-dialog"),u=a.querySelector("#help-close-btn");return g.addEventListener("click",()=>{l.style.display="flex"}),u.addEventListener("click",()=>{l.style.display="none"}),p.addEventListener("submit",async m=>{m.preventDefault();const o=d.value.trim(),t=c.value;if(!o||!t)return;let r=t;if(t.includes("-")){const i=t.split("-");i.length===3&&(r=`${i[2]}/${i[1]}/${i[0]}`)}n.disabled=!0,n.innerHTML='<span class="spinner-gold" style="width: 18px; height: 18px; border-width: 2px; margin-right: 8px;"></span> Memproses...',e.style.display="none";const s=await h.loginWithNim(o,r);s.success?window.appRouter.navigate("/exam-dashboard"):(alert(`[DEBUG] Error detail:
${s.message}`),e.textContent=s.message||"Login gagal. Periksa NIM dan Tanggal Lahir.",e.style.display="block",n.disabled=!1,n.textContent="Masuk Sistem")}),a}function y(){}export{y as onUnmount,v as render};
