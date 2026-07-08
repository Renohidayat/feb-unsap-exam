const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-DJgIr_tR.js","assets/index-CmcOufqr.css"])))=>i.map(i=>d[i]);
import{_ as p}from"./index-DJgIr_tR.js";async function K(e){var w;const c=(e==null?void 0:e.examId)||"",f=(e==null?void 0:e.courseName)||(e==null?void 0:e.name)||"-",v=(e==null?void 0:e.prodi)||"-",$=(e==null?void 0:e.kelas)||(e==null?void 0:e.semester)||"-",S=(e==null?void 0:e.tingkat)||"-",y=(e==null?void 0:e.startTime)||null,_=parseInt((e==null?void 0:e.duration)||"0"),D=(e==null?void 0:e.sks)||"-",E=(e==null?void 0:e.sifatUjian)||"Tutup Buku",A=(e==null?void 0:e.dosenName)||"-";function j(t){if(!t)return"-";try{const n=new Date(t),i=["Minggu","Senin","Selasa","Rabu","Kamis","Jumat","Sabtu"],l=["Januari","Februari","Maret","April","Mei","Juni","Juli","Agustus","September","Oktober","November","Desember"];return`${i[n.getDay()]}, ${n.getDate()} ${l[n.getMonth()]} ${n.getFullYear()}`}catch{return"-"}}function I(t,n){if(!t)return"-";try{const i=new Date(t),l=new Date(i.getTime()+n*6e4),u=g=>`${g.getHours().toString().padStart(2,"0")}.${g.getMinutes().toString().padStart(2,"0")}`;return`${u(i)} - ${u(l)} WIB`}catch{return"-"}}const o=document.createElement("div");o.className="screen",o.style.paddingBottom="70px",o.innerHTML=`
        <header style="background:#1A237E; color:white; padding:16px; margin:-16px -16px 16px;">
            <h2 style="margin:0; font-size:18px;">Persiapan Ujian</h2>
            <p style="margin:4px 0 0; font-size:13px; opacity:0.8;">${f}</p>
        </header>

        <!-- Kartu Informasi Ujian -->
        <div style="background:white; border-radius:12px; border:1px solid #e0e0e0; margin-bottom:16px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.06);">
            <div style="background:#1A237E; color:white; padding:10px 16px; font-size:12px; font-weight:bold; letter-spacing:0.5px;">INFORMASI UJIAN</div>
            <div style="padding:0;">
                ${a("Mata Kuliah",f)}
                ${d()}
                ${a("Program Studi / Kelas",`${v} / ${$}`)}
                ${d()}
                ${a("Tingkat / Semester",S)}
                ${d()}
                ${a("Hari / Tanggal",j(y))}
                ${d()}
                ${a("Waktu / SKS",`${I(y,_)} / ${D} SKS`)}
                ${d()}
                ${a("Sifat Ujian",E)}
                ${d()}
                ${a("Dosen",A)}
            </div>
        </div>

        <!-- Peraturan -->
        <div style="background:#fff3e0; border:1px solid #ffcc80; border-radius:12px; padding:16px; margin-bottom:16px;">
            <p style="margin:0 0 8px; font-size:13px; font-weight:bold; color:#e65100;">PERHATIAN:</p>
            <ol style="margin:0; padding-left:18px; font-size:13px; color:#bf360c; line-height:1.7;">
                <li>Setelah masuk ujian, browser <strong>tidak bisa ditutup</strong> sampai ujian selesai.</li>
                <li>Setiap perpindahan tab atau minimize akan dicatat sebagai pelanggaran.</li>
                <li>Pelanggaran berulang dapat mengakibatkan ujian dihentikan oleh pengawas.</li>
            </ol>
        </div>

        <!-- Persetujuan -->
        <div style="background:white; border-radius:12px; border:1px solid #e0e0e0; padding:16px; margin-bottom:16px;">
            <label style="display:flex; align-items:flex-start; gap:12px; cursor:pointer;">
                <input type="checkbox" id="agree-cb" style="margin-top:3px; width:18px; height:18px; flex-shrink:0;">
                <span style="font-size:14px;">Saya mengerti dan menyetujui semua aturan di atas dan siap memulai ujian.</span>
            </label>
        </div>

        <button id="start-btn" class="btn btn-primary" disabled style="margin-bottom:12px;">Masuk Ujian</button>
        <button id="cancel-btn" class="btn btn-secondary">Kembali</button>
    `;function a(t,n){return`<div style="display:flex; padding:12px 16px; font-size:13px; align-items:flex-start;">
            <span style="width:140px; flex-shrink:0; color:#888;">${t}</span>
            <span style="color:#555; margin:0 6px;">:</span>
            <span style="font-weight:600; color:#212121; flex:1;">${n}</span>
        </div>`}function d(){return'<div style="height:1px; background:#f0f0f0; margin:0 16px;"></div>'}const b=o.querySelector("#agree-cb"),r=o.querySelector("#start-btn"),k=o.querySelector("#cancel-btn"),{AuthService:T}=await p(async()=>{const{AuthService:t}=await import("./index-DJgIr_tR.js").then(n=>n.t);return{AuthService:t}},__vite__mapDeps([0,1])),{db:h}=await p(async()=>{const{db:t}=await import("./index-DJgIr_tR.js").then(n=>n.p);return{db:t}},__vite__mapDeps([0,1])),{doc:P,getDoc:z,collection:M,query:R,where:m,getDocs:L,limit:N}=await p(async()=>{const{doc:t,getDoc:n,collection:i,query:l,where:u,getDocs:g,limit:U}=await import("./index-DJgIr_tR.js").then(B=>B.m);return{doc:t,getDoc:n,collection:i,query:l,where:u,getDocs:g,limit:U}},__vite__mapDeps([0,1])),x=((w=T.getProfile())==null?void 0:w.nim)||"";let s=!1;if(x&&c){try{const t=await z(P(h,"exam_sessions",`${c}_${x}`));if(t.exists()){const n=t.data().status||"";(n==="submitted"||n==="completed"||n==="kicked"||n==="locked")&&(s=!0)}}catch(t){console.warn("[PreExam] Cek doc error:",t)}if(!s)try{const t=R(M(h,"exam_sessions"),m("examId","==",c),m("nim","==",x),N(1)),n=await L(t);if(!n.empty){const i=n.docs[0].data().status||"";(i==="submitted"||i==="completed"||i==="kicked")&&(s=!0)}}catch(t){console.warn("[PreExam] Query error:",t)}!s&&localStorage.getItem(`exam_submitted_${c}`)==="true"&&(s=!0)}if(s){r.disabled=!0,r.textContent="Ujian Sudah Dikumpulkan",r.style.background="#9e9e9e",b.parentElement.style.display="none";const t=document.createElement("div");return t.style.cssText="background:#ffebee; border:1px solid #ef9a9a; border-radius:12px; padding:16px; margin-bottom:12px; text-align:center;",t.innerHTML=`
            <div style="font-size:32px; margin-bottom:8px;">&#x1F512;</div>
            <p style="font-weight:bold; color:#c62828; margin-bottom:6px;">Akses Ditolak</p>
            <p style="font-size:13px; color:#b71c1c;">
                Anda sudah mengumpulkan jawaban ujian ini.<br>
                Tidak diizinkan masuk kembali ke ujian yang sama.
            </p>
            <p style="font-size:11px; color:#e57373; margin-top:8px;">
                Jika ada masalah, hubungi pengawas ujian.
            </p>
        `,r.parentElement.insertBefore(t,r),k.addEventListener("click",()=>window.appRouter.navigate("/exam-dashboard")),o}return b.addEventListener("change",()=>{r.disabled=!b.checked}),r.addEventListener("click",()=>{window.appRouter.navigate("/exam",{examId:c,...e})}),k.addEventListener("click",()=>{window.appRouter.goBack()}),o}function q(){}export{q as onUnmount,K as render};
