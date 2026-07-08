import{A as y,r as v,b as k,j as w,k as S}from"./index-DCLTIvpP.js";function j(i){if(!i)return"-";const e=new Date(i),p=["Min","Sen","Sel","Rab","Kam","Jum","Sab"],n=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"],g=`${e.getHours().toString().padStart(2,"0")}:${e.getMinutes().toString().padStart(2,"0")}`;return`${p[e.getDay()]}, ${e.getDate()} ${n[e.getMonth()]} ${e.getFullYear()} - ${g} WIB`}async function M(){const i=y.getProfile();if(!i)return window.appRouter.navigate("/login"),null;const e=document.createElement("div");e.className="screen",e.style.paddingBottom="30px",e.innerHTML=`
        <!-- Header Gradasi Bulat -->
        <header class="app-header" style="background: linear-gradient(135deg, #090722, #ee9108); color: white; padding: 24px 20px 24px !important; margin: -16px -16px 20px !important; border-bottom: none !important; border-radius: 0 0 30px 30px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12); display:flex; align-items:center; gap: 16px;">
            <!-- Diagonal Background Pills inside Header -->
            <div class="diagonal-pill" style="width: 150px; height: 30px; top: -10px; left: -30px; opacity: 0.08;"></div>
            
            <button id="back-btn" style="background:none; border:none; color:white; font-size:24px; cursor:pointer; padding: 4px; display:flex; align-items:center; justify-content:center; -webkit-tap-highlight-color: transparent;">&larr;</button>
            <div style="z-index:2; position:relative;">
                <h2 style="margin:0; font-size:18px; font-weight:800; color:white; text-transform:none; letter-spacing: -0.3px;">📢 Notifikasi Ujian</h2>
            </div>
        </header>

        <div id="notifications-list" style="padding: 0 4px;">
            <div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat notifikasi...</div>
        </div>
    `;const p=e.querySelector("#back-btn"),n=e.querySelector("#notifications-list");return p.addEventListener("click",()=>{window.appRouter.navigate("/exam-dashboard")}),(async()=>{try{const s=v(k),u=await w(S(s,"notifications/exam_started"));if(!u.exists()){n.innerHTML=`
                    <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                        <div style="font-size:48px; margin-bottom:12px;">🔔</div>
                        <p style="font-size:14px; font-weight:500;">Belum ada notifikasi baru.</p>
                    </div>
                `;return}const m=u.val(),d=(i.jurusan||"").toLowerCase().trim(),x=parseInt(i.semester||"0"),f=(i.className||"").trim().toUpperCase(),h=d.includes("magister")||d.includes("pasca")||d==="magister manajemen",l=[];if(Object.entries(m).forEach(([a,r])=>{if(r&&typeof r=="object"){const t={id:a,...r},c=(t.jurusan||"").toLowerCase().trim();if(c&&c!==d)return;if(!h&&x>0&&t.semester){const o=parseInt(t.semester);if(!isNaN(o)&&o!==x)return}if(f&&t.kelas){let o=[];if(Array.isArray(t.kelas)?o=t.kelas.map(b=>String(b).trim().toUpperCase()):o=[String(t.kelas).trim().toUpperCase()],o.length>0&&!o.includes(f))return}l.push(t)}}),l.length===0){n.innerHTML=`
                    <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                        <div style="font-size:48px; margin-bottom:12px;">🔔</div>
                        <p style="font-size:14px; font-weight:500;">Belum ada notifikasi baru.</p>
                    </div>
                `;return}l.sort((a,r)=>{const t=parseInt(a.started_at)||0;return(parseInt(r.started_at)||0)-t}),n.innerHTML="",l.forEach(a=>{const r=j(a.started_at),t=document.createElement("div");t.className="card",t.style.cssText="margin-bottom:12px; padding:16px; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03); position:relative; overflow:hidden;",t.innerHTML=`
                    <div style="display:flex; gap:12px; align-items:flex-start;">
                        <div style="width:36px; height:36px; border-radius:50%; background:rgba(26,35,126,0.08); display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:16px; color:var(--primary-color);">
                            📢
                        </div>
                        <div style="flex:1;">
                            <h3 style="margin:0 0 4px; font-size:14px; font-weight:700; color:#1e293b; line-height:1.4;">${a.title||"Sesi Ujian Dimulai!"}</h3>
                            <p style="margin:0 0 10px; font-size:13px; color:#475569; line-height:1.5;">${a.body||"Silakan mulai pengerjaan ujian Anda."}</p>
                            <span style="font-size:10px; color:#94a3b8; font-weight:600; display:block;">⏱️ ${r}</span>
                        </div>
                    </div>
                `,n.appendChild(t)})}catch(s){console.error(s),n.innerHTML=`<div style="color:var(--error-color); padding:16px; text-align:center; font-weight:500;">Gagal memuat notifikasi: ${s.message}</div>`}})(),e}function z(){}export{z as onUnmount,M as render};
