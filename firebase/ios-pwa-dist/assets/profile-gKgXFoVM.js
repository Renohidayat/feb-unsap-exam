import{A as p}from"./index-C9uGEmnd.js";function g(t){const i=parseInt(t)||0;return i<=0?"-":i<=2?"I":i<=4?"II":i<=6?"III":"IV"}async function f(){var a,r;const t=p.getProfile();if(!t)return window.appRouter.navigate("/login"),null;const i=((r=(a=t.displayName)==null?void 0:a[0])==null?void 0:r.toUpperCase())||"M",d=g(t.semester),o=document.createElement("div");o.className="screen",o.style.paddingBottom="70px",o.innerHTML=`
        <header style="background:#1A237E; color:white; padding:16px; margin:-16px -16px 16px;">
            <h2 style="margin:0; font-size:18px;">Profil Mahasiswa</h2>
        </header>

        <!-- Avatar -->
        <div style="text-align:center; margin-bottom:20px;">
            <div style="width:80px; height:80px; background:#1A237E; border-radius:50%; display:inline-flex; align-items:center; justify-content:center; font-size:36px; font-weight:bold; color:white; margin-bottom:12px;">${i}</div>
            <h2 style="margin:0 0 4px; font-size:18px;">${t.displayName}</h2>
            <span style="background:#e8eaf6; color:#1A237E; padding:4px 14px; border-radius:20px; font-size:13px; font-weight:600;">NIM: ${t.nim}</span>
        </div>

        <!-- Informasi Akademik -->
        <div style="margin-bottom:16px;">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px; padding:0 4px;">
                <span style="font-size:14px;">&#127979;</span>
                <span style="font-size:13px; font-weight:bold; color:#1A237E; letter-spacing:0.5px;">INFORMASI AKADEMIK</span>
            </div>
            <div style="background:white; border-radius:12px; border:1px solid #e0e0e0; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,0.06);">
                ${e("Program Studi",t.jurusan||"-")}
                ${n()}
                ${e("Semester",`Semester ${t.semester||"-"}`)}
                ${n()}
                ${e("Tingkat",d)}
                ${n()}
                ${e("Kelas",t.className||"-")}
                ${n()}
                ${e("Angkatan",t.angkatan||"-")}
                ${n()}
                ${e("Status",`<span style="color:${(t.status||"aktif").toLowerCase()==="aktif"?"#2e7d32":"#c62828"}; font-weight:bold;">${t.status||"Aktif"}</span>`)}
            </div>
        </div>

        <!-- Informasi Akun -->
        <div style="margin-bottom:24px;">
            <div style="display:flex; align-items:center; gap:6px; margin-bottom:8px; padding:0 4px;">
                <span style="font-size:14px;">&#127981;</span>
                <span style="font-size:13px; font-weight:bold; color:#1A237E; letter-spacing:0.5px;">INFORMASI AKUN</span>
            </div>
            <div style="background:white; border-radius:12px; border:1px solid #e0e0e0; overflow:hidden; box-shadow:0 1px 4px rgba(0,0,0,0.06);">
                ${e("NIM",t.nim)}
                ${n()}
                ${e("Tanggal Lahir",t.tanggalLahir||"-")}
                ${n()}
                ${e("Email",t.email||"-")}
            </div>
        </div>

        <!-- Logout -->
        <button id="logout-btn" style="width:100%; padding:14px; border:2px solid #c62828; border-radius:12px; background:white; color:#c62828; font-size:15px; font-weight:bold; cursor:pointer;">&#x1F6AA; Keluar</button>

        <p style="text-align:center; font-size:11px; color:#bbb; margin-top:20px;">FEB UNSAP Exam System v1.1.0</p>
    `;function e(s,l){return`<div style="display:flex; padding:13px 16px; font-size:13px; align-items:flex-start;">
            <span style="width:130px; flex-shrink:0; color:#888;">${s}</span>
            <span style="color:#555; margin:0 6px;">:</span>
            <span style="flex:1; font-weight:600; color:#212121;">${l}</span>
        </div>`}function n(){return'<div style="height:1px; background:#f5f5f5; margin:0 16px;"></div>'}return o.querySelector("#logout-btn").addEventListener("click",async()=>{confirm("Apakah Anda yakin ingin keluar dari akun ini?")&&await p.logout()}),o}function u(){}export{u as onUnmount,f as render};
