# Skema Database Firestore - FEB UNSAP Exam

Dokumen ini menjelaskan struktur data (skema Firestore) untuk sistem ujian FEB UNSAP dengan dukungan hybrid (Android APK Kiosk Mode & iOS SEB).

## Koleksi Utama

### 1. `users`
Menyimpan data pengguna (mahasiswa, dosen, admin, pengawas).
- `uid` (String): ID Unik pengguna (Primary Key)
- `name` (String): Nama lengkap
- `email` (String): Alamat email
- `nim_nip` (String): Nomor Induk Mahasiswa atau NIP
- `role` (String): `student` | `lecturer` | `supervisor` | `admin`
- `created_at` (Timestamp): Waktu akun dibuat
- `updated_at` (Timestamp): Waktu terakhir diperbarui
- `biometric_hash` (String, opsional): Hash biometrik mahasiswa

### 2. `courses`
Menyimpan daftar mata kuliah.
- `course_id` (String): ID Mata Kuliah
- `code` (String): Kode MK
- `name` (String): Nama MK
- `credits` (Number): Jumlah SKS
- `lecturer_id` (String): ID Dosen Pengampu (Ref to `users`)

### 3. `exams`
Menyimpan informasi ujian yang dibuat oleh dosen.
- `exam_id` (String): ID Ujian
- `course_id` (String): ID Mata Kuliah (Ref to `courses`)
- `title` (String): Judul ujian (Misal: UAS Gasal 2024/2025)
- `start_time` (Timestamp): Waktu mulai ujian
- `end_time` (Timestamp): Waktu akhir ujian
- `duration` (Number): Durasi dalam menit
- `status` (String): `draft` | `scheduled` | `active` | `completed`
- `settings` (Map):
  - `allow_late` (Boolean): Boleh terlambat atau tidak
  - `late_tolerance_minutes` (Number): Toleransi keterlambatan
  - `require_biometric` (Boolean): Butuh verifikasi wajah/sidik jari
  - `require_location` (Boolean): Butuh geofence

### 4. `exam_sessions`
Melacak sesi ujian aktif mahasiswa dan platform yang digunakan.
- `session_id` (String): ID Sesi
- `exam_id` (String): ID Ujian (Ref to `exams`)
- `user_id` (String): ID Mahasiswa (Ref to `users`)
- `status` (String): `ongoing` | `submitted` | `blocked`
- `started_at` (Timestamp): Waktu mulai mengerjakan
- `submitted_at` (Timestamp, nullable): Waktu selesai
- `platform` (String): `android_apk` | `ios_seb` (PENTING untuk deteksi platform)
- `device_info` (Map):
  - `os_version` (String)
  - `device_model` (String)
- `kiosk_method` (String, nullable): Metode kiosk yang aktif (hanya android)
- `seb_version` (String, nullable): Versi SEB (hanya iOS)

### 5. `submissions` / `answers`
Menyimpan jawaban mahasiswa.
- `submission_id` (String): ID Submisi
- `session_id` (String): ID Sesi (Ref to `exam_sessions`)
- `exam_id` (String): ID Ujian
- `user_id` (String): ID Mahasiswa
- `answers` (Array of Map):
  - `question_id` (String)
  - `answer_value` (String)
  - `answered_at` (Timestamp)

### 6. `violation_logs`
Mencatat pelanggaran ujian secara real-time.
- `log_id` (String): ID Log
- `session_id` (String): ID Sesi terkait
- `user_id` (String): ID Mahasiswa
- `timestamp` (Timestamp): Waktu pelanggaran terjadi
- `detection_method` (String): Cara deteksi (Misal: `seb_quit_attempt`, `android_app_switch`, `screen_recording`)
- `severity` (String): `low` | `medium` | `high` | `critical`
- `action_taken` (String): Aksi yang diambil sistem (Misal: `warned`, `blocked`, `kicked`)

### 7. `seb_configs` (BARU)
Menyimpan konfigurasi file `.seb` untuk pengguna iOS.
- `config_id` (String): ID Konfigurasi
- `exam_id` (String): ID Ujian
- `seb_file_url` (String): Link download file .seb dari Firebase Storage
- `seb_keys` (Map):
  - `BrowserExamKey` (String): Kunci untuk verifikasi integritas SEB
  - `ConfigKey` (String): Kunci konfigurasi SEB
- `qr_code_url` (String): Link gambar QR Code untuk scan cepat

### 8. `device_registry`
Menyimpan daftar perangkat terdaftar per mahasiswa.
- `device_id` (String): Hardware ID Perangkat
- `user_id` (String): ID Mahasiswa
- `registered_at` (Timestamp): Waktu register
- `status` (String): `approved` | `blocked`

### 9. `geofence_config`
Menyimpan koordinat WiFi / GPS lokasi ujian (Kampus FEB UNSAP).
- `config_id` (String): ID Lokasi
- `name` (String): Nama Gedung/Ruangan
- `latitude` (Number): Koordinat Latitude
- `longitude` (Number): Koordinat Longitude
- `radius_meters` (Number): Radius toleransi (meter)
- `allowed_wifi_ssids` (Array of String): Daftar SSID WiFi yang diperbolehkan

### 10. `system_config`
Konfigurasi global sistem.
- `config_id` (String): `global`
- `maintenance_mode` (Boolean): Sedang maintenance
- `current_academic_year` (String): Tahun ajaran aktif
- `force_update_android_version` (String): Versi minimal APK
- `force_update_seb_version` (String): Versi minimal SEB iOS
