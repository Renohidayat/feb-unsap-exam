async function n(){const t=document.createElement("div");return t.className="screen center-content",t.innerHTML=`
        <div class="card" style="width: 100%; max-width: 400px; padding: var(--spacing-xl);">
            <!-- Logo placeholder -->
            <div style="font-size: 48px; margin-bottom: var(--spacing-md);">🎓</div>
            <h1>FEB UNSAP</h1>
            <p class="text-secondary">Safe Exam Browser iOS Edition</p>
            <div class="spinner mt-4"></div>
            <p id="splash-status" style="font-size: 14px; font-weight: 500;">Memeriksa integritas sistem...</p>
        </div>
    `,setTimeout(()=>{const e=t.querySelector("#splash-status");e&&(e.textContent="Memverifikasi lingkungan ujian..."),setTimeout(()=>{window.appRouter.navigate("/integrity")},1500)},1500),t}function i(){}export{i as onUnmount,n as render};
