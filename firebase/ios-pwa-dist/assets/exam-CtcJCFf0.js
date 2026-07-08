const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-BiS-k750.js","assets/index-t_bIZo-J.css"])))=>i.map(i=>d[i]);
import{A as Ct,g as Kt,f as Xt,d as x,_ as nt,b as k,r as Yt,h as Gt,T as Qt}from"./index-BiS-k750.js";import{L as Dt}from"./indexeddb-BRZMScoD.js";let I=null,M=null,B=null,D=null,U=null;function at(i){return sessionStorage.getItem(`submitted_${i}`)==="true"||localStorage.getItem(`exam_submitted_${i}`)==="true"}function qt(i){sessionStorage.setItem(`submitted_${i}`,"true"),localStorage.setItem(`exam_submitted_${i}`,"true")}async function Zt(i){const u=(i==null?void 0:i.examId)||"",r=Ct.getProfile(),m=(r==null?void 0:r.nim)||Ct.getCurrentUser()||"Unknown",ot=(i==null?void 0:i.courseName)||(i==null?void 0:i.name)||"Ujian",st=parseInt((i==null?void 0:i.duration)||"90"),it=(i==null?void 0:i.examCode)||(i==null?void 0:i.courseCode)||"";let p=[],$=ot,rt=(i==null?void 0:i.kelas)||"";try{const t=await Kt(Xt(x,"exams",u));if(t.exists()){const e=t.data();p=e.questions||[],$=e.course_name||e.title||ot,Array.isArray(e.kelas)?rt=e.kelas.join(", "):e.kelas&&(rt=e.kelas)}}catch(t){console.error("Gagal ambil soal:",t)}const l=`${u}_${m}`;let O=null;const{setDoc:P,doc:y,updateDoc:C,serverTimestamp:v,getDoc:lt}=await nt(async()=>{const{setDoc:t,doc:e,updateDoc:n,serverTimestamp:a,getDoc:s}=await import("./index-BiS-k750.js").then(d=>d.n);return{setDoc:t,doc:e,updateDoc:n,serverTimestamp:a,getDoc:s}},__vite__mapDeps([0,1])),{ref:E,set:zt,serverTimestamp:q,update:T}=await nt(async()=>{const{ref:t,set:e,serverTimestamp:n,update:a}=await import("./index-BiS-k750.js").then(s=>s.p);return{ref:t,set:e,serverTimestamp:n,update:a}},__vite__mapDeps([0,1])),F=sessionStorage.getItem(`back_to_exam_${u}`)==="true";F&&sessionStorage.removeItem(`back_to_exam_${u}`);let z=!1,R="";try{const t=await lt(y(x,"exam_sessions",l));if(t.exists()){const e=t.data().status||"";e==="submitted"||e==="completed"||e==="kicked"?(z=!0,R="submitted"):e==="active"&&!F&&(z=!0,R="active")}}catch(t){console.warn("[Exam] Cek server status error:",t)}!z&&!F&&at(u)&&(z=!0,R="local");const ct=(t="Ujian Anda sudah dikumpulkan secara otomatis.")=>{const e=document.createElement("div");return e.style.cssText="position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;",e.innerHTML=`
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
        `,document.body.appendChild(e),e};if(z){const e=ct(R==="active"?"Anda keluar dari ujian sebelum selesai. Jawaban yang sudah diisi telah dikumpulkan otomatis.":"Anda sudah mengumpulkan jawaban ujian ini.");return C(y(x,"exam_sessions",l),{reEntryAttempts:(v(),1),lastReEntryAt:v()}).catch(()=>{}),e}try{const t=await lt(y(x,"exam_sessions",l));if(t.exists()){const e=t.data(),n=e.status||"";if(n==="submitted"||n==="completed"||n==="kicked"){const a=document.createElement("div");return a.style.cssText="position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;",a.innerHTML=`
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
                `,document.body.appendChild(a),C(y(x,"exam_sessions",l),{reEntryAttempts:(e.reEntryAttempts||0)+1,lastReEntryAt:v()}).catch(()=>{}),a}}}catch(t){console.warn("[Exam] Cek existing session error:",t)}try{await P(y(x,"exam_sessions",l),{examId:u,userId:m,nim:m,studentName:(r==null?void 0:r.displayName)||m,className:(r==null?void 0:r.className)||"",jurusan:(r==null?void 0:r.jurusan)||"",courseName:$,platform:"ios_seb",status:"active",startTime:v(),progress:0,totalQuestions:p.length,violationCount:0,reEntryAttempts:0}),await T(E(k,`live_sessions/${l}`),{userId:m,examId:u,courseName:$,platform:"ios_seb",status:"active",last_seen:q()}),await T(E(k,`violation_stream/${l}/${m}`),{level:0,last_violation:"",timestamp:q()}),O=setInterval(async()=>{try{const t=Date.now();await zt(E(k,`live_sessions/${l}/last_seen`),t);const e=Object.values(b).filter(n=>typeof n=="string"?n.trim()!=="":n!=null).length;await T(E(k,`live_sessions/${l}`),{last_seen:t,progress:e,totalQuestions:p.length,status:"active"}).catch(()=>{}),await C(y(x,"exam_sessions",l),{progress:e,totalQuestions:p.length}).catch(()=>{})}catch(t){console.warn("Heartbeat error:",t)}},1e4),console.log("[Exam] Session registered to live monitoring:",l)}catch(t){console.error("Gagal daftarkan session ke monitoring:",t)}if(p.length===0){const t=document.createElement("div");return t.className="screen center-content",t.innerHTML=`<div class="card" style="text-align:center; padding:32px;">
            <div style="font-size:48px; margin-bottom:12px;">&#128683;</div>
            <h3>Soal tidak tersedia</h3>
            <p style="color:#666;">Ujian belum memiliki soal atau gagal dimuat.</p>
            <button class="btn btn-secondary" onclick="window.appRouter.goBack()">Kembali</button>
        </div>`,t}let _=0,b={},w=0;try{for(let t=0;t<p.length;t++){const e=await Dt.getAnswer(u,`q_${t}`);e!=null&&(b[t]=e)}}catch(t){console.warn("IndexedDB load error:",t)}const A=document.createElement("div");A.className="screen",A.style.padding="0",A.style.backgroundColor="#f8fafc",A.style.overflowY="hidden";const K=document.createElement("div");K.className="watermark-overlay";for(let t=0;t<6;t++)K.innerHTML+=`<div class="watermark-text">${(r==null?void 0:r.displayName)||"Mahasiswa"} - ${m}</div>`;A.appendChild(K);let dt="";it&&(dt=`
            <div style="padding:4px 8px; background:rgba(238, 145, 8, 0.12); border:1px solid rgba(238, 145, 8, 0.25); border-radius:8px; color:#EE9108; font-size:11px; font-weight:bold; text-transform:uppercase; flex-shrink:0;">
                ${it}
            </div>
        `);const c=document.createElement("div");c.style.cssText="display:flex; flex-direction:column; height:100vh; position:relative; z-index:1; background:#f8fafc;",c.innerHTML=`
        <header style="background:#090722; color:white; padding:16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 8px rgba(0,0,0,0.15); flex-shrink:0; position:relative; z-index:10;">
            <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:0; margin-right:12px;">
                <div id="course-badge-container">${dt}</div>
                <h3 style="margin:0; font-size:14px; color:white; font-weight:bold; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1;">${$}</h3>
            </div>
            <div style="display:flex; align-items:center; gap:14px; flex-shrink:0;">
                <!-- Calculator Button -->
                <button id="calc-toggle-btn" style="background:none; border:none; color:white; font-size:22px; cursor:pointer; display:flex; align-items:center; padding:4px; -webkit-tap-highlight-color:transparent;" title="Buka Kalkulator">🎛️</button>
                
                <!-- Timer -->
                <div style="display:flex; align-items:center; gap:4px;">
                    <span style="color:#ee9108; font-size:16px; display:flex; align-items:center;">⏱️</span>
                    <span id="timer" style="font-size:18px; font-weight:bold; color:#ee9108; font-family:monospace; line-height:1;">--:--:--</span>
                </div>
            </div>
        </header>

        <!-- Navigator soal -->
        <div id="q-nav" style="background:#E8EAF6; padding:8px 12px; display:flex; gap:6px; flex-shrink:0; overflow-x:auto; border-bottom:1px solid #d2d4e4;"></div>

        <main style="flex:1; overflow-y:auto; padding:16px; background:#f8fafc;">
            <!-- Nomor soal -->
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
                <div style="display:flex; align-items:center; gap:8px;">
                    <span id="q-nomor" style="font-size:13px; font-weight:bold; color:#090722;">Soal 1</span>
                    <span id="q-counter" style="font-size:12px; color:#64748b; font-weight:500;">(Soal 1 dari ${p.length})</span>
                </div>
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

        <footer style="background:white; border-top:1px solid #e0e0e0; padding:12px 16px; padding-bottom:calc(12px + env(safe-area-inset-bottom)); display:flex; justify-content:space-between; align-items:center; flex-shrink:0; position:relative; z-index:10;">
            <button id="prev-btn" class="btn btn-secondary" style="width:auto; padding:10px 20px; text-transform:none; border-color:#090722; color:#090722;" disabled>← Sebelumnya</button>
            <button id="submit-btn" class="btn" style="width:auto; padding:10px 20px; background:#e53935; color:white; border:none; display:none; text-transform:none;">Kumpulkan</button>
            <button id="next-btn" class="btn btn-primary" style="width:auto; padding:10px 20px; text-transform:none; background:linear-gradient(135deg, #090722, #ee9108);">Selanjutnya →</button>
        </footer>

        <!-- Floating Calculator Overlay -->
        <div id="calculator-overlay" style="display:none; position:absolute; left:20px; top:80px; width:260px; background:#1e1e2f; border:1.5px solid #3a3a4f; border-radius:14px; box-shadow:0 8px 32px rgba(0,0,0,0.5); z-index:9999; font-family:sans-serif; user-select:none; -webkit-user-select:none;">
            <!-- Header/Draggable Bar -->
            <div id="calc-header" style="background:#2d2d3f; padding:10px 14px; border-top-left-radius:12px; border-top-right-radius:12px; display:flex; justify-content:space-between; align-items:center; cursor:move; color:white; font-size:13px; font-weight:bold;">
                <span style="display:flex; align-items:center; gap:6px;">🎛️ Kalkulator</span>
                <button id="calc-close-btn" style="background:none; border:none; color:#ff5252; font-size:18px; cursor:pointer; font-weight:bold; padding:0 4px; display:flex; align-items:center; -webkit-tap-highlight-color:transparent;">✕</button>
            </div>
            <!-- Screen Display -->
            <div style="padding:14px;">
                <div id="calc-display" style="background:#0f0f15; color:#00ff66; padding:12px; text-align:right; font-size:24px; font-weight:bold; border-radius:8px; overflow-x:auto; font-family:monospace; min-height:48px; border:1px solid #2d2d3f; direction:ltr; white-space:nowrap;">0</div>
            </div>
            <!-- Keypad Buttons -->
            <div style="padding:8px 12px 14px; display:grid; grid-template-columns: repeat(4, 1fr); gap:8px;">
                <button class="calc-btn fn" data-val="sin">sin</button>
                <button class="calc-btn fn" data-val="cos">cos</button>
                <button class="calc-btn fn" data-val="tan">tan</button>
                <button class="calc-btn" data-val="C" style="background:#d32f2f; color:white;">C</button>
                
                <button class="calc-btn" data-val="7">7</button>
                <button class="calc-btn" data-val="8">8</button>
                <button class="calc-btn" data-val="9">9</button>
                <button class="calc-btn" data-val="÷" style="background:#ee9108; color:white;">÷</button>
                
                <button class="calc-btn" data-val="4">4</button>
                <button class="calc-btn" data-val="5">5</button>
                <button class="calc-btn" data-val="6">6</button>
                <button class="calc-btn" data-val="×" style="background:#ee9108; color:white;">×</button>
                
                <button class="calc-btn" data-val="1">1</button>
                <button class="calc-btn" data-val="2">2</button>
                <button class="calc-btn" data-val="3">3</button>
                <button class="calc-btn" data-val="-" style="background:#ee9108; color:white;">-</button>
                
                <button class="calc-btn" data-val="0">0</button>
                <button class="calc-btn" data-val=".">.</button>
                <button class="calc-btn" data-val="=" style="background:#4caf50; color:white;">=</button>
                <button class="calc-btn" data-val="+" style="background:#ee9108; color:white;">+</button>
            </div>
        </div>
    `,A.appendChild(c);const Nt=c.querySelector("#q-counter"),Lt=c.querySelector("#q-nomor"),jt=c.querySelector("#q-bobot"),It=c.querySelector("#q-text"),ut=c.querySelector("#q-image-container"),pt=c.querySelector("#q-image"),X=c.querySelector("#answer-container"),N=c.querySelector("#save-status"),mt=c.querySelector("#prev-btn"),Y=c.querySelector("#next-btn"),G=c.querySelector("#submit-btn"),bt=c.querySelector("#q-nav"),Q=c.querySelector("#timer"),Mt=c.querySelector("#calc-toggle-btn"),Bt=c.querySelector("#calc-close-btn"),h=c.querySelector("#calculator-overlay");Mt.addEventListener("click",t=>{t.stopPropagation(),h.style.display==="none"?(h.style.display="block",h.style.left||(h.style.left="20px",h.style.top="80px")):h.style.display="none"}),Bt.addEventListener("click",t=>{t.stopPropagation(),h.style.display="none"});const gt=c.querySelector("#calc-header");let V=!1,xt=0,ft=0,yt=0,ht=0;const vt=t=>{V=!0;const e=t.type==="touchstart"?t.touches[0].clientX:t.clientX,n=t.type==="touchstart"?t.touches[0].clientY:t.clientY;xt=e,ft=n,yt=h.offsetLeft,ht=h.offsetTop},wt=t=>{if(!V)return;t.cancelable&&t.preventDefault();const e=t.type==="touchmove"?t.touches[0].clientX:t.clientX,n=t.type==="touchmove"?t.touches[0].clientY:t.clientY,a=e-xt,s=n-ft;h.style.left=`${yt+a}px`,h.style.top=`${ht+s}px`},kt=()=>{V=!1};gt.addEventListener("mousedown",vt),document.addEventListener("mousemove",wt),document.addEventListener("mouseup",kt),gt.addEventListener("touchstart",vt,{passive:!0}),document.addEventListener("touchmove",wt,{passive:!1}),document.addEventListener("touchend",kt);let f="0";const Pt=c.querySelector("#calc-display"),Rt=()=>{Pt.textContent=f},Ht=t=>{let e=t.replace(/×/g,"*").replace(/÷/g,"/").replace(/\s+/g,""),n=0,a=0;for(let s=0;s<e.length;s++)e[s]==="("&&n++,e[s]===")"&&a++;n>a&&(e+=")".repeat(n-a));try{const s=g=>{let S=g,At=/(sin|cos|tan)\(([^()]+)\)/g,J=!0,$t=0;for(;J&&$t<10;)J=!1,S=S.replace(At,(Vt,Z,Ft)=>{J=!0;const tt=d(Ft);if(tt===null)return"NaN";const et=tt*Math.PI/180;return Z==="sin"?Math.sin(et):Z==="cos"?Math.cos(et):Z==="tan"?Math.abs((tt-90)%180)<1e-4?"Infinity":Math.tan(et):"0"}),$t++;return d(S)},d=g=>{const S=g.replace(/[^0-9+\-*/.()]/g,"");if(S!==g)return null;try{return new Function(`return (${S})`)()}catch{return null}},o=s(e);return o===null||isNaN(o)||!isFinite(o)?"Error":Number.isInteger(o)?o.toString():parseFloat(o.toFixed(4)).toString()}catch{return"Error"}};c.querySelectorAll(".calc-btn").forEach(t=>{t.addEventListener("click",e=>{e.stopPropagation();const n=t.getAttribute("data-val");n==="C"?f="0":n==="="?f=Ht(f):n==="sin"||n==="cos"||n==="tan"?f==="0"||f==="Error"?f=n+"(":f+=n+"(":f==="0"||f==="Error"?n==="+"||n==="-"||n==="×"||n==="÷"?f="0"+n:f=n:f+=n,Rt()})}),c.addEventListener("click",t=>{t.target.tagName!=="TEXTAREA"&&t.target.tagName!=="INPUT"&&!t.target.closest("#calculator-overlay")&&!t.target.closest(".dismiss-kbd-btn")&&document.activeElement&&(document.activeElement.tagName==="TEXTAREA"||document.activeElement.tagName==="INPUT")&&document.activeElement.blur()});const W=()=>{bt.innerHTML="",p.forEach((t,e)=>{const n=document.createElement("button");n.textContent=e+1;const a=b[e]!==void 0&&b[e]!==""&&(typeof b[e]!="object"||b[e]!==null);n.style.cssText=`width:32px; height:32px; border-radius:6px; border:1.5px solid #090722;
                background:${e===_?"#090722":a?"#C5CAE9":"white"};
                color:${e===_?"white":"#090722"}; font-size:13px; font-weight:bold;
                cursor:pointer; flex-shrink:0;`,n.addEventListener("click",()=>H(e)),bt.appendChild(n)})},Et=(t,e)=>{X.innerHTML="";const n=t.tipe||"essay",a=b[e];if(n==="pilgan"){const s=t.pilihan||{};["a","b","c","d"].forEach(o=>{if(!s[o])return;const g=document.createElement("label");g.style.cssText=`display:flex; align-items:flex-start; gap:12px; padding:12px 16px;
                    border:2px solid ${a===o?"#ee9108":"#e0e0e0"};
                    border-radius:10px; margin-bottom:8px; cursor:pointer;
                    background:${a===o?"#fffdf5":"white"}; transition:all 0.15s;`,g.innerHTML=`
                    <input type="radio" name="pilgan_${e}" value="${o}"
                        ${a===o?"checked":""}
                        style="margin-top:3px; flex-shrink:0; width:16px; height:16px;">
                    <span><strong style="color:#ee9108; text-transform:uppercase;">${o}.</strong>
                    ${s[o]}</span>`,g.addEventListener("change",()=>{b[e]=o,Et(t,e),W(),L()}),X.appendChild(g)})}else{const s=document.createElement("div");s.style.cssText="position:relative; width:100%; display:block;";const d=document.createElement("textarea");d.className="form-input",d.style.cssText="height:220px; resize:none; font-family:inherit; font-size:14px; line-height:1.6; padding-bottom:44px; width:100%; display:block;",d.placeholder=n==="perhitungan"?"Tuliskan langkah-langkah perhitungan di sini...":"Ketik jawaban Anda di sini...",d.value=a||"";const o=document.createElement("button");o.className="dismiss-kbd-btn",o.style.cssText="position:absolute; bottom:10px; right:10px; background:#ee9108; color:white; border:none; padding:6px 12px; border-radius:8px; font-size:12px; font-weight:bold; cursor:pointer; box-shadow:0 2px 6px rgba(238,145,8,0.3); display:flex; align-items:center; gap:4px; z-index:5; -webkit-tap-highlight-color:transparent;",o.innerHTML="✓ Selesai",d.addEventListener("input",()=>{b[e]=d.value,N.textContent="Mengetik...",W()}),o.addEventListener("click",g=>{g.preventDefault(),g.stopPropagation(),d.blur()}),s.appendChild(d),s.appendChild(o),X.appendChild(s)}},H=async t=>{await L(),_=t;const e=p[t];Nt.textContent=`Soal ${t+1} dari ${p.length}`,Lt.textContent=`Soal ${e.nomor||t+1}`,jt.textContent=e.bobot?`Bobot: ${e.bobot}`:"",It.textContent=e.teks_soal||"",e.gambar_url?(pt.src=e.gambar_url,ut.style.display="block"):(ut.style.display="none",pt.src=""),Et(e,t),W(),mt.disabled=t===0,t===p.length-1?(Y.style.display="none",G.style.display="inline-flex"):(Y.style.display="inline-flex",G.style.display="none"),N.textContent=""},L=async()=>{if(!p[_])return;const e=b[_];if(e!==void 0)try{await Dt.saveAnswer(u,`q_${_}`,e),N.textContent="&#128190; Tersimpan otomatis",setTimeout(()=>{N&&(N.textContent="")},2e3);const n=Object.values(b).filter(a=>typeof a=="string"?a.trim()!=="":a!=null).length;T(E(k,`live_sessions/${l}`),{progress:n,last_seen:Date.now()}).catch(()=>{}),C(y(x,"exam_sessions",l),{progress:n}).catch(()=>{})}catch(n){console.warn("Simpan gagal:",n)}},Ut=Date.now()+st*60*1e3,_t=()=>{const t=Math.max(0,Ut-Date.now()),e=Math.floor(t/36e5),n=Math.floor(t%36e5/6e4),a=Math.floor(t%6e4/1e3);let s;e>0?s=`${e.toString().padStart(2,"0")}:${n.toString().padStart(2,"0")}:${a.toString().padStart(2,"0")}`:s=`${n.toString().padStart(2,"0")}:${a.toString().padStart(2,"0")}`,Q.textContent=s,Q.style.color=t<3e5?"#f44336":"#ee9108",t===0&&(clearInterval(D),Q.textContent="00:00",St())};D=setInterval(_t,1e3),_t();const St=async()=>{if(at(u))return;qt(u),await L(),clearInterval(O);const t={};for(let n=0;n<p.length;n++)t[`q_${n}`]=b[n]||"";const e=Object.values(t).filter(n=>typeof n=="string"?n.trim()!=="":n!=null).length;try{await C(y(x,"exam_sessions",l),{status:"completed",endTime:v(),submittedAt:v(),totalAnswered:e,violationCount:w});const n=Object.entries(t).map(([a,s])=>P(y(x,"exam_sessions",l,"answers",`${m}_${a}`),{question_id:a,answer:s||"",timestamp:v()}));await Promise.all(n),await T(E(k,`live_sessions/${l}`),{status:"completed",last_seen:q()})}catch(n){console.warn("Update session error:",n)}window.appRouter.navigate("/submit",{examId:u,sessionId:l,courseName:$,totalQuestions:p.length,answeredCount:e,violations:w,answers:t,duration:st})},Tt=async(t="seb_exit")=>{if(at(u))return;qt(u),await L();const e={};for(let a=0;a<p.length;a++)e[`q_${a}`]=b[a]||"";const n=Object.values(e).filter(a=>typeof a=="string"?a.trim()!=="":a!=null).length;try{await P(y(x,"exam_sessions",l),{examId:u,userId:m,nim:m,studentName:(r==null?void 0:r.displayName)||m,className:(r==null?void 0:r.className)||"",jurusan:(r==null?void 0:r.jurusan)||"",courseName:$,platform:"ios_seb",status:"completed",totalAnswered:n,totalQuestions:p.length,violationCount:w,autoSubmitted:!0,autoSubmitReason:t,endTime:v(),submittedAt:v()},{merge:!0});const a=Object.entries(e).map(([s,d])=>P(y(x,"exam_sessions",l,"answers",`${m}_${s}`),{question_id:s,answer:d||"",timestamp:v()}));await Promise.all(a),clearInterval(O),await T(E(k,`live_sessions/${l}`),{status:"completed",last_seen:q()}).catch(()=>{}),console.log(`[Exam] Auto-submit berhasil: ${t}`)}catch(a){console.error("[Exam] Auto-submit gagal:",a)}};U=()=>Tt("unmount_exit"),mt.addEventListener("click",()=>H(_-1)),Y.addEventListener("click",()=>H(_+1)),G.addEventListener("click",St),M=t=>{t.preventDefault(),alert("⚠️ Copy-Paste dinonaktifkan saat ujian!"),w++,j("paste_attempt")},document.addEventListener("paste",M),I=()=>{document.hidden?(w++,j("seb_exit_autosubmit","Auto-submit: mahasiswa keluar SEB saat ujian berlangsung"),Tt("seb_exit")):ct("Anda keluar dari ujian. Jawaban telah dikumpulkan otomatis.")},document.addEventListener("visibilitychange",I),B=setInterval(L,1e4);const Ot=Yt(k,`proctor_commands/${u}/${m}`);Gt(Ot,t=>{var a,s,d;const e=t.val();if(!e||!e.command)return;const n=e.timestamp||0;if(!(Date.now()-n>3e4))switch(console.log("[Proctor] Command received:",e.command),e.command){case"WARN":{const o=document.createElement("div");o.style.cssText=`
                    position:fixed; top:0; left:0; right:0; z-index:9999;
                    background:#e53935; color:white; padding:16px;
                    text-align:center; font-size:15px; font-weight:bold;
                    box-shadow:0 4px 12px rgba(0,0,0,0.3);
                `,o.innerHTML=`
                    ⚠️ PERINGATAN DARI PENGAWAS: ${e.message||"Harap perhatikan aturan ujian!"}
                    <button onclick="this.parentElement.remove()" style="margin-left:16px; background:rgba(255,255,255,0.3); border:none; color:white; padding:4px 12px; border-radius:4px; cursor:pointer;">OK</button>
                `,document.body.appendChild(o),w++,j("proctor_warn",e.message);break}case"BLUR":{const o=document.createElement("div");o.id="proctor-blur",o.style.cssText=`
                    position:fixed; inset:0; z-index:9998;
                    background:rgba(0,0,0,0.85);
                    display:flex; align-items:center; justify-content:center;
                    color:white; font-size:18px; text-align:center;
                `,o.innerHTML=`
                    <div>
                        <div style="font-size:48px; margin-bottom:16px;">⛔</div>
                        <p style="font-weight:bold;">Akses Diblokir Sementara</p>
                        <p style="font-size:14px; opacity:0.8;">Pengawas sedang meninjau aktivitas Anda.<br>Tunggu hingga pengawas mengaktifkan kembali.</p>
                    </div>
                `,(a=document.getElementById("proctor-blur"))==null||a.remove(),document.body.appendChild(o),w++,j("proctor_blur",e.message);break}case"UNBLUR":{(s=document.getElementById("proctor-blur"))==null||s.remove();break}case"KILL":{clearInterval(D),clearInterval(B),(d=document.getElementById("proctor-blur"))==null||d.remove();const o=document.createElement("div");o.style.cssText=`
                    position:fixed; inset:0; z-index:9999;
                    background:#b71c1c; color:white;
                    display:flex; align-items:center; justify-content:center;
                    flex-direction:column; text-align:center; padding:32px;
                `,o.innerHTML=`
                    <div style="font-size:64px; margin-bottom:16px;">❌</div>
                    <h2>Ujian Dihentikan</h2>
                    <p style="font-size:14px; opacity:0.9; margin-bottom:24px;">
                        ${e.message||"Ujian Anda telah dihentikan oleh pengawas karena pelanggaran."}
                    </p>
                    <p style="font-size:12px; opacity:0.7;">Hubungi pengawas untuk informasi lebih lanjut.</p>
                `,document.body.appendChild(o),j("proctor_kill",e.message);break}}});const j=async(t,e="")=>{try{const{collection:n,addDoc:a}=await nt(async()=>{const{collection:o,addDoc:g}=await import("./index-BiS-k750.js").then(S=>S.n);return{collection:o,addDoc:g}},__vite__mapDeps([0,1]));await a(n(x,"violations"),{examId:u,sessionId:l,nim:m,type:t,message:e||"",timestamp:Qt.now(),platform:"ios_seb"});const s=Math.min(w,3);await T(E(k,`violation_stream/${l}/${m}`),{level:s,last_violation:t,timestamp:q()});const d=Object.values(b).filter(o=>o!==""&&o!==null&&o!==void 0).length;await C(y(x,"exam_sessions",l),{violationCount:w,progress:d}).catch(()=>{})}catch(n){console.warn("Log violation error:",n)}};return await H(0),A}function te(){var i;typeof U=="function"&&U(),M&&document.removeEventListener("paste",M),I&&document.removeEventListener("visibilitychange",I),B&&clearInterval(B),D&&clearInterval(D),(i=document.getElementById("proctor-blur"))==null||i.remove(),M=null,I=null,B=null,D=null,U=null}export{te as onUnmount,Zt as render};
