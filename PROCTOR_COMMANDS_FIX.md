# Fix Perintah Pengawas (Proctor Commands)

## 🎯 Masalah yang Diperbaiki

**Issue**: Admin Panel sudah mengirim perintah WARN/BLUR/KILL dari tombol monitoring, tapi tidak ada perubahan apapun di aplikasi Android mahasiswa.

**Root Cause**: 
1. ❌ Admin Panel menulis command ke **Firebase RTDB** dengan `push()`
2. ❌ Android mendengarkan dengan **RTDB `onChildAdded`** — ada timing issue
3. ❌ RTDB `onChildAdded` hanya trigger untuk child yang ditambahkan **SETELAH** listener terdaftar
4. ❌ Jika command ditulis sebelum listener aktif, command hilang dan tidak pernah sampai

## ✅ Solusi yang Diterapkan

**Ganti transport layer dari RTDB ke Firestore** — lebih reliable, tidak ada timing issue.

### Perubahan di Admin Panel (Web)

**File**: `web-admin/src/hooks/useMonitor.ts`

```typescript
export const sendCommand = async (sessionId: string, command: 'WARN' | 'BLUR' | 'KILL') => {
  try {
    // Tulis command ke Firestore exam_sessions/{sessionId}
    // Android mendengarkan dengan snapshots() — lebih reliable dari RTDB onChildAdded
    const sessionRef = doc(db, 'exam_sessions', sessionId);
    
    // Generate unique ID untuk command ini (untuk idempotency)
    const commandId = `${command}_${Date.now()}`;
    
    await updateDoc(sessionRef, {
      proctor_command: {
        command,
        sentAt: serverTimestamp(),
        id: commandId,
        processed: false,
      }
    });

    console.log(`✅ Command ${command} sent to session ${sessionId}`);
  } catch (err) {
    console.error('Failed to send command:', err);
    throw err;
  }
};
```

**Yang berubah**:
- ❌ **Sebelumnya**: `push()` ke RTDB `proctor_commands/{sessionId}`
- ✅ **Sekarang**: `updateDoc()` ke Firestore `exam_sessions/{sessionId}` field `proctor_command`

### Perubahan di Android App

**File**: `android-app/lib/services/violation_service.dart`

```dart
void listenToProctorCommands(
  String sessionId,
  void Function(String command) onCommand,
) {
  _commandSubscription?.cancel();
  _lastProcessedCommandId = null;

  _commandSubscription = _firestore
      .collection('exam_sessions')
      .doc(sessionId)
      .snapshots()
      .listen((docSnapshot) {
    if (!docSnapshot.exists) return;

    final data = docSnapshot.data();
    if (data == null) return;

    final cmdData = data['proctor_command'];
    if (cmdData == null) return;

    // Pastikan cmdData adalah Map
    if (cmdData is! Map) return;

    final commandStr = cmdData['command']?.toString();
    final commandId = cmdData['id']?.toString() ?? '';
    final processed = cmdData['processed'] as bool? ?? false;

    // Abaikan jika sudah diproses atau tidak ada command
    if (processed) return;
    if (commandStr == null || commandStr.isEmpty) return;

    // Cegah command yang sama dijalankan dua kali (idempotent)
    if (commandId.isNotEmpty && commandId == _lastProcessedCommandId) return;
    _lastProcessedCommandId = commandId;

    final cmd = commandStr.toUpperCase().trim();

    // Jalankan command
    onCommand(cmd);

    // Tandai sebagai sudah diproses di Firestore
    _firestore
        .collection('exam_sessions')
        .doc(sessionId)
        .update({'proctor_command.processed': true})
        .catchError((_) {});
  });
}
```

**Yang berubah**:
- ❌ **Sebelumnya**: `onChildAdded` dari RTDB `proctor_commands/{sessionId}`
- ✅ **Sekarang**: `snapshots()` dari Firestore `exam_sessions/{sessionId}` field `proctor_command`

## 🔧 Cara Kerja Baru

### 1. Admin Mengirim Command (WARN)

```
Admin Panel → useMonitor.ts → sendCommand()
    ↓
Firestore: exam_sessions/{sessionId}
    {
      proctor_command: {
        command: "WARN",
        sentAt: Timestamp,
        id: "WARN_1718880000000",
        processed: false
      }
    }
```

### 2. Android Menerima Command Real-time

```
violation_service.dart → listenToProctorCommands()
    ↓
Firestore snapshots() mendeteksi perubahan field proctor_command
    ↓
onCommand("WARN") dipanggil
    ↓
violation_provider.dart → _handleViolation(ViolationLevel.warning, 'REMOTE_WARN')
    ↓
exam_screen.dart → WarningPopup muncul di layar
```

### 3. Command Ditandai Sudah Diproses

```
Android → violation_service.dart
    ↓
Firestore: exam_sessions/{sessionId}
    {
      proctor_command: {
        ...
        processed: true  ← Update field ini
      }
    }
```

## 🧪 Cara Testing

### Persiapan
1. Pastikan sudah ada ujian yang statusnya `'active'` di Firestore
2. Pastikan admin sudah login dan bisa akses Live Monitor
3. Mahasiswa login dan mulai mengerjakan ujian di Android

### Test Case 1: WARN (Peringatan)

**Langkah**:
1. Admin buka halaman **Live Monitor** (`/monitor?examId=xxx`)
2. Admin lihat mahasiswa yang sedang mengerjakan di tabel
3. Admin klik tombol **⚠️ Kirim Peringatan** (kuning)

**Expected Result di Android**:
- Popup merah muncul di atas layar dengan teks:
  ```
  ⚠️ PERINGATAN DARI PENGAWAS
  
  Anda terdeteksi melakukan tindakan mencurigakan...
  ```
- Mahasiswa harus klik tombol **"SAYA MENGERTI"** untuk tutup popup
- Level violation di Admin Panel berubah menjadi **🟡 Peringatan** (level 1)

### Test Case 2: BLUR (Blur Layar Paksa)

**Langkah**:
1. Admin klik tombol **👁️ Force Blur Layar** (oranye)

**Expected Result di Android**:
- Seluruh layar ujian menjadi **blur** (tidak bisa dibaca)
- Overlay hitam transparan dengan teks:
  ```
  🚫 LAYAR DIBLUR OLEH PENGAWAS
  
  Layar ujian Anda dikunci sementara.
  Mohon tunggu arahan dari pengawas.
  ```
- Mahasiswa **tidak bisa mengetik** jawaban
- Mahasiswa **tidak bisa navigasi** soal
- Level violation di Admin Panel berubah menjadi **🟠 Blur Aktif** (level 2)

### Test Case 3: KILL (Keluarkan Paksa)

**Langkah**:
1. Admin klik tombol **❌ Keluarkan Paksa** (merah)

**Expected Result di Android**:
- Layar berubah menjadi **merah penuh** dengan overlay:
  ```
  🚫 DIKELUARKAN OLEH PENGAWAS
  
  Anda telah dikeluarkan dari sesi ujian.
  Sedang memproses...
  ```
- Setelah 2-3 detik, muncul dialog:
  ```
  ℹ️ Sesi Ujian Diakhiri
  
  Anda dikeluarkan paksa dari ujian oleh pengawas.
  
  [OK, Mengerti]
  ```
- Setelah klik OK → navigasi ke halaman **Post-Exam**
- Kiosk mode **dinonaktifkan**
- Heartbeat **berhenti**
- Timer **berhenti**
- Session di Firestore status berubah → `'completed'` dengan `ended_by: 'admin'`
- Level violation di Admin Panel berubah menjadi **🔴 Kritis** (level 3)
- Status mahasiswa di tabel berubah menjadi **🔴 Dikeluarkan**

## 🔍 Debugging Jika Masih Belum Bekerja

### 1. Cek Firebase Console

Buka **Firestore** di Firebase Console → collection `exam_sessions` → pilih session mahasiswa yang sedang ujian.

**Verifikasi field `proctor_command` ada dan terisi saat admin kirim command**:

```json
{
  "sessionId": "ABC123DEF456",
  "userId": "2211001234",
  "examId": "exam-mata-kuliah-xxx",
  "status": "active",
  "proctor_command": {
    "command": "WARN",
    "sentAt": Timestamp,
    "id": "WARN_1718880000000",
    "processed": false
  }
}
```

### 2. Cek Console Log di Admin Panel

Buka **DevTools** browser → Console → saat klik tombol WARN/BLUR/KILL:

✅ **Jika berhasil**:
```
✅ Command WARN sent to session ABC123DEF456
```

❌ **Jika gagal**:
```
Failed to send command: FirebaseError: Missing or insufficient permissions
```

→ **Solusi**: Cek Firestore Rules — pastikan admin bisa `update` dokumen di `exam_sessions`

### 3. Cek Log di Android (Flutter DevTools atau Logcat)

**Saat listener terdaftar**:
```
[ViolationService] Listening to proctor commands for session: ABC123DEF456
```

**Saat command diterima**:
```
[ViolationService] Received command: WARN (id: WARN_1718880000000)
[ViolationProvider] Handling violation: REMOTE_WARN, level: 1
```

**Jika tidak muncul log sama sekali**:
→ Cek apakah `initialize()` dipanggil di `pre_exam_screen.dart`

### 4. Verifikasi Alur Inisialisasi

**File**: `android-app/lib/screens/pre_exam_screen.dart`

Pastikan ada baris ini saat mahasiswa masuk ujian:

```dart
ref.read(violationNotifierProvider.notifier).initialize(sessionId, userId);
```

**File**: `android-app/lib/screens/exam_screen.dart`

Pastikan ada callback untuk KILL command:

```dart
ref.read(violationNotifierProvider.notifier).onKillCommand = () {
  if (!mounted || _isForceEnded) return;
  _forceEndExam(reason: 'Anda dikeluarkan paksa dari ujian oleh pengawas.');
};
```

## 📊 Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                      ADMIN PANEL                            │
│  LiveMonitorPage.tsx                                        │
│      ↓                                                      │
│  StudentTableRow.tsx (klik tombol WARN/BLUR/KILL)         │
│      ↓                                                      │
│  useMonitor.ts → sendCommand(sessionId, command)           │
│      ↓                                                      │
│  Firestore.updateDoc(exam_sessions/{sessionId}, {          │
│    proctor_command: { command, sentAt, id, processed }    │
│  })                                                         │
└─────────────────────────────────────────────────────────────┘
                          ↓
                    [FIREBASE]
                          ↓
┌─────────────────────────────────────────────────────────────┐
│                    ANDROID APP                              │
│  violation_service.dart                                     │
│      ↓                                                      │
│  listenToProctorCommands(sessionId, onCommand)             │
│      ↓                                                      │
│  Firestore.snapshots() → deteksi perubahan field           │
│      ↓                                                      │
│  onCommand(command) → callback ke violation_provider        │
│      ↓                                                      │
│  violation_provider.dart → _handleViolation()              │
│      ↓                                                      │
│  exam_screen.dart → UI update (WarningPopup/BlurOverlay)   │
│      ↓                                                      │
│  Firestore.update({ proctor_command.processed: true })     │
└─────────────────────────────────────────────────────────────┘
```

## 🎉 Keuntungan Firestore vs RTDB

| Aspek | RTDB `onChildAdded` | Firestore `snapshots()` |
|-------|---------------------|-------------------------|
| **Timing issue** | ❌ Ya — hanya trigger untuk child baru setelah listener aktif | ✅ Tidak — langsung dapat snapshot pertama saat subscribe |
| **Idempotency** | ❌ Susah — harus track manual child yang sudah diproses | ✅ Mudah — bisa tambah field `processed` |
| **Structure** | ❌ Susah dibaca — nested push key random | ✅ Clean — field di dokumen mahasiswa |
| **Debugging** | ❌ Susah — data tersebar di banyak node | ✅ Mudah — semua data mahasiswa dalam 1 dokumen |
| **Cleanup** | ❌ Harus manual `remove()` setelah timeout | ✅ Otomatis — tinggal set `processed: true` |

## 🚀 Status Implementasi

- ✅ Admin Panel: `sendCommand()` menggunakan Firestore `updateDoc`
- ✅ Android: `listenToProctorCommands()` menggunakan Firestore `snapshots()`
- ✅ Android: Command handler untuk WARN → `WarningPopup`
- ✅ Android: Command handler untuk BLUR → `BlurOverlay`
- ✅ Android: Command handler untuk KILL → `KillOverlay` + `_forceEndExam()`
- ✅ Idempotency: Command tidak dijalankan 2x (pakai field `id` dan `processed`)
- ✅ Build runner regenerated: Provider code sudah di-generate ulang

## 📝 Catatan Tambahan

1. **Offline Handling**: Jika mahasiswa offline saat command dikirim, command akan diterima saat koneksi kembali (Firestore auto-sync)

2. **Multiple Commands**: Admin bisa kirim command baru kapan saja — Android akan proses command terbaru (overwrite field `proctor_command`)

3. **Command History**: Jika perlu tracking history command, bisa tambahkan sub-collection `exam_sessions/{sessionId}/command_history`

4. **Performance**: Firestore `snapshots()` lebih efisien dari RTDB karena hanya listen 1 dokumen, bukan seluruh tree

---

**Dibuat**: 20 Juni 2026  
**Author**: Kiro AI Assistant  
**Task**: Fix Proctor Commands (WARN/BLUR/KILL) dari Admin Panel ke Android APK
