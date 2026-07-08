# 📊 Bahan Presentasi Diagram Sistem FEB UNSAP (Super Lengkap)

Dokumen ini adalah bahan presentasi paripurna (dari A sampai Z) yang menceritakan seluruh siklus hidup sistem Anda. Mulai dari persiapan awal oleh Fakultas, pelaksanaan oleh Dosen dan Mahasiswa, hingga proses akhir yaitu Penilaian (Grading).

Jika file ini Anda buka di GitHub, VS Code, atau aplikasi *Markdown Reader*, kode di bawah ini akan otomatis berubah menjadi gambar diagram visual yang sangat rapi.

---

## 1. Diagram 1: Ekosistem Hak Akses (Role System)
*Diagram pembuka untuk menjelaskan siapa saja yang bisa masuk ke dalam sistem dan batasan hak mereka.*

```mermaid
graph TD
    subgraph SISI FAKULTAS (Web Admin)
        A((Super Admin /<br>Admin Fakultas))
        B((Dosen /<br>Pengawas))
    end
    
    subgraph SISI MAHASISWA (Mobile App)
        C((Mahasiswa))
    end
    
    A -->|Manajemen Master Data,<br>Buat Jadwal & Bank Soal| DB[(Database<br>Pusat)]
    B -->|Buka/Tutup Ujian,<br>Live Monitor, & Penilaian| DB
    C -->|Mengerjakan Ujian &<br>Kirim Heartbeat| DB
    
    style A fill:#4f46e5,stroke:#333,stroke-width:2px,color:#fff
    style B fill:#059669,stroke:#333,stroke-width:2px,color:#fff
    style C fill:#ea580c,stroke:#333,stroke-width:2px,color:#fff
```

💡 **Cara Menjelaskannya ke Audiens:**
> *"Bapak/Ibu, sistem kita membagi pengguna menjadi 3 aktor utama. Pertama, Admin Fakultas di puncak yang bertugas mempersiapkan data. Kedua, Dosen atau Pengawas yang memegang kendali atas ruang ujian dan nilai. Ketiga, Mahasiswa sebagai peserta ujian. Mahasiswa menggunakan aplikasi HP, sedangkan dosen dan admin menggunakan portal Web. Semuanya dihubungkan secara real-time oleh Database Pusat."*

---

## 2. Diagram 2: Fase 1 - Persiapan & Pembuatan Ujian (H-7)
*Menjelaskan bagaimana sistem dipersiapkan jauh hari sebelum ujian dimulai.*

```mermaid
sequenceDiagram
    autonumber
    actor A as Admin Fakultas
    participant W as Web Admin Panel
    participant DB as Database Server
    
    A->>W: Input Data Mahasiswa & Dosen
    A->>W: Buat Bank Soal (Pilgan/Essay)
    A->>W: Buat Jadwal Ujian
    W->>DB: Simpan Status "SCHEDULED" (Terjadwal)
    DB-->>W: Jadwal Berhasil Dibuat!
    
    Note over A,DB: Pada tahap ini, mahasiswa sudah bisa melihat<br>jadwal di HP, tapi soal masih TERKUNCI.
```

💡 **Cara Menjelaskannya ke Audiens:**
> *"Siklus dimulai jauh sebelum hari H ujian. Admin Fakultas memasukkan data jadwal, mata kuliah, dan mengunggah bank soal. Sistem akan menyimpan ujian tersebut dengan status 'Terjadwal'. Mahasiswa di rumah bisa melihat jadwal tersebut di HP mereka, tapi tentu saja soalnya digembok rapat oleh sistem."*

---

## 3. Diagram 3: Fase 2 - Pelaksanaan & Sinkronisasi Real-Time (Hari H)
*Menjelaskan detik-detik menegangkan saat ujian dimulai serentak.*

```mermaid
sequenceDiagram
    autonumber
    actor M as Mahasiswa (HP)
    participant S as Server
    actor D as Dosen Pengawas (Web)
    
    M->>S: Mahasiswa Bersiap di Kelas (Buka Aplikasi)
    D->>S: Dosen Mengklik "AKTIFKAN UJIAN"
    S-->>M: 🔔 Push Notification: "Ujian Dimulai!"
    
    Note right of M: Gembok Soal Otomatis Terbuka!
    M->>S: Mahasiswa Mulai Menjawab Soal
    
    loop Heartbeat (Tiap 10 Detik)
        M->>S: Ping! Saya sedang mengerjakan...
        S-->>D: Indikator Mahasiswa 🟢 (Online)
    end
```

💡 **Cara Menjelaskannya ke Audiens:**
> *"Di hari H, mahasiswa sudah duduk manis. Saat Dosen Pengawas menekan tombol 'Aktifkan Ujian', keajaiban terjadi. Server langsung menembakkan notifikasi otomatis ke seluruh HP mahasiswa di ruangan itu, dan gembok soal langsung terbuka bersamaan. Saat mereka mengerjakan, HP mereka berdetak (mengirim ping) setiap 10 detik ke layar laptop Dosen, sehingga Dosen tahu persis siapa yang sedang online mengerjaan ujian."*

---

## 4. Diagram 4: Fase 3 - Sistem Anti-Cheat & Keamanan Lanjutan
*Ini adalah fitur paling membanggakan (Selling Point utama).*

```mermaid
graph TD
    A[Ujian Berlangsung] --> B{Sistem HP Mendeteksi<br>Aplikasi Keluar Layar?}
    
    B -- TIDAK (Mengerjakan Jujur) --> C[Ujian Berjalan Normal]
    
    B -- YA (Buka WhatsApp/Chrome) --> D[Aplikasi HP Merekam Pelanggaran]
    D --> E[Kirim Data Pelanggaran ke Server]
    E --> F([Layar Dosen Bunyi ⚠️<br>Muncul Peringatan Merah!])
    
    F -.-> G{Keputusan Dosen}
    G -- Toleransi --> H[Diberi Peringatan Lisan]
    G -- Pelanggaran Berat --> I[Dosen Menghentikan Paksa<br>Ujian Mahasiswa tsb (Force End)]
```

💡 **Cara Menjelaskannya ke Audiens:**
> *"Bagaimana kalau mahasiswa menyontek buka Google atau WhatsApp? Sistem kita memiliki teknologi Anti-Cheat. Begitu mereka keluar dari aplikasi ujian sedetik saja, layar laptop Bapak/Ibu Dosen langsung memberikan peringatan warna merah lengkap dengan catatan waktunya. Dosen bahkan punya tombol 'Force End' untuk menghentikan paksa ujian mahasiswa tersebut dari jarak jauh."*

---

## 5. Diagram 5: Fase 4 - Pasca Ujian (Absensi Ajaib)
*Menjelaskan kemudahan pembuatan administrasi ujian tanpa kertas.*

```mermaid
graph TD
    A([Ujian Ditutup / Waktu Habis]) --> B[Jawaban Mahasiswa Auto-Submit]
    B --> C[Dosen Masuk Menu Absensi]
    C --> D[Klik Tombol "Auto-Detect"]
    
    D --> E{Pencocokan Jejak Digital}
    E -- Pernah Mengirim Heartbeat --> F[Otomatis Centang: HADIR]
    E -- Tidak Pernah Masuk Aplikasi --> G[Otomatis Centang: ALPA]
    
    F --> H[Dosen Simpan Data]
    G --> H
    H --> I((Download PDF Berita Acara))
```

💡 **Cara Menjelaskannya ke Audiens:**
> *"Ujian selesai, apakah Dosen harus memanggil nama mahasiswa satu per satu? Tidak perlu. Cukup klik 'Auto-Detect', sistem akan melacak jejak digital di server. Yang mengerjakan dicentang Hadir, yang tidak dicentang Alpa. Tinggal klik satu tombol lagi, dan dokumen PDF Berita Acara Ujian ber-KOP resmi fakultas langsung terunduh dan siap diprint."*

---

## 6. Diagram 6: Fase 5 - Penilaian (Grading) & Rekap Akhir
*Proses pamungkas dari siklus hidup ujian akademik.*

```mermaid
sequenceDiagram
    autonumber
    participant S as Server
    actor D as Dosen (Menu Grading)
    actor A as Admin (Menu Recap)
    
    S->>S: 🤖 Auto-Grading (Menghitung Pilihan Ganda)
    S-->>D: Menampilkan Nilai Sementara
    
    D->>S: Mengoreksi & Memberi Nilai Soal Essay Manual
    D->>S: Konfirmasi Nilai Final (Submit Grading)
    
    S-->>A: Data Masuk ke Integrity Report & Rekap
    A->>S: Export Data Rekapitulasi (Excel/PDF)
    Note over A,S: Siklus Ujian Selesai!
```

💡 **Cara Menjelaskannya ke Audiens:**
> *"Sebagai penutup, bagaimana dengan nilainya? Untuk soal Pilihan Ganda, mesin server langsung melakukan Auto-Grading begitu ujian ditutup. Dosen cukup masuk ke menu Penilaian untuk memberikan skor tambahan pada soal Essay secara manual. Setelah dikonfirmasi, nilai akhir akan langsung masuk ke menu Rekapitulasi, di mana Fakultas bisa mengekspor hasilnya menjadi Excel untuk dimasukkan ke sistem nilai akademik universitas. Siklus ujian yang memakan waktu berminggu-minggu kini bisa diselesaikan dalam 1 hari!"*
