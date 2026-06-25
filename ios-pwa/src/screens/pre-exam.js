export async function render(params) {
    const examId = params?.examId || '';
    const courseName = params?.courseName || params?.name || '-';
    const prodi = params?.prodi || '-';
    const kelas = params?.kelas || params?.semester || '-';
    const tingkat = params?.tingkat || '-';
    const startTimeIso = params?.startTime || null;
    const durasiMenit = parseInt(params?.duration || '0');
    const sks = params?.sks || '-';
    const sifat = params?.sifatUjian || 'Tutup Buku';
    const dosen = params?.dosenName || '-';

    function formatHariTanggal(iso) {
        if (!iso) return '-';
        try {
            const d = new Date(iso);
            const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
            const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
            return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
        } catch { return '-'; }
    }

    function formatWaktu(iso, menit) {
        if (!iso) return '-';
        try {
            const d = new Date(iso);
            const end = new Date(d.getTime() + menit * 60000);
            const fmt = (x) => `${x.getHours().toString().padStart(2,'0')}.${x.getMinutes().toString().padStart(2,'0')}`;
            return `${fmt(d)} - ${fmt(end)} WIB`;
        } catch { return '-'; }
    }

    const container = document.createElement('div');
    container.className = 'screen';
    container.style.paddingBottom = '70px';
    container.innerHTML = `
        <header style="background:#1A237E; color:white; padding:16px; margin:-16px -16px 16px;">
            <h2 style="margin:0; font-size:18px;">Persiapan Ujian</h2>
            <p style="margin:4px 0 0; font-size:13px; opacity:0.8;">${courseName}</p>
        </header>

        <!-- Kartu Informasi Ujian -->
        <div style="background:white; border-radius:12px; border:1px solid #e0e0e0; margin-bottom:16px; overflow:hidden; box-shadow:0 2px 8px rgba(0,0,0,0.06);">
            <div style="background:#1A237E; color:white; padding:10px 16px; font-size:12px; font-weight:bold; letter-spacing:0.5px;">INFORMASI UJIAN</div>
            <div style="padding:0;">
                ${infoRow('Mata Kuliah', courseName)}
                ${divider()}
                ${infoRow('Program Studi / Kelas', `${prodi} / ${kelas}`)}
                ${divider()}
                ${infoRow('Tingkat / Semester', tingkat)}
                ${divider()}
                ${infoRow('Hari / Tanggal', formatHariTanggal(startTimeIso))}
                ${divider()}
                ${infoRow('Waktu / SKS', `${formatWaktu(startTimeIso, durasiMenit)} / ${sks} SKS`)}
                ${divider()}
                ${infoRow('Sifat Ujian', sifat)}
                ${divider()}
                ${infoRow('Dosen', dosen)}
            </div>
        </div>

        <!-- Peraturan -->
        <div style="background:#fff3e0; border:1px solid #ffcc80; border-radius:12px; padding:16px; margin-bottom:16px;">
            <p style="margin:0 0 8px; font-size:13px; font-weight:bold; color:#e65100;">PERHATIAN:</p>
            <ol style="margin:0; padding-left:18px; font-size:13px; color:#bf360c; line-height:1.7;">
                <li>Setelah masuk ujian, browser <strong>tidak bisa ditutup</strong> sampai ujian selesai.</li>
                <li>Setiap perpindahan tab atau minimize akan dicatat sebagai pelanggaran.</li>
                <li>Pelanggaran berulang dapat mengakibatkan ujian dihentikan oleh pengawas.</li>
            </ol>
        </div>

        <!-- Persetujuan -->
        <div style="background:white; border-radius:12px; border:1px solid #e0e0e0; padding:16px; margin-bottom:16px;">
            <label style="display:flex; align-items:flex-start; gap:12px; cursor:pointer;">
                <input type="checkbox" id="agree-cb" style="margin-top:3px; width:18px; height:18px; flex-shrink:0;">
                <span style="font-size:14px;">Saya mengerti dan menyetujui semua aturan di atas dan siap memulai ujian.</span>
            </label>
        </div>

        <button id="start-btn" class="btn btn-primary" disabled style="margin-bottom:12px;">Masuk Ujian</button>
        <button id="cancel-btn" class="btn btn-secondary">Kembali</button>
    `;

    function infoRow(label, value) {
        return `<div style="display:flex; padding:12px 16px; font-size:13px; align-items:flex-start;">
            <span style="width:140px; flex-shrink:0; color:#888;">${label}</span>
            <span style="color:#555; margin:0 6px;">:</span>
            <span style="font-weight:600; color:#212121; flex:1;">${value}</span>
        </div>`;
    }

    function divider() {
        return '<div style="height:1px; background:#f0f0f0; margin:0 16px;"></div>';
    }

    const agreeCb = container.querySelector('#agree-cb');
    const startBtn = container.querySelector('#start-btn');
    const cancelBtn = container.querySelector('#cancel-btn');

    // ── Cek apakah mahasiswa sudah pernah submit ujian ini ──
    const { AuthService } = await import('../services/auth.js');
    const { db } = await import('../services/firebase.js');
    const { doc: fsDoc, getDoc: fsGetDoc, collection, query, where, getDocs, limit } = await import('firebase/firestore');

    const nim = AuthService.getProfile()?.nim || '';
    let alreadySubmitted = false;

    if (nim && examId) {
        // Cek 1: Session ID konsisten examId_nim (cek langsung by doc ID - cepat)
        try {
            const sessionSnap = await fsGetDoc(fsDoc(db, 'exam_sessions', `${examId}_${nim}`));
            if (sessionSnap.exists()) {
                const st = sessionSnap.data().status || '';
                // locked = sedang/pernah dikerjakan tapi keluar sebelum submit
                // submitted/completed/kicked = sudah selesai
                if (st === 'submitted' || st === 'completed' || st === 'kicked' || st === 'locked') {
                    alreadySubmitted = true;
                }
            }
        } catch(e) {
            console.warn('[PreExam] Cek doc error:', e);
        }

        // Cek 2: Query koleksi (fallback untuk session lama)
        if (!alreadySubmitted) {
            try {
                const q = query(
                    collection(db, 'exam_sessions'),
                    where('examId', '==', examId),
                    where('nim', '==', nim),
                    limit(1)
                );
                const snap = await getDocs(q);
                if (!snap.empty) {
                    const st = snap.docs[0].data().status || '';
                    if (st === 'submitted' || st === 'completed' || st === 'kicked') {
                        alreadySubmitted = true;
                    }
                }
            } catch(e) {
                console.warn('[PreExam] Query error:', e);
            }
        }

        // Cek 3: localStorage backup
        if (!alreadySubmitted && localStorage.getItem(`exam_submitted_${examId}`) === 'true') {
            alreadySubmitted = true;
        }
    }

    // Jika sudah submit — blokir masuk lagi
    if (alreadySubmitted) {
        startBtn.disabled = true;
        startBtn.textContent = 'Ujian Sudah Dikumpulkan';
        startBtn.style.background = '#9e9e9e';
        agreeCb.parentElement.style.display = 'none';

        const blockMsg = document.createElement('div');
        blockMsg.style.cssText = 'background:#ffebee; border:1px solid #ef9a9a; border-radius:12px; padding:16px; margin-bottom:12px; text-align:center;';
        blockMsg.innerHTML = `
            <div style="font-size:32px; margin-bottom:8px;">&#x1F512;</div>
            <p style="font-weight:bold; color:#c62828; margin-bottom:6px;">Akses Ditolak</p>
            <p style="font-size:13px; color:#b71c1c;">
                Anda sudah mengumpulkan jawaban ujian ini.<br>
                Tidak diizinkan masuk kembali ke ujian yang sama.
            </p>
            <p style="font-size:11px; color:#e57373; margin-top:8px;">
                Jika ada masalah, hubungi pengawas ujian.
            </p>
        `;
        startBtn.parentElement.insertBefore(blockMsg, startBtn);

        cancelBtn.addEventListener('click', () => window.appRouter.navigate('/exam-dashboard'));
        return container;
    }

    agreeCb.addEventListener('change', () => {
        startBtn.disabled = !agreeCb.checked;
    });

    startBtn.addEventListener('click', () => {
        window.appRouter.navigate('/exam', { examId, ...params });
    });

    cancelBtn.addEventListener('click', () => {
        window.appRouter.goBack();
    });

    return container;
}

export function onUnmount() {}
