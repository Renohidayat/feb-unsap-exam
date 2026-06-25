const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-C9uGEmnd.js","assets/index-tzQ8d6J2.css"])))=>i.map(i=>d[i]);
import{A as ce,e as ve,f as we,d as b,_ as V,a as f,r as ke,h as _e,T as Ee}from"./index-C9uGEmnd.js";import{L as de}from"./indexeddb-BRZMScoD.js";let C=null,I=null,z=null,E=null,R=null;function W(o){return sessionStorage.getItem(`submitted_${o}`)==="true"||localStorage.getItem(`exam_submitted_${o}`)==="true"}function ue(o){sessionStorage.setItem(`submitted_${o}`,"true"),localStorage.setItem(`exam_submitted_${o}`,"true")}async function Te(o){const c=(o==null?void 0:o.examId)||"",i=ce.getProfile(),m=(i==null?void 0:i.nim)||ce.getCurrentUser()||"Unknown",B=(o==null?void 0:o.courseName)||(o==null?void 0:o.name)||"Ujian",J=parseInt((o==null?void 0:o.duration)||"90");let u=[],A=B,X=(o==null?void 0:o.kelas)||"";try{const t=await ve(we(b,"exams",c));if(t.exists()){const e=t.data();u=e.questions||[],A=e.course_name||e.title||B,Array.isArray(e.kelas)?X=e.kelas.join(", "):e.kelas&&(X=e.kelas)}}catch(t){console.error("Gagal ambil soal:",t)}const l=`${c}_${m}`;let U=null;const{setDoc:Y,doc:x,updateDoc:L,serverTimestamp:y,getDoc:Z}=await V(async()=>{const{setDoc:t,doc:e,updateDoc:n,serverTimestamp:a,getDoc:r}=await import("./index-C9uGEmnd.js").then(w=>w.j);return{setDoc:t,doc:e,updateDoc:n,serverTimestamp:a,getDoc:r}},__vite__mapDeps([0,1])),{ref:v,set:me,serverTimestamp:S,update:k}=await V(async()=>{const{ref:t,set:e,serverTimestamp:n,update:a}=await import("./index-C9uGEmnd.js").then(r=>r.k);return{ref:t,set:e,serverTimestamp:n,update:a}},__vite__mapDeps([0,1])),H=sessionStorage.getItem(`back_to_exam_${c}`)==="true";H&&sessionStorage.removeItem(`back_to_exam_${c}`);let T=!1,N="";try{const t=await Z(x(b,"exam_sessions",l));if(t.exists()){const e=t.data().status||"";e==="submitted"||e==="completed"||e==="kicked"?(T=!0,N="submitted"):e==="locked"&&!H&&(T=!0,N="locked")}}catch(t){console.warn("[Exam] Cek server status error:",t)}!T&&!H&&W(c)&&(T=!0,N="local");const ee=(t="Ujian Anda sudah dikumpulkan secara otomatis.")=>{const e=document.createElement("div");return e.style.cssText="position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;",e.innerHTML=`
            <div style="font-size:64px;margin-bottom:16px;">&#x1F512;</div>
            <h2 style="margin-bottom:12px;font-size:22px;">Akses Ditolak</h2>
            <p style="font-size:14px;opacity:0.9;max-width:320px;margin-bottom:24px;line-height:1.6;">
                ${t}<br><br>
                <strong>Tidak diizinkan masuk kembali ke ujian ini.</strong>
            </p>
            <button onclick="window.appRouter.navigate('/exam-dashboard')" 
                style="background:white;color:#b71c1c;border:none;padding:14px 32px;border-radius:8px;font-size:16px;font-weight:bold;cursor:pointer;">
                Kembali ke Dashboard
            </button>
        `,document.body.appendChild(e),e};if(T){const e=ee(N==="locked"?"Anda keluar dari ujian sebelum selesai. Jawaban yang sudah diisi telah dikumpulkan otomatis.":"Anda sudah mengumpulkan jawaban ujian ini.");return L(x(b,"exam_sessions",l),{reEntryAttempts:(y(),1),lastReEntryAt:y()}).catch(()=>{}),e}try{const t=await Z(x(b,"exam_sessions",l));if(t.exists()){const e=t.data(),n=e.status||"";if(n==="submitted"||n==="completed"||n==="kicked"){const a=document.createElement("div");return a.style.cssText="position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;",a.innerHTML=`
                    <div style="font-size:64px;margin-bottom:16px;">&#x1F512;</div>
                    <h2 style="margin-bottom:12px;font-size:22px;">Akses Ditolak</h2>
                    <p style="font-size:14px;opacity:0.9;max-width:320px;margin-bottom:24px;line-height:1.6;">
                        Anda sudah mengumpulkan jawaban ujian ini.<br>
                        <strong>Tidak diizinkan masuk kembali.</strong><br><br>
                        Aktivitas ini dicatat sebagai pelanggaran integritas.
                    </p>
                    <button onclick="window.appRouter.navigate('/exam-dashboard')" 
                        style="background:white;color:#b71c1c;border:none;padding:14px 32px;border-radius:8px;font-size:16px;font-weight:bold;cursor:pointer;">
                        Kembali ke Dashboard
                    </button>
                `,document.body.appendChild(a),L(x(b,"exam_sessions",l),{reEntryAttempts:(e.reEntryAttempts||0)+1,lastReEntryAt:y()}).catch(()=>{}),a}}}catch(t){console.warn("[Exam] Cek existing session error:",t)}try{await Y(x(b,"exam_sessions",l),{examId:c,userId:m,nim:m,studentName:(i==null?void 0:i.displayName)||m,className:(i==null?void 0:i.className)||"",jurusan:(i==null?void 0:i.jurusan)||"",courseName:A,platform:"ios_seb",status:"locked",startTime:y(),progress:0,totalQuestions:u.length,violationCount:0,reEntryAttempts:0}),await k(v(f,`live_sessions/${l}`),{userId:m,examId:c,courseName:A,platform:"ios_seb",status:"active",last_seen:S()}),await k(v(f,`violation_stream/${l}/${m}`),{level:0,last_violation:"",timestamp:S()}),U=setInterval(async()=>{try{const t=Date.now();await me(v(f,`live_sessions/${l}/last_seen`),t);const e=Object.values(p).filter(n=>n!==""&&n!==null&&n!==void 0).length;await k(v(f,`live_sessions/${l}`),{last_seen:t,progress:e,status:"active"}).catch(()=>{})}catch(t){console.warn("Heartbeat error:",t)}},1e4),console.log("[Exam] Session registered to live monitoring:",l)}catch(t){console.error("Gagal daftarkan session ke monitoring:",t)}if(u.length===0){const t=document.createElement("div");return t.className="screen center-content",t.innerHTML=`<div class="card" style="text-align:center; padding:32px;">
            <div style="font-size:48px; margin-bottom:12px;">&#128683;</div>
            <h3>Soal tidak tersedia</h3>
            <p style="color:#666;">Ujian belum memiliki soal atau gagal dimuat.</p>
            <button class="btn btn-secondary" onclick="window.appRouter.goBack()">Kembali</button>
        </div>`,t}let h=0,p={},g=0;try{for(let t=0;t<u.length;t++){const e=await de.getAnswer(c,`q_${t}`);e!=null&&(p[t]=e)}}catch(t){console.warn("IndexedDB load error:",t)}const $=document.createElement("div");$.className="screen",$.style.padding="0";const O=document.createElement("div");O.className="watermark-overlay";for(let t=0;t<6;t++)O.innerHTML+=`<div class="watermark-text">${m} - ${new Date().toLocaleDateString("id-ID")}</div>`;$.appendChild(O);const d=document.createElement("div");d.style.cssText="display:flex; flex-direction:column; height:100vh; position:relative; z-index:1;",d.innerHTML=`
        <header style="background:#1A237E; color:white; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 4px rgba(0,0,0,0.15); flex-shrink:0;">
            <div>
                <h3 style="margin:0; font-size:15px;">${B}</h3>
                <span id="q-counter" style="font-size:12px; opacity:0.85;">Soal 1 dari ${u.length}</span>
            </div>
            <div style="text-align:right;">
                <div id="timer" style="font-size:22px; font-weight:bold; font-family:monospace;">--:--</div>
                <span style="font-size:11px; opacity:0.8;">Sisa Waktu</span>
            </div>
        </header>

        <!-- Navigator soal -->
        <div id="q-nav" style="background:#E8EAF6; padding:8px 12px; display:flex; gap:6px; flex-wrap:wrap; flex-shrink:0; overflow-x:auto;"></div>

        <main style="flex:1; overflow-y:auto; padding:16px;">
            <!-- Nomor soal -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <span id="q-nomor" style="font-size:13px; font-weight:bold; color:#1A237E;">Soal 1</span>
                <span id="q-bobot" style="font-size:12px; color:#888;"></span>
            </div>

            <!-- Teks soal -->
            <div class="card" style="margin-bottom:12px; padding:16px;">
                <p id="q-text" style="font-size:15px; line-height:1.7; user-select:none; -webkit-user-select:none; margin:0;"></p>
                <!-- Gambar soal (Cloudinary) -->
                <div id="q-image-container" style="margin-top:12px; display:none;">
                    <img id="q-image" src="" alt="Gambar soal"
                        style="max-width:100%; border-radius:8px; border:1px solid #e0e0e0; object-fit:contain; max-height:300px;"
                        onerror="this.style.display='none'">
                </div>
            </div>

            <!-- Area jawaban (pilgan atau essay) -->
            <div id="answer-container"></div>

            <div id="save-status" style="font-size:12px; color:#4caf50; text-align:right; min-height:16px; margin-top:4px;"></div>
        </main>

        <footer style="background:white; border-top:1px solid #e0e0e0; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-shrink:0;">
            <button id="prev-btn" class="btn btn-secondary" style="width:auto; padding:10px 20px;" disabled>&#8592; Sebelumnya</button>
            <button id="submit-btn" class="btn" style="width:auto; padding:10px 20px; background:#e53935; color:white; border:none; display:none;">Kumpulkan</button>
            <button id="next-btn" class="btn btn-primary" style="width:auto; padding:10px 20px;">Selanjutnya &#8594;</button>
        </footer>
    `,$.appendChild(d);const pe=d.querySelector("#q-counter"),be=d.querySelector("#q-nomor"),ge=d.querySelector("#q-bobot"),xe=d.querySelector("#q-text"),te=d.querySelector("#q-image-container"),ne=d.querySelector("#q-image"),P=d.querySelector("#answer-container"),D=d.querySelector("#save-status"),ae=d.querySelector("#prev-btn"),F=d.querySelector("#next-btn"),G=d.querySelector("#submit-btn"),se=d.querySelector("#q-nav"),K=d.querySelector("#timer"),Q=()=>{se.innerHTML="",u.forEach((t,e)=>{const n=document.createElement("button");n.textContent=e+1;const a=p[e]!==void 0&&p[e]!==""&&(typeof p[e]!="object"||p[e]!==null);n.style.cssText=`width:32px; height:32px; border-radius:6px; border:1.5px solid #1A237E;
                background:${e===h?"#1A237E":a?"#C5CAE9":"white"};
                color:${e===h?"white":"#1A237E"}; font-size:13px; font-weight:bold;
                cursor:pointer; flex-shrink:0;`,n.addEventListener("click",()=>M(e)),se.appendChild(n)})},oe=(t,e)=>{P.innerHTML="";const n=t.tipe||"essay",a=p[e];if(n==="pilgan"){const r=t.pilihan||{};["a","b","c","d"].forEach(s=>{if(!r[s])return;const _=document.createElement("label");_.style.cssText=`display:flex; align-items:flex-start; gap:12px; padding:12px 16px;
                    border:2px solid ${a===s?"#1A237E":"#e0e0e0"};
                    border-radius:10px; margin-bottom:8px; cursor:pointer;
                    background:${a===s?"#E8EAF6":"white"}; transition:all 0.15s;`,_.innerHTML=`
                    <input type="radio" name="pilgan_${e}" value="${s}"
                        ${a===s?"checked":""}
                        style="margin-top:3px; flex-shrink:0; width:16px; height:16px;">
                    <span><strong style="color:#1A237E; text-transform:uppercase;">${s}.</strong>
                    ${r[s]}</span>`,_.addEventListener("change",()=>{p[e]=s,oe(t,e),Q(),q()}),P.appendChild(_)})}else{const r=document.createElement("textarea");r.className="form-input",r.style.cssText="height:220px; resize:none; font-family:inherit; font-size:14px; line-height:1.6;",r.placeholder=n==="perhitungan"?"Tuliskan langkah-langkah perhitungan di sini...":"Ketik jawaban Anda di sini...",r.value=a||"",r.addEventListener("input",()=>{p[e]=r.value,D.textContent="Mengetik...",Q()}),P.appendChild(r)}},M=async t=>{await q(),h=t;const e=u[t];pe.textContent=`Soal ${t+1} dari ${u.length}`,be.textContent=`Soal ${e.nomor||t+1}`,ge.textContent=e.bobot?`Bobot: ${e.bobot}`:"",xe.textContent=e.teks_soal||"",e.gambar_url?(ne.src=e.gambar_url,te.style.display="block"):(te.style.display="none",ne.src=""),oe(e,t),Q(),ae.disabled=t===0,t===u.length-1?(F.style.display="none",G.style.display="inline-flex"):(F.style.display="inline-flex",G.style.display="none"),D.textContent=""},q=async()=>{if(!u[h])return;const e=p[h];if(e!==void 0)try{await de.saveAnswer(c,`q_${h}`,e),D.textContent="&#128190; Tersimpan otomatis",setTimeout(()=>{D&&(D.textContent="")},2e3)}catch(n){console.warn("Simpan gagal:",n)}},ye=Date.now()+J*60*1e3,ie=()=>{const t=Math.max(0,ye-Date.now()),e=Math.floor(t/36e5),n=Math.floor(t%36e5/6e4),a=Math.floor(t%6e4/1e3);K.textContent=`${e.toString().padStart(2,"0")}:${n.toString().padStart(2,"0")}:${a.toString().padStart(2,"0")}`,K.style.color=t<3e5?"#ffcdd2":"white",t===0&&(clearInterval(E),K.textContent="00:00:00",re())};E=setInterval(ie,1e3),ie();const re=async()=>{if(W(c))return;ue(c),await q(),clearInterval(U);const t={};for(let n=0;n<u.length;n++)t[`q_${n}`]=p[n]||"";const e=Object.values(t).filter(n=>n!=="").length;try{await L(x(b,"exam_sessions",l),{status:"submitted",endTime:y(),submittedAt:y(),answeredCount:e,violationCount:g,answers:t}),await k(v(f,`live_sessions/${l}`),{status:"completed",last_seen:S()})}catch(n){console.warn("Update session error:",n)}window.appRouter.navigate("/submit",{examId:c,sessionId:l,courseName:A,totalQuestions:u.length,answeredCount:e,violations:g,answers:t,duration:J})},le=async(t="seb_exit")=>{if(W(c))return;ue(c),await q();const e={};for(let a=0;a<u.length;a++)e[`q_${a}`]=p[a]||"";const n=Object.values(e).filter(a=>a!=="").length;try{await Y(x(b,"exam_sessions",l),{examId:c,userId:m,nim:m,studentName:(i==null?void 0:i.displayName)||m,className:(i==null?void 0:i.className)||"",jurusan:(i==null?void 0:i.jurusan)||"",courseName:A,platform:"ios_seb",status:"submitted",answers:e,answeredCount:n,totalQuestions:u.length,violationCount:g,autoSubmitted:!0,autoSubmitReason:t,endTime:y(),submittedAt:y()},{merge:!0}),clearInterval(U),await k(v(f,`live_sessions/${l}`),{status:"completed",last_seen:S()}).catch(()=>{}),console.log(`[Exam] Auto-submit berhasil: ${t}`)}catch(a){console.error("[Exam] Auto-submit gagal:",a)}};R=()=>le("unmount_exit"),ae.addEventListener("click",()=>M(h-1)),F.addEventListener("click",()=>M(h+1)),G.addEventListener("click",re),I=t=>{t.preventDefault(),alert("⚠️ Copy-Paste dinonaktifkan saat ujian!"),g++,j("paste_attempt")},document.addEventListener("paste",I),C=()=>{document.hidden?(g++,j("seb_exit_autosubmit","Auto-submit: mahasiswa keluar SEB saat ujian berlangsung"),le("seb_exit")):ee("Anda keluar dari ujian. Jawaban telah dikumpulkan otomatis.")},document.addEventListener("visibilitychange",C),z=setInterval(q,1e4);const he=ke(f,`proctor_commands/${c}/${m}`);_e(he,t=>{var a,r,w;const e=t.val();if(!e||!e.command)return;const n=e.timestamp||0;if(!(Date.now()-n>3e4))switch(console.log("[Proctor] Command received:",e.command),e.command){case"WARN":{const s=document.createElement("div");s.style.cssText=`
                    position:fixed; top:0; left:0; right:0; z-index:9999;
                    background:#e53935; color:white; padding:16px;
                    text-align:center; font-size:15px; font-weight:bold;
                    box-shadow:0 4px 12px rgba(0,0,0,0.3);
                `,s.innerHTML=`
                    ⚠️ PERINGATAN DARI PENGAWAS: ${e.message||"Harap perhatikan aturan ujian!"}
                    <button onclick="this.parentElement.remove()" style="margin-left:16px; background:rgba(255,255,255,0.3); border:none; color:white; padding:4px 12px; border-radius:4px; cursor:pointer;">OK</button>
                `,document.body.appendChild(s),g++,j("proctor_warn",e.message);break}case"BLUR":{const s=document.createElement("div");s.id="proctor-blur",s.style.cssText=`
                    position:fixed; inset:0; z-index:9998;
                    background:rgba(0,0,0,0.85);
                    display:flex; align-items:center; justify-content:center;
                    color:white; font-size:18px; text-align:center;
                `,s.innerHTML=`
                    <div>
                        <div style="font-size:48px; margin-bottom:16px;">⛔</div>
                        <p style="font-weight:bold;">Akses Diblokir Sementara</p>
                        <p style="font-size:14px; opacity:0.8;">Pengawas sedang meninjau aktivitas Anda.<br>Tunggu hingga pengawas mengaktifkan kembali.</p>
                    </div>
                `,(a=document.getElementById("proctor-blur"))==null||a.remove(),document.body.appendChild(s),g++,j("proctor_blur",e.message);break}case"UNBLUR":{(r=document.getElementById("proctor-blur"))==null||r.remove();break}case"KILL":{clearInterval(E),clearInterval(z),(w=document.getElementById("proctor-blur"))==null||w.remove();const s=document.createElement("div");s.style.cssText=`
                    position:fixed; inset:0; z-index:9999;
                    background:#b71c1c; color:white;
                    display:flex; align-items:center; justify-content:center;
                    flex-direction:column; text-align:center; padding:32px;
                `,s.innerHTML=`
                    <div style="font-size:64px; margin-bottom:16px;">❌</div>
                    <h2>Ujian Dihentikan</h2>
                    <p style="font-size:14px; opacity:0.9; margin-bottom:24px;">
                        ${e.message||"Ujian Anda telah dihentikan oleh pengawas karena pelanggaran."}
                    </p>
                    <p style="font-size:12px; opacity:0.7;">Hubungi pengawas untuk informasi lebih lanjut.</p>
                `,document.body.appendChild(s),j("proctor_kill",e.message);break}}});const j=async(t,e="")=>{try{const{collection:n,addDoc:a}=await V(async()=>{const{collection:s,addDoc:_}=await import("./index-C9uGEmnd.js").then(fe=>fe.j);return{collection:s,addDoc:_}},__vite__mapDeps([0,1]));await a(n(b,"violations"),{examId:c,sessionId:l,nim:m,type:t,message:e||"",timestamp:Ee.now(),platform:"ios_seb"});const r=Math.min(g,3);await k(v(f,`violation_stream/${l}/${m}`),{level:r,last_violation:t,timestamp:S()});const w=Object.values(p).filter(s=>s!==""&&s!==null&&s!==void 0).length;await L(x(b,"exam_sessions",l),{violationCount:g,progress:w}).catch(()=>{})}catch(n){console.warn("Log violation error:",n)}};return await M(0),$}function $e(){var o;typeof R=="function"&&R(),I&&document.removeEventListener("paste",I),C&&document.removeEventListener("visibilitychange",C),z&&clearInterval(z),E&&clearInterval(E),(o=document.getElementById("proctor-blur"))==null||o.remove(),I=null,C=null,z=null,E=null,R=null}export{$e as onUnmount,Te as render};
