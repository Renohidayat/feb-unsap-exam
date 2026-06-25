# 🐛 Debug Proctor Commands - Langkah Demi Langkah

## Persiapan Debug

### 1. Jalankan Android dengan Logging
```bash
cd android-app
flutter run --verbose
```

Atau jika sudah running, buka **Flutter DevTools** atau **Android Studio Logcat** dan filter dengan keyword: `ViolationService` atau `ViolationProvider`

### 2. Buka Firebase Console
- Login ke Firebase Console: https://console.firebase.google.com
- Pilih project: `feb-unsap-exam`
- Buka **Firestore Database**

---

## Step-by-Step Testing dengan Log

### STEP 1: Mahasiswa Mulai Ujian

**Di Android APK:**
1. Login mahasiswa
2. Pilih mata kuliah yang sedang berlangsung
3. Klik **"Mulai Ujian"**

**Expected Logs:**
```
🎯 [PreExamScreen] Initializing violation listener with sessionId: ABC123, userId: 2211001234
🚀 [ViolationProvider] Initializing with sessionId: ABC123, userId: 2211001234
🎯 [ViolationService] Starting listener for session: ABC123
📡 [ViolationService] Snapshot received - exists: true
📄 [ViolationService] Document data keys: [userId, examId, status, startTime, ...]
ℹ️ [ViolationService] No proctor_command field found
```

**Analisis:**
- ✅ Jika log muncul → Listener sudah aktif
- ❌ Jika tidak ada log sama sekali → `initialize()` tidak dipanggil (cek `pre_exam_screen.dart`)
- ❌ Jika error `Document does not exist` → Session tidak dibuat di Firestore

**Fix jika gagal:**
```dart
// Cek di pre_exam_screen.dart apakah ada:
ref.read(violationNotifierProvider.notifier).initialize(sessionId, userId);
```

---

### STEP 2: Cek Session di Firestore

**Di Firebase Console:**
1. Buka **Firestore Database**
2. Collection: `exam_sessions`
3. Cari dokumen dengan ID = `sessionId` dari log

**Expected Data:**
```json
{
  "sessionId": "ABC123DEF456",
  "userId": "2211001234",
  "examId": "exam-xxx",
  "status": "active",
  "name": "Nama Mahasiswa",
  "platform": "android_apk",
  "totalQuestions": 10,
  "progress": 0
}
```

**Analisis:**
- ✅ Jika dokumen ada → Session berhasil dibuat
- ❌ Jika tidak ada → Bug di `_enterExam()` di `pre_exam_screen.dart`

---

### STEP 3: Admin Kirim Command WARN

**Di Admin Panel:**
1. Buka Live Monitor: `http://localhost:5173/monitor?examId=xxx`
2. Pastikan mahasiswa muncul di tabel
3. Klik tombol **⚠️ Kirim Peringatan** (kuning)

**Expected Console Log (Browser DevTools):**
```
✅ Command WARN sent to session ABC123
```

**Jika error muncul:**
```
Failed to send command: FirebaseError: Missing or insufficient permissions
```
→ **Fix**: Cek Firestore Rules — admin harus bisa `update` dokumen `exam_sessions`

---

### STEP 4: Verifikasi Command di Firestore

**Di Firebase Console:**
1. Refresh dokumen session di Firestore
2. Harus ada field baru: `proctor_command`

**Expected Data:**
```json
{
  "sessionId": "ABC123DEF456",
  "userId": "2211001234",
  ...
  "proctor_command": {
    "command": "WARN",
    "sentAt": Timestamp(2026, 6, 20, 10, 30, 45),
    "id": "WARN_1718880645000",
    "processed": false
  }
}
```

**Analisis:**
- ✅ Jika field `proctor_command` ada → Admin berhasil kirim command
- ❌ Jika tidak ada → Bug di `sendCommand()` di `useMonitor.ts`

---

### STEP 5: Android Menerima Command

**Expected Logs di Android:**
```
📡 [ViolationService] Snapshot received - exists: true
📄 [ViolationService] Document data keys: [..., proctor_command]
🔍 [ViolationService] proctor_command found: {command: WARN, sentAt: ..., id: WARN_xxx, processed: false}
🔍 [ViolationService] Command: WARN, ID: WARN_xxx, Processed: false
✅ [ViolationService] Executing command: WARN
📝 [ViolationService] Marking command as processed...
✅ [ViolationService] Command marked as processed
📨 [ViolationProvider] Received command from service: WARN
⚠️ [ViolationProvider] Handling WARN command
🎯 [ViolationProvider] _handleViolation called - Level: ViolationLevel.warning, Type: REMOTE_WARN, Current State: ViolationLevel.none
📈 [ViolationProvider] Upgrading violation level from 0 to 1
💾 [ViolationProvider] Reporting violation to Firestore...
```

**Di Android UI:**
- ✅ Popup merah **"PERINGATAN DARI PENGAWAS"** muncul

**Analisis Berdasarkan Log:**

| Log yang Muncul | Artinya | Fix |
|----------------|---------|-----|
| Tidak ada log `📡 Snapshot received` | Listener tidak aktif | Restart app, pastikan `initialize()` dipanggil |
| `ℹ️ No proctor_command field found` | Command belum sampai ke Firestore | Cek STEP 4 — verifikasi di Firebase Console |
| `⏭️ Command already processed` | Command sudah diproses sebelumnya | Normal — hapus field `proctor_command` di Firestore untuk test ulang |
| `✅ Executing command: WARN` tapi UI tidak muncul | Bug di widget overlay | Cek `exam_screen.dart` — pastikan `WarningPopup` ada di Stack |

---

### STEP 6: Verifikasi Field `processed` di Firestore

**Di Firebase Console:**
1. Refresh dokumen session
2. Field `proctor_command.processed` harus berubah menjadi `true`

**Expected Data:**
```json
{
  "proctor_command": {
    "command": "WARN",
    "sentAt": Timestamp(...),
    "id": "WARN_xxx",
    "processed": true  ← Berubah dari false ke true
  }
}
```

**Analisis:**
- ✅ Jika `processed: true` → Android berhasil proses command
- ❌ Jika masih `false` → Android tidak berhasil update Firestore (cek Firestore Rules)

---

## Troubleshooting Berdasarkan Gejala

### Gejala 1: Tidak ada log sama sekali

**Kemungkinan penyebab:**
1. ❌ `initialize()` tidak dipanggil
2. ❌ Filter log terlalu ketat

**Fix:**
```bash
# Flutter DevTools: filter dengan "Violation"
# Logcat: filter dengan "flutter" atau "System.out"
```

Atau tambahkan logging di `main.dart`:
```dart
void main() {
  debugPrint('🚀 App started');
  runApp(MyApp());
}
```

---

### Gejala 2: Log muncul `Document does not exist`

**Artinya:** Session tidak dibuat di Firestore

**Fix:**
1. Cek `pre_exam_screen.dart` → fungsi `_enterExam()`
2. Pastikan ada kode:
```dart
await FirebaseFirestore.instance.collection('exam_sessions').doc(sessionId).set({
  'userId': userId,
  'examId': examId,
  'status': 'active',
  // ...
});
```

---

### Gejala 3: Log muncul `No proctor_command field found`

**Artinya:** Command belum dikirim dari admin atau belum sampai ke Firestore

**Fix:**
1. Cek console browser admin panel — harus ada log `✅ Command WARN sent to session XXX`
2. Cek Firebase Console — harus ada field `proctor_command` di dokumen session
3. Jika tidak ada → bug di `sendCommand()` di `useMonitor.ts`

---

### Gejala 4: Command sampai, tapi UI tidak muncul

**Artinya:** State provider update, tapi widget tidak rebuild

**Fix:**
1. Cek `exam_screen.dart` — pastikan ada:
```dart
final violationState = ref.watch(violationNotifierProvider);

// Di Stack children:
if (violationState == ViolationLevel.warning)
  WarningPopup(
    onDismiss: () => ref.read(violationNotifierProvider.notifier).clearWarning(),
  ),
```

2. Rebuild provider:
```bash
dart run build_runner build --delete-conflicting-outputs
```

3. Hot restart (bukan hot reload)

---

### Gejala 5: Command WARN bekerja, tapi BLUR/KILL tidak

**Artinya:** Bug di specific command handler

**Fix:**
1. Cek log — pastikan ada:
```
🔒 [ViolationProvider] Handling BLUR command
```
atau
```
🚫 [ViolationProvider] Handling KILL command
```

2. Jika ada log tapi UI tidak muncul:
   - BLUR: Cek `if (isBlur) const BlurOverlay()`
   - KILL: Cek `if (isKill) const KillOverlay()`

---

## Test Manual Firestore (Bypass Admin Panel)

Jika admin panel bermasalah, test langsung dari Firestore Console:

### 1. Buka Firebase Console
- Firestore Database → `exam_sessions` → pilih session mahasiswa

### 2. Edit Dokumen
Klik **"Add field"** atau edit field `proctor_command`:

**Untuk test WARN:**
```json
{
  "command": "WARN",
  "sentAt": (pilih tipe Timestamp, klik "now"),
  "id": "MANUAL_TEST_WARN",
  "processed": false
}
```

**Untuk test BLUR:**
```json
{
  "command": "BLUR",
  "sentAt": (pilih tipe Timestamp, klik "now"),
  "id": "MANUAL_TEST_BLUR",
  "processed": false
}
```

**Untuk test KILL:**
```json
{
  "command": "KILL",
  "sentAt": (pilih tipe Timestamp, klik "now"),
  "id": "MANUAL_TEST_KILL",
  "processed": false
}
```

### 3. Save
Klik **"Update"**

### 4. Cek Android
- Harus langsung muncul UI sesuai command (dalam 1-2 detik)
- Cek log — harus ada `✅ [ViolationService] Executing command: XXX`

---

## Checklist Debug

- [ ] Log `🚀 [ViolationProvider] Initializing` muncul saat mulai ujian
- [ ] Log `🎯 [ViolationService] Starting listener` muncul
- [ ] Log `📡 [ViolationService] Snapshot received` muncul
- [ ] Dokumen session ada di Firestore dengan status `'active'`
- [ ] Mahasiswa muncul di tabel Live Monitor di admin panel
- [ ] Klik tombol WARN di admin → log `✅ Command WARN sent` muncul
- [ ] Field `proctor_command` muncul di Firestore dalam 1 detik
- [ ] Log `✅ [ViolationService] Executing command: WARN` muncul di Android
- [ ] Popup peringatan muncul di Android
- [ ] Field `processed` berubah menjadi `true` di Firestore

Jika semua checklist ✅, sistem bekerja dengan sempurna!

---

## Command untuk Rebuild & Restart

```bash
# 1. Rebuild provider (jika edit .dart files)
cd android-app
dart run build_runner build --delete-conflicting-outputs

# 2. Hot restart (jika app sudah running)
# Tekan 'R' di terminal Flutter

# 3. Atau full restart
flutter run --release  # untuk test performa real
```

---

**Catatan**: Logging ini **sangat verbose** — setelah selesai debug, Anda bisa hapus `print()` statements untuk production build.
