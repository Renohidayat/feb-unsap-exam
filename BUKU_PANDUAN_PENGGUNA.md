# 📖 Buku Panduan Pengguna: Sistem Ujian & Absensi FEB UNSAP

Selamat datang di Panduan Penggunaan Sistem Ujian & Absensi Terintegrasi Fakultas Ekonomi dan Bisnis, Universitas Sebelas April (FEB UNSAP). Buku panduan ini disusun agar mudah dipahami, terstruktur, dan dapat menjadi acuan utama saat menjalankan aplikasi ini.

Panduan ini dibagi menjadi 2 bagian utama: **Untuk Pengawas/Admin** (Pengguna Web) dan **Untuk Mahasiswa** (Pengguna Aplikasi Mobile).

---

## 📌 Daftar Isi
1. [Panduan Untuk Pengawas & Admin (Web Panel)](#-bagian-1-panduan-untuk-pengawas--admin-web)
    - [Login & Akses Sistem](#1-login--akses-sistem)
    - [Menjadwalkan & Mengaktifkan Ujian](#2-menjadwalkan--mengaktifkan-ujian)
    - [Live Monitoring (Memantau Ujian & Kecurangan)](#3-live-monitoring-memantau-ujian--kecurangan)
    - [Rekap Absensi & Cetak Berita Acara](#4-rekap-absensi--cetak-berita-acara)
2. [Panduan Untuk Mahasiswa (Aplikasi Mobile)](#-bagian-2-panduan-untuk-mahasiswa-aplikasi-mobile)
    - [Cara Login ke Aplikasi](#1-cara-login-ke-aplikasi)
    - [Masuk ke Sesi Ujian](#2-masuk-ke-sesi-ujian)
    - [Aturan Pengerjaan & Anti-Cheat](#3-aturan-pengerjaan--anti-cheat)

---

# 👨‍🏫 BAGIAN 1: Panduan Untuk Pengawas & Admin (Web)

Bagian ini ditujukan untuk Dosen, Pengawas Ujian, dan Admin Fakultas yang mengoperasikan sistem melalui komputer/laptop.

### 1. Login & Akses Sistem
1. Buka browser (disarankan Google Chrome atau Mozilla Firefox).
2. Akses tautan (URL) portal admin FEB UNSAP.
3. Masukkan **Email** dan **Kata Sandi (Password)** Anda di halaman login.
4. Klik tombol **Masuk**. Setelah berhasil, Anda akan diarahkan ke halaman *Dashboard* (Beranda).

### 2. Menjadwalkan & Mengaktifkan Ujian
Untuk mengelola ujian, navigasikan ke menu **Jadwal Ujian (Exam Schedule)**.
1. **Membuat Jadwal Baru:** Klik tombol "Tambah Ujian". Isi data mata kuliah, kelas, ruangan, nama pengawas, jam mulai, dan durasi ujian.
2. **Mengubah Status Ujian:** 
   - Awalnya, status ujian adalah **`Scheduled`** (Terdjadwal). Mahasiswa hanya bisa melihat jadwal, namun belum bisa membuka soal.
   - Pada jam ujian yang telah ditentukan, ubah status ujian menjadi **`Active`** (Berlangsung). 
   - *Penting:* Begitu status diubah ke `Active`, sistem akan otomatis mengirimkan **Notifikasi (Push Notification)** ke seluruh *handphone* mahasiswa di kelas tersebut bahwa ujian telah dimulai!
3. **Mengakhiri Ujian:** Setelah durasi habis, ubah status menjadi **`Completed`** (Selesai).

### 3. Live Monitoring (Memantau Ujian & Kecurangan)
Ini adalah fitur utama untuk mengawasi ribuan mahasiswa dari satu layar.
1. Masuk ke menu **Live Monitoring**.
2. Pilih mata kuliah/ujian yang sedang **`Active`**.
3. Di halaman ini, Anda akan melihat daftar mahasiswa beserta status mereka:
   - 🟢 **Online/Active:** Mahasiswa sedang berada di dalam aplikasi dan sedang mengerjakan ujian. Sistem selalu menerima detak jantung (*heartbeat*) dari *handphone* mereka setiap 10 detik.
   - 🔴 **Offline/Lost Connection:** Mahasiswa keluar dari aplikasi, menutup layar, atau koneksi internetnya putus.
   - ⚠️ **Peringatan Pelanggaran (Violation):** Jika indikator berubah menjadi kuning/merah dengan tanda peringatan, artinya mahasiswa tersebut **terdeteksi membuka aplikasi lain (seperti chat/browser)** saat ujian. Anda bisa menegur mahasiswa tersebut atau mendiskualifikasi sesuai kebijakan.
4. **Progress:** Anda juga dapat melihat sejauh mana soal sudah dijawab (misal: "30 / 50 Terjawab").

### 4. Rekap Absensi & Cetak Berita Acara
Pengawas tidak perlu lagi memanggil absen satu per satu di kelas.
1. Buka menu **Absensi & Berita Acara**.
2. Pada *dropdown* yang tersedia, pilih Sesi Ujian yang baru saja selesai.
3. Klik tombol **"Auto-Detect dari Sesi Ujian"**. Sistem akan otomatis mencentang kehadiran (Hadir) untuk setiap mahasiswa yang memiliki rekam jejak mengerjakan (membuka) ujian tersebut.
4. Anda bisa menyesuaikan secara manual apabila ada mahasiswa yang berhalangan (pilih Sakit/Izin/Alpa).
5. Masukkan keterangan tambahan pada kolom "Catatan Laporan" (misal: "Ujian berjalan kondusif").
6. Klik **"Simpan Absensi"**, lalu klik **"Cetak Berita Acara (PDF)"**.
7. File PDF resmi yang dilengkapi KOP Surat FEB UNSAP, daftar hadir, dan kolom tanda tangan pengawas akan terunduh secara otomatis.

---

# 🎓 BAGIAN 2: Panduan Untuk Mahasiswa (Aplikasi Mobile)

Bagian ini ditujukan untuk Mahasiswa yang menggunakan aplikasi di HP Android (APK) atau di iPhone (iOS PWA).

### 1. Cara Login ke Aplikasi
1. Buka aplikasi **Ujian FEB UNSAP** di HP Anda.
2. Di halaman Login, Anda TIDAK memerlukan email atau pendaftaran baru.
3. Masukkan **NIM** Anda di kolom pertama.
4. Masukkan **Tanggal Lahir** (format DD/MM/YYYY) di kolom kedua.
5. Klik **Masuk/Login**. Sistem akan mencocokkan data Anda dengan database pusat fakultas.

### 2. Masuk ke Sesi Ujian
1. Setelah login, Anda akan masuk ke halaman *Dashboard* yang menampilkan jadwal ujian Anda hari ini.
2. Tunggu instruksi dari Pengawas. Jika pengawas sudah mengaktifkan ujian, akan muncul tombol **"Mulai Ujian"**.
3. **Bagi Mahasiswa yang Terlambat:**
   - Jika Anda terlambat masuk sementara teman-teman Anda sudah mulai mengerjakan, tombol Mulai mungkin akan terkunci.
   - Anda akan diminta memasukkan **"Kode Akses Terlambat"**.
   - Mintalah kode akses 6 digit tersebut langsung kepada pengawas di ruangan. Masukkan kode tersebut dengan benar (maksimal percobaan 3 kali agar tidak terkunci oleh sistem *anti-spam*).

### 3. Aturan Pengerjaan & Anti-Cheat
Sistem ini dilengkapi dengan teknologi keamanan (*Anti-Cheat*) yang ketat. Harap perhatikan hal-hal berikut:
1. **Jangan Keluar dari Aplikasi:** Selama mengerjakan ujian, JANGAN menekan tombol Home, berpindah ke aplikasi lain (seperti WhatsApp, Google, Calculator), atau melakukan *split-screen*.
2. **Sanksi:** Sistem dibekali *Background App Detection*. Begitu Anda keluar dari layar ujian meski sedetik, peringatan pelanggaran (Violation) akan dikirimkan secara *real-time* ke layar Pengawas.
3. **Koneksi Internet:** Pastikan koneksi internet stabil. Aplikasi akan terus mengirimkan *ping/heartbeat* ke server setiap 10 detik. Jika internet putus, pengawas akan melihat status Anda sebagai "Offline".
4. **Menyelesaikan Ujian:** Pastikan semua soal telah terjawab. Klik tombol **Submit (Selesai & Kumpulkan)** sebelum waktu ujian di sudut layar habis.
5. **Auto-Submit:** Jika waktu ujian dari pengawas habis, aplikasi akan menutup secara paksa dan jawaban Anda akan langsung terkirim apa adanya secara otomatis.

---

*Disusun oleh Tim IT Pengembangan Sistem FEB UNSAP*
*Dokumen ini bersifat panduan resmi.*
