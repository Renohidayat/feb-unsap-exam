const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-C9uGEmnd.js","assets/index-tzQ8d6J2.css"])))=>i.map(i=>d[i]);
import{A as O,_ as Y,d as N,r as J,o as Q,q as X,c as Z,w as B,T as R,g as tt,a as K,b as et}from"./index-C9uGEmnd.js";const nt=10;function at(e){const n=parseInt(e)||0;return n<=0?"-":n<=2?"I":n<=4?"II":n<=6?"III":"IV"}function st(e){const n=at(e);return n==="-"?"-":`${n} / ${e}`}function it(e){const n=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],d=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"];return`${n[e.getDay()]}, ${e.getDate()} ${d[e.getMonth()]} ${e.getFullYear()}`}function q(e){return`${e.getHours().toString().padStart(2,"0")}.${e.getMinutes().toString().padStart(2,"0")}`}function ot(e,n){const d=new Date(e.getTime()+n*6e4);return`${q(e)} - ${q(d)} WIB`}let S=null;async function lt(){const e=O.getProfile();if(!e)return window.appRouter.navigate("/login"),null;const n=document.createElement("div");n.className="screen",n.style.paddingBottom="70px",n.innerHTML=`
        <header style="background: #1A237E; color: white; padding: 16px; margin: -16px -16px 16px;">
            <h2 style="margin: 0; font-size: 18px;">Dashboard Ujian</h2>
            <p style="margin: 4px 0 0; font-size: 13px; opacity: 0.8;">Selamat datang, ${e.displayName}</p>
        </header>

        <h3 style="margin-bottom: 12px;">Ujian Hari Ini</h3>
        <div id="exam-list"><div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat ujian...</div></div>

        <div id="late-code-dialog" style="display:none; position:fixed; inset:0; background:rgba(0,0,0,0.5); z-index:100; display:none; align-items:center; justify-content:center;">
            <div style="background:white; border-radius:16px; padding:24px; width:90%; max-width:360px; text-align:center;">
                <div style="font-size:48px; margin-bottom:12px;">&#128274;</div>
                <h3 style="margin-bottom:8px;">Akses Terlambat</h3>
                <p style="font-size:13px; color:#666; margin-bottom:16px;">Waktu toleransi masuk sudah habis.<br>Minta kode 6 digit dari pengawas.</p>
                <input id="late-code-input" type="number" maxlength="6"
                    style="width:100%; padding:12px; font-size:28px; text-align:center; letter-spacing:10px; border:2px solid #ddd; border-radius:8px; outline:none; margin-bottom:12px;"
                    placeholder="000000">
                <p id="late-code-error" style="color:red; font-size:13px; margin-bottom:12px; display:none;"></p>
                <button id="late-code-verify" class="btn btn-primary" style="margin-bottom:8px;">Verifikasi</button>
                <button id="late-code-cancel" class="btn btn-secondary">Batal</button>
            </div>
        </div>
    `;const d=n.querySelector("#exam-list"),_=n.querySelector("#late-code-dialog"),$=n.querySelector("#late-code-input"),s=n.querySelector("#late-code-error"),p=n.querySelector("#late-code-verify"),P=n.querySelector("#late-code-cancel");let b=null;P.addEventListener("click",()=>{_.style.display="none",b=null}),p.addEventListener("click",async()=>{const a=$.value.trim();if(a.length!==6){s.textContent="Kode harus 6 digit.",s.style.display="block";return}p.disabled=!0,p.textContent="Memverifikasi...",s.style.display="none";try{const{doc:o,getDoc:g}=await Y(async()=>{const{doc:i,getDoc:x}=await import("./index-C9uGEmnd.js").then(v=>v.j);return{doc:i,getDoc:x}},__vite__mapDeps([0,1])),r=(await g(o(N,"exams",b.examId))).data();!r||r.status!=="active"?(s.textContent="Ujian tidak sedang berlangsung.",s.style.display="block"):r.late_access_code?r.late_access_code.trim()===a?(_.style.display="none",window.appRouter.navigate("/pre-exam",b)):(s.textContent="Kode salah. Hubungi pengawas.",s.style.display="block"):(s.textContent="Kode belum dibuat pengawas. Hubungi pengawas.",s.style.display="block")}catch{s.textContent="Gagal verifikasi. Periksa koneksi.",s.style.display="block"}p.disabled=!1,p.textContent="Verifikasi"});const j=async()=>{try{const a=new Date,o=new Date(a.getFullYear(),a.getMonth(),a.getDate(),0,0,0),g=new Date(a.getFullYear(),a.getMonth(),a.getDate(),23,59,59),f=X(Z(N,"exams"),B("start_time",">=",R.fromDate(o)),B("start_time","<=",R.fromDate(g))),r=await tt(f),i=(e.jurusan||"").toLowerCase().trim(),x=parseInt(e.semester||"0"),v=(e.className||"").trim().toUpperCase(),W=i.includes("magister")||i.includes("pasca")||i==="magister manajemen";let A=r.docs.map(t=>({id:t.id,...t.data()})).filter(t=>{if((t.status||"")!=="active")return!1;const m=(t.jurusan||t.prodi||"").toLowerCase().trim();if(m&&i&&m!==i)return!1;if(!W&&x>0){const c=parseInt(t.semester||"0");if(c&&c!==x)return!1}if(v){const c=Array.isArray(t.kelas)?t.kelas.map(u=>u.trim().toUpperCase()):[String(t.kelas||"").trim().toUpperCase()];if(c.length>0&&!c.includes(v))return!1}return!0});if(A.length===0){d.innerHTML=`<div style="text-align:center; padding:40px 16px; color:#888;">
                    <div style="font-size:48px; margin-bottom:12px;">&#128197;</div>
                    <p>Tidak ada ujian untuk hari ini.</p>
                </div>`;return}d.innerHTML="",A.forEach(t=>{var H;const l=(H=t.start_time)!=null&&H.toDate?t.start_time.toDate():new Date,m=new Date(l.getTime()+(t.duration_minutes||0)*6e4),c=new Date(l.getTime()+nt*6e4),u=new Date,E=t.status==="active"&&u>=l&&u<m,D=E&&u>c,I=t.status==="completed"||t.status==="ended"||u>=m,L=t.tingkat||st(t.semester),F=t.jurusan||t.prodi||"-",C=t.sifat_ujian||"Tutup Buku",M=t.lecturer_name||"-",G=t.sks||"-",z=Array.isArray(t.kelas)?t.kelas.join(", "):t.kelas||"-";let k="#1A237E",h="Mulai Ujian",T=!1;I?(k="#9e9e9e",h="Sudah Selesai",T=!0):E?D&&(k="#e65100",h="Masuk (Terlambat)"):(k="#9e9e9e",h="Belum Dimulai",T=!0);let w="";t.status==="active"?w='<span style="background:#e8f5e9;color:#2e7d32;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:bold;">BERLANGSUNG</span>':t.status==="scheduled"?w='<span style="background:#e3f2fd;color:#1565c0;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:bold;">TERJADWAL</span>':I&&(w='<span style="background:#f5f5f5;color:#616161;padding:3px 10px;border-radius:12px;font-size:11px;font-weight:bold;">SELESAI</span>');const y=document.createElement("div");y.className="card",y.style.marginBottom="16px",y.innerHTML=`
                    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:10px;">
                        <div style="flex:1;">
                            <h3 style="margin:0 0 4px; font-size:16px;">${t.course_name||t.title}</h3>
                            <p style="margin:0; font-size:12px; color:#666;">${t.course_code||""}</p>
                        </div>
                        ${w}
                    </div>
                    <div style="background:#f8f9ff; border-radius:8px; padding:12px; margin-bottom:12px; font-size:13px;">
                        <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px;">
                            <div><span style="color:#888;">Prog. Studi/Kelas</span><br><strong>${F} / ${z}</strong></div>
                            <div><span style="color:#888;">Tingkat/Semester</span><br><strong>${L}</strong></div>
                            <div><span style="color:#888;">Hari/Tanggal</span><br><strong>${it(l)}</strong></div>
                            <div><span style="color:#888;">Waktu/SKS</span><br><strong>${ot(l,t.duration_minutes)} / ${G} SKS</strong></div>
                            <div><span style="color:#888;">Sifat Ujian</span><br><strong>${C}</strong></div>
                            <div><span style="color:#888;">Dosen</span><br><strong>${M}</strong></div>
                        </div>
                    </div>
                    <button class="btn start-exam-btn"
                        data-exam-id="${t.id}"
                        data-is-late="${D}"
                        style="background:${k}; color:white; border:none;"
                        ${T?"disabled":""}>
                        ${h}
                    </button>
                `,y.querySelector(".start-exam-btn").addEventListener("click",()=>{const U={examId:t.id,name:t.course_name||t.title,duration:t.duration_minutes,courseId:t.course_id||"",courseName:t.course_name||t.title,totalQuestions:t.totalQuestions||0,sks:String(t.sks||"-"),semester:String(t.semester||"-"),prodi:t.jurusan||t.prodi||"-",tingkat:L,startTime:l.toISOString(),sifatUjian:C,dosenName:M,kelas:z};D?(b=U,$.value="",s.style.display="none",_.style.display="flex"):window.appRouter.navigate("/pre-exam",U)}),d.appendChild(y)})}catch(a){console.error(a),d.innerHTML=`<div style="color:red; padding:16px;">Gagal memuat ujian: ${a.message}</div>`}};await j(),e.nim;const V=J(K,"notifications/exam_started");return S=Q(V,a=>{const o=a.val();if(!o)return;const g=o.started_at||0;if(Date.now()-g>2*60*1e3)return;const f=(o.jurusan||"").toLowerCase().trim(),r=(e.jurusan||"").toLowerCase().trim();if(f&&r&&f!==r)return;const i=document.createElement("div");i.style.cssText="position:fixed;top:16px;left:16px;right:16px;background:#2e7d32;color:white;padding:14px 16px;border-radius:12px;z-index:200;font-size:14px;font-weight:bold;box-shadow:0 4px 12px rgba(0,0,0,0.3);",i.innerHTML=`&#128226; ${o.title||"Sesi Ujian Dimulai!"}<br><span style="font-weight:normal;font-size:12px;">${o.body||"Segera masuk ke ujian Anda."}</span>`,document.body.appendChild(i),setTimeout(()=>{i.remove(),j()},6e3)}),n}function ct(){if(S){const e=J(K,"notifications/exam_started");et(e,"child_added",S),S=null}}export{ct as onUnmount,lt as render};
