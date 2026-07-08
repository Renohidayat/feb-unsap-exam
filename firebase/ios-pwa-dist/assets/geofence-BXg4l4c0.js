const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-CLdeXT85.js","assets/index-BXJvyA4U.css"])))=>i.map(i=>d[i]);
import{_ as f}from"./index-CLdeXT85.js";async function T(){const s=document.createElement("div");s.className="screen center-content",s.innerHTML=`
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
    `;const e=s.querySelector("#gps-status"),y=s.querySelector("#radar-animation"),g=s.querySelector("#next-btn"),c=s.querySelector("#retry-btn"),o=s.querySelector("#error-msg"),w=async()=>{e.innerHTML='<span class="spinner-gold" style="width: 16px; height: 16px; border-width: 2px; display: inline-block;"></span>',e.className="status-dot-loading",y.style.display="block",c.style.display="none",g.style.display="none",o.style.display="none";let u=!1,m=-6.5634,h=107.7533,p=500;try{const{db:t}=await f(async()=>{const{db:a}=await import("./index-CLdeXT85.js").then(n=>n.t);return{db:a}},__vite__mapDeps([0,1])),{collection:l,getDocs:d}=await f(async()=>{const{collection:a,getDocs:n}=await import("./index-CLdeXT85.js").then(r=>r.n);return{collection:a,getDocs:n}},__vite__mapDeps([0,1])),i=await d(l(t,"geofence_config"));if(!i.empty){const a=i.docs[0].data();a.latitude&&(m=Number(a.latitude)),a.longitude&&(h=Number(a.longitude)),a.radius_meters&&(p=Number(a.radius_meters)),console.log("[Geofence] Config dari Firestore:",m,h,p)}}catch(t){console.warn("[Geofence] Gagal ambil config Firestore, pakai default:",t)}function v(t,l,d,i){const n=t*Math.PI/180,r=d*Math.PI/180,k=(d-t)*Math.PI/180,x=(i-l)*Math.PI/180,b=Math.sin(k/2)*Math.sin(k/2)+Math.cos(n)*Math.cos(r)*Math.sin(x/2)*Math.sin(x/2);return 6371e3*(2*Math.atan2(Math.sqrt(b),Math.sqrt(1-b)))}const P=new URLSearchParams(window.location.search),M=window.location.hostname==="localhost"||window.location.hostname==="127.0.0.1"||window.location.hostname.startsWith("192.168.")||window.location.hostname.startsWith("10."),S=navigator.userAgent.includes("SEB")&&(navigator.userAgent.includes("Windows")||navigator.userAgent.includes("Win64")||navigator.userAgent.includes("Win32")),L=P.get("debug")==="true"||M||S;try{if(L)console.log("Bypassing GPS check (debug mode)"),await new Promise(t=>setTimeout(t,1200)),u=!0,e.textContent="✅",e.className="status-dot-success";else{const t=await new Promise((d,i)=>{if(!navigator.geolocation){i({code:0,message:"Geolocation not supported by browser"});return}const a=setTimeout(()=>{i({code:3,message:"Pencarian lokasi timeout (15 detik). Pastikan GPS aktif dan coba lagi."})},15e3);let n;n=navigator.geolocation.watchPosition(r=>{navigator.geolocation.clearWatch(n),clearTimeout(a),d(r)},r=>{navigator.geolocation.clearWatch(n),clearTimeout(a),i(r)},{timeout:14e3,enableHighAccuracy:!1,maximumAge:3e5})}),l=v(t.coords.latitude,t.coords.longitude,m,h);l<=p?(u=!0,e.textContent="✅",e.className="status-dot-success"):(e.textContent="❌",e.className="status-dot-error",o.innerHTML=`Anda berada ${Math.round(l)} meter dari kampus. Jarak maksimal: ${p} meter.`)}}catch(t){console.warn("GPS error:",t),e.textContent="❌",e.className="status-dot-error",t.code===1?o.innerHTML="Akses lokasi ditolak. Harap izinkan akses lokasi di pengaturan browser iOS/perangkat Anda.":t.code===2?o.innerHTML="Posisi tidak tersedia. Pastikan GPS aktif dan sinyal tidak terhalang.":t.code===3?o.innerHTML=t.message||"Pencarian lokasi timeout. Pastikan GPS aktif dan coba lagi.":o.innerHTML=t.message||"Lokasi di luar jangkauan atau GPS mati."}y.style.display=u?"block":"none",u?g.style.display="inline-flex":(c.textContent="Coba Lagi",c.style.display="inline-flex",o.style.display="block")};return g.addEventListener("click",()=>{window.appRouter.navigate("/exam-dashboard")}),c.textContent="Mulai Pemindaian GPS",c.style.display="inline-flex",c.addEventListener("click",w),s}function E(){}export{E as onUnmount,T as render};
