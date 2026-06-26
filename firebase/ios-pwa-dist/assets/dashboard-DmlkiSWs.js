const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-CIdMMVId.js","assets/index-CmcOufqr.css"])))=>i.map(i=>d[i]);
import{A as Q,_ as J,d as I,r as W,o as X,q as Z,c as tt,w as N,T as K,g as et,a as O,b as it}from"./index-CIdMMVId.js";const _=10;function nt(n){const a=parseInt(n)||0;return a<=0?"-":a<=2?"I":a<=4?"II":a<=6?"III":"IV"}function at(n){const a=nt(n);return a==="-"?"-":`${a} / ${n}`}function st(n){const a=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],w=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"];return`${a[n.getDay()]}, ${n.getDate()} ${w[n.getMonth()]} ${n.getFullYear()}`}function F(n){return`${n.getHours().toString().padStart(2,"0")}.${n.getMinutes().toString().padStart(2,"0")}`}function ot(n,a){const w=new Date(n.getTime()+a*6e4);return`${F(n)} - ${F(w)} WIB`}let M=null;async function dt(){const n=Q.getProfile();if(!n)return window.appRouter.navigate("/login"),null;const a=document.createElement("div");a.className="screen",a.style.paddingBottom="70px",a.innerHTML=`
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
                        <h2 style="margin:0; font-size:16.5px; font-weight:700; color:white; text-transform:none; letter-spacing: -0.3px;">Hi, ${n.displayName||"Mahasiswa"}</h2>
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
    `;const w=a.querySelector("#exam-list"),V=a.querySelector("#notif-btn"),E=a.querySelector("#late-code-dialog"),A=a.querySelector("#late-code-input"),g=a.querySelector("#late-code-error"),T=a.querySelector("#late-code-verify"),G=a.querySelector("#late-code-cancel");let C=null,L=[],S=new Set,z="Semua";V.addEventListener("click",()=>{window.appRouter.navigate("/notifications")}),G.addEventListener("click",()=>{E.style.display="none",C=null}),T.addEventListener("click",async()=>{const e=A.value.trim();if(e.length!==6){g.textContent="Kode harus 6 digit.",g.style.display="block";return}T.disabled=!0,T.textContent="Memverifikasi...",g.style.display="none";try{const{doc:l,getDoc:t}=await J(async()=>{const{doc:o,getDoc:f}=await import("./index-CIdMMVId.js").then(u=>u.l);return{doc:o,getDoc:f}},__vite__mapDeps([0,1])),r=(await t(l(I,"exams",C.examId))).data();!r||r.status!=="active"?(g.textContent="Ujian tidak sedang berlangsung.",g.style.display="block"):r.late_access_code?r.late_access_code.trim()===e?(E.style.display="none",window.appRouter.navigate("/pre-exam",C)):(g.textContent="Kode salah. Hubungi pengawas.",g.style.display="block"):(g.textContent="Kode belum dibuat pengawas. Hubungi pengawas.",g.style.display="block")}catch{g.textContent="Gagal verifikasi. Periksa koneksi.",g.style.display="block"}T.disabled=!1,T.textContent="Verifikasi"});const B=()=>{const e=new Date,l=L.filter(t=>{var f;const s=(f=t.start_time)!=null&&f.toDate?t.start_time.toDate():new Date,r=new Date(s.getTime()+(t.duration_minutes||0)*6e4),o=S.has(t.id)||e>=r;return z==="Semua"?!0:z==="Hari Ini"?!o:z==="Mendatang"?e<new Date(s.getTime()-_*6e4)&&!o:z==="Selesai"?o:!0});if(l.sort((t,s)=>{var D,y;const r=m=>{var i;const h=(i=m.start_time)!=null&&i.toDate?m.start_time.toDate():new Date,v=new Date(h.getTime()+(m.duration_minutes||0)*6e4);return S.has(m.id)||e>=v?3:e>=new Date(h.getTime()-_*6e4)?1:2},o=r(t),f=r(s);if(o!==f)return o-f;const u=(D=t.start_time)!=null&&D.toDate?t.start_time.toDate().getTime():0,k=(y=s.start_time)!=null&&y.toDate?s.start_time.toDate().getTime():0;return u-k}),l.length===0){w.innerHTML=`
                <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                    <div style="font-size:44px; margin-bottom:8px;">📅</div>
                    <p style="font-size:13.5px; font-weight:500;">Tidak ada jadwal ujian untuk kategori ini.</p>
                </div>
            `;return}w.innerHTML="",l.forEach(t=>{var P;const s=(P=t.start_time)!=null&&P.toDate?t.start_time.toDate():new Date,r=new Date(s.getTime()+(t.duration_minutes||0)*6e4),o=new Date(s.getTime()+_*6e4),u=t.status==="active"&&e>=new Date(s.getTime()-_*6e4)&&e<r,k=u&&e>o,D=S.has(t.id)||e>=r;let y="Mulai Ujian",m="btn-primary",h=!1,v="";D?(y="Sudah Selesai",h=!0,m="btn-secondary",v="background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;"):u?k&&(y="Masuk (Terlambat)",v="background: linear-gradient(135deg, #e65100, #ff8f00) !important; box-shadow: 0 4px 12px rgba(230,81,0,0.25);"):(y=e<new Date(s.getTime()-_*6e4)?"Belum Waktunya":"Menunggu Dimulai",h=!0,m="btn-secondary",v="background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;");let i="";D?i='<span style="background:#f1f5f9; color:#64748b; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Selesai</span>':u?i='<span style="background:#e8f5e9; color:#10b981; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Berlangsung</span>':e<new Date(s.getTime()-_*6e4)?i='<span style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Mendatang</span>':i='<span style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Menunggu</span>';const d=t.tingkat||at(t.semester),c=t.jurusan||t.prodi||"-",p=t.sifat_ujian||"Tutup Buku",x=t.lecturer_name||"-",$=t.supervisor_name||"Belum Ditentukan",b=t.sks||"-",U=Array.isArray(t.kelas)?t.kelas.join(", "):t.kelas||"-",j=document.createElement("div");j.className="card",j.style.cssText="margin-bottom:14px; padding:16px; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03);",j.innerHTML=`
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; gap: 8px;">
                    <div style="flex:1;">
                        <h3 style="margin:0 0 3px; font-size:15px; font-weight:700; color:#1e293b; line-height:1.4;">${t.course_name||t.title}</h3>
                        <p style="margin:0; font-size:11.5px; color:#64748b; font-weight:500;">${t.course_code||""}</p>
                    </div>
                    ${i}
                </div>
                <div style="background:#f8fafc; border-radius:12px; padding:12px; margin-bottom:14px; font-size:12.5px; border:1px solid #f1f5f9;">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px 8px; line-height:1.4; color:var(--text-primary);">
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Prog. Studi/Kelas</span><strong>${c} / ${U}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Tingkat/Semester</span><strong>${d}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Hari/Tanggal</span><strong>${st(s)}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Waktu/SKS</span><strong>${ot(s,t.duration_minutes)} / ${b} SKS</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Sifat Ujian</span><strong>${p}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Dosen Pengampu</span><strong>${x}</strong></div>
                        <div style="grid-column: 1 / -1;"><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Dosen Pengawas Ruangan</span><strong>${$}</strong></div>
                    </div>
                </div>
                <button class="btn start-exam-btn ${m}"
                    data-exam-id="${t.id}"
                    data-is-late="${k}"
                    style="${v}"
                    ${h?"disabled":""}>
                    ${y}
                </button>
            `,j.querySelector(".start-exam-btn").addEventListener("click",()=>{const R={examId:t.id,name:t.course_name||t.title,duration:t.duration_minutes,courseId:t.course_id||"",courseName:t.course_name||t.title,totalQuestions:t.totalQuestions||0,sks:String(t.sks||"-"),semester:String(t.semester||"-"),prodi:c,tingkat:d,startTime:s.toISOString(),sifatUjian:p,dosenName:x,supervisorName:$,kelas:U};k?(C=R,A.value="",g.style.display="none",E.style.display="flex"):window.appRouter.navigate("/pre-exam",R)}),w.appendChild(j)})},H=async()=>{try{const e=new Date,l=new Date(e.getFullYear(),e.getMonth(),e.getDate(),0,0,0),t=new Date(e.getFullYear(),e.getMonth(),e.getDate(),23,59,59),s=Z(tt(I,"exams"),N("start_time",">=",K.fromDate(l)),N("start_time","<=",K.fromDate(t))),r=await et(s),o=(n.jurusan||"").toLowerCase().trim(),f=parseInt(n.semester||"0"),u=(n.className||"").trim().toUpperCase(),k=o.includes("magister")||o.includes("pasca")||o==="magister manajemen";L=r.docs.map(i=>({id:i.id,...i.data()})).filter(i=>{const d=i.status||"";if(d!=="active"&&d!=="scheduled"&&d!=="menunggu_approval"&&d!=="approved"&&d!=="completed"&&d!=="ended")return!1;const c=(n.jurusan||n.prodi||"").toLowerCase().trim(),p=(i.jurusan||i.prodi||"").toLowerCase().trim();if(p&&c){if(k){if(!p.includes("magister")&&!p.includes("pasca")&&!p.includes("s2"))return!1}else if(p!==c&&!p.includes(c)&&!c.includes(p))return!1}if(!k&&f>0){const x=parseInt(i.semester||"0");if(x&&x!==f)return!1}if(u){const x=Array.isArray(i.kelas)?i.kelas.map(b=>String(b).trim().toUpperCase()):[String(i.kelas||"").trim().toUpperCase()];let $=!1;for(let b of x)if(b&&(u===b||u.includes(" "+b)||u.endsWith("-"+b)||u.endsWith(b)||b.includes(u))){$=!0;break}if(x.length>0&&!$)return!1}return!0}),S.clear();const{doc:D,getDoc:y}=await J(async()=>{const{doc:i,getDoc:d}=await import("./index-CIdMMVId.js").then(c=>c.l);return{doc:i,getDoc:d}},__vite__mapDeps([0,1]));for(const i of L){const d=`${i.id}_${n.nim}`;try{const c=await y(D(I,"exam_sessions",d));if(c.exists()){const p=c.data().status||"";(p==="submitted"||p==="completed"||p==="kicked")&&S.add(i.id)}}catch(c){console.warn("[Dashboard] Error checking session status for",i.id,c)}}let m=0,h=0,v=0;L.forEach(i=>{var x;const d=(x=i.start_time)!=null&&x.toDate?i.start_time.toDate():new Date,c=new Date(d.getTime()+(i.duration_minutes||0)*6e4);S.has(i.id)||e>=c?v++:e>=new Date(d.getTime()-_*6e4)?m++:h++}),a.querySelector("#stat-active").textContent=m,a.querySelector("#stat-upcoming").textContent=h,a.querySelector("#stat-completed").textContent=v,B()}catch(e){console.error(e),w.innerHTML=`<div style="color:red; padding:16px; text-align:center; font-weight:500;">Gagal memuat ujian: ${e.message}</div>`}},q=a.querySelectorAll(".filter-chip");q.forEach(e=>{e.addEventListener("click",()=>{q.forEach(l=>l.classList.remove("active")),e.classList.add("active"),z=e.getAttribute("data-filter"),B()})}),await H();const Y=W(O,"notifications/exam_started");return M=X(Y,e=>{const l=e.val();if(!l)return;const t=l.started_at||0;if(Date.now()-t>2*60*1e3)return;const s=(l.jurusan||"").toLowerCase().trim(),r=(n.jurusan||"").toLowerCase().trim();if(s&&r&&s!==r)return;const o=document.createElement("div");o.style.cssText="position:fixed;top:16px;left:16px;right:16px;background:#2e7d32;color:white;padding:14px 16px;border-radius:12px;z-index:200;font-size:14px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,0.3);animation: slideUpFade 0.3s;",o.innerHTML=`&#128226; ${l.title||"Sesi Ujian Dimulai!"}<br><span style="font-weight:normal;font-size:12px;">${l.body||"Segera masuk ke ujian Anda."}</span>`,document.body.appendChild(o),setTimeout(()=>{o.remove(),H()},6e3)}),a}function ct(){if(M){const n=W(O,"notifications/exam_started");it(n,"child_added",M),M=null}}export{ct as onUnmount,dt as render};
