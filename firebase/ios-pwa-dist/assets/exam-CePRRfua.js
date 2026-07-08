const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-Do_3chKZ.js","assets/index-t_bIZo-J.css"])))=>i.map(i=>d[i]);
import{A as Dt,g as Kt,f as Xt,d as f,_ as at,b as _,r as Yt,h as Gt,T as Qt}from"./index-Do_3chKZ.js";import{L as Lt}from"./indexeddb-BRZMScoD.js";let j=null,H=null,M=null,C=null,U=null,O=null;function ot(i){return sessionStorage.getItem(`submitted_${i}`)==="true"||localStorage.getItem(`exam_submitted_${i}`)==="true"}function qt(i){sessionStorage.setItem(`submitted_${i}`,"true"),localStorage.setItem(`exam_submitted_${i}`,"true")}async function te(i){const u=(i==null?void 0:i.examId)||"",r=Dt.getProfile(),m=(r==null?void 0:r.nim)||Dt.getCurrentUser()||"Unknown",st=(i==null?void 0:i.courseName)||(i==null?void 0:i.name)||"Ujian",it=parseInt((i==null?void 0:i.duration)||"90"),rt=(i==null?void 0:i.examCode)||(i==null?void 0:i.courseCode)||"";let p=[],$=st,lt=(i==null?void 0:i.kelas)||"";try{const t=await Kt(Xt(f,"exams",u));if(t.exists()){const e=t.data();p=e.questions||[],$=e.course_name||e.title||st,Array.isArray(e.kelas)?lt=e.kelas.join(", "):e.kelas&&(lt=e.kelas)}}catch(t){console.error("Gagal ambil soal:",t)}const c=`${u}_${m}`;let F=null;const{setDoc:B,doc:y,updateDoc:D,serverTimestamp:v,getDoc:ct}=await at(async()=>{const{setDoc:t,doc:e,updateDoc:n,serverTimestamp:a,getDoc:s}=await import("./index-Do_3chKZ.js").then(d=>d.n);return{setDoc:t,doc:e,updateDoc:n,serverTimestamp:a,getDoc:s}},__vite__mapDeps([0,1])),{ref:S,set:Vt,serverTimestamp:L,update:T}=await at(async()=>{const{ref:t,set:e,serverTimestamp:n,update:a}=await import("./index-Do_3chKZ.js").then(s=>s.p);return{ref:t,set:e,serverTimestamp:n,update:a}},__vite__mapDeps([0,1])),K=sessionStorage.getItem(`back_to_exam_${u}`)==="true";K&&sessionStorage.removeItem(`back_to_exam_${u}`);let q=!1,P="";try{const t=await ct(y(f,"exam_sessions",c));if(t.exists()){const e=t.data().status||"";e==="submitted"||e==="completed"||e==="kicked"?(q=!0,P="submitted"):e==="active"&&!K&&(q=!0,P="active")}}catch(t){console.warn("[Exam] Cek server status error:",t)}!q&&!K&&ot(u)&&(q=!0,P="local");const dt=(t="Ujian Anda sudah dikumpulkan secara otomatis.")=>{const e=document.createElement("div");return e.style.cssText="position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;",e.innerHTML=`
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
        `,document.body.appendChild(e),e};if(q){const e=dt(P==="active"?"Anda keluar dari ujian sebelum selesai. Jawaban yang sudah diisi telah dikumpulkan otomatis.":"Anda sudah mengumpulkan jawaban ujian ini.");return D(y(f,"exam_sessions",c),{reEntryAttempts:(v(),1),lastReEntryAt:v()}).catch(()=>{}),e}try{const t=await ct(y(f,"exam_sessions",c));if(t.exists()){const e=t.data(),n=e.status||"";if(n==="submitted"||n==="completed"||n==="kicked"){const a=document.createElement("div");return a.style.cssText="position:fixed;inset:0;background:#b71c1c;display:flex;flex-direction:column;align-items:center;justify-content:center;color:white;text-align:center;padding:32px;z-index:9999;",a.innerHTML=`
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
                `,document.body.appendChild(a),D(y(f,"exam_sessions",c),{reEntryAttempts:(e.reEntryAttempts||0)+1,lastReEntryAt:v()}).catch(()=>{}),a}}}catch(t){console.warn("[Exam] Cek existing session error:",t)}try{await B(y(f,"exam_sessions",c),{examId:u,userId:m,nim:m,studentName:(r==null?void 0:r.displayName)||m,className:(r==null?void 0:r.className)||"",jurusan:(r==null?void 0:r.jurusan)||"",courseName:$,platform:"ios_seb",status:"active",startTime:v(),progress:0,totalQuestions:p.length,violationCount:0,reEntryAttempts:0}),await T(S(_,`live_sessions/${c}`),{userId:m,examId:u,courseName:$,platform:"ios_seb",status:"active",last_seen:L()}),await T(S(_,`violation_stream/${c}/${m}`),{level:0,last_violation:"",timestamp:L()});let t=0,e=0;window._sendHeartbeatExam=async()=>{const n=Date.now();if(!(n-t<4e3)){t=n;try{const a=Object.values(b).filter(s=>typeof s=="string"?s.trim()!=="":s!=null).length;T(S(_,`live_sessions/${c}`),{last_seen:n,progress:a,totalQuestions:p.length,status:"active"}).catch(()=>{}),n-e>15e3&&(e=n,D(y(f,"exam_sessions",c),{progress:a,totalQuestions:p.length}).catch(()=>{}))}catch(a){console.warn("Heartbeat error:",a)}}},F=setInterval(window._sendHeartbeatExam,5e3),document.addEventListener("touchstart",window._sendHeartbeatExam,{passive:!0}),document.addEventListener("scroll",window._sendHeartbeatExam,{passive:!0,capture:!0}),console.log("[Exam] Session registered to live monitoring:",c)}catch(t){console.error("Gagal daftarkan session ke monitoring:",t)}if(p.length===0){const t=document.createElement("div");return t.className="screen center-content",t.innerHTML=`<div class="card" style="text-align:center; padding:32px;">
            <div style="font-size:48px; margin-bottom:12px;">&#128683;</div>
            <h3>Soal tidak tersedia</h3>
            <p style="color:#666;">Ujian belum memiliki soal atau gagal dimuat.</p>
            <button class="btn btn-secondary" onclick="window.appRouter.goBack()">Kembali</button>
        </div>`,t}let k=0,b={},w=0;try{for(let t=0;t<p.length;t++){const e=await Lt.getAnswer(u,`q_${t}`);e!=null&&(b[t]=e)}}catch(t){console.warn("IndexedDB load error:",t)}const A=document.createElement("div");A.className="screen",A.style.padding="0",A.style.backgroundColor="#f8fafc",A.style.overflowY="hidden";const X=document.createElement("div");X.className="watermark-overlay";for(let t=0;t<6;t++)X.innerHTML+=`<div class="watermark-text">${(r==null?void 0:r.displayName)||"Mahasiswa"} - ${m}</div>`;A.appendChild(X);let ut="";rt&&(ut=`
            <div style="padding:4px 8px; background:rgba(238, 145, 8, 0.12); border:1px solid rgba(238, 145, 8, 0.25); border-radius:8px; color:#EE9108; font-size:11px; font-weight:bold; text-transform:uppercase; flex-shrink:0;">
                ${rt}
            </div>
        `);const l=document.createElement("div");l.style.cssText="display:flex; flex-direction:column; height:100vh; position:relative; z-index:1; background:#f8fafc;",l.innerHTML=`
        <header style="background:#090722; color:white; padding:16px; display:flex; justify-content:space-between; align-items:center; box-shadow:0 2px 8px rgba(0,0,0,0.15); flex-shrink:0; position:relative; z-index:10;">
            <div style="display:flex; align-items:center; gap:8px; flex:1; min-width:0; margin-right:12px;">
                <div id="course-badge-container">${ut}</div>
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
    `,A.appendChild(l);const zt=l.querySelector("#q-counter"),It=l.querySelector("#q-nomor"),Nt=l.querySelector("#q-bobot"),jt=l.querySelector("#q-text"),pt=l.querySelector("#q-image-container"),mt=l.querySelector("#q-image"),Y=l.querySelector("#answer-container"),z=l.querySelector("#save-status"),bt=l.querySelector("#prev-btn"),G=l.querySelector("#next-btn"),Q=l.querySelector("#submit-btn"),gt=l.querySelector("#q-nav"),V=l.querySelector("#timer"),Ht=l.querySelector("#calc-toggle-btn"),Mt=l.querySelector("#calc-close-btn"),h=l.querySelector("#calculator-overlay");Ht.addEventListener("click",t=>{t.stopPropagation(),h.style.display==="none"?(h.style.display="block",h.style.left||(h.style.left="20px",h.style.top="80px")):h.style.display="none"}),Mt.addEventListener("click",t=>{t.stopPropagation(),h.style.display="none"});const xt=l.querySelector("#calc-header");let W=!1,ft=0,yt=0,ht=0,vt=0;const wt=t=>{W=!0;const e=t.type==="touchstart"?t.touches[0].clientX:t.clientX,n=t.type==="touchstart"?t.touches[0].clientY:t.clientY;ft=e,yt=n,ht=h.offsetLeft,vt=h.offsetTop},kt=t=>{if(!W)return;t.cancelable&&t.preventDefault();const e=t.type==="touchmove"?t.touches[0].clientX:t.clientX,n=t.type==="touchmove"?t.touches[0].clientY:t.clientY,a=e-ft,s=n-yt;h.style.left=`${ht+a}px`,h.style.top=`${vt+s}px`},Et=()=>{W=!1};xt.addEventListener("mousedown",wt),document.addEventListener("mousemove",kt),document.addEventListener("mouseup",Et),xt.addEventListener("touchstart",wt,{passive:!0}),document.addEventListener("touchmove",kt,{passive:!1}),document.addEventListener("touchend",Et);let x="0";const Bt=l.querySelector("#calc-display"),Pt=()=>{Bt.textContent=x},Rt=t=>{let e=t.replace(/×/g,"*").replace(/÷/g,"/").replace(/\s+/g,""),n=0,a=0;for(let s=0;s<e.length;s++)e[s]==="("&&n++,e[s]===")"&&a++;n>a&&(e+=")".repeat(n-a));try{const s=g=>{let E=g,$t=/(sin|cos|tan)\(([^()]+)\)/g,Z=!0,Ct=0;for(;Z&&Ct<10;)Z=!1,E=E.replace($t,(Wt,tt,Ft)=>{Z=!0;const et=d(Ft);if(et===null)return"NaN";const nt=et*Math.PI/180;return tt==="sin"?Math.sin(nt):tt==="cos"?Math.cos(nt):tt==="tan"?Math.abs((et-90)%180)<1e-4?"Infinity":Math.tan(nt):"0"}),Ct++;return d(E)},d=g=>{const E=g.replace(/[^0-9+\-*/.()]/g,"");if(E!==g)return null;try{return new Function(`return (${E})`)()}catch{return null}},o=s(e);return o===null||isNaN(o)||!isFinite(o)?"Error":Number.isInteger(o)?o.toString():parseFloat(o.toFixed(4)).toString()}catch{return"Error"}};l.querySelectorAll(".calc-btn").forEach(t=>{t.addEventListener("click",e=>{e.stopPropagation();const n=t.getAttribute("data-val");n==="C"?x="0":n==="="?x=Rt(x):n==="sin"||n==="cos"||n==="tan"?x==="0"||x==="Error"?x=n+"(":x+=n+"(":x==="0"||x==="Error"?n==="+"||n==="-"||n==="×"||n==="÷"?x="0"+n:x=n:x+=n,Pt()})}),l.addEventListener("click",t=>{t.target.tagName!=="TEXTAREA"&&t.target.tagName!=="INPUT"&&!t.target.closest("#calculator-overlay")&&!t.target.closest(".dismiss-kbd-btn")&&document.activeElement&&(document.activeElement.tagName==="TEXTAREA"||document.activeElement.tagName==="INPUT")&&document.activeElement.blur()});const J=()=>{gt.innerHTML="",p.forEach((t,e)=>{const n=document.createElement("button");n.textContent=e+1;const a=b[e]!==void 0&&b[e]!==""&&(typeof b[e]!="object"||b[e]!==null);n.style.cssText=`width:32px; height:32px; border-radius:6px; border:1.5px solid #090722;
                background:${e===k?"#090722":a?"#C5CAE9":"white"};
                color:${e===k?"white":"#090722"}; font-size:13px; font-weight:bold;
                cursor:pointer; flex-shrink:0;`,n.addEventListener("click",()=>R(e)),gt.appendChild(n)})},_t=(t,e)=>{Y.innerHTML="";const n=t.tipe||"essay",a=b[e];if(n==="pilgan"){const s=t.pilihan||{};["a","b","c","d"].forEach(o=>{if(!s[o])return;const g=document.createElement("label");g.style.cssText=`display:flex; align-items:flex-start; gap:12px; padding:12px 16px;
                    border:2px solid ${a===o?"#ee9108":"#e0e0e0"};
                    border-radius:10px; margin-bottom:8px; cursor:pointer;
                    background:${a===o?"#fffdf5":"white"}; transition:all 0.15s;`,g.innerHTML=`
                    <input type="radio" name="pilgan_${e}" value="${o}"
                        ${a===o?"checked":""}
                        style="margin-top:3px; flex-shrink:0; width:16px; height:16px;">
                    <span><strong style="color:#ee9108; text-transform:uppercase;">${o}.</strong>
                    ${s[o]}</span>`,g.addEventListener("change",()=>{b[e]=o,_t(t,e),J(),I()}),Y.appendChild(g)})}else{const s=document.createElement("div");s.style.cssText="position:relative; width:100%; display:block;";const d=document.createElement("textarea");d.className="form-input",d.style.cssText="height:220px; resize:none; font-family:inherit; font-size:14px; line-height:1.6; padding-bottom:44px; width:100%; display:block;",d.placeholder=n==="perhitungan"?"Tuliskan langkah-langkah perhitungan di sini...":"Ketik jawaban Anda di sini...",d.value=a||"";const o=document.createElement("button");o.className="dismiss-kbd-btn",o.style.cssText="position:absolute; bottom:10px; right:10px; background:#ee9108; color:white; border:none; padding:6px 12px; border-radius:8px; font-size:12px; font-weight:bold; cursor:pointer; box-shadow:0 2px 6px rgba(238,145,8,0.3); display:flex; align-items:center; gap:4px; z-index:5; -webkit-tap-highlight-color:transparent;",o.innerHTML="✓ Selesai",d.addEventListener("input",()=>{b[e]=d.value,z.textContent="Mengetik...",J()}),o.addEventListener("click",g=>{g.preventDefault(),g.stopPropagation(),d.blur()}),s.appendChild(d),s.appendChild(o),Y.appendChild(s)}},R=async t=>{await I(),k=t;const e=p[t];zt.textContent=`Soal ${t+1} dari ${p.length}`,It.textContent=`Soal ${e.nomor||t+1}`,Nt.textContent=e.bobot?`Bobot: ${e.bobot}`:"",jt.textContent=e.teks_soal||"",e.gambar_url?(mt.src=e.gambar_url,pt.style.display="block"):(pt.style.display="none",mt.src=""),_t(e,t),J(),bt.disabled=t===0,t===p.length-1?(G.style.display="none",Q.style.display="inline-flex"):(G.style.display="inline-flex",Q.style.display="none"),z.textContent=""},I=async()=>{if(!p[k])return;const e=b[k];if(e!==void 0)try{await Lt.saveAnswer(u,`q_${k}`,e),z.textContent="&#128190; Tersimpan otomatis",setTimeout(()=>{z&&(z.textContent="")},2e3);const n=Object.values(b).filter(a=>typeof a=="string"?a.trim()!=="":a!=null).length;T(S(_,`live_sessions/${c}`),{progress:n,last_seen:Date.now()}).catch(()=>{}),window._sendHeartbeatExam&&window._sendHeartbeatExam()}catch(n){console.warn("Simpan gagal:",n)}},Ut=Date.now()+it*60*1e3,St=()=>{const t=Math.max(0,Ut-Date.now()),e=Math.floor(t/36e5),n=Math.floor(t%36e5/6e4),a=Math.floor(t%6e4/1e3);let s;e>0?s=`${e.toString().padStart(2,"0")}:${n.toString().padStart(2,"0")}:${a.toString().padStart(2,"0")}`:s=`${n.toString().padStart(2,"0")}:${a.toString().padStart(2,"0")}`,V.textContent=s,V.style.color=t<3e5?"#f44336":"#ee9108",t===0&&(clearInterval(C),V.textContent="00:00",Tt())};C=setInterval(St,1e3),St();const Tt=async()=>{if(ot(u))return;qt(u),await I(),clearInterval(F);const t={};for(let n=0;n<p.length;n++)t[`q_${n}`]=b[n]||"";const e=Object.values(t).filter(n=>typeof n=="string"?n.trim()!=="":n!=null).length;try{await D(y(f,"exam_sessions",c),{status:"completed",endTime:v(),submittedAt:v(),totalAnswered:e,violationCount:w});const n=Object.entries(t).map(([a,s])=>B(y(f,"exam_sessions",c,"answers",`${m}_${a}`),{question_id:a,answer:s||"",timestamp:v()}));await Promise.all(n),await T(S(_,`live_sessions/${c}`),{status:"completed",last_seen:L()})}catch(n){console.warn("Update session error:",n)}window.appRouter.navigate("/submit",{examId:u,sessionId:c,courseName:$,totalQuestions:p.length,answeredCount:e,violations:w,answers:t,duration:it})},At=async(t="seb_exit")=>{if(ot(u))return;qt(u),await I();const e={};for(let a=0;a<p.length;a++)e[`q_${a}`]=b[a]||"";const n=Object.values(e).filter(a=>typeof a=="string"?a.trim()!=="":a!=null).length;try{await B(y(f,"exam_sessions",c),{examId:u,userId:m,nim:m,studentName:(r==null?void 0:r.displayName)||m,className:(r==null?void 0:r.className)||"",jurusan:(r==null?void 0:r.jurusan)||"",courseName:$,platform:"ios_seb",status:"completed",totalAnswered:n,totalQuestions:p.length,violationCount:w,autoSubmitted:!0,autoSubmitReason:t,endTime:v(),submittedAt:v()},{merge:!0});const a=Object.entries(e).map(([s,d])=>B(y(f,"exam_sessions",c,"answers",`${m}_${s}`),{question_id:s,answer:d||"",timestamp:v()}));await Promise.all(a),clearInterval(F),await T(S(_,`live_sessions/${c}`),{status:"completed",last_seen:L()}).catch(()=>{}),console.log(`[Exam] Auto-submit berhasil: ${t}`)}catch(a){console.error("[Exam] Auto-submit gagal:",a)}};O=()=>At("unmount_exit"),bt.addEventListener("click",()=>R(k-1)),G.addEventListener("click",()=>R(k+1)),Q.addEventListener("click",Tt),H=t=>{t.preventDefault(),alert("⚠️ Copy-Paste dinonaktifkan saat ujian!"),w++,N("paste_attempt")},document.addEventListener("paste",H),j=()=>{document.hidden?(w++,N("seb_exit_autosubmit","Auto-submit: mahasiswa keluar SEB saat ujian berlangsung"),At("seb_exit")):dt("Anda keluar dari ujian. Jawaban telah dikumpulkan otomatis.")},document.addEventListener("visibilitychange",j),M=setInterval(I,1e4);const Ot=Yt(_,`proctor_commands/${u}/${m}`);U=Gt(Ot,t=>{var a,s,d;const e=t.val();if(!e||!e.command)return;const n=e.timestamp||0;if(!(Date.now()-n>3e4))switch(console.log("[Proctor] Command received:",e.command),e.command){case"WARN":{const o=document.createElement("div");o.style.cssText=`
                    position:fixed; top:0; left:0; right:0; z-index:9999;
                    background:#e53935; color:white; padding:16px;
                    text-align:center; font-size:15px; font-weight:bold;
                    box-shadow:0 4px 12px rgba(0,0,0,0.3);
                `,o.innerHTML=`
                    ⚠️ PERINGATAN DARI PENGAWAS: ${e.message||"Harap perhatikan aturan ujian!"}
                    <button onclick="this.parentElement.remove()" style="margin-left:16px; background:rgba(255,255,255,0.3); border:none; color:white; padding:4px 12px; border-radius:4px; cursor:pointer;">OK</button>
                `,document.body.appendChild(o),w++,N("proctor_warn",e.message);break}case"BLUR":{const o=document.createElement("div");o.id="proctor-blur",o.style.cssText=`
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
                `,(a=document.getElementById("proctor-blur"))==null||a.remove(),document.body.appendChild(o),w++,N("proctor_blur",e.message);break}case"UNBLUR":{(s=document.getElementById("proctor-blur"))==null||s.remove();break}case"KILL":{clearInterval(C),clearInterval(M),(d=document.getElementById("proctor-blur"))==null||d.remove();const o=document.createElement("div");o.style.cssText=`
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
                `,document.body.appendChild(o),N("proctor_kill",e.message);break}}});const N=async(t,e="")=>{try{const{collection:n,addDoc:a}=await at(async()=>{const{collection:o,addDoc:g}=await import("./index-Do_3chKZ.js").then(E=>E.n);return{collection:o,addDoc:g}},__vite__mapDeps([0,1]));await a(n(f,"violations"),{examId:u,sessionId:c,nim:m,type:t,message:e||"",timestamp:Qt.now(),platform:"ios_seb"});const s=Math.min(w,3);await T(S(_,`violation_stream/${c}/${m}`),{level:s,last_violation:t,timestamp:L()});const d=Object.values(b).filter(o=>o!==""&&o!==null&&o!==void 0).length;await D(y(f,"exam_sessions",c),{violationCount:w,progress:d}).catch(()=>{})}catch(n){console.warn("Log violation error:",n)}};return await R(0),A}function ee(){var i;typeof O=="function"&&O(),H&&document.removeEventListener("paste",H),j&&document.removeEventListener("visibilitychange",j),window._sendHeartbeatExam&&(document.removeEventListener("touchstart",window._sendHeartbeatExam),document.removeEventListener("scroll",window._sendHeartbeatExam,{capture:!0}),delete window._sendHeartbeatExam),M&&clearInterval(M),C&&clearInterval(C),heartbeatInterval&&clearInterval(heartbeatInterval),U&&(U(),U=null),(i=document.getElementById("proctor-blur"))==null||i.remove(),H=null,j=null,M=null,C=null,heartbeatInterval=null,O=null}export{ee as onUnmount,te as render};
