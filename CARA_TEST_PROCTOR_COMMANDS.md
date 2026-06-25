# 🧪 Panduan Testing Perintah Pengawas

## Persiapan

### 1. Setup Ujian di Admin Panel
1. Login sebagai admin
2. Buka **Jadwal Ujian**
3. Pastikan ada ujian dengan status **"Berlangsung"** (active)
4. Catat `examId` ujian tersebut

### 2. Setup Mahasiswa di Android
1. Login sebagai mahasiswa di APK Android
2. Pilih mata kuliah yang sedang berlangsung
3. Klik **"Mulai Ujian"**
4. Layar ujian harus muncul dengan soal

### 3. Buka Live Monitoring di Admin Panel
1. Dari halaman Jadwal Ujian, klik tombol **"Monitor"** pada ujian yang berlangsung
2. Atau buka URL: `http://localhost:5173/monitor?examId=XXX`
3. Tabel mahasiswa harus menampilkan mahasiswa yang sedang mengerjakan

---

## Test Case 1: Peringatan (WARN)

### Langkah Testing:

**Di Admin Panel:**
1. ✅ Lihat tabel monitoring
2. ✅ Pastikan ada mahasiswa dengan status **🟢 Normal** (level 0)
3. ✅ Klik tombol **kuning** dengan ikon ⚠️ (Kirim Peringatan)

**Di Android APK:**
1. ✅ **Langsung** muncul popup merah di atas layar
2. ✅ Teks: **"PERINGATAN DARI PENGAWAS"**
3. ✅ Ada tombol **"SAYA MENGERTI"**
4. ✅ Klik tombol → popup hilang
5. ✅ Mahasiswa masih bisa mengerjakan ujian

**Kembali ke Admin Panel:**
1. ✅ Status mahasiswa berubah menjadi **🟡 Peringatan** (level 1)
2. ✅ Kolom "Vio Level" menunjukkan angka **1**

### ✅ PASS jika:
- Popup muncul **dalam 1-2 detik** setelah admin klik tombol
- Level violation di admin panel **update otomatis**

---

## Test Case 2: Blur Layar (BLUR)

### Langkah Testing:

**Di Admin Panel:**
1. ✅ Klik tombol **oranye** dengan ikon 👁️ (Force Blur Layar)

**Di Android APK:**
1. ✅ **Langsung** seluruh layar menjadi **blur/kabur**
2. ✅ Overlay hitam transparan menutupi layar
3. ✅ Teks: **"LAYAR DIBLUR OLEH PENGAWAS"**
4. ✅ Mahasiswa **tidak bisa mengetik** jawaban
5. ✅ Mahasiswa **tidak bisa klik tombol** navigasi soal
6. ✅ TextField jawaban menjadi **read-only**

**Kembali ke Admin Panel:**
1. ✅ Status mahasiswa berubah menjadi **🟠 Blur Aktif** (level 2)
2. ✅ Kolom "Vio Level" menunjukkan angka **2**
3. ✅ Baris mahasiswa highlight dengan warna oranye

### ✅ PASS jika:
- Blur effect aktif **dalam 1-2 detik**
- Mahasiswa benar-benar **tidak bisa mengerjakan** ujian (semua input dikunci)
- Level violation di admin panel **update otomatis**

### Cara Unlock (Opsional):
Untuk testing lebih lanjut, admin bisa membuka blur dengan cara:
1. Buka Firebase Console → Firestore
2. Collection: `exam_sessions`
3. Cari dokumen mahasiswa → hapus field `proctor_command`
4. Android akan otomatis unlock layar

---

## Test Case 3: Keluarkan Paksa (KILL)

### ⚠️ WARNING:
Command ini akan **mengeluarkan mahasiswa dari ujian secara permanen**. Pastikan ini ujian testing, bukan ujian real!

### Langkah Testing:

**Di Admin Panel:**
1. ✅ Klik tombol **merah** dengan ikon ❌ (Keluarkan Paksa)
2. ✅ Mungkin muncul konfirmasi — klik **OK**

**Di Android APK:**
1. ✅ **Langsung** layar berubah menjadi **merah penuh**
2. ✅ Overlay dengan teks: **"DIKELUARKAN OLEH PENGAWAS"**
3. ✅ Teks: **"Anda telah dikeluarkan dari sesi ujian. Sedang memproses..."**
4. ✅ Setelah 2-3 detik, muncul **dialog putih**
5. ✅ Dialog teks: **"Sesi Ujian Diakhiri"** + **"Anda dikeluarkan paksa dari ujian oleh pengawas."**
6. ✅ Ada tombol **"OK, Mengerti"**
7. ✅ Klik OK → navigasi ke halaman **Post-Exam** (halaman selesai ujian)
8. ✅ Mahasiswa **tidak bisa kembali** ke halaman ujian (kiosk mode nonaktif)

**Kembali ke Admin Panel:**
1. ✅ Status mahasiswa berubah menjadi **🔴 Dikeluarkan** atau **✅ Selesai**
2. ✅ Kolom "Vio Level" menunjukkan angka **3**
3. ✅ Baris mahasiswa highlight dengan warna merah
4. ✅ Tombol aksi menjadi **disabled** (tidak bisa klik lagi)

**Cek Firestore:**
1. ✅ Buka Firebase Console → Firestore → `exam_sessions/{sessionId}`
2. ✅ Field `status` berubah menjadi `'completed'`
3. ✅ Field `ended_by` = `'admin'`
4. ✅ Field `endTime` terisi dengan timestamp

### ✅ PASS jika:
- Kill command aktif **dalam 1-2 detik**
- Mahasiswa **langsung dikeluarkan** dari ujian
- Session status di Firestore **update otomatis**
- Mahasiswa tidak bisa kembali ke halaman ujian

---

## 🐛 Troubleshooting

### Masalah 1: Tombol diklik, tapi tidak ada reaksi di Android

**Kemungkinan Penyebab:**
1. ❌ SessionId di tabel tidak sama dengan sessionId di Android
2. ❌ Firebase Rules melarang admin menulis ke `exam_sessions`
3. ❌ Android tidak listening (listener belum aktif)

**Cara Debug:**
1. **Cek Console Browser** (Admin Panel):
   - Buka DevTools → Console
   - Klik tombol WARN/BLUR/KILL
   - Harus muncul: `✅ Command WARN sent to session XXX`
   - Jika ada error → cek Firebase Rules

2. **Cek Firebase Console**:
   - Buka Firestore → `exam_sessions` → pilih session mahasiswa
   - Refresh setelah klik tombol
   - Harus ada field `proctor_command` dengan value:
     ```json
     {
       "command": "WARN",
       "sentAt": Timestamp,
       "id": "WARN_xxx",
       "processed": false
     }
     ```
   - Jika tidak ada → masalah di admin panel
   - Jika ada tapi `processed` tetap `false` → masalah di Android

3. **Cek Log Android** (Flutter DevTools atau Logcat):
   - Filter log: `ViolationService`
   - Harus muncul:
     ```
     [ViolationService] Listening to proctor commands for session: XXX
     [ViolationService] Received command: WARN
     ```
   - Jika tidak muncul → listener tidak aktif

**Solusi:**
- Pastikan mahasiswa sudah **masuk ke layar ujian** (bukan masih di pre-exam)
- Pastikan `initialize()` dipanggil di `pre_exam_screen.dart`
- Restart aplikasi Android dan coba lagi

---

### Masalah 2: Command sampai, tapi UI tidak muncul

**Kemungkinan Penyebab:**
1. ❌ Widget overlay tidak ditambahkan ke Stack
2. ❌ ViolationLevel state tidak update
3. ❌ Provider tidak rebuild UI

**Cara Debug:**
1. **Cek State Provider** (Flutter DevTools):
   - Tab: Providers
   - Cari: `violationNotifierProvider`
   - Nilai harus berubah dari `ViolationLevel.none` → `ViolationLevel.warning`

2. **Cek Widget Tree**:
   - Tab: Widget Inspector
   - Cari: `WarningPopup` atau `BlurOverlay`
   - Harus ada di tree jika command diterima

**Solusi:**
- Rebuild provider: `flutter pub run build_runner build --delete-conflicting-outputs`
- Hot restart (bukan hot reload)

---

### Masalah 3: Mahasiswa tidak muncul di tabel Live Monitor

**Penyebab:**
- Mahasiswa belum `_enterExam()` (belum masuk ke `exam_screen.dart`)
- Session belum dibuat di Firestore
- `examId` di session tidak sama dengan examId di URL monitoring

**Solusi:**
- Pastikan mahasiswa sudah klik **"Mulai Ujian"** dari dashboard
- Cek Firestore → `exam_sessions` → pastikan ada dokumen dengan:
  ```json
  {
    "examId": "exam-xxx",
    "userId": "2211001234",
    "status": "active",
    "name": "Nama Mahasiswa",
    "platform": "android_apk"
  }
  ```

---

## 📊 Checklist Testing Lengkap

### Setup
- [ ] Ujian dibuat di Admin Panel
- [ ] Ujian sudah di-aktifkan (status = `'active'`)
- [ ] Mahasiswa sudah login di Android
- [ ] Mahasiswa sudah masuk ke layar ujian
- [ ] Admin buka halaman Live Monitor
- [ ] Mahasiswa muncul di tabel monitoring

### Test WARN
- [ ] Admin klik tombol WARN
- [ ] Popup merah muncul di Android (<2 detik)
- [ ] Teks "PERINGATAN DARI PENGAWAS" terlihat
- [ ] Tombol "SAYA MENGERTI" bisa diklik
- [ ] Popup hilang setelah diklik
- [ ] Level violation di Admin Panel = 1
- [ ] Status badge berubah menjadi 🟡 Peringatan

### Test BLUR
- [ ] Admin klik tombol BLUR
- [ ] Layar Android menjadi blur (<2 detik)
- [ ] Teks "LAYAR DIBLUR OLEH PENGAWAS" terlihat
- [ ] TextField jawaban tidak bisa diketik
- [ ] Tombol navigasi tidak bisa diklik
- [ ] Level violation di Admin Panel = 2
- [ ] Status badge berubah menjadi 🟠 Blur Aktif

### Test KILL
- [ ] Admin klik tombol KILL
- [ ] Layar Android menjadi merah penuh (<2 detik)
- [ ] Teks "DIKELUARKAN OLEH PENGAWAS" terlihat
- [ ] Dialog "Sesi Ujian Diakhiri" muncul
- [ ] Klik OK → navigasi ke Post-Exam
- [ ] Level violation di Admin Panel = 3
- [ ] Status badge berubah menjadi 🔴 Dikeluarkan
- [ ] Session di Firestore: `status = 'completed'`, `ended_by = 'admin'`

### Cleanup
- [ ] Hapus session testing dari Firestore (opsional)
- [ ] Hapus ujian testing dari Firestore (opsional)
- [ ] Uninstall APK Android (jika perlu install ulang untuk test fresh)

---

## ✅ Kriteria PASS

**Test dianggap BERHASIL jika:**
1. ✅ Semua 3 command (WARN/BLUR/KILL) sampai ke Android
2. ✅ Delay maksimal **2 detik** dari klik tombol hingga UI muncul
3. ✅ UI overlay muncul sesuai command (popup/blur/kill)
4. ✅ Level violation di Admin Panel update otomatis
5. ✅ Command KILL berhasil mengeluarkan mahasiswa dari ujian

**Test dianggap GAGAL jika:**
1. ❌ Command tidak sampai setelah >5 detik
2. ❌ UI tidak muncul meskipun command sudah sampai (cek Firestore)
3. ❌ Level violation tidak update di Admin Panel
4. ❌ Command KILL tidak mengeluarkan mahasiswa dari ujian

---

**Selamat Testing! 🎉**

Jika ada masalah, cek file `PROCTOR_COMMANDS_FIX.md` untuk penjelasan teknis lebih detail.
