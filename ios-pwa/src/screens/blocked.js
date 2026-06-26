export async function render() {
    const container = document.createElement('div');
    container.className = 'screen-blocked';
    container.innerHTML = `
        <div style="font-size: 80px; margin-bottom: 24px; filter: drop-shadow(0 4px 12px rgba(0,0,0,0.3));">🚫</div>
        <h1 style="font-size: 26px; font-weight: 700; margin-bottom: 12px; letter-spacing: -0.5px; color: white;">Akses Ditolak</h1>
        <p style="font-size: 14.5px; opacity: 0.9; max-width: 340px; line-height: 1.6; margin-bottom: 32px; color: rgba(255,255,255,0.9);">
            Aplikasi ujian hanya dapat dibuka melalui penjelajah aman <strong>Safe Exam Browser (SEB)</strong> di perangkat iOS.
        </p>
        
        <div style="background: rgba(0, 0, 0, 0.2); border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 16px; padding: 20px; font-size: 13.5px; max-width: 350px; line-height: 1.7; text-align: left; margin: 0 auto;">
            <strong style="color: #ffb300; font-size: 14.5px; display: block; margin-bottom: 8px;">Langkah Akses Ujian:</strong>
            1. Unduh aplikasi <strong>Safe Exam Browser</strong> di App Store jika belum terinstal.<br>
            2. Dapatkan file konfigurasi resmi <strong>(.seb)</strong> dari pengawas atau portal ujian.<br>
            3. Ketuk berkas <strong>.seb</strong> tersebut untuk meluncurkan sistem <strong>SIPENA FEB</strong> secara otomatis.
        </div>

        <p style="margin-top: 32px; font-size: 11px; opacity: 0.5; color: white;">SIPENA FEB • Safe Exam System</p>
    `;

    return container;
}

export function onUnmount() {
}
