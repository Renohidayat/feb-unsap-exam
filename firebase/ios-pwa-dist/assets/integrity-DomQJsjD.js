class o{static isSEB(){const t=new URLSearchParams(window.location.search),i=window.location.hostname==="localhost"||window.location.hostname==="127.0.0.1"||window.location.hostname.startsWith("192.168.")||window.location.hostname.startsWith("10.");if(t.get("debug")==="true"||i)return console.warn("SEB Checker: DEBUG/LOCAL MODE. Skipping SEB validation."),!0;const n=navigator.userAgent.includes("SEB"),a=window.SafeExamBrowser!==void 0;return n||a}}async function r(){const e=document.createElement("div");return e.className="screen center-content",e.innerHTML=`
        <!-- Diagonal Background Pills -->
        <div class="diagonal-pill" style="width: 250px; height: 50px; top: -20px; left: -50px; height: 50px;"></div>
        <div class="diagonal-pill" style="width: 300px; height: 60px; top: 120px; right: -50px; height: 60px;"></div>
        <div class="diagonal-pill" style="width: 150px; height: 40px; top: 220px; left: -20px; height: 40px;"></div>

        <div style="display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; z-index:2; padding: 24px;">
            <div class="spinner-gold" style="margin-bottom: 24px; width: 44px; height: 44px; border-width: 3.5px;"></div>
            <h2 style="color:white; font-size: 19px; font-weight:600; letter-spacing: -0.3px; margin: 0 0 8px;">Memverifikasi Safe Exam Browser...</h2>
            <p style="color:rgba(255,255,255,0.5); font-size:13.5px;">Memastikan lingkungan iOS aman untuk jalannya ujian</p>
        </div>
    `,setTimeout(()=>{o.isSEB()?localStorage.getItem("user_nim")?window.appRouter.navigate("/exam-dashboard"):window.appRouter.navigate("/login"):window.appRouter.navigate("/blocked")},1200),e}function l(){}export{l as onUnmount,r as render};
