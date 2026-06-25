import{A as m,T as w,s as f,f as h,d as p}from"./index-C9uGEmnd.js";import{L as S}from"./indexeddb-BRZMScoD.js";async function E(t){const n=(t==null?void 0:t.examId)||"",l=(t==null?void 0:t.courseName)||"Ujian",r=parseInt((t==null?void 0:t.totalQuestions)||"0"),d=parseInt((t==null?void 0:t.answeredCount)||"0"),u=parseInt((t==null?void 0:t.violations)||"0"),x=(t==null?void 0:t.answers)||{},e=m.getProfile(),s=(e==null?void 0:e.nim)||m.getCurrentUser()||"",o=document.createElement("div");o.className="screen center-content",o.innerHTML=`
        <div class="card" style="width:100%; max-width:420px; padding:24px;">
            <div style="text-align:center; margin-bottom:20px;">
                <div style="font-size:56px; margin-bottom:12px;">&#10067;</div>
                <h2 style="margin:0 0 8px;">Kumpulkan Ujian?</h2>
                <p style="color:#666; font-size:14px; margin:0;">Anda tidak bisa kembali mengerjakan soal setelah dikumpulkan.</p>
            </div>

            <div style="background:#fff8e1; border:1px solid #ffe082; border-radius:10px; padding:16px; margin-bottom:20px;">
                <p style="margin:0 0 8px; font-weight:bold; font-size:14px;">Ringkasan Jawaban:</p>
                <div style="font-size:14px; color:#555; line-height:1.9;">
                    <div>&#128221; Soal Terjawab: <strong>${d} dari ${r}</strong></div>
                    <div>&#128683; Soal Belum Dijawab: <strong>${r-d}</strong></div>
                    <div>&#9888;&#65039; Pelanggaran Tercatat: <strong>${u}</strong></div>
                </div>
            </div>

            <p id="submit-error" style="color:red; font-size:13px; display:none; margin-bottom:12px;"></p>

            <button id="confirm-btn" class="btn btn-primary" style="margin-bottom:10px; background:#1A237E;">&#128228; Kumpulkan Sekarang</button>
            <button id="back-btn" class="btn btn-secondary">Kembali ke Soal</button>
        </div>
    `;const i=o.querySelector("#confirm-btn"),k=o.querySelector("#back-btn"),c=o.querySelector("#submit-error");return i.addEventListener("click",async()=>{i.disabled=!0,i.innerHTML='<span class="spinner" style="width:18px; height:18px; border-width:2px; margin-right:8px;"></span> Mengumpulkan...',c.style.display="none";try{const a=w.now(),y=(t==null?void 0:t.sessionId)||`${n}_${s}`,b={};Object.entries(x).forEach(([g,v])=>{b[g]=v||""}),await f(h(p,"exam_sessions",y),{examId:n,userId:s,nim:s,studentName:(e==null?void 0:e.displayName)||s,jurusan:(e==null?void 0:e.jurusan)||"",className:(e==null?void 0:e.className)||"",platform:"ios_seb",status:"submitted",examTitle:l,answers:b,totalQuestions:r,answeredCount:d,violationCount:u,endTime:a,submittedAt:a},{merge:!0});try{await S.clearExam(n)}catch{}localStorage.setItem(`exam_submitted_${n}`,"true"),window.appRouter.navigate("/post-exam",{examId:n,courseName:l})}catch(a){console.error("Submit error:",a),c.textContent="Gagal mengumpulkan. Periksa koneksi dan coba lagi.",c.style.display="block",i.disabled=!1,i.textContent="📤 Kumpulkan Sekarang"}}),k.addEventListener("click",()=>{sessionStorage.setItem(`back_to_exam_${n}`,"true"),window.appRouter.goBack()}),o}function T(){}export{T as onUnmount,E as render};
