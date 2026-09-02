# 🎓 Sistem Informasi Ujian & Absensi Terintegrasi FEB UNSAP

<div align="center">
  <i>Platform Ujian Digital Terintegrasi Berbasis Real-Time Ekosistem untuk Fakultas Ekonomi dan Bisnis, Universitas Sebelas April (UNSAP).</i>
  <br><br>
  
  ![Version](https://img.shields.io/badge/version-1.2.0-blue?style=flat-square)
  ![Platform](https://img.shields.io/badge/platform-Android%20%7C%20iOS%20%7C%20Web-brightgreen?style=flat-square)
  ![Firebase](https://img.shields.io/badge/backend-Firebase-orange?style=flat-square)
  ![License](https://img.shields.io/badge/license-FEB%20UNSAP-purple?style=flat-square)
  ![Contributors](https://img.shields.io/badge/contributors-3-yellow?style=flat-square)
</div>

---

## 📖 Latar Belakang Proyek
Sistem ini dirancang untuk mendigitalisasi dan mengotomatisasi proses Ujian Akhir Semester (UAS) di lingkungan FEB UNSAP. Aplikasi ini memecahkan masalah pemantauan ujian skala besar, rekapitulasi kehadiran (absensi), serta keamanan dan integritas pengerjaan ujian secara jarak jauh (maupun di tempat) menggunakan algoritma pendeteksi kecurangan (*anti-cheat*) dan arsitektur *real-time* bervolume tinggi.

---

## 👥 Tim Pengembang & Peran Terperinci

Proyek ini merupakan hasil kolaborasi lintas disiplin ilmu dengan pembagian tugas spesifik:

### 1. M. Reno Hidayat
**Jabatan:** *System Analyst, System Architect, & Lead Backend Developer*
* **System Analysis:** Mengumpulkan kebutuhan sistem, merancang *Use Case Diagram*, *Flowchart*, *Activity Diagram*, dan memetakan alur bisnis (dari dosen pengawas ke mahasiswa).
* **System Architecture:** Merancang topologi sistem terdistribusi, memisahkan beban baca/tulis antara *Cloud Firestore* (penyimpanan persisten) dan *Realtime Database* (sinkronisasi detak jantung/heartbeat berkecepatan tinggi).
* **Backend Development:** Membuat *Custom Authentication*, *Cloud Functions* untuk pengiriman *Push Notification* masif (FCM), merancang indeks *database*, serta mengimplementasikan algoritma *Rate Limiter* berbasis waktu untuk mencegah serangan *brute-force* pada login dan kode ujian.

### 2. Osewa Palyama Sultan Khadir
**Jabatan:** *Frontend Engineer (Mobile & Web)*
* **Web Admin Portal:** Mengembangkan antarmuka berbasis React.js & TypeScript untuk pengawas dan admin fakultas. Mengimplementasikan fitur pembuatan laporan (Berita Acara Ujian) dalam bentuk PDF menggunakan `jsPDF` & `autoTable`.
* **Mobile Ecosystem (Android & iOS):** Menyatukan alur logika *backend* ke dalam aplikasi Android berbasis Flutter dan ekosistem pengguna iOS (iPhone) menggunakan *Progressive Web App* (PWA) agar kompatibilitas perangkat terjamin 100%.

### 3. Ferdy Rafi Fauzy
**Jabatan:** *UI/UX Designer*
* **User Experience (UX):** Melakukan riset dan menciptakan purwarupa (*wireframing*) untuk memastikan navigasi pengawas saat memantau ribuan mahasiswa tetap intuitif dan bebas hambatan.
* **User Interface (UI):** Menetapkan desain visual, *typography*, *color palette*, dan desain responsif yang modern, minimalis, dan profesional, sesuai dengan identitas korporat FEB UNSAP.

---

## 🏗️ Arsitektur Sistem & Alur Data

Sistem ini menggunakan arsitektur *Serverless* yang sangat tangguh (*highly scalable*) untuk menangani ribuan mahasiswa secara simultan.

```mermaid
graph TD
    subgraph Client Apps
        A[Android App Flutter]
        B[iOS PWA React]
        C[Admin Portal React Web]
    end

    subgraph Firebase Cloud Ecosystem
        F_AUTH[Firebase Authentication]
        F_DB[(Cloud Firestore)]
        R_DB[(Realtime Database)]
        C_FUNC[Cloud Functions]
        FCM[Cloud Messaging]
    end

    A -->|Login NIM & DOB| F_AUTH
    B -->|Login NIM & DOB| F_AUTH
    C -->|Admin Access| F_AUTH

    A -.->|Heartbeat / 10s| R_DB
    B -.->|Heartbeat / 10s| R_DB
    C -.->|Listen Live Status| R_DB

    A -->|Submit Answers| F_DB
    B -->|Submit Answers| F_DB
    C -->|Manage Exams & Users| F_DB

    F_DB -->|Trigger onUpdate| C_FUNC
    C_FUNC -->|Blast Exam Started| FCM
    FCM -->|Push Notif| A
```

---

## 🚀 Modul & Fitur Kompleks

### 1. *Live Monitoring* & *Heartbeat System*
Setiap aplikasi mahasiswa akan menembakkan sinyal *ping* (detak jantung) setiap 10 detik ke **Firebase Realtime Database**. Admin Web secara *real-time* berlangganan (*subscribe*) pada node tersebut. Jika mahasiswa keluar dari aplikasi atau koneksi terputus, indikator di panel pengawas akan langsung berubah menjadi *Offline*.

### 2. Algoritma Keamanan & *Anti-Cheat*
*   **Background App Detection:** Jika mahasiswa membuka aplikasi lain (seperti WhatsApp atau Browser) saat ujian berlangsung, sistem secara otomatis mencatat pelanggaran dan menampilkannya di *dashboard* pengawas.
*   **Custom Rate Limiter:** Backend dilengkapi dengan sistem *throttle* untuk mencegah *Spam API*. Misalnya, membatasi percobaan masuk kode terlambat (Maksimal 3 kali dalam 5 menit per mahasiswa).
*   **Geofencing (Opsional):** Membatasi akses ujian hanya pada radius tertentu dari lokasi kampus.

### 3. Ekstraksi Data Otomatis & Berita Acara
Admin tidak perlu mengabsen mahasiswa satu per satu. Sistem mencocokkan total data mahasiswa di jurusan dengan *log session* di *database*. Pada akhir sesi, algoritma Frontend akan menghasilkan file **PDF Berita Acara** berstandar resmi (KOP Surat Fakultas, Daftar Hadir, dan Tanda Tangan) secara otomatis.

### 4. *Smart Push Notifications* (FCM)
Ketika pengawas mengubah status ujian menjadi `Active`, *Cloud Function* akan menyortir ribuan data mahasiswa, memfilter berdasarkan `Jurusan` dan `Kelas`, lalu mendistribusikan Notifikasi *Push* secara berkelompok (*Batch Processing - Max 500 payload/request*) agar tidak membebani memori server.

---

## 💻 Tech Stack & Ketergantungan Teknologi

| Kategori | Teknologi Utama | Fungsi Utama dalam Sistem |
| :--- | :--- | :--- |
| **Backend** | Firebase Firestore | Skema data terstruktur (Users, Exams, Sessions, Bank Soal) |
| **Backend** | Realtime Database | *State management* kehadiran dan latensi rendah untuk monitoring |
| **Backend** | Node.js (Cloud Funcs) | Logika komputasi server, *Rate Limiting*, Verifikasi Akses |
| **Backend** | Firebase Auth | Autentikasi dengan *Custom Claims* (Role: Student, Admin, Superadmin) |
| **Frontend Web** | React 18, Vite, TS | Dashboard Admin dengan kecepatan re-render tinggi |
| **Mobile Android**| Flutter (Dart) | Kompilasi *Native* untuk integrasi ke *Hardware* Android (*Security*) |
| **Mobile iOS** | React JS (PWA) | Mengakali batasan App Store dengan *Progressive Web App* instalasi lokal |
| **Styling/UI** | Tailwind CSS | Penyusunan desain antarmuka berbasis utilitas yang konsisten |
| **Reporting** | jsPDF, autoTable | Pembuatan *PDF Engine* murni dari sisi *Client* (*Client-side rendering*) |

---

## 📂 Deep-Dive Struktur Repositori

```text
feb-unsap-exam/
├── android-app/             # Aplikasi Native Android
│   ├── lib/
│   │   ├── core/            # (Services: API, Firebase, Security, Sync, Violation)
│   │   ├── features/        # (Modul: Exam, Dashboard, Auth)
│   │   └── main.dart        # Entry point Flutter
├── ios-pwa/                 # Progressive Web App iOS
│   ├── src/
│   │   ├── screens/         # (Dashboard, Pre-Exam, Geofence, Blocked)
│   │   └── services/        # (Auth Service, API requests)
├── web-admin/               # Portal Web Pengawas & Fakultas
│   ├── src/
│   │   ├── components/      # Reusable UI (Layout, Sidebar, Modal)
│   │   ├── pages/           # (AbsensiPage, LiveMonitorPage, ExamFormPage)
│   │   └── lib/             # Konfigurasi Firebase App
├── firebase/                # Arsitektur Server
│   ├── functions/src/       # TypeScript Cloud Functions (index.ts)
│   ├── firestore.rules      # Aturan Keamanan Database (Security & Privacy rules)
│   └── firestore.indexes.json # Composite Indexes Optimization
└── README.md                # Dokumentasi Proyek
```

---

## ⚙️ Panduan Instalasi & *Deployment*

Bagi *developer* yang ingin melanjutkan pengembangan atau melakukan uji coba lokal, ikuti langkah-langkah di bawah ini:

### 1. Konfigurasi Backend (Firebase)
Pastikan Anda memiliki *Firebase CLI* yang terpasang di mesin Anda.
```bash
npm install -g firebase-tools
firebase login
cd firebase/functions
npm install

# Untuk menjalankan emulator lokal
firebase emulators:start

# Untuk deployment fungsi komputasi ke server produksi Google
firebase deploy --only functions
```

### 2. Kompilasi & Jalankan Admin Portal (Web)
Digunakan *Vite* sebagai *Bundler* untuk waktu mulai (*cold start*) yang sangat cepat.
```bash
cd web-admin
npm install
npm run dev
# Untuk kompilasi mode produksi:
npm run build
```

### 3. Instalasi Mobile App (Android - Flutter)
Direkomendasikan menggunakan Android Studio atau VS Code dengan ekstensi Dart.
```bash
cd android-app
flutter clean
flutter pub get
# Jalankan di emulator atau perangkat asli
flutter run
# Build APK rilis produksi
flutter build apk --release
```

---

## 🤝 Kontributor

Proyek ini dibangun oleh tim yang berdedikasi:

| Nama | Peran | GitHub |
| :--- | :--- | :--- |
| M. Reno Hidayat | System Analyst & Lead Backend | - |
| Osewa Palyama Sultan Khadir | Frontend Engineer (Mobile & Web) | [@pallyamasultan](https://github.com/pallyamasultan) |
| Ferdy Rafi Fauzy | UI/UX Designer | - |

> 📋 Lihat detail lengkap di [CONTRIBUTORS.md](./CONTRIBUTORS.md)  
> 📝 Lihat catatan perubahan di [CHANGELOG.md](./CHANGELOG.md)

---

<div align="center">
  <b>Hak Cipta © 2026 - Fakultas Ekonomi dan Bisnis, Universitas Sebelas April (FEB UNSAP)</b><br>
  <i>Inovasi Sistem Pendidikan Digital</i>
</div>
