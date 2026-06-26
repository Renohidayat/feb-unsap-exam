import{A as L,q as S,c as T,d as M,w as C,i as E,g as N}from"./index-C6arvetH.js";function R(i){const e=typeof i=="number"?i:parseFloat(i);return isNaN(e)||e<0?"-":e>=80?"A":e>=70?"B":e>=60?"C":e>=50?"D":"E"}function F(i){switch(i){case"A":return"#16a34a";case"B":return"#2563eb";case"C":return"#d97706";case"D":return"#ea580c";case"E":return"#dc2626";default:return"#64748b"}}async function J(){const i=L.getProfile();if(!i)return window.appRouter.navigate("/login"),null;const e=document.createElement("div");e.className="screen",e.style.paddingBottom="70px",e.innerHTML=`
        <!-- Header Gradasi Bulat -->
        <header class="app-header" style="background: linear-gradient(135deg, #090722, #ee9108); color: white; padding: 24px 20px 48px !important; margin: -16px -16px -40px; border-bottom: none !important; border-radius: 0 0 30px 30px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);">
            <!-- Diagonal Background Pills inside Header -->
            <div class="diagonal-pill" style="width: 250px; height: 35px; top: -10px; left: -50px; opacity: 0.08;"></div>
            <div class="diagonal-pill" style="width: 300px; height: 45px; top: 80px; right: -50px; opacity: 0.08;"></div>

            <div style="z-index:2; position:relative;">
                <p style="margin:0 0 2px; font-size:11px; opacity:0.7; color:white; font-weight:500;">${i.displayName||"Mahasiswa"} · NIM: ${i.nim}</p>
                <h2 style="margin:0; font-size:18px; font-weight:800; color:white; text-transform:none; letter-spacing: -0.3px;">📊 Riwayat Ujian</h2>
            </div>
        </header>

        <!-- Stats Card -->
        <div class="card" style="margin: 0 4px 16px; padding: 16px; border-radius:16px; box-shadow:0 8px 24px rgba(0,0,0,0.06); border:none; z-index:5; position:relative;">
            <div style="display:flex; justify-content:space-around; text-align:center;">
                <div style="flex:1;">
                    <div style="font-size:10px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Rata-rata</div>
                    <div id="stat-avg" style="font-size:18px; font-weight:bold; color:#16a34a;">-</div>
                    <div style="font-size:9.5px; color:#94a3b8; margin-top:2px;">nilai</div>
                </div>
                <div style="width:1px; height:40px; background:#e2e8f0; align-self:center;"></div>
                <div style="flex:1;">
                    <div style="font-size:10px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Terkumpul</div>
                    <div id="stat-total" style="font-size:18px; font-weight:bold; color:#ee9108;">0</div>
                    <div style="font-size:9.5px; color:#94a3b8; margin-top:2px;">ujian</div>
                </div>
                <div style="width:1px; height:40px; background:#e2e8f0; align-self:center;"></div>
                <div style="flex:1;">
                    <div style="font-size:10px; color:#64748b; font-weight:600; margin-bottom:4px; text-transform:uppercase; letter-spacing:0.5px;">Bersih</div>
                    <div id="stat-clean" style="font-size:18px; font-weight:bold; color:#3b82f6;">0</div>
                    <div style="font-size:9.5px; color:#94a3b8; margin-top:2px;">tanpa pelanggaran</div>
                </div>
            </div>
        </div>

        <div id="history-list" style="padding: 0 4px;">
            <div style="text-align:center;padding:40px 0;color:#888;"><div class="spinner" style="margin:0 auto 12px;"></div> Memuat riwayat...</div>
        </div>
    `;const p=e.querySelector("#history-list");try{let a;try{const n=S(T(M,"exam_sessions"),C("userId","==",i.nim),E("startTime","desc"));a=await N(n)}catch{const t=S(T(M,"exam_sessions"),C("userId","==",i.nim));a=await N(t)}if(a.empty)return p.innerHTML=`
                <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                    <div style="font-size:48px; margin-bottom:12px;">📄</div>
                    <p style="font-size:14px; font-weight:500;">Belum ada riwayat ujian.</p>
                </div>
            `,e;let w=0,c=0,$=0;const H=a.docs.length;a.docs.forEach(n=>{const t=n.data(),o=t.violationCount||t.total_violations||0,r=t.nilai_akhir??t.total_score;if(o===0&&$++,r!=null){const s=parseFloat(r);!isNaN(s)&&s>=0&&(w+=s,c++)}});const D=c>0?Math.round(w/c):0;e.querySelector("#stat-avg").textContent=c>0?D:"-",e.querySelector("#stat-total").textContent=H,e.querySelector("#stat-clean").textContent=$,p.innerHTML="",a.docs.forEach(n=>{var z,k;const t=n.data(),o=(z=t.startTime)!=null&&z.toDate?t.startTime.toDate():null,r=(k=t.endTime)!=null&&k.toDate?t.endTime.toDate():null,s=["Min","Sen","Sel","Rab","Kam","Jum","Sab"],_=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"],B=o?`${s[o.getDay()]}, ${o.getDate()} ${_[o.getMonth()]} ${o.getFullYear()}`:"-",A=o&&r?`${o.getHours().toString().padStart(2,"0")}.${o.getMinutes().toString().padStart(2,"0")} - ${r.getHours().toString().padStart(2,"0")}.${r.getMinutes().toString().padStart(2,"0")} WIB`:"-",j=t.status==="submitted"||t.status==="completed"?"Terkumpul":t.status||"-",q=t.status==="submitted"||t.status==="completed"?"#16a34a":"#ea580c",g=t.violationCount||t.total_violations||0;let f="🟢",v="Bersih",h="#16a34a";g>=3?(f="🔴",v="Kritis",h="#dc2626"):g>0&&(f="🟡",v="Warning",h="#d97706");const y=t.nilai_published===!0,d=t.nilai_akhir??t.total_score??null,l=t.grading_status||"belum_dinilai",m=R(d),I=y&&d!=null?m:"-",x=y&&d!=null?F(m):"#64748b";let b="";y&&d!=null?b=`
                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px; margin-top:12px; display:flex; justify-content:space-around; align-items:center;">
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Nilai Akhir</div>
                            <div style="font-size:22px; font-weight:bold; color:var(--primary-color);">${d}</div>
                        </div>
                        <div style="width:1px; height:32px; background:#e2e8f0;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Huruf</div>
                            <div style="font-size:22px; font-weight:bold; color:${x};">${m}</div>
                        </div>
                        <div style="width:1px; height:32px; background:#e2e8f0;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Status</div>
                            <div style="font-size:12px; font-weight:bold; color:${l==="finalized"?"#16a34a":"#d97706"};">
                                ${l==="finalized"?"Final":l==="graded"?"Draft":"Proses"}
                            </div>
                        </div>
                    </div>`:b=`<div style="background:#f8fafc; border-radius:10px; padding:10px; margin-top:12px; text-align:center; font-size:11.5px; color:#94a3b8; border:1px dashed #e2e8f0;">⏳ ${l==="finalized"?"Nilai belum dipublikasi":l==="graded"?"Sedang dikoreksi dosen":"Menunggu koreksi dosen"}</div>`;const u=document.createElement("div");u.className="card",u.style.cssText="margin-bottom:14px; padding:0; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03); overflow:hidden;",u.innerHTML=`
                <!-- Top Color Indicator line -->
                <div style="height:4px; background:linear-gradient(to right, ${g>0?"#f97316, #fdba74":"#10b981, #6ee7b7"});"></div>
                
                <div style="padding:16px;">
                    <div style="display:flex; gap:12px; align-items:flex-start;">
                        <!-- Grade circle badge -->
                        <div style="width:48px; height:48px; border-radius:50%; border:2px solid ${x}; background:${x}10; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:18px; font-weight:bold; color:${x};">
                            ${I}
                        </div>
                        
                        <div style="flex:1;">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                                <h3 style="margin:0 0 3px; font-size:14.5px; font-weight:700; color:#1e293b; line-height:1.4;">${t.examTitle||t.courseName||"Ujian"}</h3>
                                <span style="color:${q}; font-weight:bold; font-size:11.5px; flex-shrink:0; text-transform:uppercase; letter-spacing:0.5px;">${j}</span>
                            </div>
                            <p style="margin:0 0 8px; font-size:11.5px; color:#64748b; font-weight:500;">${t.courseCode||""} ${t.lecturerName?"• "+t.lecturerName:""}</p>
                            
                            <div style="font-size:12px; color:#475569; line-height:1.8;">
                                <div>📅 ${B}</div>
                                <div>⏱️ ${A}</div>
                                <div style="color:${h}; font-weight:500;">${f} Integritas: ${v} (${g} Pelanggaran)</div>
                            </div>
                        </div>
                    </div>
                    ${b}
                </div>
            `,p.appendChild(u)})}catch(a){console.error(a),p.innerHTML=`<div style="color:var(--error-color); padding:16px; text-align:center; font-weight:500;">Gagal memuat riwayat: ${a.message}</div>`}return e}function U(){}export{U as onUnmount,J as render};
