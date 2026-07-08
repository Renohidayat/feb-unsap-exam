const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-DJ6pIF29.js","assets/index-BXJvyA4U.css"])))=>i.map(i=>d[i]);
import{A as $t,g as Kt,f as Xt,d as y,_ as et,b as _,r as Gt,h as Yt,T as Qt}from"./index-DJ6pIF29.js";import{L as Dt}from"./indexeddb-BRZMScoD.js";let j=null,M=null,B=null,$=null,U=null;function nt(s){return sessionStorage.getItem(`submitted_${s}`)==="true"||localStorage.getItem(`exam_submitted_${s}`)==="true"}function qt(s){sessionStorage.setItem(`submitted_${s}`,"true"),localStorage.setItem(`exam_submitted_${s}`,"true")}async function Zt(s){const u=(s==null?void 0:s.examId)||"",r=$t.getProfile(),b=(r==null?void 0:r.nim)||$t.getCurrentUser()||"Unknown",at=(s==null?void 0:s.courseName)||(s==null?void 0:s.name)||"Ujian",ot=parseInt((s==null?void 0:s.duration)||"90"),st=(s==null?void 0:s.examCode)||(s==null?void 0:s.courseCode)||"";let p=[],T=at,it=(s==null?void 0:s.kelas)||"";try{const t=await Kt(Xt(y,"exams",u));if(t.exists()){const e=t.data();p=e.questions||[],T=e.course_name||e.title||at,Array.isArray(e.kelas)?it=e.kelas.join(", "):e.kelas&&(it=e.kelas)}}catch(t){console.error("Gagal ambil soal:",t)}const c=`${u}_${b}`;let P=null;const{setDoc:rt,doc:h,updateDoc:D,serverTimestamp:w,getDoc:lt}=await et(async()=>{const{setDoc:t,doc:e,updateDoc:n,serverTimestamp:a,getDoc:i}=await import("./index-DJ6pIF29.js").then(d=>d.n);return{setDoc:t,doc:e,updateDoc:n,serverTimestamp:a,getDoc:i}},__vite__mapDeps([0,1])),{ref:S,set:zt,serverTimestamp:q,update:A}=await et(async()=>{const{ref:t,set:e,serverTimestamp:n,update:a}=await import("./index-DJ6pIF29.js").then(i=>i.p);return{ref:t,set:e,serverTimestamp:n,update:a}},__vite__mapDeps([0,1])),F=sessionStorage.getItem(`back_to_exam_${u}`)==="true";F&&sessionStorage.removeItem(`back_to_exam_${u}`);let z=!1,R="";try{const t=await lt(h(y,"exam_sessions",c));if(t.exists()){const e=t.data().status||"";e==="submitted"||e==="completed"||e==="kicked"?(z=!0,R="submitted"):e==="active"&&!F&&(z=!0,R="active")}}catch(t){console.warn("[Exam] Cek server status error:",t)}!z&&!F&&nt(u)&&(z=!0,R="local");const ct=(t="Ujian Anda sudah dikumpulkan secara otomatis.")=>{const e=document.createElement("div");return e.style.cssText="position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;",e.innerHTML=`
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
        `,document.body.appendChild(e),e};if(z){const e=ct(R==="active"?"Anda keluar dari ujian sebelum selesai. Jawaban yang sudah diisi telah dikumpulkan otomatis.":"Anda sudah mengumpulkan jawaban ujian ini.");return D(h(y,"exam_sessions",c),{reEntryAttempts:(w(),1),lastReEntryAt:w()}).catch(()=>{}),e}try{const t=await lt(h(y,"exam_sessions",c));if(t.exists()){const e=t.data(),n=e.status||"";if(n==="submitted"||n==="completed"||n==="kicked"){const a=document.createElement("div");return a.style.cssText="position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;",a.innerHTML=`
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
                `,document.body.appendChild(a),D(h(y,"exam_sessions",c),{reEntryAttempts:(e.reEntryAttempts||0)+1,lastReEntryAt:w()}).catch(()=>{}),a}}}catch(t){console.warn("[Exam] Cek existing session error:",t)}try{await rt(h(y,"exam_sessions",c),{examId:u,userId:b,nim:b,studentName:(r==null?void 0:r.displayName)||b,className:(r==null?void 0:r.className)||"",jurusan:(r==null?void 0:r.jurusan)||"",courseName:T,platform:"ios_seb",status:"active",startTime:w(),progress:0,totalQuestions:p.length,violationCount:0,reEntryAttempts:0}),await A(S(_,`live_sessions/${c}`),{userId:b,examId:u,courseName:T,platform:"ios_seb",status:"active",last_seen:q()}),await A(S(_,`violation_stream/${c}/${b}`),{level:0,last_violation:"",timestamp:q()}),P=setInterval(async()=>{try{const t=Date.now();await zt(S(_,`live_sessions/${c}/last_seen`),t);const e=Object.values(g).filter(n=>typeof n=="string"?n.trim()!=="":n!=null).length;await A(S(_,`live_sessions/${c}`),{last_seen:t,progress:e,totalQuestions:p.length,status:"active"}).catch(()=>{}),await D(h(y,"exam_sessions",c),{progress:e,totalQuestions:p.length}).catch(()=>{})}catch(t){console.warn("Heartbeat error:",t)}},1e4),console.log("[Exam] Session registered to live monitoring:",c)}catch(t){console.error("Gagal daftarkan session ke monitoring:",t)}if(p.length===0){const t=document.createElement("div");return t.className="screen center-content",t.innerHTML=`<div class="card" style="text-align:center; padding:32px;">
            <div style="font-size:48px; margin-bottom:12px;">&#128683;</div>
            <h3>Soal tidak tersedia</h3>
            <p style="color:#666;">Ujian belum memiliki soal atau gagal dimuat.</p>
            <button class="btn btn-secondary" onclick="window.appRouter.goBack()">Kembali</button>
        </div>`,t}let k=0,g={},v=0;try{for(let t=0;t<p.length;t++){const e=await Dt.getAnswer(u,`q_${t}`);e!=null&&(g[t]=e)}}catch(t){console.warn("IndexedDB load error:",t)}const C=document.createElement("div");C.className="screen",C.style.padding="0",C.style.backgroundColor="#f8fafc";const O=document.createElement("div");O.className="watermark-overlay";for(let t=0;t<6;t++)O.innerHTML+=`<div class="watermark-text">${(r==null?void 0:r.displayName)||"Mahasiswa"} - ${b}</div>`;C.appendChild(O);let dt="";st&&(dt=`
            <div style="padding:4px 8px; background:rgba(238, 145, 8, 0.12); border:1px solid rgba(238, 145, 8, 0.25); border-radius:8px; color:#EE9108; font-size:11px; font-weight:bold; text-transform:uppercase; flex-shrink:0;">
                ${st}
            </div>
        `);const l=document.createElement("div");l.style.cssText="display:flex; flex-direction:column; height:100vh; position:relative; z-index:1; background:#f8fafc;",l.innerHTML=`
        <header style="background:#090722; color:white; padding:16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 8px rgba(0,0,0,0.15); flex-shrink:0; position:relative; z-index:10;">
            <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:0; margin-right:12px;">
                <div id="course-badge-container">${dt}</div>
                <h3 style="margin:0; font-size:14px; color:white; font-weight:bold; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; flex:1;">${T}</h3>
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

        <footer style="background:white; border-top:1px solid #e0e0e0; padding:12px 16px; display:flex; justify-content:space-between; align-items:center; flex-shrink:0;">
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
    `,C.appendChild(l);const Lt=l.querySelector("#q-counter"),Nt=l.querySelector("#q-nomor"),It=l.querySelector("#q-bobot"),jt=l.querySelector("#q-text"),ut=l.querySelector("#q-image-container"),pt=l.querySelector("#q-image"),K=l.querySelector("#answer-container"),L=l.querySelector("#save-status"),mt=l.querySelector("#prev-btn"),X=l.querySelector("#next-btn"),G=l.querySelector("#submit-btn"),bt=l.querySelector("#q-nav"),Y=l.querySelector("#timer"),Mt=l.querySelector("#calc-toggle-btn"),Bt=l.querySelector("#calc-close-btn"),f=l.querySelector("#calculator-overlay");Mt.addEventListener("click",t=>{t.stopPropagation(),f.style.display==="none"?(f.style.display="block",f.style.left||(f.style.left="20px",f.style.top="80px")):f.style.display="none"}),Bt.addEventListener("click",t=>{t.stopPropagation(),f.style.display="none"});const gt=l.querySelector("#calc-header");let Q=!1,xt=0,ft=0,yt=0,ht=0;const vt=t=>{Q=!0;const e=t.type==="touchstart"?t.touches[0].clientX:t.clientX,n=t.type==="touchstart"?t.touches[0].clientY:t.clientY;xt=e,ft=n,yt=f.offsetLeft,ht=f.offsetTop},wt=t=>{if(!Q)return;t.cancelable&&t.preventDefault();const e=t.type==="touchmove"?t.touches[0].clientX:t.clientX,n=t.type==="touchmove"?t.touches[0].clientY:t.clientY,a=e-xt,i=n-ft;f.style.left=`${yt+a}px`,f.style.top=`${ht+i}px`},kt=()=>{Q=!1};gt.addEventListener("mousedown",vt),document.addEventListener("mousemove",wt),document.addEventListener("mouseup",kt),gt.addEventListener("touchstart",vt,{passive:!0}),document.addEventListener("touchmove",wt,{passive:!1}),document.addEventListener("touchend",kt);let x="0";const Rt=l.querySelector("#calc-display"),Ht=()=>{Rt.textContent=x},Ut=t=>{let e=t.replace(/×/g,"*").replace(/÷/g,"/").replace(/\s+/g,""),n=0,a=0;for(let i=0;i<e.length;i++)e[i]==="("&&n++,e[i]===")"&&a++;n>a&&(e+=")".repeat(n-a));try{const i=m=>{let E=m,At=/(sin|cos|tan)\(([^()]+)\)/g,W=!0,Ct=0;for(;W&&Ct<10;)W=!1,E=E.replace(At,(Vt,J,Ot)=>{W=!0;const Z=d(Ot);if(Z===null)return"NaN";const tt=Z*Math.PI/180;return J==="sin"?Math.sin(tt):J==="cos"?Math.cos(tt):J==="tan"?Math.abs((Z-90)%180)<1e-4?"Infinity":Math.tan(tt):"0"}),Ct++;return d(E)},d=m=>{const E=m.replace(/[^0-9+\-*/.()]/g,"");if(E!==m)return null;try{return new Function(`return (${E})`)()}catch{return null}},o=i(e);return o===null||isNaN(o)||!isFinite(o)?"Error":Number.isInteger(o)?o.toString():parseFloat(o.toFixed(4)).toString()}catch{return"Error"}};l.querySelectorAll(".calc-btn").forEach(t=>{t.addEventListener("click",e=>{e.stopPropagation();const n=t.getAttribute("data-val");n==="C"?x="0":n==="="?x=Ut(x):n==="sin"||n==="cos"||n==="tan"?x==="0"||x==="Error"?x=n+"(":x+=n+"(":x==="0"||x==="Error"?n==="+"||n==="-"||n==="×"||n==="÷"?x="0"+n:x=n:x+=n,Ht()})}),l.addEventListener("click",t=>{t.target.tagName!=="TEXTAREA"&&t.target.tagName!=="INPUT"&&!t.target.closest("#calculator-overlay")&&!t.target.closest(".dismiss-kbd-btn")&&document.activeElement&&(document.activeElement.tagName==="TEXTAREA"||document.activeElement.tagName==="INPUT")&&document.activeElement.blur()});const V=()=>{bt.innerHTML="",p.forEach((t,e)=>{const n=document.createElement("button");n.textContent=e+1;const a=g[e]!==void 0&&g[e]!==""&&(typeof g[e]!="object"||g[e]!==null);n.style.cssText=`width:32px; height:32px; border-radius:6px; border:1.5px solid #090722;
                background:${e===k?"#090722":a?"#C5CAE9":"white"};
                color:${e===k?"white":"#090722"}; font-size:13px; font-weight:bold;
                cursor:pointer; flex-shrink:0;`,n.addEventListener("click",()=>H(e)),bt.appendChild(n)})},Et=(t,e)=>{K.innerHTML="";const n=t.tipe||"essay",a=g[e];if(n==="pilgan"){const i=t.pilihan||{};["a","b","c","d"].forEach(o=>{if(!i[o])return;const m=document.createElement("label");m.style.cssText=`display:flex; align-items:flex-start; gap:12px; padding:12px 16px;
                    border:2px solid ${a===o?"#ee9108":"#e0e0e0"};
                    border-radius:10px; margin-bottom:8px; cursor:pointer;
                    background:${a===o?"#fffdf5":"white"}; transition:all 0.15s;`,m.innerHTML=`
                    <input type="radio" name="pilgan_${e}" value="${o}"
                        ${a===o?"checked":""}
                        style="margin-top:3px; flex-shrink:0; width:16px; height:16px;">
                    <span><strong style="color:#ee9108; text-transform:uppercase;">${o}.</strong>
                    ${i[o]}</span>`,m.addEventListener("change",()=>{g[e]=o,Et(t,e),V(),N()}),K.appendChild(m)})}else{const i=document.createElement("div");i.style.cssText="position:relative; width:100%; display:block;";const d=document.createElement("textarea");d.className="form-input",d.style.cssText="height:220px; resize:none; font-family:inherit; font-size:14px; line-height:1.6; padding-bottom:44px; width:100%; display:block;",d.placeholder=n==="perhitungan"?"Tuliskan langkah-langkah perhitungan di sini...":"Ketik jawaban Anda di sini...",d.value=a||"";const o=document.createElement("button");o.className="dismiss-kbd-btn",o.style.cssText="position:absolute; bottom:10px; right:10px; background:#ee9108; color:white; border:none; padding:6px 12px; border-radius:8px; font-size:12px; font-weight:bold; cursor:pointer; box-shadow:0 2px 6px rgba(238,145,8,0.3); display:flex; align-items:center; gap:4px; z-index:5; -webkit-tap-highlight-color:transparent;",o.innerHTML="✓ Selesai",d.addEventListener("input",()=>{g[e]=d.value,L.textContent="Mengetik...",V()}),o.addEventListener("click",m=>{m.preventDefault(),m.stopPropagation(),d.blur()}),i.appendChild(d),i.appendChild(o),K.appendChild(i)}},H=async t=>{await N(),k=t;const e=p[t];Lt.textContent=`Soal ${t+1} dari ${p.length}`,Nt.textContent=`Soal ${e.nomor||t+1}`,It.textContent=e.bobot?`Bobot: ${e.bobot}`:"",jt.textContent=e.teks_soal||"",e.gambar_url?(pt.src=e.gambar_url,ut.style.display="block"):(ut.style.display="none",pt.src=""),Et(e,t),V(),mt.disabled=t===0,t===p.length-1?(X.style.display="none",G.style.display="inline-flex"):(X.style.display="inline-flex",G.style.display="none"),L.textContent=""},N=async()=>{if(!p[k])return;const e=g[k];if(e!==void 0)try{await Dt.saveAnswer(u,`q_${k}`,e),L.textContent="&#128190; Tersimpan otomatis",setTimeout(()=>{L&&(L.textContent="")},2e3)}catch(n){console.warn("Simpan gagal:",n)}},Pt=Date.now()+ot*60*1e3,_t=()=>{const t=Math.max(0,Pt-Date.now()),e=Math.floor(t/36e5),n=Math.floor(t%36e5/6e4),a=Math.floor(t%6e4/1e3);let i;e>0?i=`${e.toString().padStart(2,"0")}:${n.toString().padStart(2,"0")}:${a.toString().padStart(2,"0")}`:i=`${n.toString().padStart(2,"0")}:${a.toString().padStart(2,"0")}`,Y.textContent=i,Y.style.color=t<3e5?"#f44336":"#ee9108",t===0&&(clearInterval($),Y.textContent="00:00",St())};$=setInterval(_t,1e3),_t();const St=async()=>{if(nt(u))return;qt(u),await N(),clearInterval(P);const t={};for(let n=0;n<p.length;n++)t[`q_${n}`]=g[n]||"";const e=Object.values(t).filter(n=>typeof n=="string"?n.trim()!=="":n!=null).length;try{await D(h(y,"exam_sessions",c),{status:"submitted",endTime:w(),submittedAt:w(),answeredCount:e,violationCount:v,answers:t}),await A(S(_,`live_sessions/${c}`),{status:"completed",last_seen:q()})}catch(n){console.warn("Update session error:",n)}window.appRouter.navigate("/submit",{examId:u,sessionId:c,courseName:T,totalQuestions:p.length,answeredCount:e,violations:v,answers:t,duration:ot})},Tt=async(t="seb_exit")=>{if(nt(u))return;qt(u),await N();const e={};for(let a=0;a<p.length;a++)e[`q_${a}`]=g[a]||"";const n=Object.values(e).filter(a=>typeof a=="string"?a.trim()!=="":a!=null).length;try{await rt(h(y,"exam_sessions",c),{examId:u,userId:b,nim:b,studentName:(r==null?void 0:r.displayName)||b,className:(r==null?void 0:r.className)||"",jurusan:(r==null?void 0:r.jurusan)||"",courseName:T,platform:"ios_seb",status:"submitted",answers:e,answeredCount:n,totalQuestions:p.length,violationCount:v,autoSubmitted:!0,autoSubmitReason:t,endTime:w(),submittedAt:w()},{merge:!0}),clearInterval(P),await A(S(_,`live_sessions/${c}`),{status:"completed",last_seen:q()}).catch(()=>{}),console.log(`[Exam] Auto-submit berhasil: ${t}`)}catch(a){console.error("[Exam] Auto-submit gagal:",a)}};U=()=>Tt("unmount_exit"),mt.addEventListener("click",()=>H(k-1)),X.addEventListener("click",()=>H(k+1)),G.addEventListener("click",St),M=t=>{t.preventDefault(),alert("⚠️ Copy-Paste dinonaktifkan saat ujian!"),v++,I("paste_attempt")},document.addEventListener("paste",M),j=()=>{document.hidden?(v++,I("seb_exit_autosubmit","Auto-submit: mahasiswa keluar SEB saat ujian berlangsung"),Tt("seb_exit")):ct("Anda keluar dari ujian. Jawaban telah dikumpulkan otomatis.")},document.addEventListener("visibilitychange",j),B=setInterval(N,1e4);const Ft=Gt(_,`proctor_commands/${u}/${b}`);Yt(Ft,t=>{var a,i,d;const e=t.val();if(!e||!e.command)return;const n=e.timestamp||0;if(!(Date.now()-n>3e4))switch(console.log("[Proctor] Command received:",e.command),e.command){case"WARN":{const o=document.createElement("div");o.style.cssText=`
                    position:fixed; top:0; left:0; right:0; z-index:9999;
                    background:#e53935; color:white; padding:16px;
                    text-align:center; font-size:15px; font-weight:bold;
                    box-shadow:0 4px 12px rgba(0,0,0,0.3);
                `,o.innerHTML=`
                    ⚠️ PERINGATAN DARI PENGAWAS: ${e.message||"Harap perhatikan aturan ujian!"}
                    <button onclick="this.parentElement.remove()" style="margin-left:16px; background:rgba(255,255,255,0.3); border:none; color:white; padding:4px 12px; border-radius:4px; cursor:pointer;">OK</button>
                `,document.body.appendChild(o),v++,I("proctor_warn",e.message);break}case"BLUR":{const o=document.createElement("div");o.id="proctor-blur",o.style.cssText=`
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
                `,(a=document.getElementById("proctor-blur"))==null||a.remove(),document.body.appendChild(o),v++,I("proctor_blur",e.message);break}case"UNBLUR":{(i=document.getElementById("proctor-blur"))==null||i.remove();break}case"KILL":{clearInterval($),clearInterval(B),(d=document.getElementById("proctor-blur"))==null||d.remove();const o=document.createElement("div");o.style.cssText=`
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
                `,document.body.appendChild(o),I("proctor_kill",e.message);break}}});const I=async(t,e="")=>{try{const{collection:n,addDoc:a}=await et(async()=>{const{collection:o,addDoc:m}=await import("./index-DJ6pIF29.js").then(E=>E.n);return{collection:o,addDoc:m}},__vite__mapDeps([0,1]));await a(n(y,"violations"),{examId:u,sessionId:c,nim:b,type:t,message:e||"",timestamp:Qt.now(),platform:"ios_seb"});const i=Math.min(v,3);await A(S(_,`violation_stream/${c}/${b}`),{level:i,last_violation:t,timestamp:q()});const d=Object.values(g).filter(o=>o!==""&&o!==null&&o!==void 0).length;await D(h(y,"exam_sessions",c),{violationCount:v,progress:d}).catch(()=>{})}catch(n){console.warn("Log violation error:",n)}};return await H(0),C}function te(){var s;typeof U=="function"&&U(),M&&document.removeEventListener("paste",M),j&&document.removeEventListener("visibilitychange",j),B&&clearInterval(B),$&&clearInterval($),(s=document.getElementById("proctor-blur"))==null||s.remove(),M=null,j=null,B=null,$=null,U=null}export{te as onUnmount,Zt as render};
