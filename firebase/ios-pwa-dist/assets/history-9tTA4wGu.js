import{A as F,q as H,c as N,d as D,w as B,i as R,a as _}from"./index-DCLTIvpP.js";function G(a){const e=typeof a=="number"?a:parseFloat(a);return isNaN(e)||e<0?"-":e>=80?"A":e>=70?"B":e>=60?"C":e>=50?"D":"E"}function P(a){switch(a){case"A":return"#16a34a";case"B":return"#2563eb";case"C":return"#d97706";case"D":return"#ea580c";case"E":return"#dc2626";default:return"#64748b"}}let n=null;async function W(){const a=F.getProfile();if(!a)return window.appRouter.navigate("/login"),null;const e=document.createElement("div");e.className="screen",e.style.paddingBottom="calc(80px + env(safe-area-inset-bottom))",e.innerHTML=`
        <!-- Header Gradasi Bulat -->
        <header class="app-header" style="background: linear-gradient(135deg, #090722, #ee9108); color: white; padding: 24px 20px 48px !important; margin: -16px -16px -40px; border-bottom: none !important; border-radius: 0 0 30px 30px; position: relative; overflow: hidden; box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);">
            <!-- Diagonal Background Pills inside Header -->
            <div class="diagonal-pill" style="width: 250px; height: 35px; top: -10px; left: -50px; opacity: 0.08;"></div>
            <div class="diagonal-pill" style="width: 300px; height: 45px; top: 80px; right: -50px; opacity: 0.08;"></div>

            <div style="z-index:2; position:relative;">
                <p style="margin:0 0 2px; font-size:11px; opacity:0.7; color:white; font-weight:500;">${a.displayName||"Mahasiswa"} · NIM: ${a.nim}</p>
                <h2 style="margin:0; font-size:18px; font-weight:800; color:white; text-transform:none; letter-spacing: -0.3px;">Riwayat Ujian</h2>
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
    `;const d=e.querySelector("#history-list"),k=o=>{if(o.empty){d.innerHTML=`
                <div style="text-align:center; padding:40px 16px; color:#888; background:white; border-radius:16px;">
                    <div style="font-size:48px; margin-bottom:12px;">📄</div>
                    <p style="font-size:14px; font-weight:500;">Belum ada riwayat ujian.</p>
                </div>
            `;return}let r=0,s=0,l=0;const L=o.docs.length;o.docs.forEach(y=>{const t=y.data(),i=t.violationCount||t.total_violations||0,x=t.nilai_akhir??t.total_score;if(i===0&&l++,x!=null){const p=parseFloat(x);!isNaN(p)&&p>=0&&(r+=p,s++)}});const j=s>0?Math.round(r/s):0;e.querySelector("#stat-avg").textContent=s>0?j:"-",e.querySelector("#stat-total").textContent=L,e.querySelector("#stat-clean").textContent=l,d.innerHTML="",o.docs.forEach(y=>{var T,C,A;const t=y.data();let i=null;(T=t.submittedAt)!=null&&T.toDate?i=t.submittedAt.toDate():(C=t.endTime)!=null&&C.toDate?i=t.endTime.toDate():(A=t.startTime)!=null&&A.toDate&&(i=t.startTime.toDate());const x=["Min","Sen","Sel","Rab","Kam","Jum","Sab"],p=["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agt","Sep","Okt","Nov","Des"];let S="-",M="-";i&&(S=`${x[i.getDay()]}, ${i.getDate()} ${p[i.getMonth()]} ${i.getFullYear()}`,M=`${i.getHours().toString().padStart(2,"0")}.${i.getMinutes().toString().padStart(2,"0")} WIB`);const q=t.status==="submitted"||t.status==="completed"?"Terkumpul":t.status||"-",E=t.status==="submitted"||t.status==="completed"?"#16a34a":"#ea580c",u=t.violationCount||t.total_violations||0;let h="🟢",m="Bersih",b="#16a34a";u>=3?(h="🔴",m="Kritis",b="#dc2626"):u>0&&(h="🟡",m="Warning",b="#d97706");const w=t.nilai_published===!0,c=t.nilai_akhir??t.total_score??null,g=t.grading_status||"belum_dinilai",$=G(c),I=w&&c!=null?$:"-",f=w&&c!=null?P($):"#64748b";let z="";w&&c!=null?z=`
                    <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px; margin-top:12px; display:flex; justify-content:space-around; align-items:center;">
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Nilai Akhir</div>
                            <div style="font-size:22px; font-weight:bold; color:var(--primary-color);">${c}</div>
                        </div>
                        <div style="width:1px; height:32px; background:#e2e8f0;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Huruf</div>
                            <div style="font-size:22px; font-weight:bold; color:${f};">${$}</div>
                        </div>
                        <div style="width:1px; height:32px; background:#e2e8f0;"></div>
                        <div style="text-align:center;">
                            <div style="font-size:10px; color:#64748b; font-weight:500;">Status</div>
                            <div style="font-size:12px; font-weight:bold; color:${g==="finalized"?"#16a34a":"#d97706"};">
                                ${g==="finalized"?"Final":g==="graded"?"Draft":"Proses"}
                            </div>
                        </div>
                    </div>`:z=`<div style="background:#f8fafc; border-radius:10px; padding:10px; margin-top:12px; text-align:center; font-size:11.5px; color:#94a3b8; border:1px dashed #e2e8f0;">⏳ ${g==="finalized"?"Nilai belum dipublikasi":g==="graded"?"Sedang dikoreksi dosen":"Menunggu koreksi dosen"}</div>`;const v=document.createElement("div");v.className="card",v.style.cssText="margin-bottom:14px; padding:0; border-radius:16px; border:1px solid rgba(226, 232, 240, 0.8); box-shadow:0 4px 12px rgba(0,0,0,0.03); overflow:hidden;",v.innerHTML=`
                <!-- Top Color Indicator line -->
                <div style="height:4px; background:linear-gradient(to right, ${u>0?"#f97316, #fdba74":"#10b981, #6ee7b7"});"></div>
                
                <div style="padding:16px;">
                    <div style="display:flex; gap:12px; align-items:flex-start;">
                        <!-- Grade circle badge -->
                        <div style="width:48px; height:48px; border-radius:50%; border:2px solid ${f}; background:${f}10; display:flex; align-items:center; justify-content:center; flex-shrink:0; font-size:18px; font-weight:bold; color:${f};">
                            ${I}
                        </div>
                        
                        <div style="flex:1;">
                            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
                                <h3 style="margin:0 0 3px; font-size:14.5px; font-weight:700; color:#1e293b; line-height:1.4;">${t.examTitle||t.courseName||"Ujian"}</h3>
                                <span style="color:${E}; font-weight:bold; font-size:11.5px; flex-shrink:0; text-transform:uppercase; letter-spacing:0.5px;">${q}</span>
                            </div>
                            <p style="margin:0 0 8px; font-size:11.5px; color:#64748b; font-weight:500;">${t.courseCode||""} ${t.lecturerName?"• "+t.lecturerName:""}</p>
                            
                            <div style="font-size:12px; color:#475569; line-height:1.8;">
                                <div>📅 ${S}</div>
                                <div>⏱️ ${M}</div>
                                <div style="color:${b}; font-weight:500;">${h} Integritas: ${m} (${u} Pelanggaran)</div>
                            </div>
                        </div>
                    </div>
                    ${z}
                </div>
            `,d.appendChild(v)})};try{const o=H(N(D,"exam_sessions"),B("userId","==",a.nim),R("submittedAt","desc"));n=_(o,r=>{k(r)},r=>{console.warn("[History] OrderBy submittedAt failed, fallback to nim:",r);const s=H(N(D,"exam_sessions"),B("nim","==",a.nim));n&&n(),n=_(s,l=>{k(l)},l=>{d.innerHTML=`<div style="color:var(--error-color); padding:16px; text-align:center; font-weight:500;">Gagal memuat riwayat: ${l.message}</div>`})})}catch(o){console.error(o),d.innerHTML=`<div style="color:var(--error-color); padding:16px; text-align:center; font-weight:500;">Gagal memuat riwayat: ${o.message}</div>`}return e}function K(){n&&(n(),n=null)}export{K as onUnmount,W as render};
