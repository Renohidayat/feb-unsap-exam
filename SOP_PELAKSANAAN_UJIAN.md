# 📋 SOP & Alur Pelaksanaan Ujian (Berdasarkan Role/Peran)

Sistem Informasi Ujian FEB UNSAP dibangun dengan memisahkan hak akses dan tanggung jawab agar proses berjalan teratur. Dokumen ini dibagi menjadi dua bagian: **Alur Kerja Berdasarkan Role** dan **Kronologi Pelaksanaan Ujian**.

---

## 🎭 BAGIAN 1: Alur Kerja Berdasarkan Role (Peran)

Sistem membagi pengguna menjadi 3 tingkatan peran (role) utama, di mana masing-masing memiliki alur kerja yang spesifik:

### 1. 🏢 Admin Fakultas / Super Admin
Bertanggung jawab atas manajemen master data dan persiapan sistem jauh hari sebelum ujian dimulai.
**Alur Kerja (Tugas Utama):**
*   **Manajemen Data Induk:** Mengunggah dan mengelola data Mahasiswa, Dosen/Pengawas, Mata Kuliah, dan Ruangan.
*   **Manajemen Bank Soal:** Membuat bank soal, mengatur bobot nilai, dan memasukkan kunci jawaban ke dalam sistem.
*   **Penjadwalan (Scheduling):** Membuat jadwal ujian di menu *Exam Schedule*, menentukan mata kuliah apa yang diujikan, jam mulai, durasi (misal 90 menit), dan menetapkan siapa pengawasnya.
*   **Hak Akses Tertinggi:** Memiliki kemampuan untuk mereset *password* atau mengubah hak akses (*custom claims*) dosen/pengawas di dalam sistem.

### 2. 👨‍🏫 Dosen / Pengawas Ruangan
Bertanggung jawab sebagai eksekutor di lapangan pada hari H ujian. Mereka memegang kendali atas ruang ujian fisik dan virtual.
**Alur Kerja (Tugas Utama):**
*   **Aktivasi Ujian:** Menjelang ujian dimulai, mengubah status jadwal dari **`Scheduled`** menjadi **`Active`** agar tombol "Mulai" terbuka di HP mahasiswa.
*   **Live Monitoring:** Menjaga antarmuka *Dashboard* untuk memantau indikator *Online/Offline* dan peringatan *Anti-Cheat* (jika ada mahasiswa yang membuka aplikasi lain).
*   **Penanganan Masalah (Troubleshooting):** Mengeluarkan "Kode Keterlambatan" *(Late Access Code)* bagi mahasiswa yang telat masuk ruangan.
*   **Penyelesaian & Administrasi:** Mengubah status ujian menjadi **`Completed`**, mengeklik "Auto-Detect Absensi", lalu men-download PDF Berita Acara untuk ditandatangani.

### 3. 🎓 Mahasiswa (Peserta Ujian)
Bertindak sebagai pengguna akhir yang hanya fokus mengerjakan ujian dengan integritas.
**Alur Kerja (Tugas Utama):**
*   **Autentikasi:** Melakukan login menggunakan NIM dan Tanggal Lahir (Tanpa perlu mengingat password rumit).
*   **Standby:** Bersiap di halaman *Pre-Exam* menunggu ujian diaktifkan oleh pengawas.
*   **Pengerjaan Ujian:** Menjawab soal pilihan ganda / essay. Sistem *heartbeat* akan secara diam-diam memastikan koneksi mahasiswa selalu terhubung ke server setiap 10 detik.
*   **Kepatuhan Aturan:** Tidak boleh memencet tombol *Home* atau keluar aplikasi. Jika melanggar, aplikasi akan merekam dan melaporkan *Violation Level* ke layar pengawas.
*   **Penyelesaian:** Menekan tombol Submit atau menunggu batas waktu habis agar jawaban terkumpul otomatis (*auto-submit*).

---

## 🕒 BAGIAN 2: Kronologi Pelaksanaan Ujian (SOP Sinkronisasi Role)

Ini adalah alur sinkronisasi bagaimana ketiga peran di atas bekerja sama dalam satu waktu pada hari H pelaksanaan ujian.

### 🔹 FASE 1: Pra-Ujian (H-7 hingga H-1)
1. **[Admin Fakultas]** masuk ke Web Admin.
2. Memastikan data mahasiswa sudah benar, lalu memasukkan jadwal ujian dan menugaskan **[Pengawas]**.
3. Status ujian saat ini adalah **`Scheduled`**.

### 🔹 FASE 2: Memasuki Ruangan & Persiapan (H-10 Menit)
1. **[Mahasiswa]** memasuki ruangan dan *Login* ke aplikasi (Android APK / iOS PWA). Tombol "Mulai" di HP mereka belum bisa ditekan.
2. **[Pengawas]** duduk di meja depan, membuka laptop, *Login* ke Web Admin, dan membuka menu **Live Monitoring**.
3. **[Pengawas]** memastikan seluruh nama mahasiswa di ruangan muncul di layar monitor (meski masih berstatus *Offline*).

### 🔹 FASE 3: Detik-Detik Ujian Dimulai
1. **[Pengawas]** pergi ke menu **Exam Schedule**, memilih mata kuliah tersebut, dan mengubah statusnya menjadi **`Active`**.
2. **[Sistem Backend]** langsung mengirimkan *Push Notification* secara masif (FCM) ke semua HP **[Mahasiswa]**.
3. Tombol di HP **[Mahasiswa]** otomatis terbuka. Mahasiswa menekan tombol "Mulai Ujian" dan langsung membaca soal pertama.

### 🔹 FASE 4: Pengawasan & Penanganan Masalah (Selama Ujian)
1. **[Mahasiswa]** mengerjakan soal. Sistem mengirimkan detak jantung (*heartbeat*) tiap 10 detik.
2. **[Pengawas]** melihat titik indikator di *Live Monitoring* berubah menjadi 🟢 Hijau.
3. *Kasus 1 (Kecurangan):* Jika **[Mahasiswa]** diam-diam membuka WhatsApp, indikator di laptop **[Pengawas]** akan berbunyi dan berubah menjadi ⚠️ Kuning/Merah. **[Pengawas]** langsung menegur mahasiswa bersangkutan.
4. *Kasus 2 (Keterlambatan):* Ada **[Mahasiswa]** yang telat datang. Karena ujian sudah "Active", aplikasinya terkunci. Ia meminta *Kode Akses Keterlambatan* ke **[Pengawas]**. **[Pengawas]** memberikan kode 6 digit agar mahasiswa tersebut bisa menyusul.

### 🔹 FASE 5: Mengakhiri Ujian
1. Waktu mundur (misal 90 menit) di HP **[Mahasiswa]** mencapai angka `00:00`.
2. HP **[Mahasiswa]** menutup sesi secara otomatis dan mengirim jawaban akhir ke Firebase (*Auto-Submit*).
3. **[Pengawas]** mengubah status ujian di Web Admin dari `Active` menjadi **`Completed`**.

### 🔹 FASE 6: Pasca Ujian (Rekap Absensi Otomatis)
1. **[Pengawas]** masuk ke menu **Absensi & Berita Acara**.
2. **[Pengawas]** menekan tombol **"Auto-Detect"**. Sistem secara instan mencentang (Hadir) untuk semua **[Mahasiswa]** yang memiliki jejak digital mengerjakan ujian tadi.
3. **[Pengawas]** mengisi catatan laporan, mengklik Simpan, lalu men-download PDF Berita Acara resmi.
4. **[Pengawas]** menandatangani dokumen PDF (setelah diprint) dan menyerahkannya ke **[Admin Fakultas]**.
5. Proses ujian selesai 100%.
