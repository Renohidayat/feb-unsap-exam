const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-MaDGKY5w.js","assets/index-CmcOufqr.css"])))=>i.map(i=>d[i]);
import{A as G,_ as J,d as I,r as P,o as Y,q as Q,c as X,w as R,T as K,g as Z,a as F,b as tt}from"./index-MaDGKY5w.js";const C=10;function et(i){const n=parseInt(i)||0;return n<=0?"-":n<=2?"I":n<=4?"II":n<=6?"III":"IV"}function it(i){const n=et(i);return n==="-"?"-":`${n} / ${i}`}function nt(i){const n=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],w=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"];return`${n[i.getDay()]}, ${i.getDate()} ${w[i.getMonth()]} ${i.getFullYear()}`}function N(i){return`${i.getHours().toString().padStart(2,"0")}.${i.getMinutes().toString().padStart(2,"0")}`}function at(i,n){const w=new Date(i.getTime()+n*6e4);return`${N(i)} - ${N(w)} WIB`}let L=null;async function rt(){const i=G.getProfile();if(!i)return window.appRouter.navigate("/login"),null;const n=document.createElement("div");n.className="screen",n.style.paddingBottom="70px",n.innerHTML=`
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
                        <h2 style="margin:0; font-size:16.5px; font-weight:700; color:white; text-transform:none; letter-spacing: -0.3px;">Hi, ${i.displayName||"Mahasiswa"}</h2>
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
    `;const w=n.querySelector("#exam-list"),O=n.querySelector("#notif-btn"),E=n.querySelector("#late-code-dialog"),M=n.querySelector("#late-code-input"),m=n.querySelector("#late-code-error"),_=n.querySelector("#late-code-verify"),V=n.querySelector("#late-code-cancel");let $=null,j=[],S=new Set,T="Semua";O.addEventListener("click",()=>{window.appRouter.navigate("/notifications")}),V.addEventListener("click",()=>{E.style.display="none",$=null}),_.addEventListener("click",async()=>{const e=M.value.trim();if(e.length!==6){m.textContent="Kode harus 6 digit.",m.style.display="block";return}_.disabled=!0,_.textContent="Memverifikasi...",m.style.display="none";try{const{doc:l,getDoc:t}=await J(async()=>{const{doc:o,getDoc:u}=await import("./index-MaDGKY5w.js").then(g=>g.l);return{doc:o,getDoc:u}},__vite__mapDeps([0,1])),r=(await t(l(I,"exams",$.examId))).data();!r||r.status!=="active"?(m.textContent="Ujian tidak sedang berlangsung.",m.style.display="block"):r.late_access_code?r.late_access_code.trim()===e?(E.style.display="none",window.appRouter.navigate("/pre-exam",$)):(m.textContent="Kode salah. Hubungi pengawas.",m.style.display="block"):(m.textContent="Kode belum dibuat pengawas. Hubungi pengawas.",m.style.display="block")}catch{m.textContent="Gagal verifikasi. Periksa koneksi.",m.style.display="block"}_.disabled=!1,_.textContent="Verifikasi"});const A=()=>{const e=new Date,l=j.filter(t=>{var u;const s=(u=t.start_time)!=null&&u.toDate?t.start_time.toDate():new Date,r=new Date(s.getTime()+(t.duration_minutes||0)*6e4),o=S.has(t.id)||e>=r;return T==="Semua"?!0:T==="Hari Ini"?!o:T==="Mendatang"?e<new Date(s.getTime()-C*6e4)&&!o:T==="Selesai"?o:!0});if(l.sort((t,s)=>{var h,k;const r=x=>{var a;const b=(a=x.start_time)!=null&&a.toDate?x.start_time.toDate():new Date,v=new Date(b.getTime()+(x.duration_minutes||0)*6e4);return S.has(x.id)||e>=v?3:e>=new Date(b.getTime()-C*6e4)?1:2},o=r(t),u=r(s);if(o!==u)return o-u;const g=(h=t.start_time)!=null&&h.toDate?t.start_time.toDate().getTime():0,D=(k=s.start_time)!=null&&k.toDate?s.start_time.toDate().getTime():0;return g-D}),l.length===0){w.innerHTML=`
                <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                    <div style="font-size:44px; margin-bottom:8px;">📅</div>
                    <p style="font-size:13.5px; font-weight:500;">Tidak ada jadwal ujian untuk kategori ini.</p>
                </div>
            `;return}w.innerHTML="",l.forEach(t=>{var q;const s=(q=t.start_time)!=null&&q.toDate?t.start_time.toDate():new Date,r=new Date(s.getTime()+(t.duration_minutes||0)*6e4),o=new Date(s.getTime()+C*6e4),u=t.status==="active"&&e>=s&&e<r,g=u&&e>o,D=S.has(t.id)||e>=r;let h="Mulai Ujian",k="btn-primary",x=!1,b="";D?(h="Sudah Selesai",x=!0,k="btn-secondary",b="background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;"):u?g&&(h="Masuk (Terlambat)",b="background: linear-gradient(135deg, #e65100, #ff8f00) !important; box-shadow: 0 4px 12px rgba(230,81,0,0.25);"):(h="Belum Dimulai",x=!0,k="btn-secondary",b="background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;");let v="";D?v='<span style="background:#f1f5f9; color:#64748b; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Selesai</span>':u?v='<span style="background:#e8f5e9; color:#10b981; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Berlangsung</span>':v='<span style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Scheduled</span>';const a=t.tingkat||it(t.semester),d=t.jurusan||t.prodi||"-",c=t.sifat_ujian||"Tutup Buku",p=t.lecturer_name||"-",y=t.sks||"-",z=Array.isArray(t.kelas)?t.kelas.join(", "):t.kelas||"-",f=document.createElement("div");f.className="card",f.style.cssText="margin-bottom:14px; padding:16px; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03);",f.innerHTML=`
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; gap: 8px;">
                    <div style="flex:1;">
                        <h3 style="margin:0 0 3px; font-size:15px; font-weight:700; color:#1e293b; line-height:1.4;">${t.course_name||t.title}</h3>
                        <p style="margin:0; font-size:11.5px; color:#64748b; font-weight:500;">${t.course_code||""}</p>
                    </div>
                    ${v}
                </div>
                <div style="background:#f8fafc; border-radius:12px; padding:12px; margin-bottom:14px; font-size:12.5px; border:1px solid #f1f5f9;">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px 8px; line-height:1.4; color:var(--text-primary);">
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Prog. Studi/Kelas</span><strong>${d} / ${z}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Tingkat/Semester</span><strong>${a}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Hari/Tanggal</span><strong>${nt(s)}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Waktu/SKS</span><strong>${at(s,t.duration_minutes)} / ${y} SKS</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Sifat Ujian</span><strong>${c}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Dosen</span><strong>${p}</strong></div>
                    </div>
                </div>
                <button class="btn start-exam-btn ${k}"
                    data-exam-id="${t.id}"
                    data-is-late="${g}"
                    style="${b}"
                    ${x?"disabled":""}>
                    ${h}
                </button>
            `,f.querySelector(".start-exam-btn").addEventListener("click",()=>{const U={examId:t.id,name:t.course_name||t.title,duration:t.duration_minutes,courseId:t.course_id||"",courseName:t.course_name||t.title,totalQuestions:t.totalQuestions||0,sks:String(t.sks||"-"),semester:String(t.semester||"-"),prodi:d,tingkat:a,startTime:s.toISOString(),sifatUjian:c,dosenName:p,kelas:z};g?($=U,M.value="",m.style.display="none",E.style.display="flex"):window.appRouter.navigate("/pre-exam",U)}),w.appendChild(f)})},B=async()=>{try{const e=new Date,l=new Date(e.getFullYear(),e.getMonth(),e.getDate(),0,0,0),t=new Date(e.getFullYear(),e.getMonth(),e.getDate(),23,59,59),s=Q(X(I,"exams"),R("start_time",">=",K.fromDate(l)),R("start_time","<=",K.fromDate(t))),r=await Z(s),o=(i.jurusan||"").toLowerCase().trim(),u=parseInt(i.semester||"0"),g=(i.className||"").trim().toUpperCase(),D=o.includes("magister")||o.includes("pasca")||o==="magister manajemen";j=r.docs.map(a=>({id:a.id,...a.data()})).filter(a=>{const d=a.status||"";if(d!=="active"&&d!=="scheduled"&&d!=="menunggu_approval"&&d!=="approved"&&d!=="completed"&&d!=="ended")return!1;const c=(i.jurusan||i.prodi||"").toLowerCase().trim(),p=(a.jurusan||a.prodi||"").toLowerCase().trim();if(p&&c){if(D){if(!p.includes("magister")&&!p.includes("pasca")&&!p.includes("s2"))return!1}else if(p!==c&&!p.includes(c)&&!c.includes(p))return!1}if(!D&&u>0){const y=parseInt(a.semester||"0");if(y&&y!==u)return!1}if(g){const y=Array.isArray(a.kelas)?a.kelas.map(f=>String(f).trim().toUpperCase()):[String(a.kelas||"").trim().toUpperCase()];let z=!1;for(let f of y)if(f&&(g===f||g.includes(" "+f)||g.endsWith("-"+f)||g.endsWith(f)||f.includes(g))){z=!0;break}if(y.length>0&&!z)return!1}return!0}),S.clear();const{doc:h,getDoc:k}=await J(async()=>{const{doc:a,getDoc:d}=await import("./index-MaDGKY5w.js").then(c=>c.l);return{doc:a,getDoc:d}},__vite__mapDeps([0,1]));for(const a of j){const d=`${a.id}_${i.nim}`;try{const c=await k(h(I,"exam_sessions",d));if(c.exists()){const p=c.data().status||"";(p==="submitted"||p==="completed"||p==="kicked")&&S.add(a.id)}}catch(c){console.warn("[Dashboard] Error checking session status for",a.id,c)}}let x=0,b=0,v=0;j.forEach(a=>{var y;const d=(y=a.start_time)!=null&&y.toDate?a.start_time.toDate():new Date,c=new Date(d.getTime()+(a.duration_minutes||0)*6e4);S.has(a.id)||e>=c?v++:e>=new Date(d.getTime()-C*6e4)?x++:b++}),n.querySelector("#stat-active").textContent=x,n.querySelector("#stat-upcoming").textContent=b,n.querySelector("#stat-completed").textContent=v,A()}catch(e){console.error(e),w.innerHTML=`<div style="color:red; padding:16px; text-align:center; font-weight:500;">Gagal memuat ujian: ${e.message}</div>`}},H=n.querySelectorAll(".filter-chip");H.forEach(e=>{e.addEventListener("click",()=>{H.forEach(l=>l.classList.remove("active")),e.classList.add("active"),T=e.getAttribute("data-filter"),A()})}),await B();const W=P(F,"notifications/exam_started");return L=Y(W,e=>{const l=e.val();if(!l)return;const t=l.started_at||0;if(Date.now()-t>2*60*1e3)return;const s=(l.jurusan||"").toLowerCase().trim(),r=(i.jurusan||"").toLowerCase().trim();if(s&&r&&s!==r)return;const o=document.createElement("div");o.style.cssText="position:fixed;top:16px;left:16px;right:16px;background:#2e7d32;color:white;padding:14px 16px;border-radius:12px;z-index:200;font-size:14px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,0.3);animation: slideUpFade 0.3s;",o.innerHTML=`&#128226; ${l.title||"Sesi Ujian Dimulai!"}<br><span style="font-weight:normal;font-size:12px;">${l.body||"Segera masuk ke ujian Anda."}</span>`,document.body.appendChild(o),setTimeout(()=>{o.remove(),B()},6e3)}),n}function lt(){if(L){const i=P(F,"notifications/exam_started");tt(i,"child_added",L),L=null}}export{lt as onUnmount,rt as render};
