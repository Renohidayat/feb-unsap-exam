import{A as k,T as p,s as h,f as S,d as $}from"./index-B6GS_Zxd.js";import{L as j}from"./indexeddb-BRZMScoD.js";async function E(t){const n=(t==null?void 0:t.examId)||"",u=(t==null?void 0:t.courseName)||"Ujian",d=parseInt((t==null?void 0:t.totalQuestions)||"0"),r=parseInt((t==null?void 0:t.answeredCount)||"0"),b=parseInt((t==null?void 0:t.violations)||"0"),y=(t==null?void 0:t.answers)||{},e=k.getProfile(),s=(e==null?void 0:e.nim)||k.getCurrentUser()||"",c=d-r,g=c>0,o=document.createElement("div");o.className="screen center-content",o.innerHTML=`
        <div class="card" style="width:100%; max-width:420px; padding:24px;">
            <div style="text-align:center; margin-bottom:20px;">
                <div style="font-size:56px; margin-bottom:12px;">&#10067;</div>
                <h2 style="margin:0 0 8px;">Kumpulkan Ujian?</h2>
                <p style="color:#666; font-size:14px; margin:0;">Anda tidak bisa kembali mengerjakan soal setelah dikumpulkan.</p>
            </div>

            <div style="background:#fff8e1; border:1px solid #ffe082; border-radius:10px; padding:16px; margin-bottom:20px;">
                <p style="margin:0 0 8px; font-weight:bold; font-size:14px;">Ringkasan Jawaban:</p>
                <div style="font-size:14px; color:#555; line-height:1.9;">
                    <div>&#128221; Soal Terjawab: <strong>${r} dari ${d}</strong></div>
                    <div>&#128683; Soal Belum Dijawab: <strong>${c}</strong></div>
                    <div>&#9888;&#65039; Pelanggaran Tercatat: <strong>${b}</strong></div>
                </div>
            </div>

            ${c>0?`
                <div style="background:#ffebee; border:1px solid #ffcdd2; border-radius:10px; padding:12px; margin-bottom:16px; text-align:center; color:#c62828; font-size:13px; font-weight:bold;">
                    ⚠️ Semua soal harus dijawab sebelum mengumpulkan ujian!
                </div>
            `:""}

            <p id="submit-error" style="color:red; font-size:13px; display:none; margin-bottom:12px;"></p>

            <button id="confirm-btn" class="btn btn-primary" style="margin-bottom:10px; background:${g?"#9e9e9e":"#1A237E"};" ${g?"disabled":""}>&#128228; Kumpulkan Sekarang</button>
            <button id="back-btn" class="btn btn-secondary">Kembali ke Soal</button>
        </div>
    `;const i=o.querySelector("#confirm-btn"),v=o.querySelector("#back-btn"),l=o.querySelector("#submit-error");return i.addEventListener("click",async()=>{i.disabled=!0,i.innerHTML='<span class="spinner" style="width:18px; height:18px; border-width:2px; margin-right:8px;"></span> Mengumpulkan...',l.style.display="none";try{const a=p.now(),w=(t==null?void 0:t.sessionId)||`${n}_${s}`,m={};Object.entries(y).forEach(([x,f])=>{m[x]=f||""}),await h(S($,"exam_sessions",w),{examId:n,userId:s,nim:s,studentName:(e==null?void 0:e.displayName)||s,jurusan:(e==null?void 0:e.jurusan)||"",className:(e==null?void 0:e.className)||"",platform:"ios_seb",status:"submitted",examTitle:u,answers:m,totalQuestions:d,answeredCount:r,violationCount:b,endTime:a,submittedAt:a},{merge:!0});try{await j.clearExam(n)}catch{}localStorage.setItem(`exam_submitted_${n}`,"true"),window.appRouter.navigate("/post-exam",{examId:n,courseName:u})}catch(a){console.error("Submit error:",a),l.textContent="Gagal mengumpulkan. Periksa koneksi dan coba lagi.",l.style.display="block",i.disabled=!1,i.textContent="📤 Kumpulkan Sekarang"}}),v.addEventListener("click",()=>{sessionStorage.setItem(`back_to_exam_${n}`,"true"),window.appRouter.goBack()}),o}function T(){}export{T as onUnmount,E as render};
