# 📋 Changelog — Sistem Informasi Ujian & Absensi FEB UNSAP

Semua perubahan penting pada proyek ini akan didokumentasikan di file ini.

Format berdasarkan [Keep a Changelog](https://keepachangelog.com/id-ID/1.0.0/).

---

## [1.2.0] - 2026-09-02

### ✨ Ditambahkan (Added)
- **Halaman Tentang Tim** pada Web Admin Portal — menampilkan profil tim pengembang, peran, dan teknologi yang digunakan
- **CONTRIBUTORS.md** — dokumentasi lengkap kontributor proyek
- **CHANGELOG.md** — catatan perubahan versi proyek
- Badge status build dan versi pada README.md
- Section kontributor pada README.md

### 🔧 Diperbaiki (Fixed)
- Penambahan dokumentasi kode yang lebih lengkap
- Penambahan meta informasi proyek

### 📝 Dokumentasi
- Update README.md dengan badge dan section kontributor
- Penambahan panduan kontribusi di CONTRIBUTORS.md

---

## [1.1.0] - 2026-08-xx

### ✨ Ditambahkan (Added)
- Sistem grading/penilaian otomatis
- Filter jadwal ujian berdasarkan status
- SweetAlert2 untuk notifikasi interaktif di Web Admin
- Halaman panduan pengguna (GuidePage)

### 🔧 Diperbaiki (Fixed)
- Perbaikan sistem penilaian (grading system)
- Refinement filter jadwal ujian
- Implementasi SweetAlert2 menggantikan alert bawaan browser

---

## [1.0.1] - 2026-07-xx

### 🔧 Diperbaiki (Fixed)
- Backup dan stabilisasi versi iOS PWA sebelum refactoring modular
- Backup versi stabil aplikasi Android sebelum refactoring struktur folder

---

## [1.0.0] - 2026-07-xx

### 🎉 Rilis Awal (Initial Release)

#### Backend (Firebase)
- Custom Authentication dengan NIM & Tanggal Lahir
- Cloud Firestore sebagai database utama (Users, Exams, Sessions, Bank Soal)
- Realtime Database untuk heartbeat system & live monitoring
- Cloud Functions untuk Push Notification (FCM) dengan batch processing
- Security Rules & Composite Indexes optimization
- Rate Limiter untuk anti brute-force

#### Web Admin Portal
- Dashboard utama dengan KPI cards dan grafik real-time
- Live Monitoring pengawas dengan indikator status mahasiswa
- Manajemen mata kuliah, mahasiswa, dan bank soal
- Pembuatan dan penjadwalan ujian
- Sistem absensi digital terintegrasi
- Generator Berita Acara Ujian dalam PDF
- Laporan integritas dan detail pelanggaran
- Import data bulk via CSV/Excel
- Approval system untuk soal ujian
- Pengaturan sistem (role-based)

#### Android App (Flutter)
- Autentikasi mahasiswa (NIM + Tanggal Lahir)
- Dashboard ujian dengan status real-time
- Anti-cheat: Background App Detection
- Heartbeat system setiap 10 detik
- Push Notification via FCM
- Kiosk mode (immersive sticky)
- Offline-capable exam submission

#### iOS PWA
- Progressive Web App untuk ekosistem Apple
- Geofencing support
- Biometric verification
- Responsive design untuk iPhone & iPad
- Service Worker untuk offline functionality

---

<div align="center">
  <b>Maintained by Tim FEB UNSAP</b><br>
  <i>© 2026 Fakultas Ekonomi dan Bisnis, Universitas Sebelas April</i>
</div>
