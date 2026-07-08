const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-DJgIr_tR.js","assets/index-CmcOufqr.css"])))=>i.map(i=>d[i]);
import{A as st,_ as at,d as L,r as Y,o as ot,q as W,c as O,w as V,T as rt,a as G,b as X,e as lt}from"./index-DJgIr_tR.js";const h=10;function dt(n){const s=parseInt(n)||0;return s<=0?"-":s<=2?"I":s<=4?"II":s<=6?"III":"IV"}function pt(n){const s=dt(n);return s==="-"?"-":`${s} / ${n}`}function ct(n){const s=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],b=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"];return`${s[n.getDay()]}, ${n.getDate()} ${b[n.getMonth()]} ${n.getFullYear()}`}function Q(n){return`${n.getHours().toString().padStart(2,"0")}.${n.getMinutes().toString().padStart(2,"0")}`}function ut(n,s){const b=new Date(n.getTime()+s*6e4);return`${Q(n)} - ${Q(b)} WIB`}let T=null,z=null,$=null;async function mt(){const n=st.getProfile();if(!n)return window.appRouter.navigate("/login"),null;const s=document.createElement("div");s.className="screen",s.style.paddingBottom="70px",s.innerHTML=`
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
    `;const b=s.querySelector("#exam-list"),Z=s.querySelector("#notif-btn"),j=s.querySelector("#late-code-dialog"),M=s.querySelector("#late-code-input"),x=s.querySelector("#late-code-error"),w=s.querySelector("#late-code-verify"),tt=s.querySelector("#late-code-cancel");let _=null,C=[],v=new Set,k="Semua",E=[],I=[];Z.addEventListener("click",()=>{window.appRouter.navigate("/notifications")}),tt.addEventListener("click",()=>{j.style.display="none",_=null}),w.addEventListener("click",async()=>{const e=M.value.trim();if(e.length!==6){x.textContent="Kode harus 6 digit.",x.style.display="block";return}w.disabled=!0,w.textContent="Memverifikasi...",x.style.display="none";try{const{doc:r,getDoc:t}=await at(async()=>{const{doc:a,getDoc:f}=await import("./index-DJgIr_tR.js").then(y=>y.m);return{doc:a,getDoc:f}},__vite__mapDeps([0,1])),d=(await t(r(L,"exams",_.examId))).data();!d||d.status!=="active"?(x.textContent="Ujian tidak sedang berlangsung.",x.style.display="block"):d.late_access_code?d.late_access_code.trim()===e?(j.style.display="none",window.appRouter.navigate("/pre-exam",_)):(x.textContent="Kode salah. Hubungi pengawas.",x.style.display="block"):(x.textContent="Kode belum dibuat pengawas. Hubungi pengawas.",x.style.display="block")}catch{x.textContent="Gagal verifikasi. Periksa koneksi.",x.style.display="block"}w.disabled=!1,w.textContent="Verifikasi"});const A=()=>{const e=new Date,r=C.filter(t=>{var f;const i=(f=t.start_time)!=null&&f.toDate?t.start_time.toDate():new Date,d=new Date(i.getTime()+(t.duration_minutes||0)*6e4),a=v.has(t.id)||e>=d;return k==="Semua"?!0:k==="Hari Ini"?e>=new Date(i.getTime()-h*6e4)&&!a:k==="Mendatang"?e<new Date(i.getTime()-h*6e4)&&!a:k==="Selesai"?a:!0});if(r.sort((t,i)=>{var p,c;const d=l=>{var m;const g=(m=l.start_time)!=null&&m.toDate?l.start_time.toDate():new Date,u=new Date(g.getTime()+(l.duration_minutes||0)*6e4);return v.has(l.id)||e>=u?3:e>=new Date(g.getTime()-h*6e4)?1:2},a=d(t),f=d(i);if(a!==f)return a-f;const y=(p=t.start_time)!=null&&p.toDate?t.start_time.toDate().getTime():0,o=(c=i.start_time)!=null&&c.toDate?i.start_time.toDate().getTime():0;return y-o}),r.length===0){b.innerHTML=`
                <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                    <div style="font-size:44px; margin-bottom:8px;">📅</div>
                    <p style="font-size:13.5px; font-weight:500;">Tidak ada jadwal ujian untuk kategori ini.</p>
                </div>
            `;return}b.innerHTML="",r.forEach(t=>{var K;const i=(K=t.start_time)!=null&&K.toDate?t.start_time.toDate():new Date,d=new Date(i.getTime()+(t.duration_minutes||0)*6e4),a=new Date(i.getTime()+h*6e4),f=t.status||"",y=f==="active",o=v.has(t.id)||e>=d||f==="completed"||f==="ended",p=y&&e>=new Date(i.getTime()-h*6e4)&&!o,c=p&&e>a;let l="Mulai Ujian",g="btn-primary",u=!1,m="";o?(l="Sudah Selesai",u=!0,g="btn-secondary",m="background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;"):p?c&&(l="Masuk (Terlambat)",m="background: linear-gradient(135deg, #e65100, #ff8f00) !important; box-shadow: 0 4px 12px rgba(230,81,0,0.25);"):(l=e<new Date(i.getTime()-h*6e4)?"Belum Waktunya":"Menunggu Dimulai",u=!0,g="btn-secondary",m="background: #cbd5e1 !important; color: #94a3b8 !important; border-color: #cbd5e1 !important;");let S="";o?S='<span style="background:#f1f5f9; color:#64748b; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Selesai</span>':p?S='<span style="background:#e8f5e9; color:#10b981; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Berlangsung</span>':e<new Date(i.getTime()-h*6e4)?S='<span style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Mendatang</span>':S='<span style="background:#fef3c7; color:#d97706; padding:4px 10px; border-radius:20px; font-size:10.5px; font-weight:700; letter-spacing:0.5px; text-transform:uppercase;">Menunggu</span>';const q=t.tingkat||pt(t.semester),U=t.jurusan||t.prodi||"-",J=t.sifat_ujian||"Tutup Buku",N=t.lecturer_name||"-",P=t.supervisor_name||"Belum Ditentukan",nt=t.sks||"-",R=Array.isArray(t.kelas)?t.kelas.join(", "):t.kelas||"-",D=document.createElement("div");D.className="card",D.style.cssText="margin-bottom:14px; padding:16px; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03);",D.innerHTML=`
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; gap: 8px;">
                    <div style="flex:1;">
                        <h3 style="margin:0 0 3px; font-size:15px; font-weight:700; color:#1e293b; line-height:1.4;">${t.course_name||t.title}</h3>
                        <p style="margin:0; font-size:11.5px; color:#64748b; font-weight:500;">${t.course_code||""}</p>
                    </div>
                    ${S}
                </div>
                <div style="background:#f8fafc; border-radius:12px; padding:12px; margin-bottom:14px; font-size:12.5px; border:1px solid #f1f5f9;">
                    <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px 8px; line-height:1.4; color:var(--text-primary);">
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Prog. Studi/Kelas</span><strong>${U} / ${R}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Tingkat/Semester</span><strong>${q}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Hari/Tanggal</span><strong>${ct(i)}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Waktu/SKS</span><strong>${ut(i,t.duration_minutes)} / ${nt} SKS</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Sifat Ujian</span><strong>${J}</strong></div>
                        <div><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Dosen Pengampu</span><strong>${N}</strong></div>
                        <div style="grid-column: 1 / -1;"><span style="color:#64748b; font-size:11px; font-weight:500; display:block; margin-bottom:1px;">Dosen Pengawas Ruangan</span><strong>${P}</strong></div>
                    </div>
                </div>
                <button class="btn start-exam-btn ${g}"
                    data-exam-id="${t.id}"
                    data-is-late="${c}"
                    style="${m}"
                    ${u?"disabled":""}>
                    ${l}
                </button>
            `,D.querySelector(".start-exam-btn").addEventListener("click",()=>{const F={examId:t.id,name:t.course_name||t.title,duration:t.duration_minutes,courseId:t.course_id||"",courseName:t.course_name||t.title,totalQuestions:t.totalQuestions||0,sks:String(t.sks||"-"),semester:String(t.semester||"-"),prodi:U,tingkat:q,startTime:i.toISOString(),sifatUjian:J,dosenName:N,supervisorName:P,kelas:R};c?(_=F,M.value="",x.style.display="none",j.style.display="flex"):window.appRouter.navigate("/pre-exam",F)}),b.appendChild(D)})},B=()=>{try{const e=new Date,r=(n.jurusan||"").toLowerCase().trim(),t=parseInt(n.semester||"0"),i=(n.className||"").trim().toUpperCase(),d=r.includes("magister")||r.includes("pasca")||r==="magister manajemen";v.clear(),I.forEach(o=>{const p=o.data(),c=p.status||"";(c==="submitted"||c==="completed"||c==="kicked")&&p.examId&&v.add(p.examId)}),C=E.map(o=>({id:o.id,...o.data()})).filter(o=>{const p=o.status||"";if(p!=="active"&&p!=="scheduled"&&p!=="completed"&&p!=="ended"&&p!=="standby")return!1;const c=(n.jurusan||n.prodi||"").toLowerCase().trim(),l=(o.jurusan||o.prodi||"").toLowerCase().trim();if(l&&c){if(d){if(!l.includes("magister")&&!l.includes("pasca")&&!l.includes("s2"))return!1}else if(l!==c&&!l.includes(c)&&!c.includes(l))return!1}if(!d&&t>0){const g=parseInt(o.semester||"0");if(g&&g!==t)return!1}if(i){let g=[];if(Array.isArray(o.kelas)?g=o.kelas.map(u=>String(u).trim().toUpperCase()).filter(u=>u):o.kelas&&(g=[String(o.kelas).trim().toUpperCase()].filter(u=>u)),g.length>0){let u=!1;for(let m of g)if(i===m||i.includes(" "+m)||i.endsWith("-"+m)||i.endsWith(m)||m.includes(i)){u=!0;break}if(!u)return!1}}return!0});let a=0,f=0,y=0;C.forEach(o=>{var u;const p=(u=o.start_time)!=null&&u.toDate?o.start_time.toDate():new Date,c=new Date(p.getTime()+(o.duration_minutes||0)*6e4),l=o.status||"";v.has(o.id)||e>=c||l==="completed"||l==="ended"?y++:e>=new Date(p.getTime()-h*6e4)?a++:f++}),s.querySelector("#stat-active").textContent=a,s.querySelector("#stat-upcoming").textContent=f,s.querySelector("#stat-completed").textContent=y,A()}catch(e){console.error(e),b.innerHTML=`<div style="color:red; padding:16px; text-align:center; font-weight:500;">Gagal memproses data ujian: ${e.message}</div>`}},et=()=>{try{const e=new Date,r=new Date(e.getFullYear(),e.getMonth(),e.getDate(),0,0,0),t=new Date(r.getTime()-7*24*60*60*1e3),i=W(O(L,"exams"),V("start_time",">=",rt.fromDate(t)));z=G(i,a=>{E=a.docs,B()},a=>{console.error("Error fetching exams:",a)});const d=W(O(L,"exam_sessions"),V("userId","==",n.nim));$=G(d,a=>{I=a.docs,B()},a=>{console.error("Error fetching sessions:",a)})}catch(e){console.error(e),b.innerHTML=`<div style="color:red; padding:16px; text-align:center; font-weight:500;">Gagal memulai listener: ${e.message}</div>`}},H=s.querySelectorAll(".filter-chip");H.forEach(e=>{e.addEventListener("click",()=>{H.forEach(r=>r.classList.remove("active")),e.classList.add("active"),k=e.getAttribute("data-filter"),A()})}),et();const it=Y(X,"notifications/exam_started");return T=ot(it,e=>{const r=e.val();if(!r)return;const t=r.started_at||0;if(Date.now()-t>2*60*1e3)return;const i=(r.jurusan||"").toLowerCase().trim(),d=(n.jurusan||"").toLowerCase().trim();if(i&&d&&i!==d)return;const a=document.createElement("div");a.style.cssText="position:fixed;top:16px;left:16px;right:16px;background:#2e7d32;color:white;padding:14px 16px;border-radius:12px;z-index:200;font-size:14px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,0.3);animation: slideUpFade 0.3s;",a.innerHTML=`&#128226; ${r.title||"Sesi Ujian Dimulai!"}<br><span style="font-weight:normal;font-size:12px;">${r.body||"Segera masuk ke ujian Anda."}</span>`,document.body.appendChild(a),setTimeout(()=>{a.remove()},6e3)}),s}function xt(){if(T){const n=Y(X,"notifications/exam_started");lt(n,"child_added",T),T=null}z&&(z(),z=null),$&&($(),$=null)}export{xt as onUnmount,mt as render};
