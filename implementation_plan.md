# 📋 RENCANA IMPLEMENTASI — APLIKASI UAS FEB UNSAP

<!-- REVISED: Dokumen terpisah dari blueprint, versi v1.1.0 dengan perubahan iOS ke SEB + PWA -->
> **Versi**: 1.1.0 | **Tanggal**: 15 Juni 2026
> **Dokumen Acuan**: BLUEPRINT_ARSITEKTUR_SISTEM.md v1.1.0
> **Stack**: Flutter (Android) · Safe Exam Browser + PWA (iOS) · Web Admin Panel · Firebase (Backend)

---

## DAFTAR ISI

1. [Ringkasan Perubahan v1.1.0](#1-ringkasan-perubahan-v110)
2. [Diagram Arsitektur Sistem](#2-diagram-arsitektur-sistem)
3. [Tech Stack & Dependencies](#3-tech-stack--dependencies)
4. [Fase Development & Timeline](#4-fase-development--timeline)
5. [Detail Task per Fase](#5-detail-task-per-fase)
6. [Diagram Alur & Sequence](#6-diagram-alur--sequence)
7. [Risiko & Mitigasi](#7-risiko--mitigasi)
8. [Kriteria Penerimaan (Acceptance Criteria)](#8-kriteria-penerimaan)
9. [Diagram UML Tambahan](#9-diagram-uml-tambahan)

---

# 1. RINGKASAN PERUBAHAN v1.1.0

## Dari v1.0.0 ke v1.1.0

| Aspek | v1.0.0 (Lama) | v1.1.0 (Baru) |
|-------|---------------|---------------|
| **Platform iOS** | Flutter APK + Guided Access manual | Safe Exam Browser (SEB) + PWA |
| **SCR-M06** | Guided Access Setup (instruksi manual) | SEB Entry Point (otomatis) |
| **Keamanan iOS** | isSecureTextEntry, Flutter native | SEB built-in (screenshot, clipboard, jailbreak, kiosk) |
| **Offline Storage iOS** | SQLite (`sqflite`) | IndexedDB |
| **Biometrik iOS** | `local_auth` Flutter | WebAuthn API |
| **Geofence iOS** | `geolocator` Flutter | Browser Geolocation API |
| **Platform Android** | Flutter APK | **Tidak berubah** |

## Yang TIDAK Berubah

- ✅ Seluruh alur Android Flutter APK tetap sama persis
- ✅ Web Admin Panel (SCR-W01 sampai SCR-W14) tetap sama
- ✅ Skema Firebase Firestore (hanya penambahan field, bukan perubahan)
- ✅ Sistem pelanggaran (OVR-P1, OVR-P2, OVR-P3) tetap sama
- ✅ Remote kill switch tetap sama
- ✅ Geofence tetap sama (iOS pakai browser GPS API)
- ✅ Dashboard pengawas tetap sama

---

# 2. DIAGRAM ARSITEKTUR SISTEM

> [!NOTE]
> **💡 Petunjuk Visualisasi Diagram:**
> Jika diagram di bawah ini tidak terlihat gambarnya (hanya berupa baris teks kode), buka **Markdown Preview** di VS Code dengan menekan tombol **`Ctrl + Shift + V`** (Windows/Linux) atau **`Cmd + Shift + V`** (Mac), atau klik ikon **Preview (kaca pembesar/halaman ganda)** di pojok kanan atas editor.
> Jika diagram masih tidak ter-render dengan garis dan kotak, silakan instal ekstensi **"Markdown Preview Mermaid Support"** di VS Code.
> 
> *Sebagai alternatif instan, kami menyediakan **Diagram Versi Teks (Unicode Art)** langsung di bawah setiap diagram Mermaid agar Anda tetap dapat memahami alurnya tanpa ekstensi tambahan.*

---

## 2.1 Arsitektur Sistem Keseluruhan (High-Level)

<!-- REVISED: Diagram arsitektur high-level menunjukkan hybrid platform -->
```mermaid
graph TB
    subgraph CLIENTS["👤 KLIEN MAHASISWA"]
        direction LR
        ANDROID["📱 Android<br/>Flutter APK<br/>Kiosk Mode Native"]
        IOS["🍎 iOS<br/>Safe Exam Browser<br/>+ PWA"]
    end

    subgraph ADMIN["👨‍🏫 KLIEN ADMIN/PENGAWAS"]
        WEB["🖥️ Web Admin Panel<br/>React.js / Next.js"]
    end

    subgraph FIREBASE["☁️ FIREBASE BACKEND"]
        direction TB
        AUTH["🔐 Firebase Auth<br/>Custom Token (NIM)"]
        FS["📦 Cloud Firestore<br/>Data Persisten"]
        RTDB["⚡ Realtime Database<br/>Live Monitoring"]
        CF["⚙️ Cloud Functions<br/>Server Logic (Node.js)"]
        STORAGE["📁 Firebase Storage<br/>Gambar Soal + .seb Files"]
        HOSTING["🌐 Firebase Hosting<br/>PWA + Web Admin"]
        FCM["🔔 Cloud Messaging<br/>Push Notifications"]
    end

    ANDROID -->|Firebase Flutter SDK| AUTH
    ANDROID -->|Firestore Flutter| FS
    ANDROID -->|RTDB Flutter| RTDB
    ANDROID -->|HTTPS Callable| CF
    ANDROID -->|FCM Flutter| FCM

    IOS -->|Firebase JS SDK| AUTH
    IOS -->|Firestore JS| FS
    IOS -->|RTDB JS| RTDB
    IOS -->|HTTPS Callable| CF
    IOS -->|Hosted on| HOSTING

    WEB -->|Firebase Web SDK| AUTH
    WEB -->|Firestore Web| FS
    WEB -->|RTDB Web| RTDB
    WEB -->|HTTPS Callable| CF
    WEB -->|Hosted on| HOSTING

    CF -->|Read/Write| FS
    CF -->|Read/Write| RTDB
    CF -->|Generate .seb| STORAGE
    CF -->|Send Push| FCM

    style ANDROID fill:#34a853,color:#fff
    style IOS fill:#6200ea,color:#fff
    style WEB fill:#1a73e8,color:#fff
    style AUTH fill:#fbbc04,color:#000
    style FS fill:#ff6d00,color:#fff
    style RTDB fill:#ff6d00,color:#fff
    style CF fill:#ff6d00,color:#fff
    style STORAGE fill:#ff6d00,color:#fff
    style HOSTING fill:#ff6d00,color:#fff
    style FCM fill:#ff6d00,color:#fff
```

### 🖼️ Diagram Versi Teks (Arsitektur Sistem Keseluruhan)
```text
┌────────────────────────────────────────────────────────────────────────┐
│                        👤 CLIENTS (MAHASISWA)                          │
│                                                                        │
│   ┌───────────────────────────┐         ┌───────────────────────────┐  │
│   │        📱 Android         │         │          🍎 iOS           │  │
│   │        Flutter APK        │         │    Safe Exam Browser      │  │
│   │   (Kiosk Mode Native)     │         │      + Web App PWA        │  │
│   └─────────────┬─────────────┘         └─────────────┬─────────────┘  │
└─────────────────┼─────────────────────────────────────┼────────────────┘
                  │                                     │
                  │ (Firestore, RTDB, Auth, HTTPS, FCM) │ (Web SDK, Hosting)
                  ▼                                     ▼
┌────────────────────────────────────────────────────────────────────────┐
│                       ☁️ FIREBASE BACKEND SYSTEM                       │
│                                                                        │
│  ┌───────────────────────┐                  ┌───────────────────────┐  │
│  │   🔐 Firebase Auth    │                  │  📦 Cloud Firestore   │  │
│  │  (Custom Token/NIM)   │                  │   (Data Persisten)    │  │
│  └───────────┬───────────┘                  └───────────┬───────────┘  │
│              │                                          │              │
│  ┌───────────▼───────────┐                  ┌───────────▼───────────┐  │
│  │ ⚡ Realtime Database  │                  │  ⚙️ Cloud Functions   │  │
│  │   (Live Monitoring)   │                  │  (Node.js Serverless) │  │
│  └───────────┬───────────┘                  └───────────┬───────────┘  │
│              │                                          │              │
│  ┌───────────▼───────────┐                  ┌───────────▼───────────┐  │
│  │  🌐 Firebase Hosting  │                  │  📁 Firebase Storage  │  │
│  │  (PWA & Web Admin)    │                  │  (Exam Files & .seb)  │  │
│  └───────────────────────┘                  └───────────────────────┘  │
└─────────────────▲─────────────────────────────────────▲────────────────┘
                  │                                     │
                  │    (Web SDK, RTDB, Firestore)       │
                  │                                     │
┌─────────────────┴─────────────────────────────────────┴────────────────┐
│                        👨‍🏫 PROCTORS (PENGAWAS)                          │
│                                                                        │
│   ┌─────────────────────────────────────────────────────────────────┐  │
│   │                   🖥️ Web Admin Panel (React)                     │  │
│   │                  (SCR-W01 sampai SCR-W14)                       │  │
│   └─────────────────────────────────────────────────────────────────┘  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2.2 Topologi Deployment

```mermaid
graph LR
    subgraph KAMPUS["🏫 KAMPUS FEB UNSAP"]
        direction TB
        WIFI["📡 WiFi Kampus<br/>SSID: FEB-UNSAP"]
        ROUTER["🔌 Router<br/>IP: 192.168.1.0/24"]
        PROJECTOR["📽️ Proyektor<br/>Tampilkan QR Code SEB"]
        
        subgraph STUDENTS["📱 Perangkat Mahasiswa"]
            S_AND["Android<br/>Flutter APK"]
            S_IOS["iPhone/iPad<br/>SEB + PWA"]
        end
        
        PROCTOR_PC["🖥️ PC Pengawas<br/>Web Admin Panel"]
    end

    subgraph CLOUD["☁️ Google Cloud"]
        direction TB
        FB_AUTH["Firebase Auth"]
        FB_FS["Firestore<br/>(us-central1)"]
        FB_RTDB["Realtime DB<br/>(us-central1)"]
        FB_CF["Cloud Functions<br/>(us-central1)"]
        FB_HOST["Firebase Hosting<br/>CDN Global"]
        FB_STOR["Firebase Storage<br/>(us-central1)"]
    end

    WIFI --> ROUTER
    S_AND --> WIFI
    S_IOS --> WIFI
    PROCTOR_PC --> WIFI
    ROUTER -->|Internet| CLOUD

    S_IOS -.->|Download .seb via QR| FB_STOR
    S_IOS -.->|Load PWA| FB_HOST
    PROCTOR_PC -.->|Access Admin| FB_HOST

    style S_AND fill:#34a853,color:#fff
    style S_IOS fill:#6200ea,color:#fff
    style PROCTOR_PC fill:#1a73e8,color:#fff
```

### 🖼️ Diagram Versi Teks (Topologi Deployment)
```text
┌────────────────────────────────────────────────────────────────────────┐
│                        🏫 KAMPUS FEB UNSAP                             │
│                                                                        │
│   ┌────────────────────────────────┐  ┌────────────────────────────┐   │
│   │        📡 WiFi Kampus          │  │     🖥️ PC Pengawas          │   │
│   │       SSID: FEB-UNSAP          │  │    (Web Admin Panel)       │   │
│   └───────────────┬────────────────┘  └─────────────┬──────────────┘   │
│                   │                                 │                  │
│                   ▼                                 ▼                  │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │            🔌 Router Kampus (IP: 192.168.1.0/24)               │   │
│   └───────────────────────────────┬────────────────────────────────┘   │
│                                   │                                    │
│   ┌───────────────────────────────▼────────────────────────────────┐   │
│   │                       STUDENTS DEVICES                         │   │
│   │  ┌───────────────────────────┐     ┌────────────────────────┐  │   │
│   │  │   📱 Android Flutter APK  │     │  🍎 iPhone/iPad SEB    │  │   │
│   │  └───────────────────────────┘     └────────────────────────┘  │   │
│   └────────────────────────────────────────────────────────────────┘   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ (Internet Gateway)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                          ☁️ GOOGLE CLOUD                               │
│                                                                        │
│   ┌────────────────────────┐  ┌────────────────────────┐  ┌────────┐   │
│   │ Firebase Auth          │  │ Firestore Database     │  │ RTDB   │   │
│   └────────────────────────┘  └────────────────────────┘  └────────┘   │
│   ┌────────────────────────┐  ┌────────────────────────┐  ┌────────┐   │
│   │ Firebase Hosting       │  │ Firebase Storage       │  │ Cloud  │   │
│   │ (PWA & Web Admin CDN)  │  │ (Exam Questions & .seb)│  │ Func.  │   │
│   └────────────────────────┘  └────────────────────────┘  └────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2.3 Perbandingan Arsitektur Android vs iOS

```mermaid
graph TB
    subgraph ANDROID["📱 ANDROID — Flutter APK"]
        direction TB
        A_UI["UI Layer<br/>Flutter Widgets (Dart)"]
        A_SEC["Security Layer<br/>FLAG_SECURE<br/>Kiosk Mode<br/>Root Detection"]
        A_DB["Local Storage<br/>SQLite (sqflite)<br/>Hive Cache"]
        A_ENC["Encryption<br/>encrypt package<br/>AES-256-GCM"]
        A_BIO["Biometric<br/>local_auth<br/>Fingerprint"]
        A_GEO["Geofence<br/>geolocator<br/>geocoding"]
        A_NET["Network<br/>connectivity_plus"]
        A_SDK["Firebase<br/>Flutter SDK"]
        
        A_UI --> A_SEC
        A_SEC --> A_DB
        A_DB --> A_ENC
        A_UI --> A_BIO
        A_UI --> A_GEO
        A_UI --> A_NET
        A_UI --> A_SDK
    end

    subgraph IOS["🍎 iOS — SEB + PWA"]
        direction TB
        I_UI["UI Layer<br/>HTML/CSS/JS (PWA)"]
        I_SEC["Security Layer<br/>SEB Built-in<br/>Kiosk Mode AUTO<br/>Jailbreak Detection"]
        I_DB["Local Storage<br/>IndexedDB<br/>Service Worker Cache"]
        I_ENC["Encryption<br/>Web Crypto API<br/>AES-256-GCM"]
        I_BIO["Biometric<br/>WebAuthn API<br/>Face ID / Touch ID"]
        I_GEO["Geofence<br/>navigator.geolocation<br/>Geolocation API"]
        I_NET["Network<br/>navigator.onLine<br/>online/offline events"]
        I_SDK["Firebase<br/>JS SDK v10.x"]
        
        I_UI --> I_SEC
        I_SEC --> I_DB
        I_DB --> I_ENC
        I_UI --> I_BIO
        I_UI --> I_GEO
        I_UI --> I_NET
        I_UI --> I_SDK
    end

    style ANDROID fill:#e8f5e9,color:#000
    style IOS fill:#ede7f6,color:#000
    style A_SEC fill:#c8e6c9,color:#000
    style I_SEC fill:#d1c4e9,color:#000
```

### 🖼️ Diagram Versi Teks (Perbandingan Arsitektur Android vs iOS)
```text
┌────────────────────────────────────────────────────────────────────────┐
│                       📱 ANDROID - Flutter APK                         │
│                                                                        │
│   ┌─────────────────────────────────────────────────────────────────┐  │
│   │                 UI Layer: Flutter Widgets (Dart)                │  │
│   └────────┬───────────┬───────────┬────────────┬───────────┬───────┘  │
│            │           │           │            │           │          │
│            ▼           ▼           ▼            ▼           ▼          │
│        ┌───────┐   ┌───────┐   ┌───────┐    ┌───────┐   ┌───────┐      │
│        │Security│   │Storage│   │Biomtr │    │Geofnc │   │Network│      │
│        │(Native│   │SQLite │   │local_ │    │geoloc │   │connect│      │
│        │Kiosk) │   │ Hive  │   │ auth  │    │ ator  │   │_plus  │      │
│        └───────┘   └───────┘   └───────┘    └───────┘   └───────┘      │
└────────────────────────────────────────────────────────────────────────┘

┌────────────────────────────────────────────────────────────────────────┐
│                        🍎 iOS - SEB + PWA Web                          │
│                                                                        │
│   ┌─────────────────────────────────────────────────────────────────┐  │
│   │                  UI Layer: HTML/CSS/JS (PWA Web)                │  │
│   └────────┬───────────┬───────────┬────────────┬───────────┬───────┘  │
│            │           │           │            │           │          │
│            ▼           ▼           ▼            ▼           ▼          │
│        ┌───────┐   ┌───────┐   ┌───────┐    ┌───────┐   ┌───────┐      │
│        │Security│   │Storage│   │Biomtr │    │Geofnc │   │Network│      │
│        │(SEB   │   │Indexed│   │WebAuth│    │Browser│   │Navigat│      │
│        │ Kiosk)│   │  DB   │   │  n    │    │  GPS  │   │.onLine│      │
│        └───────┘   └───────┘   └───────┘    └───────┘   └───────┘      │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 2.4 Alur Distribusi File SEB (iOS Only)

```mermaid
sequenceDiagram
    autonumber
    
    participant D as 👨‍🏫 Dosen<br/>(Web Admin)
    participant CF as ⚙️ Cloud Functions
    participant ST as 📁 Firebase Storage
    participant HO as 🌐 Firebase Hosting
    participant P as 👮 Pengawas<br/>(Ruang Ujian)
    participant M as 🍎 Mahasiswa iOS
    participant SEB as 📱 Safe Exam Browser

    D->>D: Buat ujian di SCR-W06<br/>Klik "Publikasikan"
    D->>CF: publishExam(examId)
    
    CF->>CF: Generate file .seb<br/>- startURL: PWA exam URL<br/>- allowedURLs: whitelist<br/>- enableScreenCapture: false<br/>- enableClipboard: false<br/>- allowQuit: false<br/>- detectJailbreak: true
    CF->>ST: Upload exam_{id}.seb
    CF->>CF: Generate QR Code<br/>(berisi link sebs://...)
    CF->>ST: Upload exam_{id}_qr.png
    CF->>CF: Simpan metadata ke<br/>seb_configs/{configId}
    CF-->>D: ✅ Ujian dipublikasikan!<br/>QR Code + Link tersedia

    Note over D,P: ═══ HARI UJIAN ═══

    P->>P: Buka SCR-W08<br/>Live Monitoring
    P->>P: Tampilkan QR Code<br/>di Proyektor

    M->>M: Buka kamera /<br/>scan QR Code
    M->>ST: Download file .seb
    M->>SEB: iOS membuka file .seb<br/>→ SEB terbuka otomatis
    
    SEB->>SEB: Load konfigurasi .seb<br/>✅ Kiosk Mode ON<br/>✅ Screenshot Blocked<br/>✅ Clipboard Blocked<br/>✅ URL Filter ON
    
    SEB->>HO: Buka startURL<br/>(PWA Ujian)
    HO-->>SEB: Load PWA<br/>HTML/CSS/JS + Firebase SDK
    
    SEB->>SEB: Mahasiswa mengerjakan<br/>ujian di dalam SEB

    Note over M,SEB: Setelah submit ujian...

    SEB->>SEB: PWA kirim quit command<br/>atau pengawas input password
    SEB->>M: ✅ SEB ditutup<br/>Perangkat kembali normal
```

### 🖼️ Diagram Versi Teks (Alur Distribusi File SEB)
```text
Dosen/Admin          Cloud Function         Firebase Storage        Mahasiswa iOS
    │                      │                       │                      │
    ├─(1) Publish Ujian───►│                       │                      │
    │                      ├─(2) Generate .seb file│                      │
    │                      ├─(3) Upload .seb──────►│                      │
    │                      ├─(4) Generate QR Code  │                      │
    │                      ├─(5) Upload QR Image──►│                      │
    │                      ├─(6) Simpan Metadata   │                      │
    │◄─(7) Return URLs─────┤                       │                      │
    │                      │                       │                      │
    │══════════════════════╪═══════════════════════╪══════════════════════╪═══════════════
    │                      │                       │                      │
    ├─(8) Tampilkan QR Code│                       │                      │
    │     (di Ruang Ujian) │                       │                      │
    │                      │                       │                      │
    │                      │                       ├─(9) Scan QR Code─────┤
    │                      │                       │◄─(10) Download .seb──┤
    │                      │                       │                      ├─(11) Open file .seb
    │                      │                       │                      │      (Locks into Kiosk)
    │                      │                       │                      ├─(12) Load PWA URL
    │                      │                       │                      │
```

---

## 2.5 Diagram Data Flow — Saat Ujian Berlangsung

```mermaid
flowchart LR
    subgraph MAHASISWA["📱 Perangkat Mahasiswa"]
        INPUT["⌨️ Input Jawaban"]
        LOCAL["💾 Local Storage<br/>Android: SQLite<br/>iOS: IndexedDB"]
        QUEUE["📤 Sync Queue"]
        HB["💓 Heartbeat<br/>10 detik"]
        VIO["🚨 Violation<br/>Detector"]
    end

    subgraph FIREBASE["☁️ Firebase"]
        FS_ANS["📦 Firestore<br/>submissions/answers"]
        FS_VIO["📦 Firestore<br/>violation_logs"]
        FS_SES["📦 Firestore<br/>exam_sessions"]
        RTDB_LIVE["⚡ RTDB<br/>live_sessions"]
        RTDB_VIO["⚡ RTDB<br/>violation_stream"]
        RTDB_CMD["⚡ RTDB<br/>proctor_commands"]
    end

    subgraph PENGAWAS["🖥️ Dashboard Pengawas"]
        TABLE["📊 Tabel Real-time"]
        LOG["📋 Log Pelanggaran"]
        ACTIONS["🔴 Tombol Aksi<br/>Kill / Blur / Warn"]
    end

    INPUT -->|Debounce 2s| LOCAL
    LOCAL -->|Setiap 30s| QUEUE
    QUEUE -->|Online| FS_ANS
    QUEUE -->|Online| FS_SES
    HB -->|10 detik| RTDB_LIVE
    VIO -->|Instant| FS_VIO
    VIO -->|Instant| RTDB_VIO

    RTDB_LIVE -->|onValue| TABLE
    RTDB_VIO -->|onChildAdded| LOG
    
    ACTIONS -->|command: KILL/BLUR/WARN| RTDB_CMD
    RTDB_CMD -->|onValue listener| VIO

    style INPUT fill:#4caf50,color:#fff
    style LOCAL fill:#ff9800,color:#fff
    style QUEUE fill:#2196f3,color:#fff
    style HB fill:#e91e63,color:#fff
    style VIO fill:#f44336,color:#fff
    style TABLE fill:#3f51b5,color:#fff
    style ACTIONS fill:#f44336,color:#fff
```

### 🖼️ Diagram Versi Teks (Data Flow Ujian)
```text
┌───────────────────────────────────────┐          ┌───────────────────────┐
│         📱 Perangkat Mahasiswa        │          │   🖥️ Web Dashboard    │
│                                       │          │       (Pengawas)      │
│  ┌─────────────────────────────────┐  │          │  ┌─────────────────┐  │
│  │         Input Jawaban           │  │          │  │ Tabel Real-time │◄─┐│
│  └────────────────┬────────────────┘  │          │  └─────────────────┘  │  │
│                   │ (Debounce 2s)     │          │  ┌─────────────────┐  │  │
│                   ▼                   │          │  │ Panel Log       │◄───┐
│  ┌─────────────────────────────────┐  │          │  └─────────────────┘  │  │  │
│  │ Local Storage (SQLite / IndxDB) │  │          │  ┌─────────────────┐  │  │  │
│  └────────────────┬────────────────┘  │          │  │ Tombol Aksi     ├─┐│  │  │
│                   │ (Autosave 30s)    │          │  └─────────────────┘  │ │  │  │
│                   ▼                   │          └───────────────────────┘ │  │  │
│  ┌─────────────────────────────────┐  │                                    │  │  │
│  │           Sync Queue            │──┼───────────────┐                    │  │  │
│  └─────────────────────────────────┘  │               │                    │  │  │
│  ┌─────────────────────────────────┐  │               │                    │  │  │
│  │      Heartbeat (10s)            │──┼───────┐ ┌─────▼─────┐              │  │  │
│  └─────────────────────────────────┘  │       │ │ Firestore │              │  │  │
│  ┌─────────────────────────────────┐  │       │ │ (Answers) │              │  │  │
│  │      Violation Detector         │──┼─────┐ │ └───────────┘              │  │  │
│  └─────────────────────────────────┘  │     │ │                            │  │  │
└───────────────────────────────────────┘     │ │      ┌─────────────────────┘  │  │
                                              │ │      │                        │  │
                                              ▼ ▼      ▼                        │  │
                                            ┌────────────┐                      │  │
                                            │ Firebase   ├──────────────────────┘  │
                                            │ RTDB       ├─────────────────────────┘
                                            └─────┬──────┘
                                                  │ (onValue Listener)
                                                  ▼
                                            Perangkat Mahasiswa 
                                            (Action: KILL/BLUR)
```

---

## 2.6 Diagram Perbandingan Keamanan — Android vs iOS SEB

```mermaid
graph TB
    subgraph FASE1["🔒 FASE 1: Gerbang Masuk"]
        direction LR
        A1["Android<br/>✅ Root Detection (SafetyNet)<br/>✅ Custom ROM Check<br/>✅ Dev Options Check<br/>✅ Fingerprint (local_auth)<br/>✅ GPS (geolocator)"]
        I1["iOS SEB<br/>✅ Jailbreak Detection (SEB)<br/>✅ SEB Integrity Check<br/>✅ User-Agent Verify<br/>✅ Face ID (WebAuthn)<br/>✅ GPS (Geolocation API)"]
    end

    subgraph FASE2["🛡️ FASE 2: Anti-Kebocoran"]
        direction LR
        A2["Android<br/>✅ FLAG_SECURE<br/>✅ Anti-MediaProjection<br/>✅ Anti-AirPlay/Cast<br/>✅ Watermark (Flutter Widget)"]
        I2["iOS SEB<br/>✅ SEB Block Screenshot<br/>✅ SEB Block Recording<br/>✅ SEB Block AirPlay<br/>✅ Watermark (CSS Overlay)"]
    end

    subgraph FASE3["🏰 FASE 3: Isolasi Aplikasi"]
        direction LR
        A3["Android<br/>✅ Kiosk Mode (native)<br/>✅ Anti-Split Screen<br/>✅ Anti-Overlay<br/>✅ Anti-Tapjacking"]
        I3["iOS SEB<br/>✅ SEB Kiosk (OTOMATIS)<br/>✅ URL Whitelist<br/>✅ visibilitychange API<br/>✅ allowQuit: false"]
    end

    subgraph FASE4["📋 FASE 4: Anti-Kopas"]
        direction LR
        A4["Android<br/>✅ Clipboard Block (Dart)<br/>✅ Text Non-Selectable<br/>✅ Typing Anomaly Detect"]
        I4["iOS SEB<br/>✅ SEB Block Clipboard<br/>✅ user-select: none (CSS)<br/>✅ paste event block (JS)"]
    end

    subgraph FASE5["⚡ FASE 5: Eskalasi"]
        direction LR
        A5["Android<br/>✅ OVR-P1/P2/P3<br/>✅ Heartbeat 10s<br/>✅ Remote Kill (RTDB)<br/>✅ Autosave (SQLite)"]
        I5["iOS SEB<br/>✅ OVR-P1/P2/P3<br/>✅ Heartbeat 10s (JS)<br/>✅ Remote Kill (onSnapshot)<br/>✅ Autosave (IndexedDB)"]
    end

    FASE1 --> FASE2 --> FASE3 --> FASE4 --> FASE5

    style FASE1 fill:#e3f2fd,color:#000
    style FASE2 fill:#e8f5e9,color:#000
    style FASE3 fill:#fff3e0,color:#000
    style FASE4 fill:#fce4ec,color:#000
    style FASE5 fill:#f3e5f5,color:#000
```

---

## 2.7 Diagram Component Architecture — PWA (iOS SEB)

```mermaid
graph TB
    subgraph SEB_LAYER["🔒 Safe Exam Browser (SEB) Layer"]
        SEB_KIOSK["Kiosk Mode Engine"]
        SEB_FILTER["URL Filter"]
        SEB_BLOCK["Screenshot/Clipboard Block"]
        SEB_DETECT["Jailbreak Detector"]
    end

    subgraph PWA_LAYER["🌐 PWA Application Layer"]
        direction TB
        
        subgraph VIEWS["📄 Views (Screens)"]
            V_LANDING["SCR-M01: Landing"]
            V_GATE["SCR-M02: SEB Gate"]
            V_LOGIN["SCR-M03: Login"]
            V_BIO["SCR-M04: WebAuthn"]
            V_GEO["SCR-M05: Geofence"]
            V_SEB["SCR-M06: SEB Entry"]
            V_DASH["SCR-M07: Dashboard"]
            V_EXAM["SCR-M09: Exam Screen"]
        end

        subgraph SERVICES["⚙️ Services"]
            SVC_AUTH["AuthService<br/>(Firebase Auth JS)"]
            SVC_EXAM["ExamService<br/>(Firestore JS)"]
            SVC_SYNC["SyncService<br/>(Sync Queue Manager)"]
            SVC_TIME["TimerService<br/>(Server Time Sync)"]
            SVC_VIO["ViolationService<br/>(Detection Engine)"]
            SVC_HB["HeartbeatService<br/>(10s interval)"]
        end

        subgraph STORAGE_LAYER["💾 Storage"]
            IDB["IndexedDB<br/>draft_answers<br/>sync_queue"]
            SW["Service Worker<br/>Offline Cache"]
            CRYPTO["Web Crypto API<br/>AES-256-GCM"]
        end

        subgraph API_LAYER["🔌 External APIs"]
            FB_AUTH_JS["firebase/auth"]
            FB_FS_JS["firebase/firestore"]
            FB_RTDB_JS["firebase/database"]
            GEO_API["Geolocation API"]
            WEBAUTHN["WebAuthn API"]
            PERF["performance.now()"]
            VISIBILITY["visibilitychange"]
        end
    end

    SEB_LAYER --> PWA_LAYER

    VIEWS --> SERVICES
    SERVICES --> STORAGE_LAYER
    SERVICES --> API_LAYER

    SVC_AUTH --> FB_AUTH_JS
    SVC_EXAM --> FB_FS_JS
    SVC_SYNC --> FB_FS_JS
    SVC_SYNC --> IDB
    SVC_TIME --> PERF
    SVC_VIO --> VISIBILITY
    SVC_VIO --> FB_RTDB_JS
    SVC_HB --> FB_RTDB_JS

    style SEB_LAYER fill:#6200ea,color:#fff
    style PWA_LAYER fill:#ede7f6,color:#000
    style VIEWS fill:#e8eaf6,color:#000
    style SERVICES fill:#e0f2f1,color:#000
    style STORAGE_LAYER fill:#fff8e1,color:#000
    style API_LAYER fill:#fce4ec,color:#000
```

---

## 2.8 Diagram Component Architecture — Flutter APK (Android)

```mermaid
graph TB
    subgraph ANDROID_LAYER["📱 Android Native Layer"]
        KIOSK["Kiosk Mode Engine<br/>(Platform Channel)"]
        FLAG["FLAG_SECURE<br/>(WindowManager)"]
        ROOT["Root Detection<br/>(Play Integrity)"]
        PKG["Package Monitor<br/>(Overlay/Split Detection)"]
    end

    subgraph FLUTTER_LAYER["🎯 Flutter Application Layer"]
        direction TB
        
        subgraph SCREENS["📄 Screens (Widgets)"]
            S_SPLASH["SCR-M01: SplashScreen"]
            S_GATE["SCR-M02: IntegrityGate"]
            S_LOGIN["SCR-M03: LoginScreen"]
            S_BIO["SCR-M04: BiometricScreen"]
            S_GEO["SCR-M05: GeofenceScreen"]
            S_DASH["SCR-M07: DashboardScreen"]
            S_EXAM["SCR-M09: ExamScreen"]
        end

        subgraph PROVIDERS["⚙️ Providers / BLoC"]
            P_AUTH["AuthProvider<br/>(Firebase Auth)"]
            P_EXAM["ExamProvider<br/>(Firestore)"]
            P_SYNC["SyncProvider<br/>(Queue Manager)"]
            P_TIME["TimerProvider<br/>(Server Time Sync)"]
            P_VIO["ViolationProvider<br/>(Detection Engine)"]
            P_HB["HeartbeatProvider<br/>(10s interval)"]
        end

        subgraph DATA_LAYER["💾 Data Layer"]
            SQFL["SQLite (sqflite)<br/>draft_answers<br/>sync_queue"]
            HIVE["Hive<br/>Config Cache"]
            ENC["encrypt package<br/>AES-256-GCM"]
        end

        subgraph PLUGINS["🔌 Flutter Plugins"]
            FB_FL["firebase_core<br/>firebase_auth<br/>cloud_firestore<br/>firebase_database"]
            LOCAL_AUTH["local_auth<br/>(Fingerprint)"]
            GEOLOC["geolocator<br/>geocoding"]
            CONN["connectivity_plus"]
            CLOCK["SystemClock<br/>elapsedRealtime"]
        end
    end

    ANDROID_LAYER --> FLUTTER_LAYER

    SCREENS --> PROVIDERS
    PROVIDERS --> DATA_LAYER
    PROVIDERS --> PLUGINS

    P_AUTH --> FB_FL
    P_EXAM --> FB_FL
    P_SYNC --> SQFL
    P_SYNC --> FB_FL
    P_TIME --> CLOCK
    P_VIO --> FB_FL
    P_HB --> FB_FL

    style ANDROID_LAYER fill:#34a853,color:#fff
    style FLUTTER_LAYER fill:#e8f5e9,color:#000
    style SCREENS fill:#c8e6c9,color:#000
    style PROVIDERS fill:#b2dfdb,color:#000
    style DATA_LAYER fill:#fff9c4,color:#000
    style PLUGINS fill:#ffccbc,color:#000
```

---

# 3. TECH STACK & DEPENDENCIES

<!-- REVISED: Tech stack diperbarui — hapus referensi Flutter untuk iOS, tambah SEB, PWA, Firebase JS SDK, IndexedDB, WebAuthn -->

## 3.1 Android (Flutter APK) — Tidak Berubah

| Kategori | Teknologi | Versi | Keterangan |
|----------|-----------|-------|------------|
| Framework | Flutter | 3.x | Cross-platform framework (Android only sekarang) |
| Language | Dart | 3.x | |
| State Management | Riverpod / BLoC | Latest | |
| Local DB | SQLite (`sqflite`) | Latest | Penyimpanan draft jawaban |
| Cache | Hive | Latest | Cache ringan |
| Enkripsi | `encrypt` package | Latest | AES-256-GCM |
| Auth | Firebase Auth (Flutter) | Latest | Custom token NIM-based |
| Database | Cloud Firestore (Flutter) | Latest | |
| Realtime | Firebase RTDB (Flutter) | Latest | |
| Push Notification | FCM (Flutter) | Latest | |
| Biometrik | `local_auth` | Latest | Fingerprint |
| Geofence | `geolocator` + `geocoding` | Latest | |
| Kiosk Mode | `android_kiosk` / platform channel | Latest | |
| Connectivity | `connectivity_plus` | Latest | |
| Security | SafetyNet / Play Integrity API | Latest | Root detection |
| Security | ProGuard / R8 | Latest | Code obfuscation |

## 3.2 iOS (SEB + PWA) — BARU

<!-- REVISED: Seksi baru untuk tech stack iOS menggunakan SEB dan PWA -->

| Kategori | Teknologi | Versi | Keterangan |
|----------|-----------|-------|------------|
| **Browser Kiosk** | Safe Exam Browser (SEB) | 3.3+ | Open source, ETH Zurich, gratis di App Store |
| **Web App** | PWA (Progressive Web App) | — | HTML/CSS/JS, diakses via SEB |
| **PWA Manifest** | `manifest.json` | — | Konfigurasi PWA (name, icons, display) |
| **Offline** | Service Worker | — | Cache halaman PWA untuk offline access |
| **Local DB** | IndexedDB | — | Penyimpanan draft jawaban (pengganti SQLite) |
| **Enkripsi** | Web Crypto API | — | AES-256-GCM (pengganti `encrypt` package) |
| **Auth** | Firebase JS SDK (`firebase/auth`) | 10.x | Custom token NIM-based |
| **Database** | Firebase JS SDK (`firebase/firestore`) | 10.x | Cloud Firestore |
| **Realtime** | Firebase JS SDK (`firebase/database`) | 10.x | Realtime DB |
| **Biometrik** | WebAuthn API | — | Face ID / Touch ID via web standard |
| **Geofence** | Browser Geolocation API | — | `navigator.geolocation` |
| **Connectivity** | `navigator.onLine` + events | — | `online` / `offline` events |
| **Security** | SEB built-in | — | Screenshot block, clipboard block, jailbreak detection, kiosk mode |
| **Timer** | `performance.now()` | — | Monotonic clock untuk anti-manipulasi waktu |
| **SEB Config** | SEB Configuration Tool | Latest | Generate file `.seb` |

## 3.3 Web Admin Panel — Tidak Berubah

| Kategori | Teknologi | Keterangan |
|----------|-----------|------------|
| Framework | React.js / Next.js | |
| Firebase | Firebase Web SDK | Auth, Firestore, RTDB, Storage |
| UI | Component library (MUI / Ant Design) | |
| Charts | Chart.js / Recharts | |
| Calendar | FullCalendar / custom | |
| Export | xlsx / jsPDF | Excel & PDF export |

## 3.4 Backend (Firebase) — Minimal Perubahan

| Kategori | Teknologi | Perubahan v1.1.0 |
|----------|-----------|------------------|
| Cloud Functions | Node.js / TypeScript | Tambah: generate .seb file, SEB version validation |
| Firestore | Rules update | Tambah: `seb_configs` rules, field baru di `exam_sessions` & `violation_logs` |
| Storage | Firebase Storage | Tambah: hosting file `.seb` dan QR code |
| Hosting | Firebase Hosting | Tambah: hosting PWA untuk iOS SEB |

---

# 4. FASE DEVELOPMENT & TIMELINE

<!-- REVISED: Fase development dipisah menjadi Android, iOS Web (PWA + SEB), dan Web Admin -->

## 4.1 Gantt Chart — Timeline Keseluruhan

```mermaid
gantt
    title Timeline Development Aplikasi UAS FEB UNSAP v1.1.0
    dateFormat  YYYY-MM-DD
    axisFormat  %d %b

    section Fase 0: Setup
    Firebase Project Setup           :f0a, 2026-07-01, 7d
    Database Schema & Rules          :f0b, 2026-07-01, 7d
    CI/CD Pipeline                   :f0c, 2026-07-08, 7d

    section Fase 1: Web Admin
    Core Admin (Login, Dashboard)    :f1a, 2026-07-15, 14d
    Exam Management + SEB Config     :f1b, 2026-07-29, 14d
    Live Monitoring Dashboard        :f1c, 2026-08-05, 7d
    Grading & Reports                :f1d, 2026-08-12, 7d

    section Fase 2: Android APK
    Security Gate (Root, Bio, Geo)   :f2a, 2026-07-15, 14d
    Exam Engine                      :f2b, 2026-07-29, 21d
    Offline & Sync (SQLite)          :f2c, 2026-08-12, 10d
    Kiosk & Security                 :f2d, 2026-08-19, 7d
    Submit & Post-Exam               :f2e, 2026-08-22, 10d

    section Fase 3: iOS PWA+SEB
    PWA Foundation + Firebase JS     :f3a, 2026-07-15, 7d
    SEB Configuration System         :f3b, 2026-07-22, 14d
    Security Gate PWA                :f3c, 2026-07-29, 14d
    Exam Engine PWA                  :f3d, 2026-08-12, 21d
    Offline & Sync (IndexedDB)       :f3e, 2026-08-26, 10d
    Submit & Post-Exam PWA           :f3f, 2026-09-02, 10d

    section Fase 4: Testing
    Integration Testing              :f4a, 2026-09-08, 14d
    Security Testing                 :f4b, 2026-09-15, 10d
    Performance & UAT                :f4c, 2026-09-22, 14d
    Bug Fix & Polish                 :f4d, 2026-10-01, 7d
```

## 4.2 Dependency Graph antar Fase

```mermaid
flowchart LR
    F0["🟣 Fase 0<br/>Setup & Infra<br/>2 minggu"]
    F1["🔵 Fase 1<br/>Web Admin<br/>4 minggu"]
    F2["🟢 Fase 2<br/>Android APK<br/>6 minggu"]
    F3["🟠 Fase 3<br/>iOS PWA + SEB<br/>6 minggu"]
    F4["🔴 Fase 4<br/>Testing<br/>4 minggu"]

    F0 --> F1
    F0 --> F2
    F0 --> F3
    F1 --> F4
    F2 --> F4
    F3 --> F4

    F1 -.->|SEB config<br/>dibutuhkan| F3

    style F0 fill:#6200ea,color:#fff
    style F1 fill:#1a73e8,color:#fff
    style F2 fill:#34a853,color:#fff
    style F3 fill:#ea8600,color:#fff
    style F4 fill:#ff4444,color:#fff
```

> [!NOTE]
> **Fase 2 (Android)** dan **Fase 3 (iOS)** bisa berjalan **paralel** jika tim development cukup. Fase 1 (Web Admin) harus mendahului Fase 3 untuk fitur generate `.seb` config.

---

# 5. DETAIL TASK PER FASE

## FASE 0: Setup & Infrastruktur (2 Minggu)

### 0.1 Firebase Project Setup
- [ ] Buat Firebase project
- [ ] Konfigurasi Firebase Auth (Custom Token)
- [ ] Setup Cloud Firestore + Security Rules
- [ ] Setup Firebase Realtime Database + Rules
- [ ] Setup Firebase Storage (gambar soal + file `.seb`)
- [ ] Setup Firebase Hosting (PWA untuk iOS SEB)
- [ ] Setup Firebase Cloud Functions (Node.js / TypeScript)
- [ ] Deploy Cloud Functions: `validateDevice()`, `startExamSession()`, `getServerTime()`, `escalateViolation()`, `killSession()`

### 0.2 Database Schema
- [ ] Implementasi semua koleksi Firestore sesuai blueprint v1.1.0
- [ ] Implementasi Realtime DB structure
- [ ] Tambah koleksi `seb_configs` (BARU)
- [ ] Tambah field `platform`, `seb_version`, `kiosk_method` di `exam_sessions` (BARU)
- [ ] Tambah field `detection_method` di `violation_logs` (BARU)
- [ ] Update `platform` enum di `violation_logs`: `android` | `ios_seb` (BARU)
- [ ] Buat indexes Firestore
- [ ] Setup Firestore Security Rules

### 0.3 DevOps
- [ ] Setup CI/CD pipeline
- [ ] Setup staging environment
- [ ] Setup monitoring & logging

---

## FASE 1: Web Admin Panel (4 Minggu)

> Tidak ada perubahan signifikan dari v1.0.0 — hanya penambahan minor untuk SEB config management.

### 1.1 Core Admin (Minggu 1-2)
- [ ] SCR-W01: Login Page
- [ ] SCR-W02: Dashboard Utama
- [ ] SCR-W03: Manajemen Mata Kuliah
- [ ] SCR-W04: Manajemen Mahasiswa
- [ ] SCR-W14: Profil & Keamanan

### 1.2 Exam Management (Minggu 2-3)
- [ ] SCR-W05: Bank Soal
- [ ] SCR-W06: Buat/Edit Ujian
- [ ] SCR-W07: Jadwal Ujian
- [ ] SCR-W13: Pengaturan Sistem
- [ ] **BARU** — Generate file `.seb` saat ujian dipublikasikan
- [ ] **BARU** — Generate QR code untuk distribusi file `.seb`
- [ ] **BARU** — Upload file `.seb` ke Firebase Storage

### 1.3 Live Monitoring (Minggu 3-4)
- [ ] SCR-W08: Live Monitoring Dashboard
  - [ ] **UPDATE** — Tambah kolom "Platform" (Android/iOS SEB) di tabel mahasiswa
- [ ] SCR-W09: Detail Pelanggaran
  - [ ] **UPDATE** — Tampilkan `detection_method` di timeline pelanggaran
- [ ] Remote Kill Switch implementation
- [ ] Remote Blur implementation
- [ ] Remote Warning implementation

### 1.4 Grading & Reports (Minggu 4)
- [ ] SCR-W10: Penilaian & Koreksi
- [ ] SCR-W11: Rekapitulasi Nilai
- [ ] SCR-W12: Laporan Integritas

---

## FASE 2: Android Flutter APK (6 Minggu)

> **Tidak ada perubahan dari v1.0.0.** Seluruh alur Android tetap sama persis.

### 2.1 Security Gate (Minggu 1-2)
- [ ] SCR-M01: Splash Screen
- [ ] SCR-M02: OS Integrity Gate
- [ ] SCR-M02a: Device Blocked Screen
- [ ] SCR-M03: Login Screen
- [ ] SCR-M04: Biometric Verification (Fingerprint)
- [ ] SCR-M05: Geofence & Network Check
- [ ] SCR-M05a: Geofence Failure

### 2.2 Exam Engine (Minggu 2-4)
- [ ] SCR-M07: Dashboard Ujian
- [ ] SCR-M08: Pre-Exam Confirmation
- [ ] SCR-M09: Exam Screen (Layar Ujian Utama)
- [ ] SCR-M09a: Built-in Calculator
- [ ] SCR-M09b: Soal Navigation Panel

### 2.3 Offline & Sync (Minggu 4-5)
- [ ] SQLite local database
- [ ] AES-256-GCM encryption
- [ ] Autosave & Sync Queue Manager
- [ ] Heartbeat setiap 10 detik

### 2.4 Kiosk & Security (Minggu 5)
- [ ] Kiosk Mode, FLAG_SECURE
- [ ] Screenshot/record/overlay detection
- [ ] Clock manipulation detection

### 2.5 Submit & Post-Exam (Minggu 5-6)
- [ ] SCR-M10, SCR-M11, SCR-M12
- [ ] Violation Engine (OVR-P1/P2/P3)
- [ ] Remote Kill/Blur/Warning listeners

---

<!-- REVISED: Fase 3 baru — iOS Web (PWA + SEB Integration) -->
## FASE 3: iOS Web — PWA + SEB Integration (6 Minggu)

> **Fase BARU** — Menggantikan Flutter iOS build.

### 3.1 PWA Foundation (Minggu 1)
- [ ] Setup PWA project (`index.html`, `manifest.json`, `sw.js`)
- [ ] Firebase JS SDK integration
- [ ] IndexedDB setup (draft_answers, sync_queue)
- [ ] Deploy PWA ke Firebase Hosting

### 3.2 SEB Configuration (Minggu 1-2)
- [ ] Cloud Function: generate `.seb` config file
- [ ] SEB detection di PWA (user-agent check)
- [ ] QR code generation

### 3.3 Security Gate — PWA (Minggu 2-3)
- [ ] SCR-M01 ~ SCR-M06 (PWA versions)
- [ ] WebAuthn API (Face ID / Touch ID)
- [ ] Browser Geolocation API

### 3.4 Exam Engine — PWA (Minggu 3-5)
- [ ] SCR-M09 (PWA version) — Timer, Soal, Jawaban
- [ ] Watermark CSS overlay
- [ ] visibilitychange API
- [ ] Heartbeat 10s, Autosave IndexedDB
- [ ] Remote kill via Firestore onSnapshot

### 3.5 Offline & Sync — PWA (Minggu 4-5)
- [ ] IndexedDB + Web Crypto API
- [ ] Service Worker, Sync Queue Manager (JS)
- [ ] Clock manipulation detection (`performance.now()`)

### 3.6 Submit & Post-Exam — PWA (Minggu 5-6)
- [ ] SCR-M10, SCR-M11, SCR-M12
- [ ] Violation Engine (CSS/JS version)
- [ ] SEB quit command

---

## FASE 4: Integrasi & Testing (4 Minggu)

### 4.1 Integration Testing (Minggu 1-2)
- [ ] End-to-end: Android APK
- [ ] End-to-end: iOS SEB + PWA
- [ ] Cross-platform dalam satu ujian
- [ ] Remote commands ke kedua platform

### 4.2 Security Testing (Minggu 2-3)
- [ ] Android: root, screenshot, kiosk, clock
- [ ] iOS SEB: jailbreak, screenshot, URL escape, visibility

### 4.3 Offline & Performance (Minggu 3-4)
- [ ] Simulasi koneksi putus → sync
- [ ] Load testing 100+ users
- [ ] RTDB latency test (< 200ms)
- [ ] UAT dengan dosen & mahasiswa

---

# 6. DIAGRAM ALUR & SEQUENCE

## 6.1 Alur Lengkap Mahasiswa — Android vs iOS (Side-by-Side)

```mermaid
flowchart TD
    START([🎓 Mahasiswa]) --> DETECT{Platform?}

    DETECT -->|Android| A_SPLASH["📱 Buka Flutter APK"]
    DETECT -->|iOS| I_SEB["🍎 Scan QR → Buka SEB"]

    A_SPLASH --> A_ROOT["Root/CustomROM<br/>Detection"]
    I_SEB --> I_SEB_CHECK["SEB Integrity<br/>+ Jailbreak Check"]

    A_ROOT -->|❌ Gagal| BLOCKED["🔴 BLOCKED"]
    I_SEB_CHECK -->|❌ Gagal| BLOCKED

    A_ROOT -->|✅| LOGIN["Login<br/>NIM + Tanggal Lahir"]
    I_SEB_CHECK -->|✅| LOGIN

    LOGIN --> BIO{"Biometrik"}
    BIO -->|Android: Fingerprint<br/>iOS: Face ID WebAuthn| GEO["Geofence Check"]

    GEO -->|❌| GEO_FAIL["Geofence Failure<br/>Auto-retry 10s"]
    GEO_FAIL --> GEO
    GEO -->|✅| PLATFORM_FORK{Platform?}

    PLATFORM_FORK -->|Android| A_DASH["Dashboard Ujian"]
    PLATFORM_FORK -->|iOS| I_SEB_VERIFY["SCR-M06: SEB Entry Point<br/>✅ Kiosk Aktif<br/>✅ Screenshot Blocked"]
    I_SEB_VERIFY --> I_DASH["Dashboard Ujian"]

    A_DASH --> PRE_EXAM["Pre-Exam Confirmation"]
    I_DASH --> PRE_EXAM

    PRE_EXAM --> LOCK{Aktivasi Lock}
    LOCK -->|Android| A_LOCK["Kiosk Mode<br/>FLAG_SECURE"]
    LOCK -->|iOS| I_LOCK["SEB Kiosk<br/>sudah aktif"]

    A_LOCK --> EXAM["📝 LAYAR UJIAN<br/>Timer + Soal + Jawaban<br/>Watermark Aktif"]
    I_LOCK --> EXAM

    EXAM --> AUTOSAVE["💾 Autosave 30s<br/>Android: SQLite<br/>iOS: IndexedDB"]
    AUTOSAVE --> EXAM

    EXAM --> SUBMIT["✅ Submit"]
    SUBMIT --> UNLOCK{Unlock}
    UNLOCK -->|Android| A_UNLOCK["Disable Kiosk"]
    UNLOCK -->|iOS| I_UNLOCK["SEB Quit Command"]

    A_UNLOCK --> END([🏁 Selesai])
    I_UNLOCK --> END

    style BLOCKED fill:#ff4444,color:#fff
    style EXAM fill:#1a73e8,color:#fff
    style A_SPLASH fill:#34a853,color:#fff
    style I_SEB fill:#6200ea,color:#fff
    style I_SEB_VERIFY fill:#6200ea,color:#fff
```

---

## 6.2 Sequence Diagram: Alur Offline → Reconnect → Sync

```mermaid
sequenceDiagram
    autonumber

    participant M as 📱 Mahasiswa
    participant EE as 🛡️ Exam Engine
    participant DB as 💾 Local Storage<br/>(SQLite/IndexedDB)
    participant NM as 📡 Network Monitor
    participant SQ as 📤 Sync Queue
    participant FB as ☁️ Firebase

    Note over M,FB: ═══ KONEKSI NORMAL ═══

    M->>EE: Ketik jawaban soal 1
    EE->>DB: Save draft (debounce 2s)
    EE->>SQ: Queue: SAVE_ANSWER (sync_status: pending)
    SQ->>FB: Batch sync → Firestore
    FB-->>SQ: ✅ ACK
    SQ->>DB: Update sync_status: synced
    EE->>M: 💾 "Tersimpan" (OVR-N2)

    Note over M,FB: ═══ ⚡ KONEKSI TERPUTUS ═══

    NM->>EE: ❌ Event: offline
    EE->>M: 🟡 Banner OVR-N1<br/>"Koneksi terputus.<br/>Jawaban disimpan offline."

    M->>EE: Ketik jawaban soal 2
    EE->>DB: Save draft (encrypted)
    EE->>SQ: Queue: SAVE_ANSWER (pending)
    SQ->>SQ: ❌ Cannot reach Firebase<br/>Item stays in queue

    M->>EE: Ketik jawaban soal 3
    EE->>DB: Save draft (encrypted)
    EE->>SQ: Queue: SAVE_ANSWER (pending)

    Note over SQ: Antrian menumpuk:<br/>1. Answer soal 2 (pending)<br/>2. Answer soal 3 (pending)<br/>3. Heartbeat (pending) x N

    Note over M,FB: ═══ ✅ KONEKSI PULIH ═══

    NM->>EE: ✅ Event: online
    EE->>M: Banner OVR-N1 hilang
    EE->>SQ: FLUSH antrian!

    SQ->>SQ: Sort by priority:<br/>1. Violations (highest)<br/>2. Answers<br/>3. Heartbeats (lowest)
    
    SQ->>FB: Batch 1: Violations (jika ada)
    FB-->>SQ: ✅ ACK
    SQ->>FB: Batch 2: Answers soal 2 & 3
    FB-->>SQ: ✅ ACK
    SQ->>FB: Batch 3: Heartbeats
    FB-->>SQ: ✅ ACK

    SQ->>DB: Update semua: sync_status: synced
    EE->>M: 💾 "Tersimpan" (OVR-N2)

    Note over M,FB: ✅ Semua data tersinkronisasi!<br/>Tidak ada jawaban yang hilang.
```

---

## 6.3 Sequence Diagram: Generate & Distribusi File .seb

```mermaid
sequenceDiagram
    autonumber

    participant DOSEN as 👨‍🏫 Dosen
    participant ADMIN as 🖥️ Web Admin<br/>(SCR-W06)
    participant CF as ⚙️ Cloud Function<br/>generateSebConfig()
    participant FS as 📦 Firestore<br/>seb_configs
    participant STOR as 📁 Storage
    participant QR as 🔲 QR Generator

    DOSEN->>ADMIN: Buat ujian → klik "Publikasikan"
    ADMIN->>CF: publishExam({ examId, startURL, allowedURLs })

    Note over CF: Generate konfigurasi .seb

    CF->>CF: Build XML plist:<br/>- startURL: https://uas-feb.web.app/exam/{id}<br/>- URLFilterEnable: true<br/>- enableScreenCapture: false<br/>- enableClipboard: false<br/>- allowQuit: false<br/>- detectJailbreak: true<br/>- hashedQuitPassword: {hash}

    CF->>CF: Encrypt .seb file<br/>(SEB encryption format)
    CF->>STOR: Upload: seb_configs/exam_{id}.seb
    STOR-->>CF: ✅ URL file .seb

    CF->>QR: Generate QR Code<br/>Data: sebs://uas-feb.web.app/seb/exam_{id}.seb
    QR-->>CF: QR image (PNG)
    CF->>STOR: Upload: seb_configs/exam_{id}_qr.png
    STOR-->>CF: ✅ URL QR image

    CF->>FS: CREATE seb_configs/{configId}:<br/>- exam_id<br/>- seb_file_url<br/>- qr_code_url<br/>- start_url<br/>- allowed_urls<br/>- config_hash (SHA-256)

    CF-->>ADMIN: ✅ Response:<br/>{ qr_url, seb_url, config_id }

    ADMIN->>DOSEN: Tampilkan:<br/>📋 QR Code untuk ditampilkan di ruang ujian<br/>🔗 Link .seb untuk share via chat<br/>📥 Tombol download QR
```

### 🖼️ Diagram Versi Teks (Sequence: Generate & Distribusi SEB)
```text
Dosen               Web Admin (W06)         Cloud Function            Firestore            Firebase Storage
  │                       │                       │                       │                       │
  ├─(1) Publish Ujian────►│                       │                       │                       │
  │                       ├─(2) publishExam()────►│                       │                       │
  │                       │                       ├─(3) Build XML plist   │                       │
  │                       │                       ├─(4) Encrypt .seb file │                       │
  │                       │                       ├─(5) Upload file .seb──┼──────────────────────►│
  │                       │                       │◄─(6) URL file .seb────┼───────────────────────┤
  │                       │                       ├─(7) Generate QR Code  │                       │
  │                       │                       ├─(8) Upload QR Code────┼──────────────────────►│
  │                       │                       │◄─(9) URL QR Code──────┼───────────────────────┤
  │                       │                       ├─(10) Simpan config────►│                       │
  │                       │◄─(11) Response URLs───┤                       │                       │
  │◄─(12) Tampilkan QR────┤                       │                       │                       │
```

---

## 6.4 Sequence Diagram: Remote Kill Cross-Platform

```mermaid
sequenceDiagram
    autonumber

    participant P as 👮 Pengawas<br/>(Web Dashboard)
    participant RTDB as ⚡ Realtime DB
    participant AND as 📱 Android<br/>(Flutter)
    participant IOS as 🍎 iOS<br/>(SEB + PWA)

    Note over P,IOS: Pengawas melihat mahasiswa mencurigakan

    P->>P: Klik 🔴 "Keluarkan"<br/>Konfirmasi dialog<br/>Input alasan

    P->>RTDB: SET proctor_commands/{examId}/{sesId_android}<br/>command: "KILL"<br/>issued_by: proctor_uid<br/>reason: "Melihat HP lain"

    P->>RTDB: SET proctor_commands/{examId}/{sesId_ios}<br/>command: "KILL"<br/>issued_by: proctor_uid<br/>reason: "Tab switching berulang"

    par Android menerima
        RTDB-->>AND: 🔔 onValue triggered<br/>command: "KILL"
        AND->>AND: Tampilkan OVR-P3<br/>🔴 LAYAR MERAH<br/>"Sesi diakhiri oleh pengawas"
        AND->>AND: Auto-submit jawaban<br/>ke SQLite + Firestore
        AND->>AND: Nonaktifkan Kiosk Mode
        AND->>RTDB: acknowledged: true
    and iOS menerima
        RTDB-->>IOS: 🔔 onValue triggered<br/>command: "KILL"
        IOS->>IOS: Tampilkan OVR-P3<br/>🔴 LAYAR MERAH (CSS)<br/>"Sesi diakhiri oleh pengawas"
        IOS->>IOS: Auto-submit jawaban<br/>ke IndexedDB + Firestore
        IOS->>IOS: SEB quit command
        IOS->>RTDB: acknowledged: true
    end

    RTDB-->>P: Status updated
    P->>P: ✅ "2 mahasiswa berhasil dikeluarkan"<br/>Baris berubah 🔴 MERAH
```

### 🖼️ Diagram Versi Teks (Sequence: Remote Kill Cross-Platform)
```text
Pengawas                Realtime DB             Android Perangkat       iOS (SEB + PWA)
   │                         │                          │                      │
   ├─(1) Klik "Keluarkan"    │                          │                      │
   ├─(2) SET proctor_cmd────►│                          │                      │
   │   (KILL command)        │                          │                      │
   │                         ├─(3) 🔔 onValue (Android)►│                      │
   │                         │  command: KILL           ├─(4) Tampilkan OVR-P3 │
   │                         │                          ├─(5) Auto-submit      │
   │                         │                          ├─(6) Exit Kiosk Mode  │
   │                         │◄─(7) acknowledged: true──┤                      │
   │                         │                          │                      │
   │                         ├─(8) 🔔 onValue (iOS)────►│                      │
   │                         │  command: KILL           ├─(9) Tampilkan OVR-P3 │
   │                         │                          ├─(10) Auto-submit     │
   │                         │                          ├─(11) Quit SEB        │
   │                         │◄─(12) acknowledged: true────────────────────────┤
   │◄─(13) Status Updated────┤                          │                      │
```

---

## 6.5 Diagram State: Lifecycle Sesi Ujian

```mermaid
stateDiagram-v2
    [*] --> CREATED: Mahasiswa klik "Mulai Ujian"

    CREATED --> INITIALIZING: startExamSession()<br/>Cloud Function
    
    INITIALIZING --> ACTIVE: Session created<br/>Timer dimulai<br/>Kiosk/SEB aktif

    ACTIVE --> ACTIVE: Autosave 30s<br/>Heartbeat 10s<br/>Jawab soal

    ACTIVE --> WARNING: Pelanggaran 1<br/>OVR-P1

    WARNING --> ACTIVE: Dismiss warning<br/>Lanjut ujian

    WARNING --> BLUR_PENALTY: Pelanggaran 2<br/>OVR-P2

    BLUR_PENALTY --> ACTIVE: 60 detik habis<br/>Blur dilepas

    BLUR_PENALTY --> FORCE_KILLED: Pelanggaran 3<br/>OVR-P3

    ACTIVE --> FORCE_KILLED: Remote Kill<br/>oleh Pengawas
    WARNING --> FORCE_KILLED: Remote Kill<br/>oleh Pengawas

    ACTIVE --> SUBMITTED: Mahasiswa klik<br/>"Kumpulkan"

    ACTIVE --> EXPIRED: Waktu ujian<br/>habis (auto-submit)

    ACTIVE --> DISCONNECTED: Heartbeat timeout<br/>> 60 detik

    DISCONNECTED --> ACTIVE: Reconnect<br/>Heartbeat pulih

    DISCONNECTED --> EXPIRED: Waktu habis<br/>saat offline

    FORCE_KILLED --> [*]: Sesi berakhir<br/>Jawaban di-submit paksa
    SUBMITTED --> [*]: Sesi berakhir<br/>Jawaban tersimpan
    EXPIRED --> [*]: Sesi berakhir<br/>Auto-submit

    note right of ACTIVE
        Timer berjalan terus
        Autosave SQLite/IndexedDB
        Heartbeat ke RTDB
        Violation detection aktif
    end note

    note right of BLUR_PENALTY
        Timer TETAP berjalan!
        Mahasiswa kehilangan
        60 detik waktu ujian
    end note
```

### 🖼️ Diagram Versi Teks (State Diagram: Lifecycle Sesi Ujian)
```text
                  ┌───────────────┐
                  │   [*] Start   │
                  └───────┬───────┘
                          │ (Klik "Mulai Ujian")
                          ▼
                  ┌───────────────┐
                  │    CREATED    │
                  └───────┬───────┘
                          │ (startExamSession Cloud Function)
                          ▼
                  ┌───────────────┐
                  │ INITIALIZING  │
                  └───────┬───────┘
                          │ (Sesi aktif, kiosk ON)
                          ▼
    ┌─────────────────► Active ◄──────────────────┐
    │                       │                     │
    │ (60s berlalu)         │ (Pelanggaran 1)     │ (Dismiss warning)
    │                       ▼                     │
    │                ┌───────────────┐            │
    │                │    WARNING    ├────────────┘
    │                └───────┬───────┘
    │                        │ (Pelanggaran 2)
    │                        ▼
    └─────────────── Blur Penalty
                            │ (Pelanggaran 3 / Remote Kill)
                            ▼
                    ┌───────────────┐
                    │ FORCE_KILLED  │
                    └───────┬───────┘
                            │ (Sesi berakhir)
                            ▼
                     ┌─────────────┐
                     │   [*] End   │
                     └─────────────┘
```

---

## 6.6 Diagram Deployment: CI/CD Pipeline

```mermaid
flowchart LR
    subgraph DEV["👨‍💻 Development"]
        CODE["Source Code<br/>Git Repository"]
    end

    subgraph CI["🔄 CI Pipeline"]
        LINT["Lint & Format<br/>Check"]
        TEST["Unit Tests<br/>& Widget Tests"]
        BUILD_CHECK["Build Check"]
    end

    subgraph CD_ANDROID["📱 CD: Android"]
        BUILD_APK["Build APK<br/>(flutter build apk)"]
        SIGN_APK["Sign APK<br/>(keystore)"]
        DIST_APK["Distribute<br/>Internal Testing"]
    end

    subgraph CD_PWA["🍎 CD: iOS PWA"]
        BUILD_PWA["Build PWA<br/>(npm run build)"]
        DEPLOY_HOST["Deploy to<br/>Firebase Hosting"]
    end

    subgraph CD_ADMIN["🖥️ CD: Web Admin"]
        BUILD_ADMIN["Build Admin<br/>(npm run build)"]
        DEPLOY_ADMIN["Deploy to<br/>Firebase Hosting"]
    end

    subgraph CD_BACKEND["⚙️ CD: Backend"]
        DEPLOY_CF["Deploy<br/>Cloud Functions"]
        DEPLOY_RULES["Deploy<br/>Firestore Rules"]
    end

    CODE --> LINT --> TEST --> BUILD_CHECK

    BUILD_CHECK --> BUILD_APK --> SIGN_APK --> DIST_APK
    BUILD_CHECK --> BUILD_PWA --> DEPLOY_HOST
    BUILD_CHECK --> BUILD_ADMIN --> DEPLOY_ADMIN
    BUILD_CHECK --> DEPLOY_CF --> DEPLOY_RULES

    style DEV fill:#6200ea,color:#fff
    style CI fill:#1a73e8,color:#fff
    style CD_ANDROID fill:#34a853,color:#fff
    style CD_PWA fill:#ea8600,color:#fff
    style CD_ADMIN fill:#00bcd4,color:#fff
    style CD_BACKEND fill:#ff5722,color:#fff
```

---

## 6.7 Diagram Alur Ujian — Pengawas (Lengkap)

```mermaid
flowchart TD
    P_START([👨‍🏫 Pengawas Login]) --> P_LOGIN[SCR-W01: Login<br/>Email + Password]
    P_LOGIN --> P_DASH[SCR-W02: Dashboard Utama<br/>KPI Cards + Grafik]

    P_DASH --> P_BEFORE{Sebelum Ujian}

    P_BEFORE -->|Setup Ujian| P_W06[SCR-W06: Buat Ujian<br/>Pilih soal, set jadwal]
    P_W06 --> P_PUBLISH[Publikasikan Ujian]
    P_PUBLISH --> P_SEB_GEN["🔲 Auto-generate:<br/>1. File .seb (iOS)<br/>2. QR Code<br/>3. Link distribusi"]
    P_SEB_GEN --> P_BEFORE

    P_BEFORE -->|Hari Ujian| P_MONITOR[SCR-W08: Live Monitoring<br/>🔴 Real-time Dashboard]

    P_MONITOR --> P_DIST{Distribusi SEB}
    P_DIST --> P_QR["📽️ Tampilkan QR<br/>di Proyektor"]
    P_QR --> P_MONITOR

    P_MONITOR --> P_TABLE[Tabel Mahasiswa Real-time]

    P_TABLE --> P_FILTER{Filter Platform}
    P_FILTER -->|📱 Android| P_AND_VIEW[Lihat status Android]
    P_FILTER -->|🍎 iOS SEB| P_IOS_VIEW[Lihat status iOS SEB]
    P_AND_VIEW --> P_ACTION
    P_IOS_VIEW --> P_ACTION

    P_ACTION{Aksi Diperlukan?}
    P_ACTION -->|🟢 Normal| P_TABLE
    P_ACTION -->|🟡 Warning| P_WARN["Kirim Peringatan"]
    P_ACTION -->|🟠 Blur| P_BLUR["Remote Blur 60s"]
    P_ACTION -->|🔴 Kill| P_KILL["Remote Kill Switch"]

    P_WARN --> P_TABLE
    P_BLUR --> P_TABLE
    P_KILL --> P_CONFIRM{Konfirmasi?}
    P_CONFIRM -->|Ya| P_EXECUTE["Execute Kill<br/>→ RTDB command"]
    P_CONFIRM -->|Batal| P_TABLE
    P_EXECUTE --> P_TABLE

    P_MONITOR --> P_AFTER{Setelah Ujian}
    P_AFTER --> P_W10[SCR-W10: Penilaian<br/>Koreksi jawaban esai]
    P_AFTER --> P_W11[SCR-W11: Rekap Nilai<br/>Export Excel/PDF]
    P_AFTER --> P_W12[SCR-W12: Laporan<br/>Integritas Ujian]

    style P_MONITOR fill:#1a73e8,color:#fff
    style P_KILL fill:#ff4444,color:#fff
    style P_EXECUTE fill:#ff4444,color:#fff
    style P_SEB_GEN fill:#6200ea,color:#fff
    style P_QR fill:#6200ea,color:#fff
```

---

# 7. RISIKO & MITIGASI

| # | Risiko | Dampak | Probabilitas | Mitigasi |
|---|--------|--------|--------------|----------|
| 1 | SEB versi iOS tidak mendukung fitur yang dibutuhkan | Tinggi | Rendah | SEB sudah mature (versi 3.x); test di awal Fase 3 |
| 2 | IndexedDB storage limit di iOS Safari (SEB) | Sedang | Sedang | Jawaban esai biasanya kecil (< 1MB); implementasi cleanup otomatis |
| 3 | WebAuthn API tidak didukung di SEB | Tinggi | Rendah | SEB berbasis WKWebView yang mendukung WebAuthn; fallback: PIN verification |
| 4 | Mahasiswa tidak install SEB sebelum ujian | Sedang | Tinggi | Kirim instruksi H-3; sediakan SEB install station di ruang ujian |
| 5 | Browser Geolocation API kurang akurat di indoor | Sedang | Sedang | Radius geofence cukup besar (200m); WiFi SSID sebagai validasi tambahan |
| 6 | Service Worker cache outdated | Rendah | Sedang | Versioning cache + force update saat ujian baru |
| 7 | SEB update breaking change | Tinggi | Rendah | Pin ke versi SEB minimum; test setiap update SEB |

---

# 8. KRITERIA PENERIMAAN

## 8.1 Android (Flutter APK)

| # | Kriteria | Status |
|---|----------|--------|
| 1 | Root detection memblokir perangkat ter-root | ⬜ |
| 2 | Login NIM + tanggal lahir berhasil | ⬜ |
| 3 | Biometrik fingerprint berfungsi | ⬜ |
| 4 | Geofence memblokir di luar radius | ⬜ |
| 5 | Kiosk mode aktif saat ujian | ⬜ |
| 6 | FLAG_SECURE memblokir screenshot | ⬜ |
| 7 | Timer sinkron server (drift < 2 detik) | ⬜ |
| 8 | Autosave berfungsi setiap 30 detik | ⬜ |
| 9 | Offline mode: jawaban tersimpan & sync saat online | ⬜ |
| 10 | Violation engine: 3 level hukuman berfungsi | ⬜ |
| 11 | Remote kill switch dari dashboard berfungsi | ⬜ |
| 12 | Watermark dinamis tampil di layar ujian | ⬜ |

## 8.2 iOS (SEB + PWA)

<!-- REVISED: Kriteria penerimaan baru untuk iOS SEB -->
| # | Kriteria | Status |
|---|----------|--------|
| 1 | SEB membuka PWA via file `.seb` / QR code | ⬜ |
| 2 | Kiosk mode otomatis aktif saat SEB dibuka | ⬜ |
| 3 | Akses ditolak jika bukan via SEB | ⬜ |
| 4 | SEB memblokir screenshot otomatis | ⬜ |
| 5 | SEB memblokir copy-paste otomatis | ⬜ |
| 6 | Jailbreak detection SEB berfungsi | ⬜ |
| 7 | Login NIM + tanggal lahir berhasil (Firebase JS SDK) | ⬜ |
| 8 | WebAuthn Face ID / Touch ID berfungsi | ⬜ |
| 9 | Geofence via Browser Geolocation API berfungsi | ⬜ |
| 10 | Timer sinkron server (drift < 2 detik) | ⬜ |
| 11 | Autosave via IndexedDB setiap 30 detik | ⬜ |
| 12 | Offline mode: IndexedDB + Service Worker berfungsi | ⬜ |
| 13 | visibilitychange deteksi pindah app | ⬜ |
| 14 | Heartbeat 10 detik ke Firebase via JS SDK | ⬜ |
| 15 | Watermark CSS overlay tampil di layar ujian | ⬜ |
| 16 | Remote kill switch dari dashboard berfungsi | ⬜ |
| 17 | Violation engine: 3 level hukuman berfungsi | ⬜ |
| 18 | Mahasiswa tidak bisa quit SEB tanpa password | ⬜ |

## 8.3 Web Admin Panel

| # | Kriteria | Status |
|---|----------|--------|
| 1 | Semua 14 layar (SCR-W01 s.d. SCR-W14) berfungsi | ⬜ |
| 2 | RBAC sesuai matriks hak akses | ⬜ |
| 3 | Live monitoring real-time (< 200ms latency) | ⬜ |
| 4 | Remote kill/blur/warning berfungsi ke Android & iOS | ⬜ |
| 5 | Generate file `.seb` saat ujian dipublikasikan | ⬜ |
| 6 | Generate QR code untuk distribusi `.seb` | ⬜ |
| 7 | Dashboard menampilkan kolom Platform (Android/iOS SEB) | ⬜ |
| 8 | Detail pelanggaran menampilkan `detection_method` | ⬜ |
| 9 | Export nilai ke Excel/PDF | ⬜ |
| 10 | Laporan integritas ujian lengkap | ⬜ |

## 8.4 Cross-Platform

| # | Kriteria | Status |
|---|----------|--------|
| 1 | Android & iOS bisa mengikuti ujian yang sama secara bersamaan | ⬜ |
| 2 | Dashboard menampilkan mahasiswa dari kedua platform | ⬜ |
| 3 | Violation logs mencatat platform & detection_method dengan benar | ⬜ |
| 4 | Exam session mencatat platform, seb_version, kiosk_method | ⬜ |
| 5 | Remote commands berfungsi ke kedua platform | ⬜ |

---

# 9. DIAGRAM UML TAMBAHAN

## 9.1 Use Case Diagram — Aktor & Fitur Sistem

```mermaid
flowchart TB
    subgraph ACTORS["👥 AKTOR"]
        direction TB
        MHS["🎓 Mahasiswa"]
        DOSEN["👨‍🏫 Dosen"]
        PENGAWAS["👮 Pengawas"]
        ADMIN["🔑 Super Admin"]
    end

    subgraph UC_AUTH["🔐 Use Case: Autentikasi & Keamanan"]
        UC01["UC-01<br/>Login (NIM + TTL)"]
        UC02["UC-02<br/>Verifikasi Biometrik<br/>Android: Fingerprint<br/>iOS: Face ID (WebAuthn)"]
        UC03["UC-03<br/>Cek Integritas Perangkat<br/>Android: Root/ROM<br/>iOS: SEB + Jailbreak"]
        UC04["UC-04<br/>Validasi Geofence<br/>Android: geolocator<br/>iOS: Geolocation API"]
        UC05["UC-05<br/>Validasi Jaringan Kampus"]
    end

    subgraph UC_EXAM["📝 Use Case: Ujian"]
        UC06["UC-06<br/>Lihat Dashboard Ujian"]
        UC07["UC-07<br/>Mulai Ujian<br/>(Aktivasi Kiosk/SEB)"]
        UC08["UC-08<br/>Mengerjakan Soal Esai"]
        UC09["UC-09<br/>Navigasi Soal"]
        UC10["UC-10<br/>Gunakan Kalkulator"]
        UC11["UC-11<br/>Tandai Soal"]
        UC12["UC-12<br/>Submit Jawaban"]
        UC13["UC-13<br/>Lihat Riwayat Ujian"]
    end

    subgraph UC_OFFLINE["💾 Use Case: Offline & Sync"]
        UC14["UC-14<br/>Autosave Jawaban<br/>Android: SQLite<br/>iOS: IndexedDB"]
        UC15["UC-15<br/>Sinkronisasi Offline"]
        UC16["UC-16<br/>Heartbeat Monitoring"]
    end

    subgraph UC_ADMIN_PANEL["🖥️ Use Case: Admin Panel"]
        UC17["UC-17<br/>Kelola Mata Kuliah"]
        UC18["UC-18<br/>Kelola Bank Soal"]
        UC19["UC-19<br/>Buat & Jadwalkan Ujian"]
        UC20["UC-20<br/>Generate Konfigurasi SEB"]
        UC21["UC-21<br/>Distribusi QR Code .seb"]
        UC22["UC-22<br/>Kelola Data Mahasiswa"]
    end

    subgraph UC_MONITOR["🔴 Use Case: Monitoring & Penilaian"]
        UC23["UC-23<br/>Live Monitoring Dashboard"]
        UC24["UC-24<br/>Kirim Peringatan (Remote)"]
        UC25["UC-25<br/>Remote Blur 60 Detik"]
        UC26["UC-26<br/>Remote Kill Switch"]
        UC27["UC-27<br/>Lihat Log Pelanggaran"]
        UC28["UC-28<br/>Koreksi & Penilaian"]
        UC29["UC-29<br/>Rekap Nilai & Export"]
        UC30["UC-30<br/>Laporan Integritas"]
    end

    MHS --> UC01 & UC02 & UC03 & UC04 & UC05
    MHS --> UC06 & UC07 & UC08 & UC09 & UC10 & UC11 & UC12 & UC13
    MHS --> UC14 & UC15 & UC16

    DOSEN --> UC17 & UC18 & UC19 & UC20 & UC21
    DOSEN --> UC23 & UC24 & UC25 & UC26 & UC27
    DOSEN --> UC28 & UC29

    PENGAWAS --> UC23 & UC24 & UC25 & UC26 & UC27
    PENGAWAS --> UC21

    ADMIN --> UC22 & UC17 & UC19 & UC20
    ADMIN --> UC23 & UC26 & UC27 & UC29 & UC30

    style MHS fill:#4caf50,color:#fff
    style DOSEN fill:#2196f3,color:#fff
    style PENGAWAS fill:#ff9800,color:#fff
    style ADMIN fill:#f44336,color:#fff
```

### 🖼️ Diagram Versi Teks (Use Case Diagram)
```text
┌────────────────────────────────────────────────────────────────────────┐
│                        👤 AKTOR & FITUR UTAMA                          │
│                                                                        │
│  [🎓 Mahasiswa] ───► 🔐 Autentikasi & Keamanan (UC-01 ~ UC-05)         │
│                 ───► 📝 Ujian Utama (UC-06 ~ UC-13)                     │
│                 ───► 💾 Offline & Sync (UC-14 ~ UC-16)                  │
│                                                                        │
│  [👨‍🏫 Dosen]     ───► 🖥️ Admin Panel & Soal (UC-17 ~ UC-21)               │
│                 ───► 🔴 Live Monitoring (UC-23 ~ UC-27)                 │
│                 ───► 📝 Koreksi & Rekap (UC-28 ~ UC-29)                 │
│                                                                        │
│  [👮 Pengawas]  ───► 🔴 Live Monitoring (UC-23 ~ UC-27)                 │
│                 ───► 🔲 QR Code SEB (UC-21)                             │
│                                                                        │
│  [🔑 Super Admin]───► 🖥️ Kelola Data Mhs (UC-22)                        │
│                 ───► 🛠️ Konfigurasi Sistem                              │
└────────────────────────────────────────────────────────────────────────┘
```

### Matriks Use Case × Aktor

| Use Case | Mahasiswa | Dosen | Pengawas | Admin |
|----------|:---------:|:-----:|:--------:|:-----:|
| UC-01: Login (NIM + TTL) | ✅ | — | — | — |
| UC-02: Verifikasi Biometrik | ✅ | — | — | — |
| UC-03: Cek Integritas Perangkat | ✅ | — | — | — |
| UC-04: Validasi Geofence | ✅ | — | — | — |
| UC-05: Validasi Jaringan | ✅ | — | — | — |
| UC-06: Lihat Dashboard Ujian | ✅ | — | — | — |
| UC-07: Mulai Ujian | ✅ | — | — | — |
| UC-08: Mengerjakan Soal | ✅ | — | — | — |
| UC-09: Navigasi Soal | ✅ | — | — | — |
| UC-10: Gunakan Kalkulator | ✅ | — | — | — |
| UC-11: Tandai Soal | ✅ | — | — | — |
| UC-12: Submit Jawaban | ✅ | — | — | — |
| UC-13: Lihat Riwayat | ✅ | — | — | — |
| UC-14: Autosave | ✅ (auto) | — | — | — |
| UC-15: Sinkronisasi Offline | ✅ (auto) | — | — | — |
| UC-16: Heartbeat | ✅ (auto) | — | — | — |
| UC-17: Kelola Mata Kuliah | — | ✅ | — | ✅ |
| UC-18: Kelola Bank Soal | — | ✅ | — | ✅ |
| UC-19: Buat & Jadwalkan Ujian | — | ✅ | — | ✅ |
| UC-20: Generate SEB Config | — | ✅ | — | ✅ |
| UC-21: Distribusi QR Code | — | ✅ | ✅ | ✅ |
| UC-22: Kelola Data Mahasiswa | — | — | — | ✅ |
| UC-23: Live Monitoring | — | ✅ | ✅ | ✅ |
| UC-24: Kirim Peringatan | — | ✅ | ✅ | ✅ |
| UC-25: Remote Blur | — | ✅ | ✅ | ✅ |
| UC-26: Remote Kill | — | ✅ | ✅ | ✅ |
| UC-27: Log Pelanggaran | — | ✅ | ✅ | ✅ |
| UC-28: Koreksi & Penilaian | — | ✅ | — | ✅ |
| UC-29: Rekap Nilai & Export | — | ✅ | — | ✅ |
| UC-30: Laporan Integritas | — | ✅ | ✅ (view) | ✅ |

---

## 9.2 Activity Diagram — Proses Ujian Mahasiswa (End-to-End)

```mermaid
flowchart TD
    START(["🟢 START"]) --> OPEN_APP["Buka Aplikasi"]
    OPEN_APP --> DETECT_PLATFORM{"Deteksi Platform"}

    DETECT_PLATFORM -->|"Android"| AND_INIT["Inisialisasi Flutter APK<br/>Firebase Flutter SDK"]
    DETECT_PLATFORM -->|"iOS"| IOS_INIT["Scan QR / Klik .seb<br/>SEB terbuka otomatis"]

    AND_INIT --> INTEGRITY["Cek Integritas Perangkat"]
    IOS_INIT --> INTEGRITY

    INTEGRITY --> INT_RESULT{"Lolos?"}
    INT_RESULT -->|"❌ Gagal"| BLOCKED["🔴 Perangkat Diblokir<br/>Dead-end"]
    INT_RESULT -->|"✅ Lolos"| LOGIN["Input NIM + Tanggal Lahir"]

    LOGIN --> AUTH_CHECK{"Kredensial Valid?"}
    AUTH_CHECK -->|"❌"| LOGIN
    AUTH_CHECK -->|"✅"| BIOMETRIC["Verifikasi Biometrik"]

    BIOMETRIC --> BIO_CHECK{"Cocok?"}
    BIO_CHECK -->|"❌ 3x gagal"| LOGIN
    BIO_CHECK -->|"✅"| GEOFENCE["Validasi GPS + Jaringan"]

    GEOFENCE --> GEO_CHECK{"Dalam Radius<br/>& WiFi Kampus?"}
    GEO_CHECK -->|"❌"| GEO_RETRY["Tampilkan Peta<br/>Auto-retry 10s"]
    GEO_RETRY --> GEO_CHECK
    GEO_CHECK -->|"✅"| IOS_CHECK{"iOS?"}

    IOS_CHECK -->|"Ya"| SEB_VERIFY["Verifikasi SEB<br/>Kiosk ✅ Screenshot ✅ Clipboard ✅"]
    IOS_CHECK -->|"Tidak"| DASHBOARD["Dashboard Ujian"]
    SEB_VERIFY --> DASHBOARD

    DASHBOARD --> SELECT_EXAM{"Pilih Ujian"}
    SELECT_EXAM -->|"Belum Waktunya"| DASHBOARD
    SELECT_EXAM -->|"Sudah Waktunya"| PRE_CONFIRM["Konfirmasi Pra-Ujian<br/>Checkbox Persetujuan"]

    PRE_CONFIRM --> ACTIVATE_LOCK["Aktivasi Mode Terkunci<br/>Android: Kiosk + FLAG_SECURE<br/>iOS: SEB Kiosk (sudah aktif)"]

    ACTIVATE_LOCK --> SYNC_TIME["Sinkronisasi Waktu Server<br/>Cloud Function: startExamSession()"]

    SYNC_TIME --> EXAM_SCREEN["📝 LAYAR UJIAN AKTIF<br/>Timer + Soal + Jawaban"]

    EXAM_SCREEN --> PARALLEL{"Proses Paralel<br/>Selama Ujian"}

    PARALLEL --> ANSWER["Menjawab Soal"]
    PARALLEL --> AUTOSAVE["💾 Autosave 30s"]
    PARALLEL --> HEARTBEAT["💓 Heartbeat 10s"]
    PARALLEL --> VIOLATION_CHECK["🛡️ Deteksi Pelanggaran"]

    ANSWER --> EXAM_SCREEN
    AUTOSAVE --> EXAM_SCREEN
    HEARTBEAT --> EXAM_SCREEN

    VIOLATION_CHECK --> VIO_LEVEL{"Level Pelanggaran"}
    VIO_LEVEL -->|"Level 1"| WARNING["⚠️ Pop-up Peringatan<br/>OVR-P1"]
    VIO_LEVEL -->|"Level 2"| BLUR["🟠 Blur 60 Detik<br/>OVR-P2"]
    VIO_LEVEL -->|"Level 3"| KILL["🔴 Dikeluarkan<br/>OVR-P3"]
    VIO_LEVEL -->|"Remote Kill"| KILL
    WARNING --> EXAM_SCREEN
    BLUR -->|"60s habis"| EXAM_SCREEN

    KILL --> FORCE_SUBMIT["Auto-Submit Paksa<br/>status: force_killed"]

    EXAM_SCREEN -->|"Waktu Habis"| AUTO_SUBMIT["Auto-Submit<br/>status: auto_timeout"]
    EXAM_SCREEN -->|"Klik Submit"| CONFIRM_SUBMIT{"Konfirmasi Submit?"}
    CONFIRM_SUBMIT -->|"Batal"| EXAM_SCREEN
    CONFIRM_SUBMIT -->|"✅ Ya"| MANUAL_SUBMIT["Submit Manual<br/>status: manual"]

    FORCE_SUBMIT --> POST_EXAM
    AUTO_SUBMIT --> POST_EXAM
    MANUAL_SUBMIT --> POST_EXAM

    POST_EXAM["Layar Post-Exam<br/>Timestamp + Ringkasan"] --> UNLOCK["Nonaktifkan Lock<br/>Android: Disable Kiosk<br/>iOS: SEB Quit"]

    UNLOCK --> HISTORY["Riwayat Ujian"]
    HISTORY --> FINISH(["🏁 SELESAI"])
    BLOCKED --> FINISH_BLOCKED(["🔴 SELESAI - DIBLOKIR"])

    style BLOCKED fill:#f44336,color:#fff
    style KILL fill:#f44336,color:#fff
    style BLUR fill:#ff9800,color:#fff
    style WARNING fill:#ffeb3b,color:#000
    style EXAM_SCREEN fill:#1a73e8,color:#fff
    style POST_EXAM fill:#4caf50,color:#fff
    style SEB_VERIFY fill:#6200ea,color:#fff
```

### 🖼️ Diagram Versi Teks (Activity: Ujian Mahasiswa End-to-End)
```text
[🟢 START] ──► Buka Aplikasi ──► Deteksi Platform?
                                  ├──► (Android) ──► Inisialisasi Flutter APK
                                  └──► (iOS)     ──► Scan QR / Link .seb
                                                      │
                                                      ▼
[ Diblokir 🔴 ] ◄──── (❌ Gagal) ─── Cek Integritas Perangkat
                                        │ (✅ Lolos)
                                        ▼
                               Login NIM + Tanggal Lahir (Auth Check)
                                        │
                                        ▼
                             Verifikasi Biometrik (Face ID/Fingerprint)
                                        │
                                        ▼
                              Cek Geofence & WiFi Kampus
                                        │ (✅ Lolos)
                                        ▼
                                  Platform iOS?
                                  ├──► (Ya) ──► Verifikasi SEB Config
                                  └──► (Tidak)  │
                                        │◄──────┘
                                        ▼
                               Dashboard Ujian
                                        │
                                 Pilih Ujian (Mulai)
                                        │
                             Aktivasi Lock (Kiosk Mode)
                                        │
                               Mulai Sesi Ujian (EXAM SCREEN)
                                        │
                     ┌──────────────────┼─────────────────┐
                     ▼                  ▼                 ▼
               Autosave 30s       Heartbeat 10s       Deteksi Pelanggaran
                     │                  │                 │
                     ▼                  ▼                 ▼
               [Save local DB]    [Send to RTDB]     Level Pelanggaran?
                     │                  │             ├──► (Level 1) ──► Warning Popup
                     │                  │             ├──► (Level 2) ──► Blur Layar 60s
                     │                  │             └──► (Level 3/Kill)
                     │                  │                       │
                     │◄─────────────────┴───────────────────────┤
                     ▼                                          ▼
                Submit Ujian                             Auto-Submit Paksa
                     │                                          │
                     ▼                                          ▼
     [ Nonaktifkan Kiosk / Quit SEB ] ◄─────────────────────────┘
                     │
                     ▼
           [ 🏁 SELESAI / Riwayat ]
```

---

## 9.3 Activity Diagram — Proses Buat Ujian oleh Dosen

```mermaid
flowchart TD
    START(["🟢 START"]) --> LOGIN["Login Web Admin<br/>SCR-W01"]
    LOGIN --> DASHBOARD["Dashboard Utama<br/>SCR-W02"]

    DASHBOARD --> CHOOSE{"Pilih Aksi"}

    CHOOSE -->|"Buat Soal"| BANK_SOAL["Bank Soal (SCR-W05)<br/>Editor Rich-text<br/>Upload Gambar"]
    BANK_SOAL --> SAVE_SOAL["Simpan Soal<br/>→ question_banks/{id}"]
    SAVE_SOAL --> CHOOSE

    CHOOSE -->|"Buat Ujian"| CREATE_EXAM["Buat Ujian (SCR-W06)<br/>Pilih MK, Judul, Tanggal"]
    CREATE_EXAM --> SET_DURATION["Set Durasi & Geofence"]
    SET_DURATION --> PICK_SOAL["Pilih Soal dari Bank<br/>Drag & Reorder"]
    PICK_SOAL --> SET_VIOLATIONS["Set Batas Pelanggaran<br/>Default: 3"]
    SET_VIOLATIONS --> SAVE_DRAFT{"Aksi?"}

    SAVE_DRAFT -->|"Simpan Draft"| DRAFT["Status: draft<br/>→ exams/{id}"]
    DRAFT --> CHOOSE

    SAVE_DRAFT -->|"Publikasikan"| PUBLISH["Publikasikan Ujian"]

    PUBLISH --> SNAPSHOT["Snapshot Soal<br/>→ exams/{id}/questions/"]
    SNAPSHOT --> GEN_SEB["🔲 Generate File .seb<br/>Cloud Function"]
    GEN_SEB --> GEN_QR["Generate QR Code<br/>Link distribusi"]
    GEN_QR --> UPLOAD_SEB["Upload .seb + QR<br/>→ Firebase Storage"]
    UPLOAD_SEB --> SAVE_CONFIG["Simpan Metadata<br/>→ seb_configs/{id}"]
    SAVE_CONFIG --> PUBLISHED["✅ Ujian Dipublikasikan<br/>Status: scheduled"]

    PUBLISHED --> MONITOR_PREP{"Hari Ujian?"}
    MONITOR_PREP -->|"Belum"| CHOOSE
    MONITOR_PREP -->|"Sudah"| LIVE_MONITOR["🔴 Live Monitoring<br/>SCR-W08"]

    LIVE_MONITOR --> EXAM_DONE{"Ujian Selesai?"}
    EXAM_DONE -->|"Belum"| LIVE_MONITOR
    EXAM_DONE -->|"Selesai"| GRADING["Koreksi & Penilaian<br/>SCR-W10"]

    GRADING --> FINALIZE["Finalisasi Nilai"]
    FINALIZE --> EXPORT["Rekap & Export<br/>SCR-W11"]
    EXPORT --> FINISH(["🏁 SELESAI"])

    style PUBLISH fill:#4caf50,color:#fff
    style GEN_SEB fill:#6200ea,color:#fff
    style GEN_QR fill:#6200ea,color:#fff
    style LIVE_MONITOR fill:#f44336,color:#fff
    style PUBLISHED fill:#34a853,color:#fff
```

### 🖼️ Diagram Versi Teks (Activity: Pembuatan Ujian oleh Dosen)
```text
[🟢 START] ──► Login Web Admin (SCR-W01) ──► Dashboard (SCR-W02)
                                                 │
                                           Pilih Tindakan?
                                           ├──► (Buat Soal) ──► Bank Soal (SCR-W05)
                                           │                        │
                                           │                        ▼
                                           │                   Simpan ke DB
                                           │                        │
                                           │◄───────────────────────┘
                                           │
                                           └──► (Buat Ujian) ──► Set MK, Durasi, Geofence
                                                                    │
                                                               Pilih Soal (Drag)
                                                                    │
                                                              Set Pelanggaran
                                                                    │
                                                               Publikasikan?
                                                               ├──► (Draft) ──► Simpan draft
                                                               └──► (Ya)
                                                                     │
                                                                     ▼
                                                              Snapshot Soal
                                                                     │
                                                              Generate .seb + QR
                                                                     │
                                                              Save to Storage
                                                                     │
                                                              Save seb_configs
                                                                     │
                                                                Status: Live
                                                                     │
                                                               Live Monitoring
                                                                     │
                                                             Koreksi & Rekap
                                                                     │
                                                              [ 🏁 SELESAI ]
```

---

## 9.4 Activity Diagram — Proses Deteksi & Eskalasi Pelanggaran

```mermaid
flowchart TD
    START(["🛡️ Violation Detector Active"]) --> LISTEN["Listening for Events"]

    LISTEN --> EVENT_TYPE{"Jenis Event?"}

    EVENT_TYPE -->|"Screenshot<br/>Attempt"| SS_DETECT{"Platform?"}
    SS_DETECT -->|"Android"| SS_AND["FLAG_SECURE intercept<br/>Screenshot = BLACK"]
    SS_DETECT -->|"iOS SEB"| SS_IOS["SEB built-in block<br/>Screenshot = BLOCKED"]
    SS_AND --> LOG_VIO
    SS_IOS --> LOG_VIO

    EVENT_TYPE -->|"App Switch /<br/>Tab Change"| TAB_DETECT{"Platform?"}
    TAB_DETECT -->|"Android"| TAB_AND["onPause() detected<br/>Start 5s timer"]
    TAB_DETECT -->|"iOS SEB"| TAB_IOS["visibilitychange: hidden<br/>Start 5s timer"]
    TAB_AND --> TIMER_CHECK{"Kembali < 5s?"}
    TAB_IOS --> TIMER_CHECK
    TIMER_CHECK -->|"Ya (< 5s)"| BRIEF["APP_SWITCH_BRIEF<br/>severity: low"]
    TIMER_CHECK -->|"Tidak (> 5s)"| EXTENDED["APP_SWITCH_EXTENDED<br/>severity: high"]
    BRIEF --> LOG_VIO
    EXTENDED --> LOG_VIO

    EVENT_TYPE -->|"Copy-Paste<br/>Attempt"| CP_DETECT{"Platform?"}
    CP_DETECT -->|"Android"| CP_AND["Clipboard blocked<br/>via Dart native"]
    CP_DETECT -->|"iOS SEB"| CP_IOS["SEB block clipboard +<br/>JS paste event preventDefault"]
    CP_AND --> LOG_VIO
    CP_IOS --> LOG_VIO

    EVENT_TYPE -->|"Heartbeat<br/>Timeout"| HB_TIMEOUT["No heartbeat > 60s<br/>detection_method: heartbeat_timeout"]
    HB_TIMEOUT --> LOG_VIO

    EVENT_TYPE -->|"Root/Jailbreak<br/>Runtime"| ROOT_DETECT{"Platform?"}
    ROOT_DETECT -->|"Android"| ROOT_AND["Play Integrity API<br/>detection_method: root_detection"]
    ROOT_DETECT -->|"iOS SEB"| ROOT_IOS["SEB built-in detect<br/>detection_method: seb_built_in"]
    ROOT_AND --> LOG_VIO
    ROOT_IOS --> LOG_VIO

    LOG_VIO["📝 Log Pelanggaran"] --> SAVE_LOCAL["Save ke Local DB<br/>Android: SQLite<br/>iOS: IndexedDB"]
    SAVE_LOCAL --> SEND_FIREBASE["Send ke Firebase<br/>violation_logs + RTDB"]
    SEND_FIREBASE --> INCREMENT["violation_count++"]

    INCREMENT --> LEVEL_CHECK{"violation_count vs<br/>max_violations"}

    LEVEL_CHECK -->|"Count = 1"| PENALTY_1["⚠️ HUKUMAN 1<br/>OVR-P1: Warning Popup<br/>Dashboard: 🟡 KUNING"]
    LEVEL_CHECK -->|"Count = 2"| PENALTY_2["🟠 HUKUMAN 2<br/>OVR-P2: Blur 60 Detik<br/>Dashboard: 🟠 ORANYE"]
    LEVEL_CHECK -->|"Count >= 3"| PENALTY_3["🔴 HUKUMAN 3<br/>OVR-P3: Kill Session<br/>Dashboard: 🔴 MERAH"]

    PENALTY_1 --> LISTEN
    PENALTY_2 --> WAIT_BLUR["Timer 60 detik<br/>(ujian tetap jalan!)"]
    WAIT_BLUR --> LISTEN
    PENALTY_3 --> AUTO_SUBMIT["Auto-Submit Jawaban<br/>submit_type: force_killed"]
    AUTO_SUBMIT --> SESSION_END(["🔴 SESI BERAKHIR"])

    style PENALTY_1 fill:#ffeb3b,color:#000
    style PENALTY_2 fill:#ff9800,color:#fff
    style PENALTY_3 fill:#f44336,color:#fff
    style SESSION_END fill:#f44336,color:#fff
    style LOG_VIO fill:#1a73e8,color:#fff
```

### 🖼️ Diagram Versi Teks (Activity: Deteksi & Eskalasi Pelanggaran)
```text
[🛡️ DETECTOR ACTIVE] ──► Monitoring Events
                                │
                          Event Terjadi?
  ┌───────────────────┬─────────┴───────────┬──────────────────┐
  ▼                   ▼                     ▼                  ▼
(Screenshot)    (App Switch)          (Copy-Paste)       (HB Timeout)
  │                   │                     │                  │
Block Capture     Switch > 5s?        Block Clipboard    Log violation
  │               ├──► (Tidak)──► [X]       │                  │
  │               └──► (Ya)                 │                  │
  ▼                    ▼                    ▼                  ▼
  └────────┬───────────┴────────┬───────────┴──────────────────┘
           │
           ▼
     Log Pelanggaran (SQLite/IndexedDB)
           │
     Kirim ke Firebase & RTDB (violation_logs)
           │
     violation_count++
           │
     Bandingkan count vs max_violations?
     ├──► (Count = 1) ──► ⚠️ Hukuman 1: Warning Popup (OVR-P1)
     ├──► (Count = 2) ──► 🟠 Hukuman 2: Blur Screen 60 Detik (OVR-P2)
     └──► (Count >= 3)──► 🔴 Hukuman 3: Auto-Submit & Kill (OVR-P3)
```

---

## 9.5 Class Diagram — Model Data Utama

```mermaid
classDiagram
    class User {
        +String uid
        +String role
        +String nim
        +String full_name
        +String email
        +Date date_of_birth
        +String prodi
        +int semester
        +bool is_active
        +bool biometric_registered
        +String registered_device_id
        +bool flagged
        +int total_violations_alltime
        +Date created_at
        +Date updated_at
        +login(nim, dob)
        +verifyBiometric()
        +checkGeofence()
    }

    class DeviceRegistry {
        +String device_id
        +String student_uid
        +String platform
        +String device_model
        +String os_version
        +String app_version
        +String firebase_token
        +String biometric_capability
        +bool is_blocked
        +register()
        +block(reason)
    }

    class Course {
        +String course_id
        +String course_code
        +String course_name
        +int sks
        +int semester
        +String prodi
        +String lecturer_uid
        +String[] enrolled_students
        +addStudent(uid)
        +removeStudent(uid)
    }

    class QuestionBank {
        +String question_bank_id
        +String course_id
        +String created_by
        +String question_text
        +String question_type
        +String[] question_images
        +int max_score
        +String rubric_guide
        +String difficulty
        +create()
        +update()
        +deactivate()
    }

    class Exam {
        +String exam_id
        +String exam_title
        +String course_id
        +Date exam_date
        +int duration_minutes
        +String status
        +int max_violations
        +float geofence_center_lat
        +float geofence_center_lng
        +float geofence_radius_meters
        +String[] eligible_students
        +bool shuffle_questions
        +publish()
        +generateSebConfig()
        +cancel()
    }

    class ExamSession {
        +String session_id
        +String exam_id
        +String student_uid
        +String platform
        +String seb_version
        +String kiosk_method
        +String status
        +String connection_status
        +int violation_count
        +int current_penalty_level
        +bool is_blur_active
        +start()
        +submitAnswers()
        +forceKill(reason)
        +updateHeartbeat()
    }

    class Submission {
        +String submission_id
        +String exam_id
        +String student_uid
        +String submit_type
        +int total_violations
        +float total_score
        +String grading_status
        +String integrity_flag
        +submit()
        +grade(score, feedback)
        +finalize()
    }

    class ViolationLog {
        +String violation_id
        +String exam_id
        +String session_id
        +String student_uid
        +String violation_type
        +String violation_category
        +String platform
        +String detection_method
        +String severity
        +int penalty_triggered
        +Map device_state
        +Date timestamp
        +create()
    }

    class SebConfig {
        +String config_id
        +String exam_id
        +String seb_file_url
        +String qr_code_url
        +String start_url
        +String[] allowed_urls
        +String config_hash
        +generate(exam)
        +getQrCode()
        +download()
    }

    User "1" --> "0..1" DeviceRegistry : memiliki
    User "1" --> "*" ExamSession : mengikuti
    User "1" --> "*" Submission : mengumpulkan
    User "1" --> "*" ViolationLog : melakukan
    Course "1" --> "*" QuestionBank : memiliki
    Course "1" --> "*" Exam : memiliki
    Exam "1" --> "*" ExamSession : memiliki
    Exam "1" --> "*" Submission : menerima
    Exam "1" --> "0..1" SebConfig : memiliki
    ExamSession "1" --> "1" Submission : menghasilkan
    ExamSession "1" --> "*" ViolationLog : mencatat
```

### 🖼️ Diagram Versi Teks (Class Diagram - Model Data)
```text
  ┌─────────────────────────────────┐
  │              User               │
  ├─────────────────────────────────┤
  │ +uid, +role, +nim, +full_name   │
  │ +email, +dob, +prodi, +semester │
  │ +is_active, +biometric_reg      │
  ├─────────────────────────────────┤
  │ +login(), +verifyBiometric()    │
  └────────────────┬────────────────┘
                   │
         ┌─────────┴─────────┐
         ▼                   ▼
  ┌──────────────┐   ┌──────────────┐
  │DeviceRegistry│   │ ExamSession  │
  ├──────────────┤   ├──────────────┤
  │+device_id    │   │+session_id   │
  │+student_uid  │   │+exam_id      │
  │+platform     │   │+student_uid  │
  │+is_blocked   │   │+status       │
  ├──────────────┤   ├──────────────┤
  │+register()   │   │+start()      │
  │+block()      │   │+submit()     │
  └──────────────┘   └───────┬──────┘
                             │
            ┌────────────────┼────────────────┐
            ▼                ▼                ▼
     ┌──────────────┐ ┌──────────────┐ ┌──────────────┐
     │  Submission  │ │ ViolationLog │ │  SebConfig   │
     ├──────────────┤ ├──────────────┤ ├──────────────┤
     │+submission_id│ │+violation_id │ │+config_id    │
     │+exam_id      │ │+exam_id      │ │+exam_id      │
     │+student_uid  │ │+student_uid  │ │+seb_file_url │
     │+submit_type  │ │+violation_typ│ │+qr_code_url  │
     ├──────────────┤ ├──────────────┤ ├──────────────┤
     │+submit()     │ │+create()     │ │+generate()   │
     │+grade()      │ │              │ │+download()   │
     └──────────────┘ └──────────────┘ └──────────────┘
```

---

## 9.6 Package Diagram — Struktur Modul Sistem

```mermaid
flowchart TB
    subgraph PKG_CLIENT["📦 Client Applications"]
        direction TB
        subgraph PKG_ANDROID["📱 Android Package"]
            MOD_AND_UI["ui/<br/>Screens & Widgets"]
            MOD_AND_PROVIDER["providers/<br/>State Management"]
            MOD_AND_SERVICE["services/<br/>Auth, Exam, Sync"]
            MOD_AND_SECURITY["security/<br/>Kiosk, FLAG_SECURE,<br/>Root Detection"]
            MOD_AND_DATA["data/<br/>SQLite, Hive, Models"]
            MOD_AND_PLUGIN["plugins/<br/>local_auth, geolocator,<br/>connectivity_plus"]
        end

        subgraph PKG_IOS_PWA["🍎 iOS PWA Package"]
            MOD_IOS_UI["views/<br/>HTML/CSS Pages"]
            MOD_IOS_JS["js/services/<br/>Auth, Exam, Sync"]
            MOD_IOS_SECURITY["js/security/<br/>SEB Detection,<br/>Visibility Monitor"]
            MOD_IOS_STORAGE["js/storage/<br/>IndexedDB, WebCrypto"]
            MOD_IOS_SW["sw.js<br/>Service Worker"]
            MOD_IOS_MANIFEST["manifest.json<br/>PWA Config"]
        end
    end

    subgraph PKG_ADMIN["🖥️ Web Admin Package"]
        MOD_ADM_PAGES["pages/<br/>14 Screens (SCR-W01~W14)"]
        MOD_ADM_COMP["components/<br/>Tables, Charts, Modals"]
        MOD_ADM_HOOKS["hooks/<br/>useExam, useMonitor,<br/>useViolation"]
        MOD_ADM_API["api/<br/>Firebase Web SDK"]
    end

    subgraph PKG_BACKEND["⚙️ Backend Package"]
        MOD_CF["functions/<br/>Cloud Functions"]
        MOD_CF_AUTH["functions/auth/<br/>validateDevice,<br/>customToken"]
        MOD_CF_EXAM["functions/exam/<br/>startExamSession,<br/>submitExam"]
        MOD_CF_SEB["functions/seb/<br/>generateSebConfig,<br/>generateQrCode"]
        MOD_CF_VIO["functions/violation/<br/>escalateViolation,<br/>killSession"]
        MOD_CF_MONITOR["functions/monitor/<br/>heartbeatCheck,<br/>offlineDetection"]
    end

    subgraph PKG_FIREBASE["☁️ Firebase Services"]
        FB_AUTH_PKG["Authentication"]
        FB_FS_PKG["Firestore"]
        FB_RTDB_PKG["Realtime DB"]
        FB_STOR_PKG["Storage"]
        FB_HOST_PKG["Hosting"]
        FB_FCM_PKG["Cloud Messaging"]
    end

    PKG_ANDROID --> PKG_FIREBASE
    PKG_IOS_PWA --> PKG_FIREBASE
    PKG_ADMIN --> PKG_FIREBASE
    PKG_BACKEND --> PKG_FIREBASE

    style PKG_ANDROID fill:#e8f5e9,color:#000
    style PKG_IOS_PWA fill:#ede7f6,color:#000
    style PKG_ADMIN fill:#e3f2fd,color:#000
    style PKG_BACKEND fill:#fff3e0,color:#000
    style PKG_FIREBASE fill:#fbe9e7,color:#000
```

### 🖼️ Diagram Versi Teks (Package Diagram - Modul Sistem)
```text
┌──────────────────────────────────────────────────────────────┐
│                    📦 Client Applications                    │
│                                                              │
│  ┌───────────────────────────┐   ┌────────────────────────┐  │
│  │    📱 Android Package     │   │    🍎 iOS PWA Package  │  │
│  │ ui/, providers/, services/│   │ views/, js/services/   │  │
│  │ security/, data/, plugins │   │ js/security/, js/stor/ │  │
│  └─────────────┬─────────────┘   └───────────┬────────────┘  │
└────────────────┼─────────────────────────────┼───────────────┘
                 │                             │
                 ▼                             ▼
┌──────────────────────────────────────────────────────────────┐
│                    ☁️ Firebase Services                       │
│  Authentication, Firestore, Realtime DB, Storage, Hosting    │
└──────────────────────────────────────▲───────────────────────┘
                                       │
┌──────────────────────────────────────┴───────────────────────┐
│                    ⚙️ Backend Package (CF)                     │
│  auth/, exam/, seb/, violation/, monitor/                    │
└──────────────────────────────────────────────────────────────┘
┌──────────────────────────────────────────────────────────────┐
│                    🖥️ Web Admin Package                      │
│  pages/ (W01-W14), components/, hooks/, api/                 │
└──────────────────────────────────────────────────────────────┘
```

---

## 9.7 Swimlane Diagram — Alur Ujian (Multi-Aktor)

```mermaid
sequenceDiagram
    autonumber

    actor D as 👨‍🏫 Dosen
    participant ADMIN as 🖥️ Web Admin
    participant CF as ⚙️ Cloud Functions
    participant FB as ☁️ Firebase
    actor P as 👮 Pengawas
    actor M_AND as 📱 Mhs Android
    actor M_IOS as 🍎 Mhs iOS

    Note over D,M_IOS: ═══ FASE PERSIAPAN (H-7) ═══

    D->>ADMIN: Buat soal di Bank Soal
    ADMIN->>FB: Simpan ke question_banks/
    D->>ADMIN: Buat ujian (pilih soal, set jadwal)
    D->>ADMIN: Klik "Publikasikan"
    ADMIN->>CF: publishExam(examId)
    CF->>CF: Snapshot soal ke exam/questions/
    CF->>CF: Generate file .seb + QR Code
    CF->>FB: Upload .seb + QR → Storage
    CF->>FB: Simpan seb_configs/{id}
    CF-->>ADMIN: ✅ Ujian dipublikasikan

    Note over D,M_IOS: ═══ HARI UJIAN (H-0) ═══

    P->>ADMIN: Login → SCR-W08 Live Monitoring
    P->>P: Tampilkan QR Code .seb di proyektor

    par Mahasiswa Android
        M_AND->>M_AND: Buka Flutter APK
        M_AND->>M_AND: Root check → Login → Fingerprint → GPS
        M_AND->>CF: startExamSession(platform: android_apk)
        CF->>FB: Buat exam_session (kiosk_method: flutter_kiosk)
        CF-->>M_AND: session_id + server_time
        M_AND->>M_AND: Kiosk Mode ON → Mulai ujian
    and Mahasiswa iOS
        M_IOS->>M_IOS: Scan QR → SEB terbuka
        M_IOS->>M_IOS: SEB integrity → Login → Face ID → GPS
        M_IOS->>CF: startExamSession(platform: ios_seb)
        CF->>FB: Buat exam_session (kiosk_method: seb_kiosk)
        CF-->>M_IOS: session_id + server_time
        M_IOS->>M_IOS: SEB Kiosk sudah aktif → Mulai ujian
    end

    Note over D,M_IOS: ═══ SELAMA UJIAN ═══

    loop Setiap 10 detik
        M_AND->>FB: Heartbeat (RTDB)
        M_IOS->>FB: Heartbeat (RTDB via JS)
    end

    loop Setiap 30 detik
        M_AND->>FB: Autosave jawaban (SQLite → Firestore)
        M_IOS->>FB: Autosave jawaban (IndexedDB → Firestore)
    end

    FB-->>ADMIN: Live update → Tabel mahasiswa
    P->>ADMIN: Monitor status mahasiswa

    Note over P,M_IOS: ═══ PELANGGARAN TERDETEKSI ═══

    M_AND->>FB: violation_log (SCREENSHOT_ATTEMPT, detection: flag_secure)
    FB-->>ADMIN: 🟡 Baris kuning berkedip

    M_IOS->>FB: violation_log (VISIBILITY_CHANGE, detection: visibility_api)
    FB-->>ADMIN: 🟡 Baris kuning berkedip

    P->>ADMIN: Klik 🔴 "Keluarkan" (mahasiswa iOS)
    ADMIN->>FB: proctor_commands: KILL
    FB-->>M_IOS: 🔴 OVR-P3 → Layar merah → Auto-submit

    Note over D,M_IOS: ═══ SETELAH UJIAN ═══

    M_AND->>FB: Submit jawaban (manual)
    M_AND->>M_AND: Disable Kiosk Mode

    D->>ADMIN: SCR-W10 → Koreksi jawaban
    D->>ADMIN: Input nilai per soal
    D->>ADMIN: SCR-W11 → Rekap & Export PDF
```

### 🖼️ Diagram Versi Teks (Swimlane: Alur Ujian Multi-Aktor)
```text
Dosen         Web Admin     Cloud Function    Firebase DB     Pengawas      Mhs Android     Mhs iOS
  │               │               │               │              │               │             │
  │═══ FASE PERSIAPAN (H-7) ═══════════════════════════════════════════════════════════════════│
  ├─(1) Buat m.k.►│               │               │              │               │             │
  │               ├─(2) Save soal─┼──────────────►│              │               │             │
  ├─(3) Publish──►│               │               │              │               │             │
  │               ├─(4) publish()►│               │              │               │             │
  │               │               ├─(5) Gen .seb  │              │               │             │
  │               │               ├─(6) Upload───►│              │               │             │
  │               │◄─(7) Response─┤               │              │               │             │
  │═══ HARI UJIAN (H-0) ═══════════════════════════════════════════════════════════════════════│
  │               │               │               │              ├─(8) Login     │             │
  │               │               │               │              ├─(9) QR Code───┼────────────►│
  │               │               │               │              │               ├─(10) Scan   │
  │               │               │               │              │               ├─(11) Open   │
  │               │               │               │              │               ├─(12) Kiosk  │
  │               │               │               │              │               ├─(13) Start  │
  │               │               │               │              │               │             ├─(14) Open APK
  │               │               │               │              │               │             ├─(15) Start
  │═══ SELAMA UJIAN ═══════════════════════════════════════════════════════════════════════════│
  │               │               │               │              │               ├─(16) Autosave (30s)
  │               │               │               │              │               │             ├─(17) Autosave (30s)
  │               │               │               │              │               ├─(18) Heartbeat (10s)
  │               │               │               │              │               │             ├─(19) Heartbeat (10s)
  │               │◄─(20) Sync status ────────────┼──────────────┤               │             │
  │═══ DETEKSI PELANGGARAN ════════════════════════════════════════════════════════════════════│
  │               │               │               │              │               ├─(21) App switch
  │               │               │               │              │               ├─(22) Send violation
  │               │◄─(23) Baris kuning ───────────┼──────────────┤               │             │
  │               │               │               │              ├─(24) Klik Kill│             │
  │               ├─(25) command: KILL ──────────►│              │               │             │
  │               │               │               │◄─(26) Command─┼──────────────┼────────────►│
  │               │               │               │               │              │             ├─(27) Red screen
  │               │               │               │               │              │             ├─(28) Auto-submit
  │═══ SETELAH UJIAN ══════════════════════════════════════════════════════════════════════════│
  │               │               │               │              │               ├─(29) Submit (manual)
  │               │               │               │              │               │             ├─(30) Submit (manual)
  ├─(31) Grade───►│               │               │              │               │             │
  └─(32) Rekap───►│               │               │              │               │             │
```

---

## 9.8 Deployment Diagram — Infrastruktur Produksi

```mermaid
graph TB
    subgraph RUANG_UJIAN["🏫 Ruang Ujian FEB UNSAP"]
        direction LR
        subgraph DEVICES["📱 Perangkat Mahasiswa"]
            DEV_AND1["Android 1<br/>Samsung A54<br/>Flutter APK v1.1"]
            DEV_AND2["Android 2<br/>Xiaomi Redmi<br/>Flutter APK v1.1"]
            DEV_IOS1["iPhone 13<br/>SEB v3.3<br/>PWA v1.1"]
            DEV_IOS2["iPad Air<br/>SEB v3.3<br/>PWA v1.1"]
        end

        PROJECTOR["📽️ Proyektor<br/>QR Code .seb"]
        PC_PROCTOR["🖥️ PC Pengawas<br/>Chrome Browser<br/>Web Admin Panel"]
        WIFI_AP["📡 WiFi AP<br/>SSID: FEB-UNSAP<br/>192.168.1.0/24"]
    end

    subgraph GCP["☁️ Google Cloud Platform"]
        direction TB
        subgraph FIREBASE_INFRA["🔥 Firebase Project"]
            F_AUTH["🔐 Authentication<br/>Custom Token Provider"]
            F_FIRESTORE["📦 Firestore<br/>Multi-region<br/>11 Collections"]
            F_RTDB["⚡ Realtime DB<br/>us-central1<br/>3 Root Paths"]
            F_FUNCTIONS["⚙️ Cloud Functions<br/>Node.js 18<br/>8 Functions"]
            F_STORAGE["📁 Storage<br/>Gambar Soal<br/>.seb Files + QR"]
            F_HOSTING["🌐 Hosting<br/>CDN Global<br/>PWA + Web Admin"]
        end
    end

    DEV_AND1 & DEV_AND2 -->|"Flutter SDK"| WIFI_AP
    DEV_IOS1 & DEV_IOS2 -->|"Firebase JS SDK"| WIFI_AP
    PC_PROCTOR -->|"Firebase Web SDK"| WIFI_AP
    WIFI_AP -->|"Internet"| GCP

    style RUANG_UJIAN fill:#e3f2fd,color:#000
    style GCP fill:#fff3e0,color:#000
    style FIREBASE_INFRA fill:#fbe9e7,color:#000
    style DEV_AND1 fill:#34a853,color:#fff
    style DEV_AND2 fill:#34a853,color:#fff
    style DEV_IOS1 fill:#6200ea,color:#fff
    style DEV_IOS2 fill:#6200ea,color:#fff
    style PC_PROCTOR fill:#1a73e8,color:#fff
```

### 🖼️ Diagram Versi Teks (Deployment Diagram - Infrastruktur)
```text
┌────────────────────────────────────────────────────────────────────────┐
│                        🏫 Ruang Ujian FEB UNSAP                        │
│                                                                        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                       STUDENTS DEVICES                           │  │
│  │  [📱 Android 1]    [📱 Android 2]    [🍎 iPhone 1]    [🍎 iPad 1]│  │
│  └────────┬─────────────────┬─────────────────┬───────────────┬─────┘  │
│           │                 │                 │               │        │
│           ▼                 ▼                 ▼               ▼        │
│  ┌──────────────────────────────────────────────────────────────────┐  │
│  │                       📡 WiFi AP SSID: FEB-UNSAP                 │  │
│  └──────────────────────────────────┬───────────────────────────────┘  │
│                                     │                                  │
│                                     ▼                                  │
│                          [ 🖥️ PC Pengawas Web ]                        │
└─────────────────────────────────────┬──────────────────────────────────┘
                                      │ (Internet)
                                      ▼
┌────────────────────────────────────────────────────────────────────────┐
│                        ☁️ Google Cloud Platform                         │
│                                                                        │
│   ┌────────────────────────────────────────────────────────────────┐   │
│   │                        🔥 Firebase Project                      │   │
│   │  ┌────────────────────────┐        ┌────────────────────────┐  │   │
│   │  │ 🔐 Firebase Auth       │        │ 📦 Cloud Firestore     │  │   │
│   │  └────────────────────────┘        └────────────────────────┘  │   │
│   │  ┌────────────────────────┐        ┌────────────────────────┐  │   │
│   │  │ ⚡ Realtime DB         │        │ ⚙️ Cloud Functions      │  │   │
│   │  └────────────────────────┘        └────────────────────────┘  │   │
│   │  ┌────────────────────────┐        ┌────────────────────────┐  │   │
│   │  │ 📁 Storage             │        │ 🌐 Hosting             │  │   │
│   │  └────────────────────────┘        └────────────────────────┘  │   │
│   └────────────────────────────────────────────────────────────────┘   │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 9.9 Activity Diagram — Alur Pengawas (Monitoring & Aksi)

```mermaid
flowchart TD
    START(["🟢 Pengawas Login"]) --> LOGIN["SCR-W01: Login<br/>Email + Password"]
    LOGIN --> DASH["SCR-W02: Dashboard<br/>KPI & Overview"]

    DASH --> PREP{"Persiapan Ujian"}
    PREP -->|"Cek Jadwal"| JADWAL["SCR-W07: Jadwal Ujian"]
    PREP -->|"Distribusi SEB"| DIST_SEB["Tampilkan QR Code<br/>di Proyektor"]
    PREP -->|"Mulai Monitor"| MONITOR["SCR-W08: 🔴 Live Monitoring"]

    MONITOR --> VIEW_TABLE["Lihat Tabel Mahasiswa<br/>Kolom: NIM, Nama, Platform,<br/>Status, Progress, Pelanggaran"]

    VIEW_TABLE --> CHECK_STATUS{"Status Mahasiswa?"}

    CHECK_STATUS -->|"🟢 Normal"| OBSERVE["Observasi<br/>Lanjutkan monitoring"]
    OBSERVE --> VIEW_TABLE

    CHECK_STATUS -->|"🟡 Kuning<br/>Pelanggaran 1"| ACTION_1{"Aksi?"}
    ACTION_1 -->|"Kirim Peringatan"| SEND_WARN["Push Warning<br/>→ RTDB proctor_commands<br/>command: WARN"]
    ACTION_1 -->|"Biarkan"| OBSERVE
    SEND_WARN --> VIEW_TABLE

    CHECK_STATUS -->|"🟠 Oranye<br/>Blur Aktif"| ACTION_2{"Aksi?"}
    ACTION_2 -->|"Remote Blur<br/>Tambahan"| SEND_BLUR["Push Blur 60s<br/>→ RTDB proctor_commands<br/>command: BLUR"]
    ACTION_2 -->|"Langsung Kill"| SEND_KILL
    ACTION_2 -->|"Biarkan"| OBSERVE
    SEND_BLUR --> VIEW_TABLE

    CHECK_STATUS -->|"Mencurigakan"| SEND_KILL["🔴 Remote Kill"]
    SEND_KILL --> CONFIRM{"Konfirmasi Kill?<br/>Input alasan"}
    CONFIRM -->|"Ya"| EXECUTE_KILL["→ RTDB proctor_commands<br/>command: KILL<br/>reason: ..."]
    CONFIRM -->|"Batal"| VIEW_TABLE
    EXECUTE_KILL --> VIEW_TABLE

    CHECK_STATUS -->|"🔴 Merah<br/>Dikeluarkan"| REVIEW["Lihat Detail<br/>SCR-W09"]
    REVIEW --> TIMELINE["Timeline Pelanggaran<br/>Kronologis dengan<br/>detection_method"]
    TIMELINE --> VIEW_TABLE

    VIEW_TABLE --> LOG_PANEL["Panel Log<br/>Real-time Stream"]
    LOG_PANEL --> VIEW_TABLE

    MONITOR --> EXAM_END{"Ujian Selesai?"}
    EXAM_END -->|"Belum"| VIEW_TABLE
    EXAM_END -->|"Selesai"| POST["Post-Exam<br/>Statistik Akhir"]
    POST --> FINISH(["🏁 SELESAI"])

    style MONITOR fill:#1a73e8,color:#fff
    style SEND_KILL fill:#f44336,color:#fff
    style EXECUTE_KILL fill:#f44336,color:#fff
    style DIST_SEB fill:#6200ea,color:#fff
    style SEND_WARN fill:#ffeb3b,color:#000
    style SEND_BLUR fill:#ff9800,color:#fff
```

### 🖼️ Diagram Versi Teks (Activity: Monitoring Pengawas)
```text
[🟢 START] ──► Login Web Admin (SCR-W01) ──► Dashboard (SCR-W02)
                                                 │
                                           Persiapan Ujian?
                                           ├──► Cek Jadwal (SCR-W07)
                                           ├──► Tampilkan QR Code .seb di Proyektor
                                           └──► Live Monitoring (SCR-W08)
                                                    │
                                                    ▼
                                            Lihat Tabel Mhs
                                                    │
                                             Status Mahasiswa?
    ┌───────────────────────┬───────────────────────┼──────────────────────┐
    ▼                       ▼                       ▼                      ▼
🟢 Normal               🟡 Kuning               🟠 Oranye              Mencurigakan
    │                   (Pelanggaran 1)         (Pelanggaran 2)            │
 Observasi                  │                       │                      │
 Lanjutkan            Pilih Aksi?             Pilih Aksi?                  │
 Monitoring           ├──► Warning Popup      ├──► Push Blur 60s           │
    │                 └──► Biarkan            ├──► Langsung Kill           │
    │                      │                  └──► Biarkan                 │
    │◄─────────────────────┴────────────────────────┼──────────────────────┘
    │                                               ▼
    │                                         🔴 Remote Kill
    │                                               │
    │                                         Konfirmasi Kill?
    │                                         ├──► (Batal) ──► Kembali ke Tabel
    │                                         └──► (Ya)
    │                                               │
    │                                               ▼
    │                                         Execute Kill Command (RTDB)
    │                                               │
    │◄──────────────────────────────────────────────┘
    ▼
Detail Pelanggaran (SCR-W09) / Timeline & Log panel
    │
    ▼
Ujian Selesai? ──► [❌ Belum] ──► Kembali ke Tabel
               ──► [✅ Ya]    ──► Statistik Ujian (Post-Exam) ──► [🏁 SELESAI]
```

---

## 9.10 Diagram Komunikasi — Interaksi Komponen Saat Pelanggaran

```mermaid
flowchart LR
    subgraph DEVICE["📱 Perangkat Mahasiswa"]
        DETECTOR["🛡️ Violation<br/>Detector"]
        ENGINE["⚙️ Exam<br/>Engine"]
        UI["📄 UI Layer"]
        LOCAL_DB["💾 Local DB"]
    end

    subgraph FIREBASE_CLOUD["☁️ Firebase"]
        FS_VIO["📦 Firestore<br/>violation_logs"]
        FS_SES["📦 Firestore<br/>exam_sessions"]
        RTDB_LIVE["⚡ RTDB<br/>live_sessions"]
        RTDB_VIO_STREAM["⚡ RTDB<br/>violation_stream"]
        RTDB_CMD["⚡ RTDB<br/>proctor_commands"]
    end

    subgraph DASHBOARD["🖥️ Dashboard Pengawas"]
        TABLE_COMP["📊 Tabel<br/>Real-time"]
        LOG_COMP["📋 Log<br/>Panel"]
        ACTION_COMP["🔴 Aksi<br/>Buttons"]
    end

    DETECTOR -->|"1. Event detected"| ENGINE
    ENGINE -->|"2. Save locally"| LOCAL_DB
    ENGINE -->|"3. Show overlay"| UI
    ENGINE -->|"4. Log violation"| FS_VIO
    ENGINE -->|"5. Update count"| FS_SES
    ENGINE -->|"6. Mirror status"| RTDB_LIVE
    ENGINE -->|"7. Push to stream"| RTDB_VIO_STREAM

    RTDB_LIVE -->|"8. onValue"| TABLE_COMP
    RTDB_VIO_STREAM -->|"9. onChildAdded"| LOG_COMP

    ACTION_COMP -->|"10. Send command"| RTDB_CMD
    RTDB_CMD -->|"11. onValue"| ENGINE
    ENGINE -->|"12. Execute command"| UI

    style DETECTOR fill:#f44336,color:#fff
    style ENGINE fill:#1a73e8,color:#fff
    style ACTION_COMP fill:#f44336,color:#fff
    style RTDB_CMD fill:#ff9800,color:#fff
```

### 🖼️ Diagram Versi Teks (Diagram Komunikasi)
```text
┌───────────────────────────────────────┐          ┌───────────────────────┐
│         📱 Perangkat Mahasiswa        │          │   ☁️ Firebase Cloud   │
│                                       │          │                       │
│  ┌─────────────────────────────────┐  │          │  ┌─────────────────┐  │
│  │      🛡️ Violation Detector      │──┼──(1)────►│  │ FS violationlog │  │
│  └────────────────┬────────────────┘  │          │  └─────────────────┘  │
│                   │                   │          │  ┌─────────────────┐  │
│                   ▼                   │          │  │ FS examSession  │  │
│  ┌─────────────────────────────────┐  │          │  └─────────────────┘  │
│  │        ⚙️ Exam Engine           │──┼──(2)────►│  │ RTDB liveSession│  │
│  └────────┬──────────────┬─────────┘  │          │  └─────────────────┘  │
│           │              │            │          │  ┌─────────────────┐  │
│           ▼              ▼            │          │  │ RTDB stream     │  │
│  ┌────────┴──────┐ ┌─────┴─────────┐  │          │  └─────────────────┘  │
│  │ 📄 UI Layer   │ │ 💾 Local DB   │  │          │  ┌─────────────────┐  │
│  └────────┬──────┘ └───────────────┘  │          │  │ RTDB commands   │◄─┐│
│           │                           │          │  └────────┬────────┘  │  │
└───────────┼───────────────────────────┘          └───────────┼───────────┘  │
            │                                                  │              │
            ▼                                                  ▼              │
    Tampilkan Overlay                                    Kirim Command        │
    (Peringatan/Blur)                                    (Kill / Blur)        │
            │                                                  │              │
            ▼                                                  ▼              │
┌───────────┴──────────────────────────────────────────────────┴───────────┐  │
│                          🖥️ Web Dashboard (Pengawas)                      │  │
│                                                                           │  │
│  ┌─────────────────────────────────┐            ┌──────────────────────┐  │  │
│  │       📊 Tabel Real-time        │◄───────────┤    🔴 Aksi Buttons   ├──┴──┘
│  └─────────────────────────────────┘            └──────────────────────┘
└───────────────────────────────────────────────────────────────────────────┘
```

---

> [!NOTE]
> Dokumen ini adalah **rencana implementasi versi 1.1.0**. Perubahan utama dari v1.0.0: penambahan **Fase 3 (iOS Web — PWA + SEB Integration)** sebagai fase development terpisah, pembaruan tech stack untuk iOS dari Flutter ke SEB + PWA, dan penambahan kriteria penerimaan khusus iOS SEB. Dokumen ini harus dibaca bersama dengan **BLUEPRINT_ARSITEKTUR_SISTEM.md v1.1.0** sebagai acuan arsitektur teknis.
