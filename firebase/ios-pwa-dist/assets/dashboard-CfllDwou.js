const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-C6arvetH.js","assets/index-CmcOufqr.css"])))=>i.map(i=>d[i]);
import{A as W,_ as R,d as E,r as P,o as Y,q as Q,c as X,w as J,T as K,g as Z,a as F,b as tt}from"./index-C6arvetH.js";const j=10;function et(a){const i=parseInt(a)||0;return i<=0?"-":i<=2?"I":i<=4?"II":i<=6?"III":"IV"}function it(a){const i=et(a);return i==="-"?"-":`${i} / ${a}`}function nt(a){const i=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],h=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"];return`${i[a.getDay()]}, ${a.getDate()} ${h[a.getMonth()]} ${a.getFullYear()}`}function N(a){return`${a.getHours().toString().padStart(2,"0")}.${a.getMinutes().toString().padStart(2,"0")}`}function at(a,i){const h=new Date(a.getTime()+i*6e4);return`${N(a)} - ${N(h)} WIB`}let C=null;async function rt(){const a=W.getProfile();if(!a)return window.appRouter.navigate("/login"),null;const i=document.createElement("div");i.className="screen",i.style.paddingBottom="70px",i.innerHTML=`
        <!-- Header Gradasi Bulat -->
        <header class="app-header" style="background: linear-gradient(135deg, #090722, #ee9108); color: white; padding: 24px 20px 48px !important; margin: -16px -16px -40px; border-bottom: none !important; border-radius: 0 0 30px 30px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);">
            <!-- Diagonal Background Pills inside Header -->
            <div class="diagonal-pill" style="width: 250px; height: 35px; top: -10px; left: -50px; opacity: 0.08;"></div>
            <div class="diagonal-pill" style="width: 300px; height: 45px; top: 80px; right: -50px; opacity: 0.08;"></div>
            <div class="diagonal-pill" style="width: 150px; height: 25px; top: 140px; left: 20px; opacity: 0.08;"></div>

            <div style="display:flex; align-items:center; width:100%; justify-content:space-between; z-index:2; position:relative;">
                <div style="display:flex; align-items:center; gap:12px;">
                    <div style="width:50px; height:50px; border-radius:50%; border:2px solid white; background:white; display:flex; align-items:center; justify-content:center; overflow:hidden;">
                        <img src="/logo_final.png" alt="Logo Campus" style="width:100%; height:100%; object-fit:contain;">
                    </div>
                    <div>
                        <h2 style="margin:0; font-size:16.5px; font-weight:700; color:white; text-transform:none; letter-spacing: -0.3px;">Hi, ${a.displayName||"Mahasiswa"}</h2>
                        <p style="margin:2px 0 0; font-size:11.5px; opacity:0.8; color:white;">Temukan Jadwal Ujian Anda</p>
                    </div>
                </div>
                <button id="notif-btn" style="background:rgba(255,255,255,0.15); border:none; width:38px; height:38px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:white; font-size:18px; cursor:pointer; -webkit-tap-highlight-color: transparent;">🔔</button>
            </div>
        </header>

        <!-- Stats Card -->
        <div class="card" style="margin: 0 4px 16px; padding: 16px; border-radius:16px; box-shadow:0 8px 24px rgba(0,0,0,0.06); border:none; z-index:5; position:relative;">
            <div style="display:flex; justify-content:center; gap:6px; align-items:center; font-weight:700; font-size:13px; color:#1E293B; margin-bottom:14px;">
                <span>⭐</span>
                <span>Ayo Kejar Prestasimu!</span>
                <span>🎓</span>
            </div>
            <div style="display:flex; justify-content:space-around; text-align:center;">
                <div>
                    <div style="font-size:10.5px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Berlangsung</div>
                    <div id="stat-active" style="font-size:20px; font-weight:bold; color:#22c55e;">0</div>
                </div>
                <div style="width:1px; height:32px; background:#e2e8f0; align-self:center;"></div>
                <div>
                    <div style="font-size:10.5px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Menunggu</div>
                    <div id="stat-upcoming" style="font-size:20px; font-weight:bold; color:#f59e0b;">0</div>
                </div>
                <div style="width:1px; height:32px; background:#e2e8f0; align-self:center;"></div>
                <div>
                    <div style="font-size:10.5px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Selesai</div>
                    <div id="stat-completed" style="font-size:20px; font-weight:bold; color:#3b82f6;">0</div>
                </div>
            </div>
        </div>

        <!-- Filter Chips -->
        <div class="filter-chips-container" style="display:flex; gap:8px; overflow-x:auto; margin: 0 4px 16px; padding:4px 0; -webkit-overflow-scrolling:touch;">
            <button class="filter-chip active" data-filter="Semua">Semua</button>
            <button class="filter-chip" data-filter="Hari Ini">Hari Ini</button>
            <button class="filter-chip" data-filter="Mendatang">Mendatang</button>
            <button class="filter-chip" data-filter="Selesai">Selesai</button>
        </div>

        <h3 style="margin: 0 4px 12px; font-size:14px; font-weight:700; color:#1e293b; text-transform:uppercase; letter-spacing:0.5px;">Daftar Ujian</h3>
        <div id="exam-list" style="padding: 0 4px;">
            <div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat ujian...</div>
        </div>

        <!-- Late access dialog -->
        <div id="late-code-dialog" style="display:none; position:fixed; inset:0; background:rgba(9,7,34,0.65); backdrop-filter:blur(6px); z-index:1000; align-items:center; justify-content:center; padding:20px;">
            <div class="dialog-card" style="width:100%; max-width:360px; text-align:center;">
                <div style="font-size:48px; margin-bottom:12px;"></div>
                <h3 style="margin-bottom:8px; color:var(--primary-color); font-size:18px;">Akses Terlambat</h3>
                <p style="font-size:13px; color:#64748b; margin-bottom:16px; line-height:1.5;">Waktu toleransi masuk sudah habis.<br>Minta kode 6 digit dari pengawas ujian.</p>
                <input id="late-code-input" type="number" maxlength="6"
                    style="width:100%; padding:12px; font-size:26px; text-align:center; letter-spacing:8px; border:2px solid #cbd5e1; border-radius:12px; outline:none; margin-bottom:16px; font-weight:bold; color:var(--primary-color);"
                    placeholder="000000">
                <p id="late-code-error" style="color:var(--error-color); font-size:13px; margin-bottom:12px; display:none; font-weight:500;"></p>
                <button id="late-code-verify" class="btn btn-primary" style="margin-bottom:10px;">Verifikasi</button>
                <button id="late-code-cancel" class="btn btn-secondary" style="text-transform:none;">Batal</button>
            </div>
        </div>
    `;const h=i.querySelector("#exam-list"),O=i.querySelector("#notif-btn"),L=i.querySelector("#late-code-dialog"),I=i.querySelector("#late-code-input"),u=i.querySelector("#late-code-error"),S=i.querySelector("#late-code-verify"),V=i.querySelector("#late-code-cancel");let z=null,$=[],w=new Set,_="Semua";O.addEventListener("click",()=>{window.appRouter.navigate("/notifications")}),V.addEventListener("click",()=>{L.style.display="none",z=null}),S.addEventListener("click",async()=>{const e=I.value.trim();if(e.length!==6){u.textContent="Kode harus 6 digit.",u.style.display="block";return}S.disabled=!0,S.textContent="Memverifikasi...",u.style.display="none";try{const{doc:l,getDoc:t}=await R(async()=>{const{doc:s,getDoc:d}=await import("./index-C6arvetH.js").then(m=>m.l);return{doc:s,getDoc:d}},__vite__mapDeps([0,1])),r=(await t(l(E,"exams",z.examId))).data();!r||r.status!=="active"?(u.textContent="Ujian tidak sedang berlangsung.",u.style.display="block"):r.late_access_code?r.late_access_code.trim()===e?(L.style.display="none",window.appRouter.navigate("/pre-exam",z)):(u.textContent="Kode salah. Hubungi pengawas.",u.style.display="block"):(u.textContent="Kode belum dibuat pengawas. Hubungi pengawas.",u.style.display="block")}catch{u.textContent="Gagal verifikasi. Periksa koneksi.",u.style.display="block"}S.disabled=!1,S.textContent="Verifikasi"});const M=()=>{const e=new Date,l=$.filter(t=>{var d;const o=(d=t.start_time)!=null&&d.toDate?t.start_time.toDate():new Date,r=new Date(o.getTime()+(t.duration_minutes||0)*6e4),s=w.has(t.id)||e>=r;return _==="Semua"?!0:_==="Hari Ini"?!s:_==="Mendatang"?e<new Date(o.getTime()-j*6e4)&&!s:_==="Selesai"?s:!0});if(l.sort((t,o)=>{var b,v;const r=f=>{var n;const x=(n=f.start_time)!=null&&n.toDate?f.start_time.toDate():new Date,y=new Date(x.getTime()+(f.duration_minutes||0)*6e4);return w.has(f.id)||e>=y?3:e>=new Date(x.getTime()-j*6e4)?1:2},s=r(t),d=r(o);if(s!==d)return s-d;const m=(b=t.start_time)!=null&&b.toDate?t.start_time.toDate().getTime():0,k=(v=o.start_time)!=null&&v.toDate?o.start_time.toDate().getTime():0;return m-k}),l.length===0){h.innerHTML=`
                <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                    <div style="font-size:44px; margin-bottom:8px;">📅</div>
                    <p style="font-size:13.5px; font-weight:500;">Tidak ada jadwal ujian untuk kategori ini.</p>
                </div>
            `;return}h.innerHTML="",l.forEach(t=>{var q;const o=(q=t.start_time)!=null&&q.toDate?t.start_time.toDate():new Date,r=new Date(o.getTime()+(t.duration_minutes||0)*6e4),s=new Date(o.getTime()+j*6e4),d=t.status==="active"&&e>=o&&e<r,m=d&&e>s,k=w.has(t.id)||e>=r;let b="Mulai Ujian",v="btn-primary",f=!1,x="";k?(b="Sudah Selesai",f=!0,v="btn-secondary",x="background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;"):d?m&&(b="Masuk (Terlambat)",x="background: linear-gradient(135deg, #e65100, #ff8f00) !important; box-shadow: 0 4px 12px rgba(230,81,0,0.25);"):(b="Belum Dimulai",f=!0,v="btn-secondary",x="background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;");let y="";k?y='<span style="background:#f1f5f9; color:#64748b; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Selesai</span>':d?y='<span style="background:#e8f5e9; color:#10b981; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Berlangsung</span>':y='<span style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Scheduled</span>';const n=t.tingkat||it(t.semester),g=t.jurusan||t.prodi||"-",c=t.sifat_ujian||"Tutup Buku",p=t.lecturer_name||"-",D=t.sks||"-",H=Array.isArray(t.kelas)?t.kelas.join(", "):t.kelas||"-",T=document.createElement("div");T.className="card",T.style.cssText="margin-bottom:14px; padding:16px; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03);",T.innerHTML=`
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; gap: 8px;">
                    <div style="flex:1;">
                        <h3 style="margin:0 0 3px; font-size:15px; font-weight:700; color:#1e293b; line-height:1.4;">${t.course_name||t.title}</h3>
                        <p style="margin:0; font-size:11.5px; color:#64748b; font-weight:500;">${t.course_code||""}</p>
                    </div>
                    ${y}
                </div>
                <div style="background:#f8fafc; border-radius:12px; padding:12px; margin-bottom:14px; font-size:12.5px; border:1px solid #f1f5f9;">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px 8px; line-height:1.4; color:var(--text-primary);">
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Prog. Studi/Kelas</span><strong>${g} / ${H}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Tingkat/Semester</span><strong>${n}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Hari/Tanggal</span><strong>${nt(o)}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Waktu/SKS</span><strong>${at(o,t.duration_minutes)} / ${D} SKS</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Sifat Ujian</span><strong>${c}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Dosen</span><strong>${p}</strong></div>
                    </div>
                </div>
                <button class="btn start-exam-btn ${v}"
                    data-exam-id="${t.id}"
                    data-is-late="${m}"
                    style="${x}"
                    ${f?"disabled":""}>
                    ${b}
                </button>
            `,T.querySelector(".start-exam-btn").addEventListener("click",()=>{const U={examId:t.id,name:t.course_name||t.title,duration:t.duration_minutes,courseId:t.course_id||"",courseName:t.course_name||t.title,totalQuestions:t.totalQuestions||0,sks:String(t.sks||"-"),semester:String(t.semester||"-"),prodi:g,tingkat:n,startTime:o.toISOString(),sifatUjian:c,dosenName:p,kelas:H};m?(z=U,I.value="",u.style.display="none",L.style.display="flex"):window.appRouter.navigate("/pre-exam",U)}),h.appendChild(T)})},A=async()=>{try{const e=new Date,l=new Date(e.getFullYear(),e.getMonth(),e.getDate(),0,0,0),t=new Date(e.getFullYear(),e.getMonth(),e.getDate(),23,59,59),o=Q(X(E,"exams"),J("start_time",">=",K.fromDate(l)),J("start_time","<=",K.fromDate(t))),r=await Z(o),s=(a.jurusan||"").toLowerCase().trim(),d=parseInt(a.semester||"0"),m=(a.className||"").trim().toUpperCase(),k=s.includes("magister")||s.includes("pasca")||s==="magister manajemen";$=r.docs.map(n=>({id:n.id,...n.data()})).filter(n=>{const g=n.status||"";if(g!=="active"&&g!=="scheduled")return!1;const c=(n.jurusan||n.prodi||"").toLowerCase().trim();if(c&&s&&c!==s)return!1;if(!k&&d>0){const p=parseInt(n.semester||"0");if(p&&p!==d)return!1}if(m){const p=Array.isArray(n.kelas)?n.kelas.map(D=>D.trim().toUpperCase()):[String(n.kelas||"").trim().toUpperCase()];if(p.length>0&&!p.includes(m))return!1}return!0}),w.clear();const{doc:b,getDoc:v}=await R(async()=>{const{doc:n,getDoc:g}=await import("./index-C6arvetH.js").then(c=>c.l);return{doc:n,getDoc:g}},__vite__mapDeps([0,1]));for(const n of $){const g=`${n.id}_${a.nim}`;try{const c=await v(b(E,"exam_sessions",g));if(c.exists()){const p=c.data().status||"";(p==="submitted"||p==="completed"||p==="kicked")&&w.add(n.id)}}catch(c){console.warn("[Dashboard] Error checking session status for",n.id,c)}}let f=0,x=0,y=0;$.forEach(n=>{var D;const g=(D=n.start_time)!=null&&D.toDate?n.start_time.toDate():new Date,c=new Date(g.getTime()+(n.duration_minutes||0)*6e4);w.has(n.id)||e>=c?y++:e>=new Date(g.getTime()-j*6e4)?f++:x++}),i.querySelector("#stat-active").textContent=f,i.querySelector("#stat-upcoming").textContent=x,i.querySelector("#stat-completed").textContent=y,M()}catch(e){console.error(e),h.innerHTML=`<div style="color:red; padding:16px; text-align:center; font-weight:500;">Gagal memuat ujian: ${e.message}</div>`}},B=i.querySelectorAll(".filter-chip");B.forEach(e=>{e.addEventListener("click",()=>{B.forEach(l=>l.classList.remove("active")),e.classList.add("active"),_=e.getAttribute("data-filter"),M()})}),await A();const G=P(F,"notifications/exam_started");return C=Y(G,e=>{const l=e.val();if(!l)return;const t=l.started_at||0;if(Date.now()-t>2*60*1e3)return;const o=(l.jurusan||"").toLowerCase().trim(),r=(a.jurusan||"").toLowerCase().trim();if(o&&r&&o!==r)return;const s=document.createElement("div");s.style.cssText="position:fixed;top:16px;left:16px;right:16px;background:#2e7d32;color:white;padding:14px 16px;border-radius:12px;z-index:200;font-size:14px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,0.3);animation: slideUpFade 0.3s;",s.innerHTML=`&#128226; ${l.title||"Sesi Ujian Dimulai!"}<br><span style="font-weight:normal;font-size:12px;">${l.body||"Segera masuk ke ujian Anda."}</span>`,document.body.appendChild(s),setTimeout(()=>{s.remove(),A()},6e3)}),i}function lt(){if(C){const a=P(F,"notifications/exam_started");tt(a,"child_added",C),C=null}}export{lt as onUnmount,rt as render};
