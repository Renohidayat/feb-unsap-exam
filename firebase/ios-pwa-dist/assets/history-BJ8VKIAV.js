import{A as _,q as h,c as b,d as $,w,i as C,g as z}from"./index-C9uGEmnd.js";async function L(){const s=_.getProfile();if(!s)return window.appRouter.navigate("/login"),null;const a=document.createElement("div");a.className="screen",a.style.paddingBottom="70px",a.innerHTML=`
        <header style="background:#1A237E; color:white; padding:16px; margin:-16px -16px 16px;">
            <h2 style="margin:0; font-size:18px;">Riwayat Ujian</h2>
            <p style="margin:4px 0 0; font-size:13px; opacity:0.8;">NIM: ${s.nim}</p>
        </header>
        <div id="history-list"><div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat riwayat...</div></div>
    `;const o=a.querySelector("#history-list");try{let n;try{const d=h(b($,"exam_sessions"),w("userId","==",s.nim),C("startTime","desc"));n=await z(d)}catch{const t=h(b($,"exam_sessions"),w("userId","==",s.nim));n=await z(t)}if(n.empty)return o.innerHTML=`<div style="text-align:center; padding:40px 16px; color:#888;">
                <div style="font-size:48px; margin-bottom:12px;">&#128196;</div>
                <p>Belum ada riwayat ujian.</p>
            </div>`,a;o.innerHTML="",n.docs.forEach(d=>{var v,y;const t=d.data(),i=(v=t.startTime)!=null&&v.toDate?t.startTime.toDate():null,c=(y=t.endTime)!=null&&y.toDate?t.endTime.toDate():null,S=["Min","Sen","Sel","Rab","Kam","Jum","Sab"],k=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"],M=i?`${S[i.getDay()]}, ${i.getDate()} ${k[i.getMonth()]} ${i.getFullYear()}`:"-",T=i&&c?`${i.getHours().toString().padStart(2,"0")}.${i.getMinutes().toString().padStart(2,"0")} - ${c.getHours().toString().padStart(2,"0")}.${c.getMinutes().toString().padStart(2,"0")} WIB`:"-",A=t.status==="submitted"||t.status==="completed"?"Terkumpul":t.status||"-",D=t.status==="submitted"||t.status==="completed"?"#2e7d32":"#e65100",u=t.violationCount||0;let p="&#128994;",g="Bersih";u>=3?(p="&#128308;",g="Kritis"):u>0&&(p="&#128993;",g="Warning");const H=t.nilai_published===!0,m=t.nilai_akhir??t.total_score??null,r=t.grading_status||"belum_dinilai",N=e=>e==null?"-":e>=80?"A":e>=70?"B":e>=60?"C":e>=50?"D":"E",B=e=>e==="A"?"#2e7d32":e==="B"?"#1565c0":e==="C"?"#e65100":e==="D"?"#bf360c":"#c62828",x=N(m);let f="";H&&m!=null?f=`
                    <div style="background:#e8eaf6; border:1px solid #c5cae9; border-radius:10px; padding:12px; margin-top:10px; display:flex; justify-content:space-around; align-items:center;">
                        <div style="text-align:center;">
                            <div style="font-size:11px; color:#888;">Nilai Akhir</div>
                            <div style="font-size:26px; font-weight:bold; color:#1A237E;">${m}</div>
                        </div>
                        <div style="width:1px; height:36px; background:#c5cae9;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:11px; color:#888;">Huruf</div>
                            <div style="font-size:26px; font-weight:bold; color:${B(x)};">${x}</div>
                        </div>
                        <div style="width:1px; height:36px; background:#c5cae9;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:11px; color:#888;">Status</div>
                            <div style="font-size:13px; font-weight:bold; color:${r==="finalized"?"#2e7d32":"#e65100"};">
                                ${r==="finalized"?"Final":r==="graded"?"Draft":"Proses"}
                            </div>
                        </div>
                    </div>`:f=`<div style="background:#f5f5f5; border-radius:10px; padding:10px; margin-top:10px; text-align:center; font-size:12px; color:#9e9e9e;">⏳ ${r==="finalized"?"Nilai belum dipublikasi":r==="graded"?"Sedang dikoreksi dosen":"Menunggu koreksi dosen"}</div>`;const l=document.createElement("div");l.className="card",l.style.marginBottom="12px",l.innerHTML=`
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px;">
                    <h3 style="margin:0; font-size:15px; flex:1;">${t.examTitle||t.courseName||"Ujian"}</h3>
                    <span style="color:${D}; font-weight:bold; font-size:12px; flex-shrink:0; margin-left:8px;">${A}</span>
                </div>
                <p style="margin:0 0 6px; font-size:12px; color:#666;">${t.courseCode||""} ${t.lecturerName?"• "+t.lecturerName:""}</p>
                <div style="font-size:12px; color:#666; line-height:1.8;">
                    <div>&#128197; ${M}</div>
                    <div>&#128336; ${T}</div>
                    <div>${p} Integritas: ${g} (${u} Pelanggaran)</div>
                </div>
                ${f}
            `,o.appendChild(l)})}catch(n){console.error(n),o.innerHTML=`<div style="color:red; padding:16px;">Gagal memuat riwayat: ${n.message}</div>`}return a}function j(){}export{j as onUnmount,L as render};
