const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-Dgx4LPs_.js","assets/index-BXJvyA4U.css"])))=>i.map(i=>d[i]);
import{_ as w}from"./index-Dgx4LPs_.js";async function T(){const n=document.createElement("div");n.className="screen center-content",n.innerHTML=`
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
    `;const a=n.querySelector("#gps-status"),y=n.querySelector("#radar-animation"),u=n.querySelector("#next-btn"),p=n.querySelector("#retry-btn"),o=n.querySelector("#error-msg"),k=async()=>{a.innerHTML='<span class="spinner-gold" style="width: 16px; height: 16px; border-width: 2px; display: inline-block;"></span>',a.className="status-dot-loading",y.style.display="block",p.style.display="none",u.style.display="none",o.style.display="none";let l=!1,g=-6.5634,m=107.7533,d=500;try{const{db:t}=await w(async()=>{const{db:e}=await import("./index-Dgx4LPs_.js").then(s=>s.t);return{db:e}},__vite__mapDeps([0,1])),{collection:r,getDocs:c}=await w(async()=>{const{collection:e,getDocs:s}=await import("./index-Dgx4LPs_.js").then(h=>h.n);return{collection:e,getDocs:s}},__vite__mapDeps([0,1])),i=await c(r(t,"geofence_config"));if(!i.empty){const e=i.docs[0].data();e.latitude&&(g=Number(e.latitude)),e.longitude&&(m=Number(e.longitude)),e.radius_meters&&(d=Number(e.radius_meters)),console.log("[Geofence] Config dari Firestore:",g,m,d)}}catch(t){console.warn("[Geofence] Gagal ambil config Firestore, pakai default:",t)}function v(t,r,c,i){const s=t*Math.PI/180,h=c*Math.PI/180,b=(c-t)*Math.PI/180,x=(i-r)*Math.PI/180,f=Math.sin(b/2)*Math.sin(b/2)+Math.cos(s)*Math.cos(h)*Math.sin(x/2)*Math.sin(x/2);return 6371e3*(2*Math.atan2(Math.sqrt(f),Math.sqrt(1-f)))}const P=new URLSearchParams(window.location.search),M=window.location.hostname==="localhost"||window.location.hostname==="127.0.0.1"||window.location.hostname.startsWith("192.168.")||window.location.hostname.startsWith("10."),S=navigator.userAgent.includes("SEB")&&(navigator.userAgent.includes("Windows")||navigator.userAgent.includes("Win64")||navigator.userAgent.includes("Win32")),L=P.get("debug")==="true"||M||S;try{if(L)console.log("Bypassing GPS check (debug mode)"),await new Promise(t=>setTimeout(t,1200)),l=!0,a.textContent="✅",a.className="status-dot-success";else{const t=await new Promise((c,i)=>{if(!navigator.geolocation){i({code:0,message:"Geolocation not supported by browser"});return}const e=setTimeout(()=>{i({code:3,message:"Pencarian lokasi timeout (15 detik). Pastikan GPS aktif dan coba lagi."})},15e3);navigator.geolocation.getCurrentPosition(s=>{clearTimeout(e),c(s)},s=>{clearTimeout(e),i(s)},{timeout:14e3,enableHighAccuracy:!1,maximumAge:3e5})}),r=v(t.coords.latitude,t.coords.longitude,g,m);r<=d?(l=!0,a.textContent="✅",a.className="status-dot-success"):(a.textContent="❌",a.className="status-dot-error",o.innerHTML=`Anda berada ${Math.round(r)} meter dari kampus. Jarak maksimal: ${d} meter.`)}}catch(t){console.warn("GPS error:",t),a.textContent="❌",a.className="status-dot-error",t.code===1?o.innerHTML="Akses lokasi ditolak. Harap izinkan akses lokasi di pengaturan browser iOS/perangkat Anda.":t.code===2?o.innerHTML="Posisi tidak tersedia. Pastikan GPS aktif dan sinyal tidak terhalang.":t.code===3?o.innerHTML="Pencarian lokasi timeout. Pastikan GPS aktif dan coba lagi.":o.innerHTML=t.message||"Lokasi di luar jangkauan atau GPS mati."}y.style.display=l?"block":"none",l?u.style.display="inline-flex":(p.style.display="inline-flex",o.style.display="block")};return u.addEventListener("click",()=>{window.appRouter.navigate("/exam-dashboard")}),p.addEventListener("click",k),setTimeout(k,500),n}function E(){}export{E as onUnmount,T as render};
