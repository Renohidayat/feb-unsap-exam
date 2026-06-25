# 🏛️ CETAK BIRU ARSITEKTUR SISTEM — APLIKASI UAS FEB UNSAP

<!-- REVISED: Update versi ke v1.1.0 dan tanggal ke 15 Juni 2026, tambah SEB + PWA di stack -->
> **Versi**: 1.1.0 | **Tanggal**: 15 Juni 2026
> **Stack**: Flutter (Mobile Android) · Safe Exam Browser + PWA (iOS) · Web Admin Panel · Firebase (Backend)
> **Acuan Utama**: Dokumen "KONSEP KEAMANAN APK UAS" — 5 Fase Keamanan

---

## DAFTAR ISI

1. [Arsitektur Informasi & Screen Mapping (UI Flow)](#1-arsitektur-informasi--screen-mapping-ui-flow)
2. [Skema Basis Data Firebase Firestore](#2-skema-basis-data-firebase-firestore)
3. [Core Exam Engine & Offline-First Architecture](#3-core-exam-engine--offline-first-architecture)
4. [Diagram Alur Sistem (System Diagrams)](#4-diagram-alur-sistem)
5. [Konfigurasi Safe Exam Browser (SEB)](#5-konfigurasi-safe-exam-browser-seb)

---

# 1. ARSITEKTUR INFORMASI & SCREEN MAPPING (UI FLOW)

<!-- REVISED: Judul seksi diubah menjadi hybrid platform (Android Flutter APK + iOS SEB + PWA) -->
## 1.1 Aplikasi Mobile — Mahasiswa
**Android: Flutter APK | iOS: Safe Exam Browser (SEB) + PWA**

Seluruh alur halaman mahasiswa dirancang untuk mencerminkan **5 Fase Keamanan** secara berurutan. Mahasiswa tidak akan pernah melihat soal ujian sampai seluruh gerbang keamanan dilewati.

> [!IMPORTANT]
> **Platform Hybrid:**
> - **Android**: Menggunakan Flutter APK native (seperti semula, tidak ada perubahan)
> - **iOS**: Menggunakan **Safe Exam Browser (SEB)** dari ETH Zurich (gratis, open source, tersedia di App Store) + **Progressive Web App (PWA)** sebagai halaman ujian. SEB menangani keamanan & kiosk mode secara otomatis.

---

<!-- REVISED: Memisahkan alur Android (1.1.A) dan iOS SEB (1.1.B) -->
### 1.1.A — Android (Flutter APK) — Alur Lengkap

> Alur Android **tidak berubah** dari versi sebelumnya. Seluruh screen map, kiosk mode, FLAG_SECURE, dan mekanisme keamanan native Flutter tetap sama.

#### 📱 Peta Layar (Screen Map) — Alur Kronologis Android

| No | ID Layar | Nama Layar | Fase Keamanan | Deskripsi Fungsi |
|----|----------|------------|---------------|------------------|
| 1 | `SCR-M01` | **Splash Screen** | — | Logo FEB UNSAP + animasi loading. Background: inisialisasi SDK Firebase, pre-check koneksi. |
| 2 | `SCR-M02` | **OS Integrity Gate** | Fase 1.1 | Layar skrining otomatis. Menjalankan deteksi Root, Custom ROM, Developer Options, USB Debugging, dan Dual Apps. Jika gagal → `SCR-M02a` (Blocked Screen). |
| 3 | `SCR-M02a` | **Device Blocked Screen** | Fase 1.1 | Layar merah penuh. Pesan: "Perangkat Anda terdeteksi tidak aman. Hubungi pengawas." Tidak ada tombol navigasi. Dead-end. |
| 4 | `SCR-M03` | **Login Screen** | Fase 1.4 | Input: NIM (username) + Tanggal Lahir (password). Tombol "Masuk". Link bantuan. |
| 5 | `SCR-M04` | **Biometric Verification** | Fase 1.2 | Prompt Fingerprint (Android). Wajib cocok dengan biometrik terdaftar di perangkat. Jika gagal 3x → kembali ke `SCR-M03`. |
| 6 | `SCR-M05` | **Geofence & Network Check** | Fase 1.3 | Layar validasi GPS + koneksi jaringan kampus. Animasi radar. Status: ✅ GPS Valid / ❌ Di Luar Radius. ✅ Jaringan Kampus / ❌ Jaringan Tidak Dikenal. Tombol "Lanjutkan" hanya muncul jika keduanya ✅. |
| 7 | `SCR-M05a` | **Geofence Failure** | Fase 1.3 | Peta mini menampilkan posisi mahasiswa vs radius FEB UNSAP. Instruksi untuk berpindah lokasi. Auto-retry setiap 10 detik. |
| 8 | `SCR-M07` | **Dashboard Ujian** | — | Daftar mata kuliah ujian hari ini (kartu). Setiap kartu: Nama MK, Waktu Mulai, Durasi, Status (Belum Dimulai / Berlangsung / Selesai). Tombol "Mulai Ujian" (hanya aktif jika jadwal sudah masuk & semua Fase 1 lolos). |
| 9 | `SCR-M08` | **Pre-Exam Confirmation** | Fase 2 & 3 | Modal konfirmasi: "Anda akan memasuki mode ujian terkunci. Pastikan baterai cukup. Anda tidak akan bisa keluar sampai ujian selesai." Checkbox persetujuan + Tombol "Masuk Ujian". Saat tombol ditekan → Kiosk Mode diaktifkan. |
| 10 | `SCR-M09` | **Exam Screen (Layar Ujian Utama)** | Fase 2, 3, 4 | **Ini adalah layar inti.** Komponen: |
| | | | | — **Header**: Timer countdown (sinkron server), Nama MK, Nomor Soal (X/Total). |
| | | | | — **Body**: Teks soal (read-only, non-selectable) + Kolom jawaban esai (keyboard native, clipboard diblokir). |
| | | | | — **Footer**: Tombol Navigasi Soal (Prev/Next), Tombol "Tandai Soal", Tombol Kalkulator (floating). |
| | | | | — **Overlay Permanen**: Watermark dinamis (Nama + NIM + Tanggal) transparan di seluruh layar. |
| | | | | — **FLAG_SECURE aktif** (Android). |
| | | | | — Anti-mirroring, anti-overlay, anti-split-screen berjalan di background. |
| 11 | `SCR-M09a` | **Built-in Calculator (Overlay)** | Fase 4.9 | Kalkulator ilmiah floating (draggable). Bisa diminimalkan. Operasi: +, -, ×, ÷, √, %, pangkat, trigonometri. |
| 12 | `SCR-M09b` | **Soal Navigation Panel (Overlay)** | — | Grid nomor soal (1-N). Warna: Hijau (terjawab), Kuning (ditandai), Abu-abu (belum dijawab). Tap untuk lompat ke soal tertentu. |
| 13 | `SCR-M10` | **Submit Confirmation** | — | Modal: "Anda yakin ingin mengumpulkan? X soal belum dijawab." Ringkasan jawaban. Tombol "Kumpulkan Sekarang" + "Kembali ke Soal". |
| 14 | `SCR-M11` | **Post-Exam Screen** | — | Pesan sukses. Timestamp pengumpulan. Ringkasan: Total soal terjawab, total pelanggaran selama ujian. Tombol "Keluar" (menonaktifkan Kiosk Mode). |
| 15 | `SCR-M12` | **Riwayat Ujian** | — | List ujian yang sudah diikuti. Status: Terkumpul / Dibatalkan Sistem. Timestamp. Jumlah pelanggaran per ujian. |

> [!NOTE]
> Pada Android, `SCR-M06` (SEB Entry Point) **tidak ditampilkan**. Alur langsung dari `SCR-M05` (Geofence) → `SCR-M07` (Dashboard Ujian).

---

<!-- REVISED: Seksi baru 1.1.B — Alur iOS via Safe Exam Browser (SEB) + PWA -->
### 1.1.B — iOS (Safe Exam Browser) — Alur Baru

> **Perubahan Mayor:** iOS TIDAK lagi menggunakan Flutter APK atau Guided Access manual. Sebagai gantinya, mahasiswa iOS menggunakan **Safe Exam Browser (SEB)** yang diunduh gratis dari App Store. Halaman ujian disajikan sebagai **PWA (Progressive Web App)** yang diakses melalui SEB.

#### 🍎 Alur iOS via SEB

| Langkah | Deskripsi |
|---------|-----------|
| 1 | Mahasiswa **mengunduh Safe Exam Browser** dari App Store (gratis, oleh ETH Zurich) |
| 2 | Pengawas **membagikan QR code atau link file `.seb`** yang berisi konfigurasi ujian |
| 3 | Mahasiswa **scan QR code / klik link `.seb`** → SEB terbuka otomatis |
| 4 | SEB **mengunci perangkat dalam kiosk mode** secara OTOMATIS (tidak perlu manual Guided Access) |
| 5 | SEB membuka **URL ujian (PWA)** yang sudah di-whitelist |
| 6 | Mahasiswa mengerjakan ujian di dalam SEB browser |
| 7 | Setelah submit, SEB **dilepas** dan perangkat kembali normal |

#### 📱 Peta Layar (Screen Map) — Alur Kronologis iOS (PWA via SEB)

| No | ID Layar | Nama Layar | Fase Keamanan | Deskripsi Fungsi |
|----|----------|------------|---------------|------------------|
| 1 | `SCR-M01` | **Landing Page (PWA)** | — | Logo FEB UNSAP + animasi loading. Inisialisasi Firebase JS SDK, pre-check koneksi. Deteksi bahwa PWA diakses melalui SEB (user-agent check). |
| 2 | `SCR-M02` | **SEB Integrity Gate** | Fase 1.1 | Verifikasi bahwa halaman diakses melalui SEB (bukan browser biasa). Cek SEB version header. SEB built-in jailbreak detection aktif otomatis. Jika bukan via SEB → `SCR-M02a`. |
| 3 | `SCR-M02a` | **Access Blocked Screen** | Fase 1.1 | Layar merah penuh: "Halaman ini hanya bisa diakses melalui Safe Exam Browser. Hubungi pengawas." |
| 4 | `SCR-M03` | **Login Screen** | Fase 1.4 | Input: NIM (username) + Tanggal Lahir (password). Firebase Auth via JS SDK. |
| 5 | `SCR-M04` | **Biometric Verification** | Fase 1.2 | Prompt Face ID / Touch ID via **WebAuthn API**. Wajib cocok dengan biometrik terdaftar. Jika gagal 3x → kembali ke `SCR-M03`. |
| 6 | `SCR-M05` | **Geofence & Network Check** | Fase 1.3 | Validasi GPS via **Browser Geolocation API** + koneksi jaringan. Logika sama dengan Android, implementasi via Web API. |
| 7 | `SCR-M05a` | **Geofence Failure** | Fase 1.3 | Sama dengan Android — peta mini + instruksi + auto-retry. |
| 8 | `SCR-M06` | **SEB Entry Point (iOS Only)** | Fase 3 | **BARU** — Halaman konfirmasi bahwa SEB kiosk mode sudah aktif. Verifikasi otomatis via SEB JavaScript API. Status: ✅ Kiosk Mode Aktif, ✅ Screenshot Blocked, ✅ Clipboard Blocked. Tidak ada instruksi manual — semua otomatis oleh SEB. |
| 9 | `SCR-M07` | **Dashboard Ujian** | — | Sama dengan Android — daftar mata kuliah ujian hari ini. |
| 10 | `SCR-M08` | **Pre-Exam Confirmation** | Fase 2 & 3 | Modal konfirmasi. SEB kiosk mode sudah aktif — tidak bisa keluar. |
| 11 | `SCR-M09` | **Exam Screen (Layar Ujian Utama)** | Fase 2, 3, 4 | **Layar inti — versi PWA.** Komponen: |
| | | | | — **Header**: Timer countdown (sinkron server via Cloud Function), Nama MK, Nomor Soal. |
| | | | | — **Body**: Teks soal (user-select: none, -webkit-touch-callout: none) + Kolom jawaban esai (paste event diblokir via JS). |
| | | | | — **Footer**: Navigasi Soal, Tandai Soal, Kalkulator. |
| | | | | — **Overlay Permanen**: Watermark dinamis via **CSS overlay** (Nama + NIM + Tanggal). |
| | | | | — **SEB otomatis block screenshot, copy-paste, URL selain whitelist.** |
| | | | | — **visibilitychange API** untuk deteksi pindah app/tab. |
| | | | | — **Heartbeat setiap 10 detik** ke Firebase via JS SDK. |
| | | | | — **Autosave offline via IndexedDB** (pengganti SQLite). |
| | | | | — **Remote kill switch via Firestore listener** (onSnapshot). |
| 12 | `SCR-M09a` | **Built-in Calculator (Overlay)** | Fase 4.9 | Kalkulator ilmiah floating — implementasi HTML/CSS/JS. |
| 13 | `SCR-M09b` | **Soal Navigation Panel (Overlay)** | — | Grid nomor soal — sama dengan Android. |
| 14 | `SCR-M10` | **Submit Confirmation** | — | Sama dengan Android. |
| 15 | `SCR-M11` | **Post-Exam Screen** | — | Pesan sukses + ringkasan. SEB quit command dikirim untuk melepas kiosk mode. |
| 16 | `SCR-M12` | **Riwayat Ujian** | — | List ujian — data dari Firestore via JS SDK. |

<!-- REVISED: Fitur keamanan iOS diperbarui dari Flutter native ke SEB built-in -->
#### 🔐 Fitur Keamanan iOS — via Safe Exam Browser

| Fitur | Metode | Keterangan |
|-------|--------|------------|
| **Block Screenshot** | SEB built-in | Otomatis, tidak perlu konfigurasi tambahan |
| **Block Copy-Paste** | SEB built-in + JS event listener | `BlockClipboard: true` di file `.seb` + `paste` event preventDefault |
| **Block URL selain whitelist** | SEB built-in | `AllowedURLs` di file `.seb` — hanya domain ujian yang diizinkan |
| **Jailbreak Detection** | SEB built-in | SEB memiliki deteksi jailbreak internal |
| **Kiosk Mode** | SEB built-in | Otomatis saat file `.seb` dibuka — TIDAK perlu Guided Access manual |
| **Deteksi Pindah App** | `visibilitychange` API | JavaScript API untuk deteksi tab/app tidak fokus |
| **Heartbeat** | Firebase JS SDK | Setiap 10 detik kirim heartbeat ke Firestore/RTDB |
| **Watermark Dinamis** | CSS overlay | `position: fixed; pointer-events: none; opacity: 0.15;` — Nama + NIM + Tanggal |
| **Autosave Offline** | IndexedDB | Pengganti SQLite — data tersimpan di browser storage |
| **Remote Kill Switch** | Firestore `onSnapshot` listener | Listener pada `proctor_commands` — sama seperti Android |
| **Face ID / Touch ID** | WebAuthn API | Biometric authentication via web standard |
| **Geofence** | Browser Geolocation API | `navigator.geolocation.getCurrentPosition()` |

---

### ⚠️ Overlay & State Penalti (Berjalan di Atas `SCR-M09`)

> Berlaku untuk KEDUA platform (Android Flutter APK & iOS SEB/PWA). Behavior identik.

| ID Overlay | Nama | Pemicu | Behavior |
|------------|------|--------|----------|
| `OVR-P1` | **Warning Popup** | Hukuman 1: Deteksi pelanggaran pertama (screenshot attempt, app switch < 5 detik) | Pop-up merah full-width: "⚠️ PERINGATAN: Aktivitas mencurigakan terdeteksi! Pelanggaran Anda dicatat." Tombol "Saya Mengerti" (dismiss). Durasi auto-dismiss: 10 detik. Nama mahasiswa di dashboard pengawas berkedip **KUNING**. |
| `OVR-P2` | **Blur Punishment Screen** | Hukuman 2: Pelanggaran kedua terdeteksi | Seluruh `SCR-M09` di-blur total (Gaussian blur radius 50px / CSS `filter: blur(50px)`). Timer overlay: countdown 60 detik. Teks: "Layar dikunci selama 60 detik sebagai sanksi pelanggaran." Mahasiswa tidak bisa berinteraksi dengan soal. Nama di dashboard berubah **ORANYE**. |
| `OVR-P3` | **Kill Switch / Red Screen** | Hukuman 3: Pelanggaran batas maksimal ATAU remote kill dari pengawas | Seluruh layar berubah **MERAH**. Teks: "Sesi ujian Anda telah diakhiri karena pelanggaran berulang." Kolom esai dikunci permanen. Tidak ada tombol navigasi. Status di dashboard: **MERAH** (Dikeluarkan). |
| `OVR-N1` | **Network Loss Banner** | Koneksi internet terputus | Banner kuning di atas: "Koneksi terputus. Jawaban disimpan offline. Sinkronisasi otomatis saat koneksi pulih." Indikator sinkronisasi (ikon cloud + centang/silang). |
| `OVR-N2` | **Autosave Indicator** | Setiap autosave berhasil | Toast kecil di pojok kanan bawah: "💾 Tersimpan" (fade out 2 detik). |

---

## 1.2 Web Admin Panel — Dosen & Pengawas

### 🖥️ Peta Layar (Screen Map)

| No | ID Layar | Nama Layar | Role Akses | Deskripsi Fungsi & Komponen |
|----|----------|------------|------------|----------------------------|
| 1 | `SCR-W01` | **Login Page** | Semua | Input: Email institusi + Password. Tombol Login. |
| 2 | `SCR-W02` | **Dashboard Utama** | Semua | KPI Cards: Total Ujian Aktif, Total Mahasiswa Online, Total Pelanggaran Hari Ini, Rata-rata Skor. Grafik tren pelanggaran (line chart). Quick links ke modul. |
| 3 | `SCR-W03` | **Manajemen Mata Kuliah** | Admin, Dosen | CRUD Mata Kuliah. Fields: Kode MK, Nama MK, SKS, Semester, Dosen Pengampu. Tabel data dengan search, filter, sort, pagination. |
| 4 | `SCR-W04` | **Manajemen Mahasiswa** | Admin | Import data mahasiswa (CSV/Excel). Tabel: NIM, Nama, Prodi, Semester, Status Aktif. Tombol registrasi individual. Reset password. |
| 5 | `SCR-W05` | **Bank Soal** | Dosen | CRUD soal per mata kuliah. Editor rich-text untuk soal esai/uraian. Upload gambar pendukung soal. Kategori soal: Esai, Uraian, Analisis, Perhitungan. Point/bobot per soal. Preview soal. |
| 6 | `SCR-W06` | **Buat/Edit Ujian** | Dosen | Form: Pilih MK, Judul Ujian, Tanggal & Jam Mulai, Durasi (menit), Pilih soal dari Bank Soal (drag & reorder), Radius Geofence (default: kampus FEB UNSAP), Toleransi pelanggaran (default: 3). Tombol "Publikasikan" / "Simpan Draft". |
| 7 | `SCR-W07` | **Jadwal Ujian** | Semua | Kalender interaktif (bulanan/mingguan). Klik tanggal → list ujian hari itu. Status ujian: Draft, Terjadwal, Berlangsung, Selesai. |
| 8 | `SCR-W08` | **🔴 Live Monitoring Dashboard** | Pengawas, Dosen | **Layar paling kritis.** Real-time via Firebase Realtime DB / Firestore Listeners. |
| | | | | **Komponen Utama:** |
| | | | | — **Tabel Mahasiswa Real-time**: Kolom: NIM, Nama, Platform (Android/iOS SEB), Status (Online/Offline/Dikeluarkan), Progress (X/Y soal), Jumlah Pelanggaran, Level Hukuman Saat Ini, Aksi. |
| | | | | — **Kode Warna Baris**: 🟢 Hijau = Normal, 🟡 Kuning Berkedip = Hukuman 1, 🟠 Oranye = Hukuman 2 (Blur aktif), 🔴 Merah = Hukuman 3 (Dikeluarkan). |
| | | | | — **Tombol Aksi per Mahasiswa**: "Kirim Peringatan" (push warning popup), "Blur Layar" (remote blur 60 detik), **"🔴 Keluarkan" (Remote Kill Switch)**. |
| | | | | — **Panel Log Pelanggaran Real-time** (sidebar): Stream kronologis pelanggaran dengan timestamp, jenis, dan severity. |
| | | | | — **Counter Statistik Live**: Online, Offline, Pelanggaran, Sudah Submit. |
| 9 | `SCR-W09` | **Detail Pelanggaran Mahasiswa** | Pengawas, Dosen | Profil mahasiswa + Timeline pelanggaran (kronologis). Setiap entry: Timestamp, Jenis Pelanggaran, Platform (Android/iOS SEB), Severity Level, Screenshot flag status, Aksi yang diambil sistem. |
| 10 | `SCR-W10` | **Penilaian & Koreksi** | Dosen | List submissions per ujian. Klik mahasiswa → jawaban esai per soal ditampilkan. Input nilai per soal + komentar. Auto-calculate total skor. Tombol "Simpan Nilai" + "Finalisasi". |
| 11 | `SCR-W11` | **Rekapitulasi Nilai** | Dosen, Admin | Tabel nilai per MK. Filter: Semester, MK, Prodi. Export ke Excel/PDF. Statistik: Mean, Median, Distribusi nilai (bar chart). |
| 12 | `SCR-W12` | **Laporan Integritas Ujian** | Admin | Aggregasi pelanggaran per ujian, per mahasiswa, per jenis pelanggaran. Tren pelanggaran lintas semester. Daftar mahasiswa dengan riwayat pelanggaran berulang (flagged students). |
| 13 | `SCR-W13` | **Pengaturan Sistem** | Admin | Konfigurasi geofence (koordinat pusat + radius). Konfigurasi batas pelanggaran. Konfigurasi durasi blur penalty. Manajemen akun admin/dosen/pengawas (CRUD). Konfigurasi jaringan kampus yang diizinkan (SSID/IP range). |
| 14 | `SCR-W14` | **Profil & Keamanan** | Semua | Edit profil, ubah password, aktifkan 2FA untuk akun admin/dosen. Log aktivitas akun. |

### 🔐 Matriks Hak Akses (RBAC)

| Fitur | Super Admin | Dosen | Pengawas |
|-------|:-----------:|:-----:|:--------:|
| Manajemen Mahasiswa | ✅ | ❌ | ❌ |
| Manajemen Mata Kuliah | ✅ | ✅ (miliknya) | ❌ |
| Bank Soal & Buat Ujian | ✅ | ✅ (miliknya) | ❌ |
| Live Monitoring | ✅ | ✅ | ✅ |
| Remote Kill Switch | ✅ | ✅ | ✅ |
| Penilaian & Koreksi | ✅ | ✅ (miliknya) | ❌ |
| Rekap Nilai & Export | ✅ | ✅ (miliknya) | ❌ |
| Laporan Integritas | ✅ | ✅ | ✅ (view only) |
| Pengaturan Sistem | ✅ | ❌ | ❌ |

---

# 2. SKEMA BASIS DATA FIREBASE FIRESTORE

> [!IMPORTANT]
> Firestore digunakan untuk data persisten. **Firebase Realtime Database** digunakan secara paralel hanya untuk data yang membutuhkan latensi ultra-rendah (live monitoring status mahasiswa, stream pelanggaran real-time). Kedua database saling sinkron melalui Cloud Functions.

## 2.1 Arsitektur Koleksi Tingkat Atas

```
firestore-root/
├── 📁 users/                    # Semua pengguna (mahasiswa, dosen, admin, pengawas)
├── 📁 courses/                  # Mata kuliah
├── 📁 question_banks/           # Bank soal per mata kuliah
├── 📁 exams/                    # Konfigurasi ujian
│   └── 📁 {examId}/
│       └── 📁 questions/        # Sub-koleksi: soal dalam ujian
├── 📁 exam_sessions/            # Sesi ujian aktif per mahasiswa
├── 📁 submissions/              # Jawaban final mahasiswa
│   └── 📁 {submissionId}/
│       └── 📁 answers/          # Sub-koleksi: jawaban per soal
├── 📁 violation_logs/           # Log pelanggaran (append-only)
├── 📁 device_registry/          # Registrasi perangkat mahasiswa
├── 📁 geofence_config/          # Konfigurasi geofence
├── 📁 seb_configs/              # Konfigurasi file .seb untuk iOS
└── 📁 system_config/            # Konfigurasi sistem global
```

---

## 2.2 Detail Skema Per Koleksi

### 📁 `users` — Koleksi Pengguna

```
users/{userId}
```

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `uid` | `string` | Firebase Auth UID | `"abc123xyz"` |
| `role` | `string` | Enum: `mahasiswa`, `dosen`, `pengawas`, `admin` | `"mahasiswa"` |
| `nim` | `string` | Nomor Induk Mahasiswa (hanya role mahasiswa) | `"2024010001"` |
| `full_name` | `string` | Nama lengkap | `"Ahmad Fauzi"` |
| `email` | `string` | Email institusi | `"ahmad@feb.unsap.ac.id"` |
| `date_of_birth` | `timestamp` | Tanggal lahir (sebagai password mahasiswa) | `2003-05-15T00:00:00Z` |
| `prodi` | `string` | Program studi | `"Akuntansi"` |
| `semester` | `number` | Semester aktif | `4` |
| `is_active` | `boolean` | Status aktif | `true` |
| `biometric_registered` | `boolean` | Apakah biometrik sudah didaftarkan di perangkat | `true` |
| `registered_device_id` | `string` | ID perangkat terdaftar (1 mahasiswa = 1 device) | `"dev_xyz789"` |
| `flagged` | `boolean` | Mahasiswa yang di-flag karena riwayat pelanggaran | `false` |
| `total_violations_alltime` | `number` | Total pelanggaran sepanjang waktu | `2` |
| `created_at` | `timestamp` | Waktu registrasi | `2026-01-15T08:00:00Z` |
| `updated_at` | `timestamp` | Waktu update terakhir | `2026-06-10T10:30:00Z` |

**Indexes yang dibutuhkan:**
- Composite: `role` + `prodi` + `semester`
- Single: `nim` (unique constraint via Cloud Function)
- Single: `email`

---

### 📁 `courses` — Koleksi Mata Kuliah

```
courses/{courseId}
```

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `course_code` | `string` | Kode mata kuliah | `"AKT301"` |
| `course_name` | `string` | Nama mata kuliah | `"Akuntansi Manajemen"` |
| `sks` | `number` | Jumlah SKS | `3` |
| `semester` | `number` | Semester MK | `5` |
| `prodi` | `string` | Program studi | `"Akuntansi"` |
| `lecturer_uid` | `string` | UID dosen pengampu | `"dosen_uid_001"` |
| `lecturer_name` | `string` | Nama dosen (denormalisasi untuk query cepat) | `"Dr. Siti Aminah"` |
| `enrolled_students` | `array<string>` | Array UID mahasiswa terdaftar | `["uid1", "uid2", ...]` |
| `created_at` | `timestamp` | | |
| `updated_at` | `timestamp` | | |

---

### 📁 `question_banks` — Bank Soal

```
question_banks/{questionBankId}
```

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `course_id` | `string` | Reference ke `courses` | `"course_akt301"` |
| `created_by` | `string` | UID dosen pembuat | `"dosen_uid_001"` |
| `question_text` | `string` | Teks soal (rich text / HTML sanitized) | `"Jelaskan konsep..."` |
| `question_type` | `string` | Enum: `esai`, `uraian`, `analisis`, `perhitungan` | `"esai"` |
| `question_images` | `array<string>` | URL gambar pendukung soal (Firebase Storage) | `["gs://bucket/img1.png"]` |
| `max_score` | `number` | Bobot nilai maksimal soal | `25` |
| `rubric_guide` | `string` | Panduan penilaian untuk dosen | `"Minimal 3 poin..."` |
| `difficulty` | `string` | Enum: `mudah`, `sedang`, `sulit` | `"sedang"` |
| `tags` | `array<string>` | Tag/kategori soal | `["bab-5", "teori"]` |
| `is_active` | `boolean` | Apakah soal aktif | `true` |
| `created_at` | `timestamp` | | |
| `updated_at` | `timestamp` | | |

---

### 📁 `exams` — Konfigurasi Ujian

```
exams/{examId}
```

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `exam_title` | `string` | Judul ujian | `"UAS Akuntansi Manajemen 2026"` |
| `course_id` | `string` | Reference ke `courses` | `"course_akt301"` |
| `course_code` | `string` | Denormalisasi kode MK | `"AKT301"` |
| `course_name` | `string` | Denormalisasi nama MK | `"Akuntansi Manajemen"` |
| `created_by` | `string` | UID dosen pembuat | `"dosen_uid_001"` |
| `exam_date` | `timestamp` | Tanggal & jam mulai ujian | `2026-07-15T08:00:00Z` |
| `duration_minutes` | `number` | Durasi ujian dalam menit | `120` |
| `end_time` | `timestamp` | Waktu berakhir (computed) | `2026-07-15T10:00:00Z` |
| `status` | `string` | Enum: `draft`, `scheduled`, `live`, `completed`, `cancelled` | `"scheduled"` |
| `total_questions` | `number` | Jumlah soal | `5` |
| `total_max_score` | `number` | Total skor maksimal | `100` |
| `geofence_center_lat` | `number` | Latitude pusat geofence | `-6.8735` |
| `geofence_center_lng` | `number` | Longitude pusat geofence | `107.5425` |
| `geofence_radius_meters` | `number` | Radius geofence (meter) | `200` |
| `allowed_network_ssids` | `array<string>` | SSID Wi-Fi kampus yang diizinkan | `["FEB-UNSAP", "UNSAP-NET"]` |
| `max_violations` | `number` | Batas pelanggaran sebelum auto-kill (Hukuman 3) | `3` |
| `blur_penalty_seconds` | `number` | Durasi blur Hukuman 2 (detik) | `60` |
| `eligible_students` | `array<string>` | Array UID mahasiswa yang berhak ikut ujian | `["uid1", "uid2"]` |
| `question_order` | `array<string>` | Array `questionBankId` dalam urutan tampil | `["qb_01", "qb_05", "qb_03"]` |
| `shuffle_questions` | `boolean` | Acak urutan soal per mahasiswa | `true` |
| `created_at` | `timestamp` | | |
| `updated_at` | `timestamp` | | |

**Sub-koleksi `exams/{examId}/questions/{orderIndex}`:**

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `question_bank_ref` | `string` | Reference ke `question_banks/{id}` |
| `order_index` | `number` | Urutan soal dalam ujian (0-based) |
| `question_text` | `string` | Snapshot teks soal (frozen saat ujian dipublikasi) |
| `question_images` | `array<string>` | Snapshot gambar soal |
| `question_type` | `string` | Tipe soal |
| `max_score` | `number` | Bobot soal |

> [!NOTE]
> Soal di-**snapshot** (disalin) ke sub-koleksi saat ujian dipublikasi. Ini mencegah perubahan bank soal setelah ujian dijadwalkan memengaruhi soal yang sudah keluar.

---

### 📁 `exam_sessions` — Sesi Ujian Aktif

> Dokumen ini dibuat saat mahasiswa menekan "Mulai Ujian" dan dihapus/diarsipkan setelah submit. **Koleksi ini adalah sumber kebenaran untuk Live Monitoring Dashboard.**

```
exam_sessions/{sessionId}
```

<!-- REVISED: Tambah field platform, seb_version, kiosk_method untuk mendukung hybrid Android/iOS SEB -->
| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `session_id` | `string` | UUID sesi | `"ses_abc123"` |
| `exam_id` | `string` | Reference ke `exams` | `"exam_akt301_2026"` |
| `student_uid` | `string` | UID mahasiswa | `"std_uid_001"` |
| `student_nim` | `string` | NIM (denormalisasi) | `"2024010001"` |
| `student_name` | `string` | Nama (denormalisasi) | `"Ahmad Fauzi"` |
| `device_id` | `string` | ID perangkat yang digunakan | `"dev_xyz789"` |
| `device_platform` | `string` | Enum: `android`, `ios` | `"android"` |
| `device_model` | `string` | Model perangkat | `"Samsung Galaxy A54"` |
| `os_version` | `string` | Versi OS | `"Android 14"` |
| `platform` | `string` | **BARU** — Enum: `android_apk`, `ios_seb` | `"android_apk"` |
| `seb_version` | `string` | **BARU** — Versi SEB yang dipakai (iOS only, null untuk Android) | `"3.3.2"` |
| `kiosk_method` | `string` | **BARU** — Enum: `flutter_kiosk`, `seb_kiosk` | `"flutter_kiosk"` |
| `started_at` | `timestamp` | Waktu mulai ujian (server time) | `2026-07-15T08:01:30Z` |
| `server_start_epoch_ms` | `number` | Epoch ms dari server saat mulai | `1752566490000` |
| `expected_end_at` | `timestamp` | Waktu berakhir yang diharapkan | `2026-07-15T10:01:30Z` |
| `status` | `string` | Enum: `active`, `submitted`, `force_killed`, `expired`, `disconnected` | `"active"` |
| `connection_status` | `string` | Enum: `online`, `offline` | `"online"` |
| `last_heartbeat` | `timestamp` | Heartbeat terakhir dari perangkat | `2026-07-15T09:15:00Z` |
| `progress_answered` | `number` | Jumlah soal yang sudah dijawab | `3` |
| `progress_total` | `number` | Total soal | `5` |
| `progress_marked` | `number` | Jumlah soal yang ditandai | `1` |
| `current_question_index` | `number` | Soal yang sedang dikerjakan | `3` |
| `violation_count` | `number` | Total pelanggaran dalam sesi ini | `1` |
| `current_penalty_level` | `number` | Level hukuman saat ini (0, 1, 2, 3) | `1` |
| `is_blur_active` | `boolean` | Apakah blur penalty sedang aktif | `false` |
| `blur_end_time` | `timestamp` | Waktu blur berakhir (jika aktif) | `null` |
| `is_killed` | `boolean` | Apakah sesi sudah di-kill | `false` |
| `killed_by` | `string` | UID pengawas yang meng-kill (jika remote kill) | `null` |
| `killed_reason` | `string` | Alasan kill | `null` |
| `gps_lat` | `number` | Latitude terakhir | `-6.8736` |
| `gps_lng` | `number` | Longitude terakhir | `107.5424` |
| `last_autosave_at` | `timestamp` | Waktu autosave terakhir | `2026-07-15T09:14:55Z` |
| `ip_address` | `string` | IP address mahasiswa | `"192.168.1.105"` |

> [!TIP]
> Untuk optimasi biaya Firestore reads, field yang sering berubah (`last_heartbeat`, `connection_status`, `progress_answered`, `current_question_index`) juga dimirror ke **Firebase Realtime Database** di path `live_sessions/{examId}/{sessionId}` agar dashboard pengawas bisa listen tanpa biaya per-read yang mahal.

---

### 📁 `submissions` — Jawaban Final Mahasiswa

```
submissions/{submissionId}
```

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `submission_id` | `string` | UUID submission | `"sub_def456"` |
| `exam_id` | `string` | Reference ke `exams` | `"exam_akt301_2026"` |
| `session_id` | `string` | Reference ke `exam_sessions` | `"ses_abc123"` |
| `student_uid` | `string` | UID mahasiswa | `"std_uid_001"` |
| `student_nim` | `string` | NIM | `"2024010001"` |
| `student_name` | `string` | Nama | `"Ahmad Fauzi"` |
| `course_id` | `string` | Reference ke `courses` | `"course_akt301"` |
| `submitted_at` | `timestamp` | Waktu submit | `2026-07-15T09:58:00Z` |
| `submit_type` | `string` | Enum: `manual` (mahasiswa), `auto_timeout`, `force_killed` | `"manual"` |
| `total_violations` | `number` | Total pelanggaran selama ujian | `1` |
| `final_penalty_level` | `number` | Level hukuman terakhir | `1` |
| `total_score` | `number` | Total nilai (diisi dosen saat koreksi) | `null` → `78` |
| `grading_status` | `string` | Enum: `pending`, `in_progress`, `graded`, `finalized` | `"pending"` |
| `graded_by` | `string` | UID dosen yang menilai | `null` |
| `graded_at` | `timestamp` | Waktu penilaian | `null` |
| `grading_notes` | `string` | Catatan umum dosen | `null` |
| `integrity_flag` | `string` | Enum: `clean`, `warning`, `suspicious` | `"warning"` |
| `created_at` | `timestamp` | | |

**Sub-koleksi `submissions/{submissionId}/answers/{questionIndex}`:**

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `question_index` | `number` | Urutan soal | `0` |
| `question_ref` | `string` | Ref ke soal di exam | `"exams/exam_001/questions/0"` |
| `question_text_snapshot` | `string` | Snapshot teks soal | `"Jelaskan konsep..."` |
| `answer_text` | `string` | Jawaban esai mahasiswa | `"Menurut teori..."` |
| `answer_length` | `number` | Panjang jawaban (karakter) | `1250` |
| `word_count` | `number` | Jumlah kata | `210` |
| `is_marked` | `boolean` | Apakah soal ditandai mahasiswa | `false` |
| `time_spent_seconds` | `number` | Total waktu di soal ini (akumulatif) | `840` |
| `first_answered_at` | `timestamp` | Waktu pertama mulai menjawab | `2026-07-15T08:05:00Z` |
| `last_edited_at` | `timestamp` | Waktu edit terakhir | `2026-07-15T09:30:00Z` |
| `edit_count` | `number` | Berapa kali diedit | `5` |
| `typing_anomaly_detected` | `boolean` | Apakah ada anomali kecepatan input | `false` |
| `score` | `number` | Nilai per soal (diisi dosen) | `null` → `20` |
| `feedback` | `string` | Komentar dosen per soal | `null` |

---

### 📁 `violation_logs` — Log Pelanggaran (Append-Only)

> [!CAUTION]
> Koleksi ini bersifat **append-only** dan **immutable**. Tidak ada operasi update atau delete yang diizinkan. Ini adalah audit trail yang tidak bisa dimanipulasi. Firestore Security Rules wajib melarang update/delete.

```
violation_logs/{violationId}
```

<!-- REVISED: Update field platform dan detection_method untuk mendukung iOS SEB -->
| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `violation_id` | `string` | UUID pelanggaran | `"vio_ghi789"` |
| `exam_id` | `string` | Reference ke `exams` | `"exam_akt301_2026"` |
| `session_id` | `string` | Reference ke `exam_sessions` | `"ses_abc123"` |
| `student_uid` | `string` | UID mahasiswa | `"std_uid_001"` |
| `student_nim` | `string` | NIM (denormalisasi) | `"2024010001"` |
| `student_name` | `string` | Nama (denormalisasi) | `"Ahmad Fauzi"` |
| `violation_type` | `string` | Kode jenis pelanggaran (lihat tabel di bawah) | `"SCREENSHOT_ATTEMPT"` |
| `violation_category` | `string` | Enum: `screen_capture`, `app_switch`, `input_anomaly`, `network`, `device_tampering`, `geofence` | `"screen_capture"` |
| `platform` | `string` | Enum: `android`, `ios_seb` | `"android"` |
| `detection_method` | `string` | **BARU** — Metode deteksi pelanggaran | `"flutter_native"` |
| `severity` | `string` | Enum: `low`, `medium`, `high`, `critical` | `"medium"` |
| `penalty_triggered` | `number` | Hukuman yang dipicu (1, 2, atau 3) | `1` |
| `description` | `string` | Deskripsi detail otomatis | `"Percobaan screenshot terdeteksi via FLAG_SECURE callback"` |
| `device_state` | `map` | Snapshot kondisi perangkat saat pelanggaran | `{ battery: 75, gps_lat: -6.87, gps_lng: 107.54, network: "wifi", app_foreground: true }` |
| `metadata` | `map` | Data tambahan spesifik per jenis pelanggaran | `{ blocked_app: "com.screen.recorder", method: "MediaProjection" }` |
| `auto_action_taken` | `string` | Aksi otomatis yang diambil sistem | `"WARNING_POPUP_SHOWN"` |
| `resolved_by` | `string` | UID pengawas yang menangani (jika ada) | `null` |
| `resolution_notes` | `string` | Catatan resolusi pengawas | `null` |
| `timestamp` | `timestamp` | Waktu pelanggaran (server time) | `2026-07-15T09:10:15Z` |
| `client_timestamp` | `timestamp` | Waktu di perangkat mahasiswa | `2026-07-15T09:10:14Z` |

<!-- REVISED: Tambah referensi detection_method per platform -->
#### Tabel `detection_method` per Platform

| Platform | Nilai `detection_method` | Keterangan |
|----------|--------------------------|------------|
| **Android** | `flutter_native` | Deteksi via Flutter native code (Dart/Kotlin) |
| **Android** | `flag_secure` | Deteksi via FLAG_SECURE callback |
| **Android** | `root_detection` | Deteksi via SafetyNet / Play Integrity API |
| **iOS SEB** | `visibility_api` | Deteksi via `visibilitychange` JavaScript API |
| **iOS SEB** | `seb_built_in` | Deteksi via fitur bawaan SEB (screenshot block, clipboard block, jailbreak) |
| **iOS SEB** | `heartbeat_timeout` | Deteksi via timeout heartbeat (10 detik tanpa respons) |

#### Tabel Kode Jenis Pelanggaran (`violation_type`)

| Kode | Kategori | Severity | Fase | Deskripsi |
|------|----------|----------|------|-----------|
| `SCREENSHOT_ATTEMPT` | `screen_capture` | `medium` | 2 | Percobaan screenshot |
| `SCREEN_RECORD_ATTEMPT` | `screen_capture` | `high` | 2 | Percobaan screen recording |
| `MIRROR_ATTEMPT` | `screen_capture` | `high` | 2 | Percobaan casting/AirPlay/Chromecast/HDMI |
| `APP_SWITCH_BRIEF` | `app_switch` | `low` | 3 | App switch < 5 detik (kembali cepat) |
| `APP_SWITCH_EXTENDED` | `app_switch` | `high` | 3 | App switch > 5 detik |
| `KIOSK_MODE_DISABLED` | `app_switch` | `critical` | 3 | Kiosk mode dimatikan paksa (Android) |
| `SEB_KIOSK_EXIT` | `app_switch` | `critical` | 3 | SEB kiosk mode dimatikan (iOS SEB) |
| `SPLIT_SCREEN_ATTEMPT` | `app_switch` | `high` | 3 | Percobaan split screen/PiP |
| `OVERLAY_DETECTED` | `app_switch` | `medium` | 3 | Overlay/floating app terdeteksi |
| `VISIBILITY_CHANGE` | `app_switch` | `high` | 3 | Tab/app kehilangan fokus terdeteksi via visibilitychange API (iOS SEB) |
| `TAPJACKING_DETECTED` | `app_switch` | `high` | 3 | Touch saat layar obscured (Android) |
| `CLIPBOARD_PASTE` | `input_anomaly` | `medium` | 4 | Percobaan paste dari clipboard |
| `TYPING_SPEED_ANOMALY` | `input_anomaly` | `high` | 4 | Kecepatan input tidak wajar (bulk paste) |
| `TEXT_SELECTION_ATTEMPT` | `input_anomaly` | `low` | 4 | Percobaan seleksi teks soal |
| `GPS_OUT_OF_RANGE` | `geofence` | `critical` | 1 | GPS keluar radius geofence saat ujian |
| `NETWORK_CHANGE` | `network` | `low` | 1 | Perpindahan jaringan terdeteksi |
| `ROOT_DETECTED_RUNTIME` | `device_tampering` | `critical` | 1 | Root terdeteksi saat runtime (Android) |
| `JAILBREAK_DETECTED_SEB` | `device_tampering` | `critical` | 1 | Jailbreak terdeteksi oleh SEB (iOS) |
| `DEVELOPER_OPTIONS_ON` | `device_tampering` | `high` | 1 | Developer options dinyalakan saat ujian |
| `HEARTBEAT_TIMEOUT` | `network` | `high` | 3 | Heartbeat timeout > threshold (iOS SEB) |
| `REMOTE_KILL_BY_PROCTOR` | `admin_action` | `critical` | 5 | Pengawas menekan tombol "Keluarkan" |
| `REMOTE_BLUR_BY_PROCTOR` | `admin_action` | `high` | 5 | Pengawas menekan tombol "Blur Layar" |
| `REMOTE_WARNING_BY_PROCTOR` | `admin_action` | `medium` | 5 | Pengawas mengirim peringatan manual |

---

### 📁 `device_registry` — Registrasi Perangkat

```
device_registry/{deviceId}
```

| Field | Tipe | Deskripsi |
|-------|------|-----------|
| `device_id` | `string` | Unique device fingerprint |
| `student_uid` | `string` | UID mahasiswa pemilik |
| `platform` | `string` | `android` / `ios` |
| `device_model` | `string` | Model perangkat |
| `os_version` | `string` | Versi OS |
| `app_version` | `string` | Versi aplikasi UAS (APK version untuk Android, SEB version untuk iOS) |
| `firebase_token` | `string` | FCM token untuk push notification |
| `biometric_capability` | `string` | `fingerprint`, `face_id`, `touch_id`, `none` |
| `first_registered_at` | `timestamp` | Pertama kali registrasi |
| `last_active_at` | `timestamp` | Terakhir digunakan |
| `is_blocked` | `boolean` | Apakah perangkat diblokir admin |
| `blocked_reason` | `string` | Alasan diblokir |

---

<!-- REVISED: Tambah koleksi seb_configs untuk hosting konfigurasi SEB -->
### 📁 `seb_configs` — Konfigurasi SEB (BARU)

```
seb_configs/{configId}
```

| Field | Tipe | Deskripsi | Contoh |
|-------|------|-----------|--------|
| `config_id` | `string` | UUID konfigurasi | `"seb_cfg_001"` |
| `exam_id` | `string` | Reference ke `exams` | `"exam_akt301_2026"` |
| `seb_file_url` | `string` | URL file .seb di Firebase Storage | `"gs://bucket/seb/exam_001.seb"` |
| `qr_code_url` | `string` | URL QR code untuk distribusi | `"gs://bucket/qr/exam_001.png"` |
| `start_url` | `string` | URL PWA ujian | `"https://uas-feb.web.app/exam/exam_001"` |
| `allowed_urls` | `array<string>` | URL yang diizinkan dalam SEB | `["uas-feb.web.app", "*.googleapis.com"]` |
| `config_hash` | `string` | Hash SHA-256 file .seb (untuk validasi) | `"a1b2c3d4..."` |
| `created_by` | `string` | UID admin/dosen pembuat | `"dosen_uid_001"` |
| `created_at` | `timestamp` | | |
| `updated_at` | `timestamp` | | |

---

### 📁 `geofence_config` & `system_config` — Konfigurasi Sistem

```
geofence_config/default
```

| Field | Tipe | Deskripsi | Default |
|-------|------|-----------|---------|
| `center_latitude` | `number` | Lat pusat kampus FEB UNSAP | `-6.8735` |
| `center_longitude` | `number` | Lng pusat kampus FEB UNSAP | `107.5425` |
| `radius_meters` | `number` | Radius dalam meter | `200` |
| `allowed_ssids` | `array<string>` | SSID WiFi kampus | `["FEB-UNSAP"]` |
| `allowed_ip_ranges` | `array<string>` | Range IP kampus | `["192.168.1.0/24"]` |

```
system_config/global
```

| Field | Tipe | Deskripsi | Default |
|-------|------|-----------|---------|
| `max_violations_default` | `number` | Batas pelanggaran default | `3` |
| `blur_duration_seconds` | `number` | Durasi blur default | `60` |
| `heartbeat_interval_seconds` | `number` | Interval heartbeat | `10` |
| `autosave_interval_seconds` | `number` | Interval autosave | `30` |
| `offline_tolerance_seconds` | `number` | Toleransi offline sebelum flagged | `60` |
| `typing_speed_threshold_cps` | `number` | Threshold karakter per detik (anomali) | `50` |
| `app_min_version_android` | `string` | Versi minimum APK | `"1.0.0"` |
| `seb_min_version_ios` | `string` | Versi minimum SEB untuk iOS | `"3.3.0"` |
| `maintenance_mode` | `boolean` | Mode maintenance | `false` |

---

### 🔄 Firebase Realtime Database — Mirror untuk Live Monitoring

> Struktur khusus untuk data real-time dengan latensi rendah (< 200ms):

```
realtime-db-root/
├── live_sessions/
│   └── {examId}/
│       └── {sessionId}/
│           ├── student_nim: "2024010001"
│           ├── student_name: "Ahmad Fauzi"
│           ├── platform: "android_apk"          # BARU
│           ├── kiosk_method: "flutter_kiosk"     # BARU
│           ├── status: "active"
│           ├── connection: "online"
│           ├── violation_count: 1
│           ├── penalty_level: 1
│           ├── progress: "3/5"
│           ├── is_blur_active: false
│           ├── last_heartbeat: 1752566100000
│           └── last_update: 1752566100000
├── violation_stream/
│   └── {examId}/
│       └── {auto-push-id}/
│           ├── student_nim: "2024010001"
│           ├── student_name: "Ahmad Fauzi"
│           ├── type: "SCREENSHOT_ATTEMPT"
│           ├── platform: "android"               # BARU
│           ├── detection_method: "flag_secure"    # BARU
│           ├── severity: "medium"
│           ├── penalty: 1
│           └── timestamp: 1752566115000
└── proctor_commands/
    └── {examId}/
        └── {sessionId}/
            ├── command: "BLUR" | "KILL" | "WARN" | null
            ├── issued_by: "proctor_uid"
            ├── issued_at: 1752566200000
            └── acknowledged: false
```

> [!IMPORTANT]
> **`proctor_commands`** adalah jalur komunikasi satu arah dari pengawas ke perangkat mahasiswa. Perangkat mahasiswa melakukan `listen` pada path ini dan langsung mengeksekusi perintah saat ada perubahan. Setelah dieksekusi, perangkat mengirim acknowledgment. **Untuk iOS SEB**, listener menggunakan Firebase JS SDK (`onValue`) yang berjalan di dalam PWA.

---

# 3. CORE EXAM ENGINE & OFFLINE-FIRST ARCHITECTURE

## 3.1 Arsitektur Offline-First & Autosave

### Prinsip Desain

Mengingat Wi-Fi kampus bisa tidak stabil, arsitektur ini memastikan **tidak ada satu kata pun jawaban mahasiswa yang hilang**, bahkan jika koneksi terputus selama ujian berlangsung.

<!-- REVISED: Diagram arsitektur diperbarui untuk menunjukkan dual-path Android (SQLite) dan iOS SEB (IndexedDB) -->
### Diagram Arsitektur Penyimpanan

```
┌──────────────────────────────────────────────────────────────────────┐
│                      PERANGKAT MAHASISWA                              │
│                                                                      │
│  ┌─ ANDROID (Flutter APK) ─────────────────────────────────────────┐ │
│  │  ┌──────────┐    ┌──────────────┐    ┌───────────┐             │ │
│  │  │ UI Layer │───▶│  Exam Engine │───▶│ Local DB  │             │ │
│  │  │ (Flutter) │    │  Controller  │    │ (SQLite/  │             │ │
│  │  └──────────┘    └──────┬───────┘    │  Hive)    │             │ │
│  │                         │            └─────┬─────┘             │ │
│  │                  ┌──────▼───────┐    ┌─────▼─────┐             │ │
│  │                  │  Sync Queue  │    │  Offline   │             │ │
│  │                  │  Manager     │◀───│  Cache     │             │ │
│  │                  └──────┬───────┘    └───────────┘             │ │
│  └─────────────────────────┼─────────────────────────────────────┘ │
│                             │                                      │
│  ┌─ iOS (SEB + PWA) ──────┼─────────────────────────────────────┐ │
│  │  ┌──────────┐    ┌─────▼────────┐    ┌───────────┐           │ │
│  │  │ UI Layer │───▶│  Exam Engine │───▶│ Local DB  │           │ │
│  │  │ (PWA/JS) │    │  Controller  │    │(IndexedDB)│           │ │
│  │  └──────────┘    └──────┬───────┘    └─────┬─────┘           │ │
│  │                         │            ┌─────▼─────┐           │ │
│  │                  ┌──────▼───────┐    │  Offline   │           │ │
│  │                  │  Sync Queue  │◀───│  Cache     │           │ │
│  │                  │  (JS Worker) │    │ (SW Cache) │           │ │
│  │                  └──────┬───────┘    └───────────┘           │ │
│  └─────────────────────────┼─────────────────────────────────────┘ │
│                             │                                      │
└─────────────────────────────┼──────────────────────────────────────┘
                              │
                  ┌───────────▼───────────┐
                  │   NETWORK BOUNDARY    │
                  │   (Wi-Fi Kampus)      │
                  └───────────┬───────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────────┐
│                         FIREBASE                                     │
│                                                                      │
│  ┌─────────────┐  ┌──────────────┐  ┌────────────┐  ┌───────────┐ │
│  │  Firestore   │  │  Realtime DB │  │  Cloud     │  │  Storage  │ │
│  │  (Persistent)│  │  (Live Data) │  │  Functions │  │  (.seb)   │ │
│  └─────────────┘  └──────────────┘  └────────────┘  └───────────┘ │
└─────────────────────────────────────────────────────────────────────┘
```

### Mekanisme Autosave Berkala

#### Layer 1: In-Memory Buffer (Real-time)
```
Setiap keystroke pada kolom jawaban esai:
├── Disimpan ke variabel state di memori (RAM)
├── Debounce 2 detik: setelah 2 detik tanpa ketikan baru
│   └── Trigger save ke Local DB
└── Jika user navigasi ke soal lain → force save ke Local DB
```

#### Layer 2A: Local Database — SQLite via `sqflite` (Android — Persistent)
```
Tabel: draft_answers
├── session_id     TEXT (PK bersama question_index)
├── question_index INTEGER (PK)
├── answer_text    TEXT (encrypted AES-256)
├── word_count     INTEGER
├── char_count     INTEGER
├── time_spent_ms  INTEGER (akumulatif)
├── is_marked      INTEGER (0/1)
├── updated_at     INTEGER (epoch ms)
├── sync_status    TEXT ('pending' | 'synced' | 'failed')
└── sync_version   INTEGER (optimistic locking counter)

Tabel: sync_queue
├── queue_id       TEXT (PK, UUID)
├── operation      TEXT ('SAVE_ANSWER' | 'LOG_VIOLATION' | 'HEARTBEAT')
├── payload        TEXT (JSON encrypted)
├── priority       INTEGER (1=highest, violation > answer > heartbeat)
├── created_at     INTEGER (epoch ms)
├── retry_count    INTEGER
├── max_retries    INTEGER (default: 10)
├── status         TEXT ('queued' | 'in_progress' | 'completed' | 'failed')
└── error_message  TEXT
```

<!-- REVISED: Tambah Layer 2B untuk iOS SEB menggunakan IndexedDB -->
#### Layer 2B: Local Database — IndexedDB (iOS SEB/PWA — Persistent)
```
Object Store: draft_answers
├── session_id     (keyPath, compound key with question_index)
├── question_index (keyPath)
├── answer_text    (encrypted via Web Crypto API — AES-256-GCM)
├── word_count
├── char_count
├── time_spent_ms
├── is_marked      (boolean)
├── updated_at     (epoch ms)
├── sync_status    ('pending' | 'synced' | 'failed')
└── sync_version   (optimistic locking counter)

Object Store: sync_queue
├── queue_id       (keyPath, UUID)
├── operation      ('SAVE_ANSWER' | 'LOG_VIOLATION' | 'HEARTBEAT')
├── payload        (JSON encrypted via Web Crypto API)
├── priority       (1=highest)
├── created_at     (epoch ms)
├── retry_count
├── max_retries    (default: 10)
├── status         ('queued' | 'in_progress' | 'completed' | 'failed')
└── error_message
```

> [!NOTE]
> Pada iOS SEB, **Service Worker** menangani caching halaman PWA untuk akses offline. IndexedDB digunakan sebagai pengganti SQLite untuk menyimpan draft jawaban dan antrian sinkronisasi. Enkripsi menggunakan **Web Crypto API** (AES-256-GCM) sebagai pengganti `encrypt` Flutter package.

#### Layer 3: Sync Queue Manager — Sinkronisasi ke Firebase

```
┌─────────────────────────────────────────────────────────────┐
│                  SYNC QUEUE MANAGER                          │
│                                                              │
│  ┌─────────┐    ┌──────────────┐    ┌──────────────────┐    │
│  │ Network │───▶│ Connectivity │───▶│ Batch Sync       │    │
│  │ Monitor │    │ Stream       │    │ Processor        │    │
│  └─────────┘    └──────────────┘    └────────┬─────────┘    │
│  (Android:                                   │              │
│   connectivity_plus)                ┌────────▼─────────┐    │
│  (iOS SEB:                         │ Priority Queue   │    │
│   navigator.onLine +               │ 1. Violations    │    │
│   online/offline events)           │ 2. Answers       │    │
│                                     │ 3. Heartbeats    │    │
│                                     └──────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

**Alur Sinkronisasi:**

1. **Timer Autosave** berjalan setiap **30 detik** (konfigurabel via `system_config`).
2. Setiap 30 detik:
   - Semua `draft_answers` dengan `sync_status = 'pending'` dimasukkan ke `sync_queue`.
   - Heartbeat (`last_alive` timestamp) ditambahkan ke `sync_queue`.
3. **Saat Online:**
   - `Sync Queue Manager` membaca antrian berdasarkan prioritas.
   - Violations dikirim pertama (paling kritis).
   - Jawaban dikirim batch (semua jawaban yang berubah sejak sync terakhir).
   - Heartbeat dikirim terakhir.
   - Setelah berhasil → `sync_status` diupdate ke `'synced'`.
   - Jika gagal → `retry_count++`, masuk antrian ulang dengan exponential backoff (2s, 4s, 8s, 16s, max 60s).
4. **Saat Offline:**
   - Semua operasi tetap masuk `sync_queue` di SQLite (Android) / IndexedDB (iOS SEB).
   - `Network Monitor` terus memantau koneksi via `connectivity_plus` (Android) / `navigator.onLine` + `online`/`offline` events (iOS SEB).
   - Saat koneksi pulih → **flush seluruh antrian** secara berurutan.
   - Banner `OVR-N1` ditampilkan di UI.
5. **Saat Submit Ujian:**
   - Force sync seluruh jawaban yang belum synced.
   - Jika masih offline → jawaban disimpan lokal dengan flag `submit_pending`.
   - Saat online kembali → auto-submit dengan timestamp asli.

#### Conflict Resolution Strategy

```
Strategi: Last-Write-Wins + Server Timestamp

Jika jawaban dari perangkat A dan perangkat B (skenario tidak diizinkan, tapi
sebagai safety net) konflik:
├── Gunakan `sync_version` (optimistic locking)
├── Bandingkan `sync_version` perangkat vs server
├── Jika server_version > client_version:
│   └── Client harus re-fetch, gabungkan, dan re-submit
├── Jika client_version >= server_version:
│   └── Client wins, update server
└── Semua konflik dicatat di `violation_logs` sebagai anomali
```

> [!WARNING]
> **Android:** Jawaban esai di SQLite lokal di-enkripsi menggunakan **AES-256-GCM**. Kunci enkripsi diturunkan dari kombinasi `session_id` + `device_id` + secret key yang di-fetch dari Firebase saat sesi dimulai. Ini mencegah jawaban bisa dibaca jika perangkat di-root setelah ujian.
>
> **iOS SEB:** Jawaban esai di IndexedDB di-enkripsi menggunakan **Web Crypto API (AES-256-GCM)**. Kunci enkripsi diturunkan dari kombinasi `session_id` + browser fingerprint + secret key dari Firebase. SEB mencegah akses DevTools sehingga IndexedDB tidak bisa diinspeksi.

---

## 3.2 Mekanisme Sinkronisasi Waktu (Timer Lifecycle)

### Masalah yang Diatasi

Mahasiswa bisa mengubah jam perangkat untuk mendapat waktu tambahan. Timer ujian **WAJIB** bersumber dari server, bukan perangkat.

### Arsitektur Timer

```
┌─────────────────────────────────────────────────────────────┐
│                    SERVER TIME ARCHITECTURE                   │
│                                                               │
│  ┌──────────────────────────────────────────────────────┐    │
│  │          Firebase Server Timestamp                     │    │
│  │          (Firestore.Timestamp.now())                   │    │
│  └─────────────────────┬────────────────────────────────┘    │
│                        │                                      │
│              ┌─────────▼──────────┐                          │
│              │ Cloud Function:    │                          │
│              │ getServerTime()    │ ◄── HTTPS Callable       │
│              │ Returns: epoch_ms  │                          │
│              └─────────┬──────────┘                          │
│                        │                                      │
└────────────────────────┼──────────────────────────────────────┘
                         │
              ┌──────────▼──────────┐
              │   PERANGKAT CLIENT   │
              │   (Android / SEB)   │
              │                     │
              │  ┌───────────────┐  │
              │  │ Time Sync     │  │
              │  │ Service       │  │
              │  └───────┬───────┘  │
              │          │          │
              │  ┌───────▼───────┐  │
              │  │ Exam Timer    │  │
              │  │ Controller    │  │
              │  └───────────────┘  │
              └─────────────────────┘
```

### Alur Sinkronisasi Waktu (Langkah demi Langkah)

#### Fase Inisialisasi (Saat "Mulai Ujian" Ditekan)

```
1. Client memanggil Cloud Function `startExamSession(examId, studentUid)`

2. Cloud Function melakukan:
   a. Validasi: mahasiswa eligible, exam sedang live, belum punya sesi aktif
   b. Ambil server_time = FieldValue.serverTimestamp()
   c. Hitung end_time = server_time + exam.duration_minutes * 60 * 1000
   d. Buat dokumen exam_session dengan:
      - server_start_epoch_ms: server_time (epoch ms)
      - expected_end_at: end_time
      - platform: "android_apk" | "ios_seb"          # BARU
      - kiosk_method: "flutter_kiosk" | "seb_kiosk"   # BARU
   e. Return ke client:
      {
        session_id: "ses_abc123",
        server_epoch_ms: 1752566490000,      // waktu server saat ini
        exam_end_epoch_ms: 1752573690000,     // waktu ujian berakhir
        duration_ms: 7200000                   // durasi total (ms)
      }

3. Client menghitung OFFSET:
   Android: client_epoch_ms = DateTime.now().millisecondsSinceEpoch
   iOS SEB: client_epoch_ms = Date.now()
   time_offset = server_epoch_ms - client_epoch_ms
   // Offset ini disimpan dan digunakan untuk SEMUA perhitungan waktu
```

#### Fase Runtime (Selama Ujian Berlangsung)

```
TIMER TICK (setiap 1 detik):
├── current_server_time = DateTime.now().millisecondsSinceEpoch + time_offset
│   (Android: DateTime.now() / iOS SEB: Date.now())
├── remaining_ms = exam_end_epoch_ms - current_server_time
├── IF remaining_ms <= 0:
│   └── AUTO-SUBMIT (waktu habis)
├── IF remaining_ms <= 300000 (5 menit):
│   └── Tampilkan peringatan "Waktu hampir habis!" + warna timer jadi MERAH
├── Display: format(remaining_ms) → "01:23:45"
└── Setiap 5 MENIT:
    └── RE-SYNC: panggil Cloud Function `getServerTime()`
        ├── Hitung ulang time_offset
        ├── Koreksi timer jika drift > 2 detik
        └── Jika drift > 30 detik → log sebagai anomali
            (kemungkinan mahasiswa mengubah jam perangkat)
```

#### Proteksi Anti-Manipulasi Waktu

```
DETEKSI MANIPULASI JAM PERANGKAT:

1. Android: Monitor `SystemClock.elapsedRealtime()`
   → TIDAK bisa diubah oleh user karena berbasis uptime hardware.
   iOS SEB: Monitor `performance.now()` (Web Performance API)
   → Berbasis monotonic clock, tidak terpengaruh perubahan jam.

2. Setiap tick:
   a. Hitung delta_system_clock = current_system_uptime - last_system_uptime
   b. Hitung delta_wall_clock = current_wall_clock - last_wall_clock
   c. IF abs(delta_system_clock - delta_wall_clock) > 5000ms:
      └── ALARM! Mahasiswa mengubah jam perangkat!
          ├── Log violation: "CLOCK_MANIPULATION_DETECTED"
          ├── Timer di-reset ke waktu server terakhir yang valid
          └── Eskalasi ke dashboard pengawas

3. Firestore Security Rule:
   - Tolak write ke exam_sessions jika client timestamp
     berbeda > 30 detik dari server timestamp
   - Semua timestamp kritis menggunakan FieldValue.serverTimestamp()
```

#### Timer State Machine

```
                    ┌─────────────┐
                    │   CREATED   │ (exam_session dibuat)
                    └──────┬──────┘
                           │ startExamSession()
                    ┌──────▼──────┐
                    │   RUNNING   │ ◄── Timer aktif, sinkron server
                    └──────┬──────┘
                           │
              ┌────────────┼────────────┐
              │            │            │
       ┌──────▼──────┐    │     ┌──────▼──────┐
       │   PAUSED    │    │     │   PENALTY   │
       │  (blur 60s) │    │     │   (blur)    │
       └──────┬──────┘    │     └──────┬──────┘
              │            │            │
              └────────────┼────────────┘
                           │
          ┌────────────────┼────────────────┐
          │                │                │
   ┌──────▼──────┐ ┌──────▼──────┐ ┌──────▼──────┐
   │  SUBMITTED  │ │   EXPIRED   │ │   KILLED    │
   │  (manual)   │ │ (auto-sub)  │ │ (force-end) │
   └─────────────┘ └─────────────┘ └─────────────┘
```

> [!IMPORTANT]
> **Timer TIDAK berhenti saat blur penalty aktif.** Ini sesuai konsep keamanan: mahasiswa yang melanggar kehilangan 60 detik waktu ujiannya. Timer terus berjalan selama blur. Ini adalah bagian dari efek jera.

---

## 3.3 Heartbeat & Connection Monitoring

```
HEARTBEAT MECHANISM:

Client → Firebase Realtime DB setiap 10 detik:
├── Path: live_sessions/{examId}/{sessionId}/last_heartbeat
├── Value: ServerValue.timestamp (epoch ms)
├── Android: via Firebase Flutter SDK
└── iOS SEB: via Firebase JS SDK (firebase.database().ref().set())

Server-side monitoring (Cloud Function - Scheduled):
├── Berjalan setiap 30 detik
├── Query semua sesi aktif dimana:
│   last_heartbeat < (now - offline_tolerance_seconds)
├── Tandai status = 'disconnected'
├── Update dashboard pengawas
└── Jika offline > 5 menit DAN jawaban belum di-submit:
    └── Flag sebagai anomali ke pengawas
```

---

# 4. DIAGRAM ALUR SISTEM

> [!NOTE]
> **💡 Petunjuk Visualisasi Diagram:**
> Jika diagram di bawah ini tidak terlihat gambarnya (hanya berupa baris teks kode), buka **Markdown Preview** di VS Code dengan menekan tombol **`Ctrl + Shift + V`** (Windows/Linux) atau **`Cmd + Shift + V`** (Mac), atau klik ikon **Preview (kaca pembesar/halaman ganda)** di pojok kanan atas editor.
> Jika diagram masih tidak ter-render dengan garis dan kotak, silakan instal ekstensi **"Markdown Preview Mermaid Support"** di VS Code.
> 
> *Sebagai alternatif instan, kami menyediakan **Diagram Versi Teks (Unicode Art)** langsung di bawah setiap diagram Mermaid agar Anda tetap dapat memahami alurnya tanpa ekstensi tambahan.*

---

## 4.A Diagram Alur Pengguna (User Flow Diagram)

<!-- REVISED: Diagram alur diperbarui untuk menunjukkan split Android/iOS SEB -->
### Alur Mahasiswa: Login → Submit Ujian

```mermaid
flowchart TD
    START([🎓 Mahasiswa Membuka Aplikasi]) --> PLATFORM_DETECT{Platform?}
    
    PLATFORM_DETECT -->|Android| SPLASH_AND[SCR-M01: Splash Screen<br/>Flutter APK<br/>Inisialisasi Firebase SDK]
    PLATFORM_DETECT -->|iOS| SEB_OPEN[Buka SEB via QR / link .seb<br/>SEB Kiosk Mode OTOMATIS]
    
    SEB_OPEN --> SPLASH_IOS[SCR-M01: Landing Page PWA<br/>Inisialisasi Firebase JS SDK<br/>Cek SEB User-Agent]
    
    SPLASH_AND --> OS_CHECK_AND{SCR-M02: Skrining OS<br/>Root/CustomROM/DevOpt<br/>Fase 1.1}
    SPLASH_IOS --> OS_CHECK_IOS{SCR-M02: SEB Integrity Gate<br/>Cek SEB header<br/>Jailbreak detection<br/>Fase 1.1}
    
    OS_CHECK_AND -->|Terdeteksi Tidak Aman| BLOCKED[SCR-M02a: Device Blocked<br/>🔴 DEAD END]
    OS_CHECK_IOS -->|Bukan via SEB<br/>atau Jailbreak| BLOCKED
    
    OS_CHECK_AND -->|✅ Lolos| LOGIN[SCR-M03: Login Screen<br/>NIM + Tanggal Lahir<br/>Fase 1.4]
    OS_CHECK_IOS -->|✅ Lolos| LOGIN
    
    LOGIN --> AUTH_CHECK{Firebase Auth<br/>Validasi Kredensial}
    AUTH_CHECK -->|❌ Gagal| LOGIN
    AUTH_CHECK -->|✅ Berhasil| BIOMETRIC[SCR-M04: Verifikasi Biometrik<br/>Fase 1.2]
    
    BIOMETRIC -->|Android: Fingerprint<br/>iOS: Face ID via WebAuthn| BIO_CHECK{Biometrik Cocok?}
    BIO_CHECK -->|❌ Gagal 3x| LOGIN
    BIO_CHECK -->|✅ Cocok| GEOFENCE[SCR-M05: Cek Geofence & Jaringan<br/>Fase 1.3]
    
    GEOFENCE --> GEO_CHECK{GPS dalam radius<br/>& WiFi kampus?}
    GEO_CHECK -->|❌ Gagal| GEO_FAIL[SCR-M05a: Geofence Failure<br/>Tampilkan peta & instruksi<br/>Auto-retry 10 detik]
    GEO_FAIL --> GEO_CHECK
    GEO_CHECK -->|✅ Lolos| POST_GEO_CHECK{Platform?}
    
    POST_GEO_CHECK -->|iOS| SEB_VERIFY[SCR-M06: SEB Entry Point<br/>✅ Kiosk Mode Aktif<br/>✅ Screenshot Blocked<br/>✅ Clipboard Blocked<br/>Semua OTOMATIS]
    POST_GEO_CHECK -->|Android| DASHBOARD[SCR-M07: Dashboard Ujian]
    SEB_VERIFY -->|✅ Terverifikasi| DASHBOARD
    
    DASHBOARD --> EXAM_CARD{Pilih Ujian<br/>yang Tersedia}
    EXAM_CARD -->|Belum Waktunya| DASHBOARD
    EXAM_CARD -->|Sudah Waktunya| PRE_EXAM[SCR-M08: Konfirmasi Pra-Ujian<br/>Checklist & Persetujuan]
    
    PRE_EXAM -->|✅ Setuju| LOCK_MODE[Aktivasi Mode Terkunci<br/>Android: Kiosk Mode + FLAG_SECURE<br/>iOS: SEB Kiosk sudah aktif<br/>Anti-Mirror ON]
    
    LOCK_MODE --> SYNC_TIME[Sinkronisasi Waktu Server<br/>Cloud Function: startExamSession]
    
    SYNC_TIME --> EXAM[SCR-M09: 📝 LAYAR UJIAN<br/>Timer + Soal + Jawaban<br/>Watermark Aktif<br/>Fase 2, 3, 4 Aktif]
    
    EXAM --> DURING_EXAM{Selama Ujian}
    
    DURING_EXAM -->|Navigasi Soal| NAV_PANEL[SCR-M09b: Panel Navigasi<br/>Grid nomor soal]
    NAV_PANEL --> EXAM
    
    DURING_EXAM -->|Buka Kalkulator| CALC[SCR-M09a: Kalkulator Bawaan<br/>Floating & Draggable]
    CALC --> EXAM
    
    DURING_EXAM -->|Autosave 30 detik| AUTOSAVE[💾 Simpan ke SQLite/IndexedDB<br/>Sync ke Firebase]
    AUTOSAVE --> EXAM
    
    DURING_EXAM -->|⚠️ Pelanggaran<br/>Terdeteksi| VIOLATION_ENGINE{Violation Engine<br/>Hitung Level}
    
    VIOLATION_ENGINE -->|Level 1| WARN[OVR-P1: Pop-up Peringatan<br/>Dashboard: 🟡 KUNING]
    WARN --> EXAM
    
    VIOLATION_ENGINE -->|Level 2| BLUR[OVR-P2: Layar Blur 60 Detik<br/>Dashboard: 🟠 ORANYE<br/>Timer tetap berjalan!]
    BLUR -->|60 detik habis| EXAM
    
    VIOLATION_ENGINE -->|Level 3 atau<br/>Remote Kill| KILLED[OVR-P3: Layar Merah<br/>Sesi DIAKHIRI<br/>Dashboard: 🔴 MERAH]
    KILLED --> FORCE_SUBMIT[Auto-Submit Jawaban<br/>status: force_killed]
    FORCE_SUBMIT --> POST[SCR-M11: Post-Exam Screen]
    
    DURING_EXAM -->|Waktu Habis| TIMEOUT[Auto-Submit<br/>status: auto_timeout]
    TIMEOUT --> POST
    
    DURING_EXAM -->|Klik Submit| CONFIRM[SCR-M10: Konfirmasi Submit<br/>Ringkasan jawaban]
    CONFIRM -->|Kembali| EXAM
    CONFIRM -->|✅ Kumpulkan| MANUAL_SUBMIT[Submit ke Firebase<br/>status: manual]
    MANUAL_SUBMIT --> POST
    
    POST[SCR-M11: Post-Exam<br/>Timestamp & Ringkasan] --> UNLOCK[Nonaktifkan Kiosk Mode<br/>Android: disable kiosk<br/>iOS: SEB quit command]
    
    UNLOCK --> HISTORY[SCR-M12: Riwayat Ujian]
    HISTORY --> END([🏁 Selesai])
    
    style BLOCKED fill:#ff4444,color:#fff
    style KILLED fill:#ff4444,color:#fff
    style BLUR fill:#ff8800,color:#fff
    style WARN fill:#ffcc00,color:#000
    style EXAM fill:#1a73e8,color:#fff
    style POST fill:#34a853,color:#fff
    style SEB_OPEN fill:#6200ea,color:#fff
    style SEB_VERIFY fill:#6200ea,color:#fff
```

### 🖼️ Diagram Versi Teks (Alur Mahasiswa)
```text
           [🎓 Mahasiswa Membuka Aplikasi]
                          │
                  Deteksi Platform?
                 /                 \
        (Android)                   (iOS)
            │                         │
     Buka Flutter APK           Buka SEB via QR
     Inisialisasi Firebase      Inisialisasi PWA
            │                         │
      Skrining OS OS             SEB Integrity Check
      (Fase 1.1 Gate)           (Fase 1.1 Gate)
            \                         /
             ── Lolos? ──► [❌ Gagal] ──► [🔴 BLOCKED DEVICE (DEAD-END)]
                 │
            [✅ Lolos]
                 │
      [SCR-M03: Login NIM + TTL] ◄─── (Salah) ──┐
                 │                              │
          Firebase Auth Check                   │
                 │                              │
            [✅ Berhasil]                        │
                 │                              │
       [SCR-M04: Biometric] ──── (Gagal 3x) ────┤
                 │                              │
       [SCR-M05: Geofence & WiFi Kampus] ───────┘
                 │
            [✅ Lolos]
                 │
              Platform?
             /         \
          (iOS)      (Android)
            │             │
     [SCR-M06: SEB Gate]  │
            │             │
            └──────┬──────┘
                   ▼
       [SCR-M07: Dashboard Ujian]
                   │
      [SCR-M08: Konfirmasi Pra-Ujian]
                   │
         [Aktivasi Kiosk Mode]
                   │
       [SCR-M09: 📝 LAYAR UJIAN UTAMA]
         ├─ Navigasi Soal / Kalkulator
         ├─ Autosave 30s + Heartbeat 10s
         └─ Deteksi Pelanggaran (Violation Engine)
                   │
             Selesai Ujian?
             /      │       \
      (Waktu Habis) │ (Klik Submit) \ (Pelanggaran 3 / Remote Kill)
           │        │        │       \
           ▼        ▼        ▼        ▼
       [Auto-Sub] [Confirm] [Manual] [🔴 KILLED / Red Screen]
           │        │        │        │
           │        └────────┼────────┘
           ▼                 ▼
     [SCR-M11: Post-Exam Success Screen]
           │
     [Nonaktifkan Kiosk / Quit SEB]
           │
     [SCR-M12: Riwayat Ujian] ──► [🏁 Selesai]
```

### Alur Pengawas: Login → Live Monitoring

```mermaid
flowchart TD
    P_START([👨‍🏫 Pengawas/Dosen Login Web]) --> P_LOGIN[SCR-W01: Login<br/>Email + Password]
    P_LOGIN --> P_DASH[SCR-W02: Dashboard Utama<br/>KPI & Overview]
    
    P_DASH --> P_MONITOR[SCR-W08: Live Monitoring<br/>Real-time Dashboard]
    
    P_MONITOR --> P_TABLE[Tabel Mahasiswa Real-time<br/>Kolom Platform: Android/iOS SEB]
    
    P_TABLE --> P_STATUS{Status Mahasiswa?}
    
    P_STATUS -->|🟢 Normal| P_OBSERVE[Observasi Lanjut]
    P_OBSERVE --> P_TABLE
    
    P_STATUS -->|🟡 Kuning Berkedip<br/>Hukuman 1 Aktif| P_ACTION1{Aksi Pengawas?}
    P_ACTION1 -->|Kirim Peringatan<br/>Tambahan| P_SEND_WARN[Push Warning<br/>ke Perangkat]
    P_ACTION1 -->|Biarkan| P_OBSERVE
    P_SEND_WARN --> P_TABLE
    
    P_STATUS -->|🟠 Oranye<br/>Hukuman 2 Aktif| P_ACTION2{Aksi Pengawas?}
    P_ACTION2 -->|Remote Blur<br/>Tambahan| P_SEND_BLUR[Push Blur 60s<br/>ke Perangkat]
    P_ACTION2 -->|Langsung Kill| P_KILL
    P_ACTION2 -->|Biarkan| P_OBSERVE
    P_SEND_BLUR --> P_TABLE
    
    P_STATUS -->|🔴 Merah<br/>Auto-Killed| P_REVIEW[Lihat Detail<br/>Pelanggaran]
    
    P_STATUS -->|Mencurigakan| P_KILL[🔴 Tekan Tombol<br/>KELUARKAN<br/>Remote Kill Switch]
    P_KILL --> P_CONFIRM_KILL{Konfirmasi Kill?}
    P_CONFIRM_KILL -->|Ya| P_EXECUTE_KILL[Firebase: command = KILL<br/>Perangkat menerima<br/>→ Layar merah<br/>→ Sesi berakhir]
    P_CONFIRM_KILL -->|Batal| P_TABLE
    P_EXECUTE_KILL --> P_TABLE
    
    P_REVIEW --> P_DETAIL[SCR-W09: Detail Pelanggaran<br/>Timeline kronologis]
    P_DETAIL --> P_TABLE
    
    P_TABLE --> P_LOG[Panel Log Pelanggaran<br/>Stream Real-time]
    P_LOG --> P_TABLE
    
    style P_KILL fill:#ff4444,color:#fff
    style P_EXECUTE_KILL fill:#ff4444,color:#fff
    style P_MONITOR fill:#1a73e8,color:#fff
```

### 🖼️ Diagram Versi Teks (Alur Pengawas)
```text
           [👨‍🏫 Pengawas/Dosen Login Web]
                          │
           [SCR-W01: Login Email + Pass]
                          │
           [SCR-W02: Dashboard Utama]
                          │
           [SCR-W08: Live Monitoring Dashboard]
                          │
           [Tabel Mahasiswa Real-time]
                          │
                   Status Mahasiswa?
                 /        │        \
         (🟢 Normal) (🟡 Kuning) (🟠 Oranye)
             │            │            │
             │       Kirim Warning?  Kirim Blur 60s?
             │         /      \         /      \
             │      (Ya)    (Tidak)  (Ya)    (Tidak)
             │       │        │       │        │
             ▼       ▼        ▼       ▼        ▼
       [Observasi] [Push]     │     [Push]  [Kill Switch?]
             │     Warning    │     Blur      /       \
             │       │        │       │     (Ya)     (Tidak)
             │       │        │       │      │         │
             ▼       ▼        ▼       ▼      ▼         │
             └───────┴────────┴───────┴───► [Kill]     │
                                             │         │
                                      [Execute command]│
                                             │         │
                                             ▼         ▼
                                        [Tabel Mahasiswa Real-time] ◄─── (Kembali) ───┐
                                             │                                         │
                                             ├─► [Panel Log Pelanggaran] ──────────────┤
                                             └─► [SCR-W09: Detail Pelanggaran] ────────┘
```

---

## 4.B Diagram Urutan: Sinkronisasi Real-time Pelanggaran

### Skenario: Mahasiswa Mencoba Screenshot → Eskalasi hingga Kill Switch

```mermaid
sequenceDiagram
    autonumber
    
    participant M as 📱 Perangkat Mahasiswa
    participant LE as 🛡️ Local Engine<br/>(Android: Flutter Security Layer<br/>iOS: SEB + PWA JS Engine)
    participant LDB as 💾 Local Storage<br/>(Android: SQLite<br/>iOS: IndexedDB)
    participant FS as ☁️ Firestore
    participant RTDB as ⚡ Realtime DB
    participant CF as ⚙️ Cloud Functions
    participant WEB as 🖥️ Web Dashboard<br/>(Pengawas)
    
    Note over M,WEB: ═══ PELANGGARAN 1: Percobaan Screenshot ═══
    
    M->>LE: Event: Screenshot button pressed
    LE->>LE: Android: FLAG_SECURE intercept<br/>iOS SEB: SEB built-in block<br/>Screenshot = BLACK IMAGE / BLOCKED
    LE->>M: 🟡 Tampilkan OVR-P1<br/>"PERINGATAN: Aktivitas<br/>mencurigakan terdeteksi!"
    
    par Log ke Lokal
        LE->>LDB: INSERT violation_log<br/>type: SCREENSHOT_ATTEMPT<br/>severity: medium
    and Kirim ke Firebase
        LE->>FS: CREATE violation_logs/{vioId}<br/>penalty_triggered: 1<br/>detection_method: flag_secure | seb_built_in
        LE->>RTDB: UPDATE live_sessions/{examId}/{sesId}<br/>violation_count: 1<br/>penalty_level: 1
        LE->>RTDB: PUSH violation_stream/{examId}<br/>type: SCREENSHOT_ATTEMPT
    end
    
    RTDB-->>WEB: 🔔 onValue listener triggered
    WEB->>WEB: Baris mahasiswa berkedip 🟡 KUNING<br/>Log panel menampilkan entry baru<br/>🔊 Notifikasi suara
    
    Note over M: Mahasiswa dismiss warning, lanjut ujian...
    Note over M,WEB: ═══ PELANGGARAN 2: Mencoba Buka Aplikasi Lain ═══
    
    M->>LE: Android: onPause() / App Lifecycle = inactive<br/>iOS SEB: visibilitychange event (hidden)
    LE->>LE: Timer 5 detik dimulai
    LE->>LE: Timer EXPIRED!<br/>App switch > 5 detik = PELANGGARAN
    
    LE->>M: 🟠 Tampilkan OVR-P2<br/>BLUR TOTAL 60 DETIK<br/>Android: Gaussian blur radius 50px<br/>iOS: CSS filter: blur(50px)<br/>Countdown timer overlay
    
    par Log ke Lokal
        LE->>LDB: INSERT violation_log<br/>type: APP_SWITCH_EXTENDED<br/>severity: high
    and Kirim ke Firebase
        LE->>FS: CREATE violation_logs/{vioId2}<br/>penalty_triggered: 2
        LE->>RTDB: UPDATE live_sessions<br/>violation_count: 2<br/>penalty_level: 2<br/>is_blur_active: true
        LE->>RTDB: PUSH violation_stream<br/>type: APP_SWITCH_EXTENDED
    end
    
    RTDB-->>WEB: 🔔 onValue listener triggered
    WEB->>WEB: Baris mahasiswa berubah 🟠 ORANYE<br/>Status: "BLUR AKTIF (58s)"<br/>Counter countdown
    
    Note over M: ⏱️ 60 detik berlalu...<br/>Timer ujian TETAP BERJALAN!
    
    LE->>M: Blur dilepas, kembali ke soal
    LE->>RTDB: is_blur_active: false
    
    Note over M,WEB: ═══ PELANGGARAN 3: Mencoba Screen Record ═══
    
    M->>LE: Android: MediaProjection detected<br/>iOS SEB: SEB built-in block + visibility event
    LE->>LE: violation_count >= max_violations<br/>TRIGGER HUKUMAN 3!
    
    LE->>M: 🔴 Tampilkan OVR-P3<br/>LAYAR MERAH PENUH<br/>"Sesi ujian Anda diakhiri"<br/>Kolom esai DIKUNCI
    
    par Auto-submit jawaban
        LE->>LDB: Mark all answers as final<br/>submit_type: force_killed
        LE->>FS: CREATE submissions/{subId}<br/>submit_type: force_killed<br/>total_violations: 3
    and Log pelanggaran final
        LE->>FS: CREATE violation_logs/{vioId3}<br/>type: SCREEN_RECORD_ATTEMPT<br/>penalty_triggered: 3
        LE->>RTDB: UPDATE live_sessions<br/>violation_count: 3<br/>penalty_level: 3<br/>status: force_killed
        LE->>RTDB: PUSH violation_stream<br/>type: SCREEN_RECORD_ATTEMPT<br/>severity: critical
    end
    
    RTDB-->>WEB: 🔔 onValue listener triggered
    WEB->>WEB: Baris mahasiswa berubah 🔴 MERAH<br/>Status: "DIKELUARKAN"<br/>🔊 Alert keras
    
    Note over M,WEB: ═══ SKENARIO ALTERNATIF: Remote Kill oleh Pengawas ═══
    
    WEB->>WEB: Pengawas klik 🔴 "Keluarkan"<br/>Konfirmasi dialog
    WEB->>RTDB: SET proctor_commands/{examId}/{sesId}<br/>command: "KILL"<br/>issued_by: proctor_uid
    
    RTDB-->>LE: 🔔 onValue listener triggered<br/>Command received: KILL
    
    LE->>LE: Acknowledge command
    LE->>RTDB: proctor_commands: acknowledged: true
    
    LE->>M: 🔴 Tampilkan OVR-P3<br/>LAYAR MERAH<br/>"Sesi diakhiri oleh pengawas"
    
    par
        LE->>FS: submissions: force_killed
        LE->>FS: violation_logs: REMOTE_KILL
        LE->>RTDB: status: force_killed
    end
    
    LE->>LE: Android: Nonaktifkan Kiosk Mode<br/>iOS: SEB quit command
    
    RTDB-->>WEB: Status updated
    WEB->>WEB: ✅ Konfirmasi:<br/>"Mahasiswa berhasil dikeluarkan"
```

### 🖼️ Diagram Versi Teks (Sequence: Sinkronisasi Pelanggaran)
```text
Mhs Device           Local Engine          Local Storage         Firebase DBs          Web Dashboard
    │                     │                      │                     │                     │
    ├─(1) Screenshot──────►│                      │                     │                     │
    │     Attempt         ├─(2) Block capture    │                     │                     │
    │◄─(3) Show OVR-P1────┤                      │                     │                     │
    │                     ├─(4) Write log───────►│                     │                     │
    │                     ├─(5) Update real-time ┼────────────────────►│                     │
    │                     │     violation state  │                     ├─(6) Real-time update►│
    │                     │                      │                     │     (Yellow highlight)
    │                     │                      │                     │                     │
    │═════════════════════╪══════════════════════╪═════════════════════╪═════════════════════╪════
    │                     │                      │                     │                     │
    ├─(7) App Switch > 5s─►│                      │                     │                     │
    │◄─(8) Show OVR-P2────┤                      │                     │                     │
    │     (Blur Screen)   ├─(9) Write log───────►│                     │                     │
    │                     ├─(10) Update state────┼────────────────────►│                     │
    │                     │      (is_blur_active)│                     ├─(11) Real-time update►│
    │                     │                      │                     │     (Orange highlight)
    │                     │                      │                     │                     │
    │═════════════════════╪══════════════════════╪═════════════════════╪═════════════════════╪════
    │                     │                      │                     │                     │
    ├─(12) Screen Record──►│                      │                     │                     │
    │                      ├─(13) Hit Limit (3x)  │                     │                     │
    │◄─(14) Show OVR-P3────┤                      │                     │                     │
    │      (Red Screen)    ├─(15) Write final log►│                     │                     │
    │                      ├─(16) Auto-submit─────┼────────────────────►│                     │
    │                      │      answers         │                     ├─(17) Real-time update►│
    │                      │                      │                     │     (Red highlight)
```

---

## 4.C Diagram Hubungan Entitas (ERD) — Skema Firestore

<!-- REVISED: ERD diperbarui dengan field baru (platform, seb_version, kiosk_method, detection_method) dan entitas SEB_CONFIGS -->
```mermaid
erDiagram
    USERS {
        string uid PK
        string role "mahasiswa|dosen|pengawas|admin"
        string nim UK "Nomor Induk Mahasiswa"
        string full_name
        string email UK
        timestamp date_of_birth "Password mahasiswa"
        string prodi
        int semester
        boolean is_active
        boolean biometric_registered
        string registered_device_id FK
        boolean flagged
        int total_violations_alltime
        timestamp created_at
        timestamp updated_at
    }
    
    DEVICE_REGISTRY {
        string device_id PK
        string student_uid FK
        string platform "android|ios"
        string device_model
        string os_version
        string app_version
        string firebase_token "FCM Token"
        string biometric_capability
        timestamp first_registered_at
        timestamp last_active_at
        boolean is_blocked
        string blocked_reason
    }
    
    COURSES {
        string course_id PK
        string course_code UK
        string course_name
        int sks
        int semester
        string prodi
        string lecturer_uid FK
        string lecturer_name "Denormalisasi"
        array enrolled_students "Array UID"
        timestamp created_at
        timestamp updated_at
    }
    
    QUESTION_BANKS {
        string question_bank_id PK
        string course_id FK
        string created_by FK
        string question_text "Rich text"
        string question_type "esai|uraian|analisis|perhitungan"
        array question_images "Firebase Storage URLs"
        int max_score
        string rubric_guide
        string difficulty "mudah|sedang|sulit"
        array tags
        boolean is_active
        timestamp created_at
        timestamp updated_at
    }
    
    EXAMS {
        string exam_id PK
        string exam_title
        string course_id FK
        string course_code "Denormalisasi"
        string course_name "Denormalisasi"
        string created_by FK
        timestamp exam_date
        int duration_minutes
        timestamp end_time "Computed"
        string status "draft|scheduled|live|completed|cancelled"
        int total_questions
        int total_max_score
        float geofence_center_lat
        float geofence_center_lng
        float geofence_radius_meters
        array allowed_network_ssids
        int max_violations "Default: 3"
        int blur_penalty_seconds "Default: 60"
        array eligible_students "Array UID"
        array question_order "Array questionBankId"
        boolean shuffle_questions
        timestamp created_at
        timestamp updated_at
    }
    
    EXAM_QUESTIONS {
        string exam_id FK "Parent: exams"
        int order_index PK
        string question_bank_ref FK
        string question_text "Snapshot"
        array question_images "Snapshot"
        string question_type
        int max_score
    }
    
    EXAM_SESSIONS {
        string session_id PK
        string exam_id FK
        string student_uid FK
        string student_nim "Denormalisasi"
        string student_name "Denormalisasi"
        string device_id FK
        string device_platform
        string device_model
        string os_version
        string platform "android_apk|ios_seb BARU"
        string seb_version "Versi SEB iOS only BARU"
        string kiosk_method "flutter_kiosk|seb_kiosk BARU"
        timestamp started_at
        int server_start_epoch_ms
        timestamp expected_end_at
        string status "active|submitted|force_killed|expired|disconnected"
        string connection_status "online|offline"
        timestamp last_heartbeat
        int progress_answered
        int progress_total
        int progress_marked
        int current_question_index
        int violation_count
        int current_penalty_level "0|1|2|3"
        boolean is_blur_active
        timestamp blur_end_time
        boolean is_killed
        string killed_by FK "UID Pengawas"
        string killed_reason
        float gps_lat
        float gps_lng
        timestamp last_autosave_at
        string ip_address
    }
    
    SUBMISSIONS {
        string submission_id PK
        string exam_id FK
        string session_id FK
        string student_uid FK
        string student_nim
        string student_name
        string course_id FK
        timestamp submitted_at
        string submit_type "manual|auto_timeout|force_killed"
        int total_violations
        int final_penalty_level
        float total_score "Diisi dosen"
        string grading_status "pending|in_progress|graded|finalized"
        string graded_by FK
        timestamp graded_at
        string grading_notes
        string integrity_flag "clean|warning|suspicious"
        timestamp created_at
    }
    
    SUBMISSION_ANSWERS {
        string submission_id FK "Parent: submissions"
        int question_index PK
        string question_ref FK
        string question_text_snapshot
        string answer_text "Jawaban esai"
        int answer_length
        int word_count
        boolean is_marked
        int time_spent_seconds
        timestamp first_answered_at
        timestamp last_edited_at
        int edit_count
        boolean typing_anomaly_detected
        float score "Diisi dosen"
        string feedback "Komentar dosen"
    }
    
    VIOLATION_LOGS {
        string violation_id PK
        string exam_id FK
        string session_id FK
        string student_uid FK
        string student_nim
        string student_name
        string violation_type "Kode pelanggaran"
        string violation_category
        string platform "android|ios_seb REVISED"
        string detection_method "Metode deteksi BARU"
        string severity "low|medium|high|critical"
        int penalty_triggered "1|2|3"
        string description
        map device_state "Snapshot perangkat"
        map metadata "Data tambahan"
        string auto_action_taken
        string resolved_by FK
        string resolution_notes
        timestamp timestamp "Server time"
        timestamp client_timestamp
    }
    
    SEB_CONFIGS {
        string config_id PK
        string exam_id FK
        string seb_file_url "Firebase Storage URL"
        string qr_code_url "QR code URL"
        string start_url "PWA exam URL"
        array allowed_urls "Whitelist URLs"
        string config_hash "SHA-256 hash"
        string created_by FK
        timestamp created_at
        timestamp updated_at
    }
    
    GEOFENCE_CONFIG {
        string config_id PK
        float center_latitude
        float center_longitude
        float radius_meters
        array allowed_ssids
        array allowed_ip_ranges
    }
    
    SYSTEM_CONFIG {
        string config_id PK
        int max_violations_default
        int blur_duration_seconds
        int heartbeat_interval_seconds
        int autosave_interval_seconds
        int offline_tolerance_seconds
        int typing_speed_threshold_cps
        string app_min_version_android
        string seb_min_version_ios "REVISED dari app_min_version_ios"
        boolean maintenance_mode
    }
    
    USERS ||--o| DEVICE_REGISTRY : "memiliki 1 perangkat"
    USERS ||--o{ COURSES : "mengajar (dosen)"
    USERS }o--o{ COURSES : "terdaftar (mahasiswa)"
    USERS ||--o{ QUESTION_BANKS : "membuat soal"
    USERS ||--o{ EXAMS : "membuat ujian"
    USERS ||--o{ EXAM_SESSIONS : "mengikuti ujian"
    USERS ||--o{ SUBMISSIONS : "mengumpulkan"
    USERS ||--o{ VIOLATION_LOGS : "melakukan pelanggaran"
    
    COURSES ||--o{ QUESTION_BANKS : "memiliki bank soal"
    COURSES ||--o{ EXAMS : "memiliki ujian"
    
    EXAMS ||--o{ EXAM_QUESTIONS : "berisi soal (sub-koleksi)"
    EXAMS ||--o{ EXAM_SESSIONS : "memiliki sesi"
    EXAMS ||--o{ SUBMISSIONS : "menerima submission"
    EXAMS ||--o{ VIOLATION_LOGS : "mencatat pelanggaran"
    EXAMS ||--o| SEB_CONFIGS : "memiliki konfigurasi SEB"
    
    QUESTION_BANKS ||--o{ EXAM_QUESTIONS : "di-snapshot ke"
    
    EXAM_SESSIONS ||--|| SUBMISSIONS : "menghasilkan 1 submission"
    EXAM_SESSIONS ||--o{ VIOLATION_LOGS : "mencatat pelanggaran"
    EXAM_SESSIONS }o--|| DEVICE_REGISTRY : "menggunakan perangkat"
    
    SUBMISSIONS ||--o{ SUBMISSION_ANSWERS : "berisi jawaban (sub-koleksi)"
```

---

<!-- REVISED: Seksi 5 baru — Konfigurasi Safe Exam Browser -->
# 5. KONFIGURASI SAFE EXAM BROWSER (SEB)

## 5.1 Tentang SEB

**Safe Exam Browser (SEB)** adalah browser kiosk open source yang dikembangkan oleh **ETH Zurich** dan University of Giessen. SEB tersedia **gratis** di App Store (iOS) dan Google Play (Android, opsional). Untuk proyek ini, SEB digunakan **khusus untuk platform iOS** sebagai pengganti Flutter APK + Guided Access manual.

**Keunggulan SEB dibanding Guided Access manual:**
- ✅ Kiosk mode **otomatis** — mahasiswa tidak perlu setting manual
- ✅ Screenshot & screen recording **otomatis diblokir**
- ✅ Copy-paste **otomatis diblokir**
- ✅ Jailbreak detection **built-in**
- ✅ URL whitelist — hanya bisa akses halaman ujian
- ✅ Distribusi konfigurasi via **QR code / link** — mudah untuk pengawas
- ✅ **Gratis** dan open source (lisensi MPL 2.0)

## 5.2 Format File Konfigurasi `.seb`

File `.seb` adalah file XML terenkripsi yang berisi konfigurasi SEB. File ini di-generate oleh admin panel dan di-hosting di Firebase Storage.

### Struktur Konfigurasi `.seb`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" 
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <!-- URL Ujian (PWA) -->
    <key>startURL</key>
    <string>https://uas-feb.web.app/exam/{examId}</string>
    
    <!-- Whitelist URL yang diizinkan -->
    <key>URLFilterEnable</key>
    <true/>
    <key>URLFilterRules</key>
    <array>
        <dict>
            <key>action</key>
            <integer>1</integer> <!-- 1 = Allow -->
            <key>expression</key>
            <string>uas-feb.web.app/*</string>
        </dict>
        <dict>
            <key>action</key>
            <integer>1</integer>
            <key>expression</key>
            <string>*.googleapis.com/*</string>
        </dict>
        <dict>
            <key>action</key>
            <integer>1</integer>
            <key>expression</key>
            <string>*.firebaseio.com/*</string>
        </dict>
    </array>
    
    <!-- Keamanan -->
    <key>enableScreenCapture</key>
    <false/>  <!-- Block screenshot -->
    
    <key>enableClipboard</key>
    <false/>  <!-- Block copy-paste -->
    
    <key>allowQuit</key>
    <false/>  <!-- Mahasiswa tidak bisa quit SEB -->
    
    <key>allowPreferencesWindow</key>
    <false/>  <!-- Block akses settings SEB -->
    
    <key>enableBrowserWindowToolbar</key>
    <false/>  <!-- Sembunyikan toolbar browser -->
    
    <key>showNavigationButtons</key>
    <false/>  <!-- Sembunyikan tombol navigasi -->
    
    <key>enableJavaScript</key>
    <true/>   <!-- Wajib untuk PWA -->
    
    <key>blockPopUpWindows</key>
    <true/>   <!-- Block popup -->
    
    <key>enableSebBrowserLogging</key>
    <true/>   <!-- Log aktivitas SEB -->
    
    <!-- Jailbreak Detection -->
    <key>detectJailbreak</key>
    <true/>
    
    <key>allowVirtualMachine</key>
    <false/>  <!-- Block simulator/emulator -->
    
    <!-- Quit Password (hanya pengawas yang tahu) -->
    <key>hashedQuitPassword</key>
    <string>{SHA256_HASH_OF_QUIT_PASSWORD}</string>
</dict>
</plist>
```

### Setting Kritis

| Setting | Nilai | Keterangan |
|---------|-------|------------|
| `startURL` | `https://uas-feb.web.app/exam/{examId}` | URL PWA ujian spesifik |
| `URLFilterEnable` | `true` | Aktifkan filter URL |
| `enableScreenCapture` | `false` | Blokir screenshot |
| `enableClipboard` | `false` | Blokir clipboard/copy-paste |
| `allowQuit` | `false` | Mahasiswa tidak bisa keluar SEB |
| `detectJailbreak` | `true` | Deteksi jailbreak aktif |
| `allowVirtualMachine` | `false` | Blokir VM/simulator |
| `hashedQuitPassword` | SHA-256 hash | Password quit hanya untuk pengawas |

## 5.3 Distribusi Konfigurasi SEB

### Alur Distribusi

```
┌──────────────────────────────────────────────────────────────┐
│                    ADMIN PANEL (SCR-W06)                       │
│                                                                │
│  1. Dosen membuat ujian dan klik "Publikasikan"               │
│  2. Cloud Function otomatis:                                   │
│     a. Generate file .seb dengan konfigurasi ujian             │
│     b. Encrypt file .seb dengan password                       │
│     c. Upload ke Firebase Storage                              │
│     d. Generate QR code berisi link ke file .seb              │
│     e. Simpan metadata ke koleksi `seb_configs`               │
│                                                                │
│  3. Admin panel menampilkan:                                   │
│     ┌────────────┐    ┌──────────────────────────┐           │
│     │  QR Code   │    │  Link download .seb      │           │
│     │  ████████  │    │  https://uas-feb.web.app │           │
│     │  ████████  │    │  /seb/exam_001.seb       │           │
│     │  ████████  │    └──────────────────────────┘           │
│     └────────────┘                                            │
│     Tombol "Copy Link" + "Download QR"                       │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                    PENGAWAS DI RUANG UJIAN                     │
│                                                                │
│  Opsi distribusi ke mahasiswa iOS:                            │
│  A. Tampilkan QR code di layar proyektor                     │
│  B. Share link via group chat / broadcast                     │
│  C. Print QR code dan tempel di setiap meja                  │
└──────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                    PERANGKAT iOS MAHASISWA                     │
│                                                                │
│  1. Mahasiswa scan QR code / klik link .seb                  │
│  2. iOS prompt: "Buka di Safe Exam Browser?"                  │
│  3. SEB terbuka → load konfigurasi → kiosk mode aktif        │
│  4. SEB membuka startURL → PWA ujian dimuat                  │
│  5. Mahasiswa mengerjakan ujian dalam SEB                     │
│  6. Setelah selesai → pengawas memasukkan quit password      │
│     ATAU sistem mengirim quit command setelah submit          │
└──────────────────────────────────────────────────────────────┘
```

## 5.4 Hosting File `.seb` di Firebase Storage

```
firebase-storage-root/
├── seb_configs/
│   ├── exam_akt301_2026.seb          # File konfigurasi terenkripsi
│   ├── exam_akt301_2026_qr.png       # QR code untuk distribusi
│   └── ...
└── ...
```

> [!WARNING]
> File `.seb` berisi konfigurasi keamanan dan **WAJIB** dilindungi:
> - Firebase Storage Rules: hanya admin/dosen yang bisa upload/update
> - Mahasiswa hanya bisa download (read-only)
> - File di-enkripsi oleh SEB Configuration Tool sebelum upload
> - QR code berisi deep link `sebs://` yang hanya bisa dibuka oleh SEB

---

# LAMPIRAN: RINGKASAN ARSITEKTUR TERINTEGRASI

<!-- REVISED: Tabel integrasi diperbarui untuk menunjukkan perbedaan Android vs iOS SEB -->
## Peta Integrasi 5 Fase ↔ Komponen Sistem

| Fase Keamanan | Layar Android | Layar iOS (SEB/PWA) | Koleksi Firestore | Realtime DB Path | Cloud Function |
|---------------|--------------|---------------------|-------------------|-------------------|----------------|
| **Fase 1**: Gerbang Masuk | `SCR-M02` → `SCR-M05` (Flutter native) | `SCR-M02` → `SCR-M05` (SEB built-in + Web API) | `users`, `device_registry`, `geofence_config` | — | `validateDevice()`, `startExamSession()` |
| **Fase 2**: Anti-Kebocoran | `SCR-M09` (FLAG_SECURE, Watermark) | `SCR-M09` (SEB block screenshot, CSS watermark) | `violation_logs` | `violation_stream/` | — |
| **Fase 3**: Isolasi | `SCR-M09` (Kiosk Mode, Anti-Split) | `SCR-M06` + `SCR-M09` (SEB Kiosk, visibilitychange API) | `violation_logs`, `exam_sessions` | `live_sessions/` | — |
| **Fase 4**: Anti-Kopas | `SCR-M09` (Clipboard, Input Detection) | `SCR-M09` (SEB block clipboard, JS paste event) | `violation_logs`, `submission_answers` | — | `detectTypingAnomaly()` |
| **Fase 5**: Eskalasi | `OVR-P1/P2/P3` | `OVR-P1/P2/P3` (identik, via PWA JS) | `violation_logs`, `exam_sessions` | `proctor_commands/`, `violation_stream/` | `escalateViolation()`, `killSession()` |

## Tech Stack Lengkap

<!-- REVISED: Tech stack diperbarui dengan SEB, PWA, IndexedDB, WebAuthn, dan Firebase JS SDK -->
| Komponen | Teknologi |
|----------|-----------|
| **Mobile App (Android)** | Flutter 3.x (Dart) |
| **Mobile App (iOS)** | Safe Exam Browser (SEB) + PWA (HTML/CSS/JS) |
| State Management (Android) | Riverpod / BLoC |
| State Management (iOS PWA) | Vanilla JS / lightweight reactive library |
| Local DB (Android) | SQLite (`sqflite`) + Hive (untuk cache ringan) |
| Local DB (iOS PWA) | IndexedDB + Service Worker Cache |
| Enkripsi Lokal (Android) | AES-256-GCM via `encrypt` package |
| Enkripsi Lokal (iOS PWA) | AES-256-GCM via Web Crypto API |
| Auth | Firebase Authentication (Custom Token untuk NIM-based login) |
| Auth (iOS PWA) | Firebase JS SDK (`firebase/auth`) |
| Database Persisten | Cloud Firestore |
| Real-time Data | Firebase Realtime Database |
| Push Notifications | Firebase Cloud Messaging (FCM) |
| Server Logic | Firebase Cloud Functions (Node.js / TypeScript) |
| File Storage | Firebase Storage (gambar soal + file `.seb`) |
| Web Admin | React.js / Next.js + Firebase Web SDK |
| Security (Android) | SafetyNet / Play Integrity API, ProGuard/R8 |
| Security (iOS) | SEB built-in (screenshot block, clipboard block, jailbreak detection, kiosk mode) |
| Biometric (Android) | `local_auth` Flutter package |
| Biometric (iOS PWA) | WebAuthn API (Face ID / Touch ID) |
| Geofencing (Android) | `geolocator` + `geocoding` Flutter packages |
| Geofencing (iOS PWA) | Browser Geolocation API (`navigator.geolocation`) |
| Kiosk Mode (Android) | `android_kiosk` / custom platform channel |
| Kiosk Mode (iOS) | Safe Exam Browser kiosk mode (otomatis via file `.seb`) |
| Connectivity (Android) | `connectivity_plus` Flutter package |
| Connectivity (iOS PWA) | `navigator.onLine` + `online`/`offline` events |
| Time Sync | Firebase Cloud Functions (HTTPS Callable) |
| PWA (iOS) | `manifest.json`, Service Worker, IndexedDB |
| SEB Configuration | SEB Config Tool + Firebase Storage hosting |

---

> [!NOTE]
> Dokumen ini adalah **cetak biru arsitektur versi 1.1.0**. Perubahan utama dari v1.0.0: platform iOS diubah dari Flutter APK + Guided Access manual menjadi **Safe Exam Browser (SEB) + PWA**. Seluruh alur Android Flutter APK **tidak berubah**. Setiap komponen telah dirancang untuk saling terintegrasi dengan dokumen "KONSEP KEAMANAN APK UAS" sebagai acuan utama. Dokumen ini siap digunakan sebagai instruksi untuk proses **vibe coding** selanjutnya.
