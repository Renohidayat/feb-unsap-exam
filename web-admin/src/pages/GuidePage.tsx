import { useState } from 'react';
import { AdminLayout } from '../components/layout/AdminLayout';
import { Users, ClipboardList, CheckCircle2, Settings, ChevronDown, ChevronUp, BookOpen, ShieldAlert, HelpCircle, FileCheck, Radio } from 'lucide-react';

export const GuidePage = () => {
  const [activeFaq, setActiveFaq] = useState<number | null>(null);

  const toggleFaq = (index: number) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const faqs = [
    {
      q: "Bagaimana jika mahasiswa ganti HP atau menginstal ulang aplikasi dan tidak bisa login karena peringatan 'Device Tidak Dikenali'?",
      a: "Aplikasi menggunakan sistem penguncian perangkat (Hardware ID). Jika mahasiswa ganti HP, Anda (Admin Fakultas / Super Admin) harus masuk ke menu Manajemen Mahasiswa, cari nama/NIM mahasiswa tersebut, klik tombol 'Edit' (ikon pensil), dan klik 'Reset Device ID' agar mahasiswa bisa login di HP barunya."
    },
    {
      q: "Mengapa ujian mahasiswa tiba-tiba terhenti secara otomatis di tengah pengerjaan?",
      a: "Hal ini disebut 'Auto-Kill'. Ini terjadi jika mahasiswa melakukan pelanggaran seperti berpindah aplikasi, membuka split screen, atau melakukan screenshot melebihi 'Batas Maksimal Pelanggaran' yang diatur oleh Dosen saat membuat ujian. Mahasiswa tidak akan bisa melanjutkan ujian kecuali Dosen memberikan toleransi (tidak disarankan demi integritas)."
    },
    {
      q: "Saya Dosen, tetapi mengapa daftar Mata Kuliah kosong saat saya ingin Membuat Ujian?",
      a: "Daftar mata kuliah hanya akan muncul jika Admin Fakultas telah menginputkan mata kuliah tersebut dan mengatur 'Dosen Pengampu' atas nama Anda. Silakan hubungi Admin Fakultas untuk memastikan nama Anda sudah di-mapping ke mata kuliah yang bersangkutan."
    },
    {
      q: "Mengapa saya tidak bisa mengirim soal ujian untuk di-review? Tombol 'Kirim' terkunci.",
      a: "Sistem mewajibkan total bobot seluruh soal ujian berjumlah tepat 100 poin (sebagai 100%). Periksa kembali bobot masing-masing soal. Jika ada 5 soal, Anda bisa membaginya menjadi masing-masing 20 poin."
    },
    {
      q: "Bagaimana sistem menilai soal Essay dan Pilihan Ganda secara bersamaan?",
      a: "Sistem akan secara otomatis (real-time) menilai soal Pilihan Ganda berdasarkan kunci jawaban yang diatur. Namun, untuk soal Essay, Perhitungan, atau Uraian, Dosen harus masuk ke menu 'Penilaian & Koreksi', membaca jawaban mahasiswa, lalu memberikan nilai manual pada kotak yang disediakan sebelum hasil akhirnya dapat direkap."
    },
    {
      q: "Apa bedanya 'Uraian Singkat' dan 'Essay'?",
      a: "Uraian Singkat biasanya membutuhkan jawaban satu kata atau satu kalimat pendek (sistem menyimpan Kunci Jawaban Singkat sebagai panduan Dosen), sedangkan Essay membutuhkan penjelasan panjang dan Dosen akan memberikan penilaian manual berdasarkan 'Rubrik Penilaian' yang dibuat sebelumnya."
    }
  ];

  return (
    <AdminLayout headerContent={<h1 className="text-xl font-bold text-slate-800">Buku Panduan Komprehensif SIPENA</h1>}>
      <div className="p-6 max-w-5xl mx-auto h-full flex flex-col space-y-8 overflow-y-auto pb-20 font-sans">

        {/* Banner */}
        <div className="bg-slate-900 rounded-2xl overflow-hidden relative shadow-md">
          {/* Subtle Grid Pattern Overlay */}
          <div className="absolute inset-0" style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24'%3E%3Cpath d='M 24 0 L0 0 0 24' fill='none' stroke='rgba(255,255,255,0.05)' stroke-width='1'/%3E%3C/svg%3E\")" }} />

          <div className="relative p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300 text-xs font-semibold mb-5">
                <BookOpen size={14} />
                <span>Pusat Bantuan & Dokumentasi Resmi</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4 tracking-tight">
                Panduan Operasional SIPENA
              </h2>
              <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                Dokumentasi end-to-end yang dirancang untuk memfasilitasi Dosen, Admin Fakultas, dan Super Admin dalam mengelola seluruh siklus ujian secara efisien dan profesional.
              </p>
            </div>

            {/* Right side decoration */}
            <div className="hidden lg:flex shrink-0 w-48 h-32 bg-slate-800/40 rounded-xl border border-slate-700/50 items-center justify-center relative overflow-hidden backdrop-blur-md">
              <div className="absolute w-24 h-24 bg-blue-500/10 rounded-full blur-2xl top-0 right-0"></div>
              <div className="absolute w-24 h-24 bg-purple-500/10 rounded-full blur-2xl bottom-0 left-0"></div>
              <div className="text-center z-10">
                <div className="text-4xl font-bold text-white tracking-tighter">5</div>
                <div className="text-[10px] uppercase tracking-widest text-slate-400 font-semibold mt-1">Modul Utama</div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-sm font-medium text-slate-500 bg-blue-50 text-blue-700 p-4 rounded-xl border border-blue-100 flex items-start gap-3">
          <HelpCircle className="shrink-0 mt-0.5" />
          <p>Baca panduan ini dari atas ke bawah untuk memahami alur logis sistem. Jika Anda mengalami kendala spesifik, silakan gulir ke paling bawah untuk membaca bagian <strong>Frequently Asked Questions (FAQ)</strong>.</p>
        </div>

        {/* Section 1: Manajemen Data Utama */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-6 pb-4 border-b border-slate-100">
            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl"><Users size={28} /></div>
            <div>
              <h3 className="text-2xl font-bold text-slate-800">1. Manajemen Data Utama & Persiapan</h3>
              <p className="text-slate-500 text-sm mt-1">Langkah pertama yang harus dilakukan oleh Super Admin / Admin Fakultas sebelum ujian dimulai.</p>
            </div>
          </div>
          <div className="space-y-6">
            <div className="pl-4 border-l-2 border-blue-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Import Data (Excel)</h4>
              <p className="text-slate-600 mb-2 leading-relaxed">Fitur ini memungkinkan Super Admin untuk memasukkan ratusan data secara instan tanpa mengetik satu per satu. Ada tiga entitas yang bisa di-import: Dosen, Mahasiswa, dan Mata Kuliah.</p>
              <ul className="list-disc list-inside text-slate-600 space-y-1 ml-2 text-sm">
                <li><strong>Langkah 1:</strong> Klik tombol <span className="font-semibold text-slate-800">Download Template</span> untuk mendapatkan file format Excel yang benar.</li>
                <li><strong>Langkah 2:</strong> Isi file tersebut secara offline. Pastikan kolom NIM/NIDN tidak ada yang duplikat atau kosong. Jangan mengubah judul header kolom.</li>
                <li><strong>Langkah 3:</strong> Upload file yang sudah diisi kembali ke sistem. Sistem akan memberikan laporan jika ada baris yang gagal dimasukkan.</li>
              </ul>
            </div>

            <div className="pl-4 border-l-2 border-blue-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Manajemen Mata Kuliah</h4>
              <p className="text-slate-600 leading-relaxed text-sm">Di sini Admin menentukan struktur kurikulum ujian. Setiap Mata Kuliah harus memiliki nama, kode, SKS, semester, dan yang paling penting: <strong>Dosen Pengampu</strong>. Jika dosen pengampu tidak diisi, dosen bersangkutan tidak akan bisa membuat soal untuk mata kuliah tersebut.</p>
            </div>

            <div className="pl-4 border-l-2 border-blue-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Manajemen Mahasiswa & Keamanan Hardware</h4>
              <p className="text-slate-600 leading-relaxed text-sm">Berisi database mahasiswa peserta ujian. Terdapat fitur kritikal yaitu <strong>Reset Device ID</strong>. Saat mahasiswa pertama kali login di HP mereka, sistem akan mengunci ID HP tersebut. Jika mahasiswa mencoba login dari HP temannya (indikasi joki), mereka akan diblokir. Gunakan tombol 'Reset' jika mahasiswa memiliki alasan sah ganti perangkat (misal: HP hilang/rusak).</p>
            </div>
          </div>
        </div>

        {/* Section 2: Pembuatan Soal & Ujian */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-6 pb-4 border-b border-slate-100">
            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl"><ClipboardList size={28} /></div>
            <div>
              <h3 className="text-2xl font-bold text-slate-800">2. Menyusun Soal & Penjadwalan Ujian</h3>
              <p className="text-slate-500 text-sm mt-1">Alur kerja utama bagi para Dosen Pengampu.</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="pl-4 border-l-2 border-purple-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Bank Soal (Penyimpanan Jangka Panjang)</h4>
              <p className="text-slate-600 mb-2 leading-relaxed text-sm">Dosen dapat menyicil pembuatan soal kapan saja dan menyimpannya di Bank Soal. Terdapat 4 jenis soal yang didukung:</p>
              <ul className="list-disc list-inside text-slate-600 space-y-2 ml-2 text-sm">
                <li><strong>Pilihan Ganda:</strong> Harus mengisi opsi A, B, C, D dan mengklik radio button untuk menetapkan kunci jawaban. Sistem akan mengoreksi otomatis.</li>
                <li><strong>Essay & Perhitungan:</strong> Mahasiswa akan diberikan area teks panjang untuk menjawab. Dosen harus menuliskan "Rubrik Penilaian" sebagai panduan standar penilaian saat koreksi.</li>
                <li><strong>Uraian Singkat:</strong> Untuk jawaban langsung (misal: satu nama, satu angka).</li>
              </ul>
              <p className="text-slate-600 leading-relaxed text-sm mt-2">Dosen juga bisa meng-upload gambar soal dengan menekan tombol "Tambah Gambar". Gambar akan disimpan dengan aman di Cloudinary.</p>
            </div>

            <div className="pl-4 border-l-2 border-purple-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Buat Ujian Baru (Pengajuan Sesi)</h4>
              <p className="text-slate-600 mb-2 leading-relaxed text-sm">Pembuatan sesi ujian terdiri dari 3 langkah berurutan (Wizard):</p>
              <ul className="list-decimal list-inside text-slate-600 space-y-1 ml-2 text-sm">
                <li><strong>Langkah 1 (Info Ujian):</strong> Memilih mata kuliah, menentukan prodi & kelas (bisa S1 Reguler/Konsentrasi atau input angkatan khusus untuk S2), menetapkan tanggal/waktu mulai, durasi (menit), dan mengatur <em>Batas Maksimal Pelanggaran Auto-Kill</em> (default 3 kali).</li>
                <li><strong>Langkah 2 (Input Soal):</strong> Menambahkan soal satu per satu, atau mengambil borongan langsung dari Bank Soal (tombol hitam "Pilih dari Bank Soal"). <strong>Wajib: Total bobot dari semua soal harus berjumlah persis 100</strong>.</li>
                <li><strong>Langkah 3 (Kirim Review):</strong> Memeriksa ulang ringkasan dan mengirimkan soal ke Admin Fakultas. Status akan menjadi 'menunggu_approval'. Dosen tidak bisa mengedit lagi setelah tahap ini.</li>
              </ul>
            </div>

            <div className="pl-4 border-l-2 border-purple-200 bg-purple-50 p-4 rounded-xl">
              <h4 className="font-bold text-purple-900 text-lg mb-2 flex items-center gap-2"><FileCheck size={20} /> Approval Soal (Otoritas Admin)</h4>
              <p className="text-purple-800 leading-relaxed text-sm">Admin Fakultas memiliki halaman khusus untuk mereview soal. Terdapat indikator angka merah pada menu sidebar jika ada soal baru yang masuk. Admin dapat mengecek apakah soal mengandung materi tidak relevan atau ada kesalahan bobot. Jika di-approve, ujian tersebut akan berstatus 'approved' dan siap dilaksanakan sesuai jadwal. Jika di-reject, Admin bisa menuliskan catatan alasan, dan Dosen bisa memperbaikinya.</p>
            </div>
          </div>
        </div>

        {/* Section 3: Pelaksanaan & Monitoring */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-6 pb-4 border-b border-slate-100">
            <div className="p-3 bg-red-50 text-red-600 rounded-xl"><Radio size={28} /></div>
            <div>
              <h3 className="text-2xl font-bold text-slate-800">3. Pelaksanaan, Monitoring Real-Time & Integritas</h3>
              <p className="text-slate-500 text-sm mt-1">Mengawal keamanan dan kelancaran ujian pada hari-H.</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="pl-4 border-l-2 border-red-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Live Monitoring</h4>
              <p className="text-slate-600 leading-relaxed text-sm">Halaman sentral bagi Dosen dan Pengawas saat ujian berlangsung. Anda dapat melihat secara live status tiap mahasiswa dalam satu ruangan (Mengerjakan, Selesai, Terputus Koneksi). Status diperbarui dalam milidetik berkat teknologi WebSockets dan Firestore real-time. Jika mahasiswa mencoba curang, akan muncul indikator peringatan.</p>
            </div>

            <div className="pl-4 border-l-2 border-red-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2 flex items-center gap-2"><ShieldAlert size={18} className="text-red-500" /> Detail Pelanggaran & Auto-Kill</h4>
              <p className="text-slate-600 mb-2 leading-relaxed text-sm">Aplikasi mobile mahasiswa dibekali teknologi "Safe Exam Browser" yang mendeteksi segala aktivitas tidak wajar. Sistem mencatat:</p>
              <ul className="list-disc list-inside text-slate-600 space-y-1 ml-2 text-sm">
                <li>Menekan tombol Home / Recent Apps (berpindah ke Google/WhatsApp)</li>
                <li>Membuka layar belah (Split Screen / Floating Window)</li>
                <li>Melakukan tangkapan layar (Screenshot/Screen Record - layar akan hitam otomatis)</li>
              </ul>
              <p className="text-slate-600 leading-relaxed text-sm mt-2 font-medium">Jika pelanggaran mahasiswa melebihi ambang batas yang ditetapkan Dosen (misal: 3 kali), sistem akan melakukan <span className="text-red-600 font-bold">Auto-Kill</span>. Lembar ujian akan ditutup paksa, dan nilai dikunci sesuai dengan apa yang sudah dikerjakan saat itu.</p>
            </div>

            <div className="pl-4 border-l-2 border-red-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Absensi & Berita Acara</h4>
              <p className="text-slate-600 leading-relaxed text-sm">Pengawas ruang ujian (Staf Pelayanan/Dosen) dapat mengisi daftar absensi peserta dengan opsi: Hadir, Sakit, Izin, atau Alpa. Selain itu, mereka dapat memasukkan "Catatan Pelaksanaan" (misalnya: "Sistem lancar", "Mati lampu 5 menit"). Setelah selesai, pengawas dapat langsung mencetak (Print) Berita Acara Ujian berformat PDF resmi dengan kop fakultas.</p>
            </div>
          </div>
        </div>

        {/* Section 4: Pasca Ujian */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-6 pb-4 border-b border-slate-100">
            <div className="p-3 bg-emerald-50 text-emerald-600 rounded-xl"><CheckCircle2 size={28} /></div>
            <div>
              <h3 className="text-2xl font-bold text-slate-800">4. Penilaian & Rekapitulasi Akhir</h3>
              <p className="text-slate-500 text-sm mt-1">Tugas akhir Dosen setelah ujian selesai.</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="pl-4 border-l-2 border-emerald-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Penilaian & Koreksi Manual</h4>
              <p className="text-slate-600 leading-relaxed text-sm">Masuk ke menu ini untuk mengoreksi ujian berjenis campuran (Pilihan Ganda + Essay). Sistem telah menghitung skor Pilihan Ganda secara otomatis berdasarkan bobot soal. Namun, untuk Essay, Dosen harus membaca ketikan mahasiswa, melihat gambar jawaban yang di-upload mahasiswa (jika soal perhitungan), lalu memasukkan skor sesuai rubrik yang tampil di sebelah kanan layar.</p>
            </div>

            <div className="pl-4 border-l-2 border-emerald-200">
              <h4 className="font-bold text-slate-800 text-lg mb-2">Rekapitulasi (Export Excel)</h4>
              <p className="text-slate-600 leading-relaxed text-sm">Setelah semua mahasiswa dinilai, Dosen atau Admin dapat masuk ke menu Rekapitulasi. Sistem akan merangkum seluruh perolehan poin akhir ke dalam bentuk tabel matriks. Tabel ini memiliki tombol <span className="bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded font-semibold text-xs border border-emerald-200">Export CSV / Excel</span>, sehingga data bisa langsung dimasukkan (di-copy) ke sistem informasi akademik kampus (SIAKAD).</p>
            </div>
          </div>
        </div>

        {/* Section 5: Konfigurasi */}
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center gap-4 mb-6 pb-4 border-b border-slate-100">
            <div className="p-3 bg-slate-100 text-slate-600 rounded-xl"><Settings size={28} /></div>
            <div>
              <h3 className="text-2xl font-bold text-slate-800">5. Pengaturan Lanjutan (Sistem)</h3>
              <p className="text-slate-500 text-sm mt-1">Akses khusus Super Admin (Tim IT).</p>
            </div>
          </div>

          <div className="space-y-4">
            <p className="text-slate-600 leading-relaxed text-sm">Menu Pengaturan memungkinkan modifikasi pada level core aplikasi, antara lain:</p>
            <ul className="list-disc list-inside text-slate-600 space-y-2 ml-4 text-sm">
              <li>Mengubah Header dan Teks Fakultas (berguna jika ada perubahan struktur nomenklatur fakultas).</li>
              <li>Mengelola Tanda Tangan Dekan/Ketua Panitia Ujian yang akan muncul otomatis pada hasil cetak Berita Acara.</li>
              <li>Menentukan URL Cloudinary baru jika kapasitas server gambar penuh.</li>
              <li>Mengelola daftar pengguna berlevel Admin Fakultas agar mereka bisa masuk ke sistem.</li>
            </ul>
          </div>
        </div>

        {/* FAQ Section with Accordions */}
        <div className="mt-8 mb-4">
          <h3 className="text-3xl font-black text-slate-800 mb-6 flex items-center gap-3">
            <HelpCircle size={32} className="text-[#aa3bff]" />
            Frequently Asked Questions (FAQ)
          </h3>
          <div className="space-y-4">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className={`bg-white rounded-xl border transition-all duration-300 overflow-hidden shadow-sm ${activeFaq === index ? 'border-[#aa3bff] shadow-md ring-1 ring-[#aa3bff]/20' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <button
                  className="w-full text-left px-6 py-5 flex justify-between items-center focus:outline-none"
                  onClick={() => toggleFaq(index)}
                >
                  <span className={`font-bold pr-4 ${activeFaq === index ? 'text-[#aa3bff]' : 'text-slate-700'}`}>{faq.q}</span>
                  {activeFaq === index ? (
                    <ChevronUp size={20} className="text-[#aa3bff] shrink-0" />
                  ) : (
                    <ChevronDown size={20} className="text-slate-400 shrink-0" />
                  )}
                </button>
                <div
                  className={`px-6 text-slate-600 text-sm leading-relaxed transition-all duration-300 ease-in-out ${activeFaq === index ? 'max-h-96 pb-5 opacity-100' : 'max-h-0 opacity-0 py-0'}`}
                >
                  <div className="pt-2 border-t border-slate-100 mt-1">
                    {faq.a}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </AdminLayout>
  );
};
