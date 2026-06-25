export async function render() {
    const container = document.createElement('div');
    container.className = 'screen-blocked';
    container.innerHTML = `
        <div style="font-size: 64px; margin-bottom: var(--spacing-md);">⛔</div>
        <h1>Akses Ditolak</h1>
        <p>Halaman ini hanya dapat diakses menggunakan aplikasi <strong>Safe Exam Browser (SEB)</strong>.</p>
        <p style="margin-top: var(--spacing-md); font-size: 14px;">Silakan buka ujian ini melalui file konfigurasi (.seb) yang telah disediakan oleh pengawas ujian Anda.</p>
    `;

    return container;
}

export function onUnmount() {
}
