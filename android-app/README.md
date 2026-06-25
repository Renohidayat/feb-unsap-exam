# Setup Guide — FEB UNSAP Exam Android App (Fase 2.1)

Panduan lengkap untuk menjalankan Flutter Android project ujian FEB UNSAP dari awal.

---

## PRASYARAT

Pastikan semua tools berikut sudah terinstall di Windows Anda:

| Tool | Versi | Cara Cek |
|------|-------|----------|
| Flutter SDK | ≥ 3.0.0 | `flutter --version` |
| Android Studio | ≥ Hedgehog | Lihat IDE |
| Java JDK | 17 atau 11 | `java -version` |
| Git | Terbaru | `git --version` |

---

## LANGKAH 1: Setup Flutter & Android SDK

Buka **Command Prompt** (bukan PowerShell) dan jalankan:

```bat
:: Verifikasi instalasi Flutter
flutter doctor

:: Jika ada masalah, ikuti instruksi dari flutter doctor
:: Paling umum: perlu accept Android licenses
flutter doctor --android-licenses
```

---

## LANGKAH 2: Setup Firebase

### A. Buat Project di Firebase Console
1. Buka https://console.firebase.google.com/
2. Klik **"Add project"** → Nama: `feb-unsap-exam`
3. Aktifkan **Google Analytics** (opsional)
4. Klik **Create Project**

### B. Daftarkan Android App
1. Di Firebase Console → Project → klik ikon Android `</>`
2. **Package name**: `com.febunsap.exam`
3. **App nickname**: `FEB UNSAP Exam Android`
4. Download file `google-services.json`
5. Letakkan file tersebut di:
   ```
   android-app/android/app/google-services.json
   ```

### C. Aktifkan Layanan Firebase
Di Firebase Console, aktifkan layanan berikut:
- ✅ **Authentication** → Sign-in method → Email/Password
- ✅ **Cloud Firestore** → Create database → Production mode → Region: `asia-southeast2`
- ✅ **Realtime Database** → Create database
- ✅ **Cloud Storage** → Get started
- ✅ **Cloud Messaging** (FCM)

---

## LANGKAH 3: Setup FlutterFire CLI

```bat
:: Install FlutterFire CLI (perlu Dart SDK)
dart pub global activate flutterfire_cli

:: Tambahkan ke PATH jika belum:
:: %APPDATA%\Pub\Cache\bin

:: Masuk ke folder project
cd "C:\Users\hi\Documents\Projeck\APK UAS FEB\feb-unsap-exam\android-app"

:: Konfigurasi FlutterFire (ikuti instruksi interaktif)
flutterfire configure
```

Perintah ini akan:
- Membuat file `lib/firebase_options.dart` secara otomatis
- Mengonfigurasi `google-services.json` untuk Android

Setelah selesai, **aktifkan firebase_options di main.dart**:
```dart
// Uncomment baris ini di lib/main.dart:
import 'firebase_options.dart';

// Dan update initializeApp:
await Firebase.initializeApp(
  options: DefaultFirebaseOptions.currentPlatform,
);
```

---

## LANGKAH 4: Setup Google Maps API Key

1. Buka https://console.cloud.google.com/
2. Pilih project yang sama dengan Firebase
3. APIs & Services → Credentials → **Create Credentials** → API Key
4. Aktifkan **Maps SDK for Android**
5. Simpan API key di file `android-app/android/local.properties`:
   ```properties
   MAPS_API_KEY=AIzaSy...key_anda_di_sini...
   ```

> ⚠️ **JANGAN** commit `local.properties` ke Git! Sudah ada di `.gitignore`.

---

## LANGKAH 5: Tambahkan Data Awal Firestore

Buka **Firestore Console** → tambahkan dokumen berikut secara manual untuk testing:

### Collection: `geofence_config`
```json
{
  "name": "Kampus FEB UNSAP Subang",
  "latitude": -6.5634,
  "longitude": 107.7533,
  "radius_meters": 500,
  "allowed_wifi_ssids": ["FEB-UNSAP", "UNSAP-WIFI", "ujian-feb"]
}
```

### Collection: `users` (akun mahasiswa test)
```json
{
  "nim_nip": "2021001234",
  "name": "Mahasiswa Test",
  "email": "test@febunsap.ac.id",
  "role": "student",
  "tanggal_lahir": "01/01/2000"
}
```

---

## LANGKAH 6: Install Dependencies & Jalankan

Buka **Command Prompt** di folder `android-app`:

```bat
cd "C:\Users\hi\Documents\Projeck\APK UAS FEB\feb-unsap-exam\android-app"

:: Install semua package
flutter pub get

:: Verifikasi tidak ada error
flutter analyze

:: Jalankan di emulator atau perangkat fisik
flutter run

:: Atau build APK debug
flutter build apk --debug

:: Build APK release (butuh keystore)
flutter build apk --release
```

---

## LANGKAH 7: Setup Perangkat Fisik (Rekomendasi)

Untuk testing fitur keamanan yang akurat:

1. **Aktifkan USB Debugging** di perangkat → Pengaturan → Tentang Ponsel → ketuk Build Number 7x
2. **Hubungkan via USB** ke laptop
3. Jalankan `adb devices` untuk verifikasi
4. Jalankan `flutter run`

> ℹ️ **Catatan**: Beberapa pemeriksaan keamanan (developer options, USB debug) akan selalu **gagal** di emulator karena emulator memang menggunakan test-keys. Gunakan perangkat fisik untuk testing penuh.

---

## STRUKTUR FILE YANG DIBUAT (Fase 2.1)

```
android-app/
├── pubspec.yaml                        ← Dependencies Flutter
├── lib/
│   ├── main.dart                       ← Entry point
│   ├── router/
│   │   └── app_router.dart             ← Navigasi Go Router
│   ├── services/
│   │   ├── firebase_service.dart       ← Firebase operations
│   │   ├── device_check_service.dart   ← Security checks
│   │   └── geofence_service.dart       ← GPS & WiFi check
│   ├── providers/
│   │   ├── auth_provider.dart          ← State login
│   │   ├── device_security_provider.dart ← State security
│   │   └── geofence_provider.dart      ← State geofence
│   └── screens/
│       ├── splash_screen.dart          ← SCR-M01
│       ├── integrity_gate_screen.dart  ← SCR-M02
│       ├── device_blocked_screen.dart  ← SCR-M02a
│       ├── login_screen.dart           ← SCR-M03
│       ├── biometric_screen.dart       ← SCR-M04
│       ├── geofence_screen.dart        ← SCR-M05
│       └── geofence_failure_screen.dart ← SCR-M05a
└── android/
    └── app/
        ├── src/main/
        │   ├── AndroidManifest.xml     ← Izin & konfigurasi
        │   ├── kotlin/.../MainActivity.kt ← Platform channel
        │   └── res/xml/network_security_config.xml
        ├── build.gradle                ← Build config
        └── proguard-rules.pro          ← Obfuscation rules
```

---

## TROUBLESHOOTING

### Error: `flutter not recognized`
→ Tambahkan Flutter ke PATH Windows:
```
C:\flutter\bin  (sesuaikan dengan lokasi instalasi Flutter Anda)
```

### Error: `google-services.json not found`
→ Download dari Firebase Console dan letakkan di `android/app/`

### Error: `MAPS_API_KEY not found`
→ Buat file `android/local.properties` dan tambahkan key Maps

### Error: `MissingPluginException` di security checks
→ Normal saat testing di emulator. Jalankan di perangkat fisik untuk akses platform channel

### Error: Security checks selalu gagal
→ Di `device_check_service.dart`, ubah baris `isPassed: true` di bagian `MissingPluginException` menjadi kondisi yang sesuai untuk testing

---

## FASE SELANJUTNYA

- **Fase 2.2**: SCR-M07 (Dashboard Ujian), SCR-M08 (Tampilan Soal)
- **Fase 2.3**: SCR-M09 (Submit Ujian), Sinkronisasi Offline
- **Fase 2.4**: Kiosk Mode lanjutan (FLAG_SECURE, Block Screenshot)
- **Fase 3**: Web Admin React.js
