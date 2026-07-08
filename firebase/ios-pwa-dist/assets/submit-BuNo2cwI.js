import{A as v,T as _,s as y,f as p,d as f}from"./index-Du9ZJ2ID.js";import{L as I}from"./indexeddb-BRZMScoD.js";async function D(e){const n=(e==null?void 0:e.examId)||"",m=(e==null?void 0:e.courseName)||"Ujian",d=parseInt((e==null?void 0:e.totalQuestions)||"0"),c=parseInt((e==null?void 0:e.answeredCount)||"0"),g=parseInt((e==null?void 0:e.violations)||"0"),x=(e==null?void 0:e.answers)||{},t=v.getProfile(),s=(t==null?void 0:t.nim)||v.getCurrentUser()||"",l=d-c,w=l>0,o=document.createElement("div");o.className="screen center-content",o.innerHTML=`
        <div class="card" style="width:100%; max-width:420px; padding:24px;">
            <div style="text-align:center; margin-bottom:20px;">
                <div style="font-size:56px; margin-bottom:12px;">&#10067;</div>
                <h2 style="margin:0 0 8px;">Kumpulkan Ujian?</h2>
                <p style="color:#666; font-size:14px; margin:0;">Anda tidak bisa kembali mengerjakan soal setelah dikumpulkan.</p>
            </div>

            <div style="background:#fff8e1; border:1px solid #ffe082; border-radius:10px; padding:16px; margin-bottom:20px;">
                <p style="margin:0 0 8px; font-weight:bold; font-size:14px;">Ringkasan Jawaban:</p>
                <div style="font-size:14px; color:#555; line-height:1.9;">
                    <div>&#128221; Soal Terjawab: <strong>${c} dari ${d}</strong></div>
                    <div>&#128683; Soal Belum Dijawab: <strong>${l}</strong></div>
                    <div>&#9888;&#65039; Pelanggaran Tercatat: <strong>${g}</strong></div>
                </div>
            </div>

            ${l>0?`
                <div style="background:#ffebee; border:1px solid #ffcdd2; border-radius:10px; padding:12px; margin-bottom:16px; text-align:center; color:#c62828; font-size:13px; font-weight:bold;">
                    ⚠️ Semua soal harus dijawab sebelum mengumpulkan ujian!
                </div>
            `:""}

            <p id="submit-error" style="color:red; font-size:13px; display:none; margin-bottom:12px;"></p>

            <button id="confirm-btn" class="btn btn-primary" style="margin-bottom:10px; background:${w?"#9e9e9e":"#1A237E"};" ${w?"disabled":""}>&#128228; Kumpulkan Sekarang</button>
            <button id="back-btn" class="btn btn-secondary">Kembali ke Soal</button>
        </div>
    `;const i=o.querySelector("#confirm-btn"),h=o.querySelector("#back-btn"),u=o.querySelector("#submit-error");return i.addEventListener("click",async()=>{i.disabled=!0,i.innerHTML='<span class="spinner" style="width:18px; height:18px; border-width:2px; margin-right:8px;"></span> Mengumpulkan...',u.style.display="none";try{const a=_.now(),k=(e==null?void 0:e.sessionId)||`${n}_${s}`,S={};Object.entries(x).forEach(([r,b])=>{S[r]=b||""}),await y(p(f,"exam_sessions",k),{examId:n,userId:s,nim:s,studentName:(t==null?void 0:t.displayName)||s,jurusan:(t==null?void 0:t.jurusan)||"",className:(t==null?void 0:t.className)||"",platform:"ios_seb",status:"completed",examTitle:m,totalQuestions:d,totalAnswered:c,violationCount:g,endTime:a,submittedAt:a},{merge:!0});const $=Object.entries(x).map(([r,b])=>{const j=p(f,"exam_sessions",k,"answers",`${s}_${r}`);return y(j,{question_id:r,answer:b||"",timestamp:a})});await Promise.all($);try{await I.clearExamAnswers(n)}catch{}localStorage.setItem(`exam_submitted_${n}`,"true"),window.appRouter.navigate("/post-exam",{examId:n,courseName:m})}catch(a){console.error("Submit error:",a),u.textContent="Gagal mengumpulkan. Periksa koneksi dan coba lagi.",u.style.display="block",i.disabled=!1,i.textContent="📤 Kumpulkan Sekarang"}}),h.addEventListener("click",()=>{sessionStorage.setItem(`back_to_exam_${n}`,"true"),window.appRouter.goBack()}),o}function E(){}export{E as onUnmount,D as render};
