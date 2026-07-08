import { useEffect, useState } from 'react';
import { collection, query, getDocs, doc, setDoc, Timestamp, where, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, Printer, Save, CheckCircle2, RefreshCw } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import logoUnsap from '../assets/logo_unsap.png';
import Swal from 'sweetalert2';
import { PageGuide } from '../components/ui/PageGuide';

interface Exam {
  id: string;
  title: string;
  course_name: string;
  course_code?: string;
  kelas: string[];
  jurusan?: string;
  prodi?: string;
  semester?: number;
  tingkat?: string;
  room?: string;
  supervisor_name?: string;
  lecturer_name?: string;
  start_time: any;
  duration_minutes: number;
  tahun_akademik?: string;
}

interface Student {
  uid: string;
  full_name: string;
  nim_nip: string;
  class_name: string;
}

const HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const BULAN = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];

function pad2(n: number): string { return n.toString().padStart(2, '0'); }
function formatHariTanggal(d: Date): string {
  return `${HARI[d.getDay()]}, ${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
}
function formatWaktu(d: Date, menit: number): string {
  const end = new Date(d.getTime() + menit * 60000);
  return `${pad2(d.getHours())}.${pad2(d.getMinutes())} - ${pad2(end.getHours())}.${pad2(end.getMinutes())} WIB`;
}

export const AbsensiPage = () => {
  const { profile } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [autoDetecting, setAutoDetecting] = useState(false);
  const [catatan, setCatatan] = useState('');
  const [tahunAkademik, setTahunAkademik] = useState('');

  useEffect(() => {
    const fetchExams = async () => {
      setLoading(true);
      try {
        const q = query(
          collection(db, 'exams'),
          where('status', 'in', ['active', 'completed', 'scheduled', 'standby']),
          orderBy('start_time', 'desc')
        );
        const snap = await getDocs(q);
        setExams(snap.docs.map(d => ({ id: d.id, ...d.data() } as Exam)));
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchExams();
  }, []);

  const handleSelectExam = async (examId: string) => {
    const exam = exams.find(e => e.id === examId) || null;
    setSelectedExam(exam);
    setCatatan('');
    if (!exam) { setStudents([]); setAttendance({}); return; }

    const startDate = exam.start_time?.toDate ? exam.start_time.toDate() : new Date();
    const year = startDate.getFullYear();
    const month = startDate.getMonth() + 1;
    setTahunAkademik(exam.tahun_akademik || (month >= 8 ? `${year}/${year+1} Ganjil` : `${year-1}/${year} Genap`));

    setLoading(true);
    try {
      const jurusanExam = exam.jurusan || exam.prodi || '';
      let stds: Student[] = [];

      const originalClasses = exam.kelas?.map(k => k.trim()).filter(k => k) || [];
      const upperClasses = originalClasses.map(k => k.toUpperCase());
      const lowerClasses = originalClasses.map(k => k.toLowerCase());
      const searchClasses = Array.from(new Set([...originalClasses, ...upperClasses, ...lowerClasses]));

      if (searchClasses.length > 0) {
        // Fetch users only for the specific classes (case variations included) to avoid downloading thousands of docs
        const chunks = [];
        for (let i = 0; i < searchClasses.length; i += 10) {
            chunks.push(searchClasses.slice(i, i + 10));
        }

        const promises = [];
        for (const chunk of chunks) {
            promises.push(getDocs(query(collection(db, 'users'), where('class_name', 'in', chunk))));
            promises.push(getDocs(query(collection(db, 'users'), where('kelas', 'in', chunk))));
        }
        
        const snaps = await Promise.all(promises);
        const uniqueUids = new Set<string>();
        const kelasNorm = upperClasses;
        
        for (const snap of snaps) {
            snap.docs.forEach(d => {
                const data = d.data();
                if (data.role !== 'student') return;
                // strict match check with uppercase
                const uClass = (data.class_name || data.kelas || '').trim().toUpperCase();
                
                if (kelasNorm.includes(uClass)) {
                    // Check if jurusan matches (if specified)
                    if (jurusanExam && data.jurusan && data.jurusan !== jurusanExam) return;

                    if (!uniqueUids.has(d.id)) {
                        uniqueUids.add(d.id);
                        stds.push({
                            uid: d.id,
                            full_name: data.full_name || data.name || '-',
                            nim_nip: data.nim_nip || data.nim || '-',
                            class_name: data.class_name || data.kelas || '-',
                        });
                    }
                }
            });
        }
      } else {
        // Fallback: If no class is specified, fallback to old behavior (may cause lag if data is huge)
        const usersQuery = jurusanExam
          ? query(collection(db, 'users'), where('role', '==', 'student'), where('jurusan', '==', jurusanExam))
          : query(collection(db, 'users'), where('role', '==', 'student'));
        const snap = await getDocs(usersQuery);
        stds = snap.docs.map(d => ({
          uid: d.id,
          full_name: d.data().full_name || d.data().name || '-',
          nim_nip: d.data().nim_nip || d.data().nim || '-',
          class_name: d.data().class_name || d.data().kelas || '-',
        }));
      }

      stds.sort((a, b) => (a.nim_nip || '').localeCompare(b.nim_nip || ''));
      setStudents(stds);

      const attData: Record<string, string> = {};
      stds.forEach(s => { attData[s.uid] = 'alpa'; });
      const attSnap = await getDocs(collection(db, `exams/${exam.id}/attendance`));
      attSnap.docs.forEach(d => { attData[d.id] = d.data().status; });
      setAttendance(attData);
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Gagal mengambil data mahasiswa', 'error');
    } finally {
      setLoading(false);
    }
  };

  const autoDetectFromSessions = async () => {
    if (!selectedExam) return;
    setAutoDetecting(true);
    try {
      const sessSnap = await getDocs(
        query(collection(db, 'exam_sessions'), where('examId', '==', selectedExam.id))
      );
      const updatedAtt = { ...attendance };
      sessSnap.docs.forEach(d => {
        const data = d.data();
        const nim = data.userId || data.nim || data.studentNim || '';
        if (!nim) return;
        const student = students.find(s => s.nim_nip === nim || s.uid === nim);
        if (student) updatedAtt[student.uid] = 'hadir';
      });
      setAttendance(updatedAtt);
      const hadirCount = Object.values(updatedAtt).filter(v => v === 'hadir').length;
      Swal.fire({
        title: 'Auto-Detect Selesai',
        text: `${hadirCount} mahasiswa terdeteksi hadir.`,
        icon: 'success',
        timer: 2500,
        showConfirmButton: false
      });
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Gagal auto-detect absensi', 'error');
    } finally {
      setAutoDetecting(false);
    }
  };

  const handleAttendanceChange = (uid: string, status: string) => {
    setAttendance(prev => ({ ...prev, [uid]: status }));
  };

  const saveAttendance = async () => {
    if (!selectedExam) return;
    setSaving(true);
    try {
      await Promise.all(students.map(s =>
        setDoc(doc(db, `exams/${selectedExam.id}/attendance`, s.uid), {
          status: attendance[s.uid] || 'alpa',
          nim: s.nim_nip,
          full_name: s.full_name,
          updated_at: Timestamp.now(),
          updated_by: profile?.uid
        })
      ));
      Swal.fire('Berhasil', 'Absensi berhasil disimpan!', 'success');
    } catch (e) {
      console.error(e);
      Swal.fire('Error', 'Gagal menyimpan absensi', 'error');
    } finally {
      setSaving(false);
    }
  };

  const generatePDF = async () => {
    if (!selectedExam) return;

    // Load logo sebagai base64 via canvas (compatible dengan Vite asset import)
    const logoBase64: string = await new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          resolve(canvas.toDataURL('image/png').split(',')[1]);
        } else {
          resolve('');
        }
      };
      img.onerror = () => resolve('');
      img.src = logoUnsap;
    });

    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const date = selectedExam.start_time?.toDate ? selectedExam.start_time.toDate() : new Date();
    const W = 210;
    const mL = 20;
    const mR = 20;
    const cW = W - mL - mR;

    // ── KOP SURAT ────────────────────────────────────────────────────────────
    // Logo di sebelah kiri
    if (logoBase64) {
      pdf.addImage(logoBase64, 'PNG', mL, 6, 22, 22);
    }

    // Teks universitas di sebelah kanan logo
    const textX = mL + 26;
    const textW = W - mR - textX;

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.setTextColor(0, 51, 153); // biru tua
    pdf.text('UNIVERSITAS  SEBELAS  APRIL', textX + textW / 2, 12, { align: 'center' });

    pdf.setFontSize(13);
    pdf.text('FAKULTAS EKONOMI DAN BISNIS', textX + textW / 2, 19, { align: 'center' });

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(0, 0, 0);
    pdf.text(
      'Alamat: Jalan Angkrek Situ No. 19 Sumedang  Telp. (0261) 202911  Fax. (0261) 210223',
      textX + textW / 2, 24.5, { align: 'center' }
    );
    pdf.text(
      'Website: www.feb.unsap.ac.id    Email: info@feb.unsap.ac.id',
      textX + textW / 2, 28.5, { align: 'center' }
    );

    // Garis kop — dua garis (tebal + tipis)
    pdf.setTextColor(0, 0, 0);
    pdf.setDrawColor(0, 51, 153);
    pdf.setLineWidth(1.0);
    pdf.line(mL, 32, W - mR, 32);
    pdf.setLineWidth(0.3);
    pdf.line(mL, 33.5, W - mR, 33.5);
    pdf.setDrawColor(0, 0, 0);

    // ── JUDUL BERITA ACARA ───────────────────────────────────────────────────
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('BERITA ACARA', W / 2, 44, { align: 'center' });

    // ── TEKS PEMBUKA ─────────────────────────────────────────────────────────
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    const intro =
      'KAMI PENGAWAS UJIAN AKHIR SEMESTER (UAS) BIDANG ILMU EKONOMI PADA FAKULTAS EKONOMI DAN BISNIS UNSAP, MENYATAKAN BAHWA :';
    const introLines = pdf.splitTextToSize(intro, cW);
    pdf.text(introLines, mL, 52);

    // ── DATA UJIAN (Bernomor, kolom rapi) ────────────────────────────────────
    // Kolom: nomor | label | spasi | titik dua | nilai
    const numX = mL;          // kolom nomor
    const labelX = mL + 7;    // kolom label
    const colonX = mL + 58;   // kolom titik dua
    const valX = mL + 62;     // kolom nilai

    let y = 52 + introLines.length * 5.5 + 1;

    const jurusan = selectedExam.jurusan || selectedExam.prodi || '';
    const tingkat = selectedExam.tingkat || '';

    const rows: [string, string][] = [
      ['MATA UJIAN',         selectedExam.course_name || selectedExam.title || ''],
      ['KELAS',              selectedExam.kelas?.join(', ') || ''],
      ['JURUSAN',            jurusan],
      ['DISELENGGARAKAN  DI', 'Kampus Fakultas Ekonomi Dan Bisnis Unsap'],
      ['PADA HARI',          formatHariTanggal(date)],
      ['RUANG',              selectedExam.room || ''],
      ['WAKTU',              formatWaktu(date, selectedExam.duration_minutes)],
      ['TAHUN AKADEMIK',     tahunAkademik || ''],
      ['TINGKAT/SEMESTER',   tingkat],
    ];

    pdf.setFontSize(10);
    rows.forEach(([label, value], idx) => {
      pdf.setFont('helvetica', 'normal');
      pdf.text(`${idx + 1}.`, numX, y);
      pdf.text(label, labelX, y);
      pdf.text(':', colonX, y);
      pdf.text(value, valX, y);
      y += 6.5;
    });

    // ── HAL-HAL YANG PERLU DILAPORKAN ────────────────────────────────────────
    y += 3;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text('HAL \u2013 HAL YANG PERLU DILAPORKAN SELAMA UJIAN BERLANGSUNG :', mL, y);
    y += 6;

    // Baris titik-titik (4 baris) seperti di gambar
    pdf.setFontSize(10);
    pdf.setFont('helvetica', 'normal');
    const dotLine = '.'.repeat(100);
    const dotLines = catatan
      ? pdf.splitTextToSize(catatan, cW)
      : [dotLine, dotLine, dotLine, dotLine];
    const linesToDraw = catatan ? dotLines : [dotLine, dotLine, dotLine, dotLine];
    linesToDraw.forEach((line: string) => {
      pdf.text(line, mL, y, { maxWidth: cW });
      y += 6;
    });

    // ── PENUTUP ───────────────────────────────────────────────────────────────
    y += 2;
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    const penutup =
      'DEMIKIAN BERITA ACARA INI KAMI BUAT DENGAN SEBENARNYA UNTUK DIKETAHUI DAN DIPERGUNAKAN SEPERLUNYA.';
    const penutupLines = pdf.splitTextToSize(penutup, cW);
    pdf.text(penutupLines, mL, y);
    y += penutupLines.length * 5.5 + 6;

    // ── REKAP KEHADIRAN & TANDA TANGAN ───────────────────────────────────────
    let hadirCount = 0;
    let tidakHadirCount = 0;
    students.forEach((s) => {
      if (attendance[s.uid] === 'hadir') hadirCount++;
      else tidakHadirCount++;
    });

    // Rekap jumlah — menggunakan koordinat X tetap supaya kolom sejajar
    const rLabelX = mL;       // kolom label rekap
    const rParenX = mL + 50;  // kolom kurung buka (sejajar)

    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);

    pdf.text('JUMLAH MAHASISWA', rLabelX, y);
    pdf.text(`( ${students.length} )`, rParenX, y);
    y += 6.5;

    pdf.text('HADIR', rLabelX, y);
    pdf.text(`( ${hadirCount} )`, rParenX, y);
    y += 6.5;

    pdf.text('TIDAK HADIR', rLabelX, y);
    pdf.text(`( ${tidakHadirCount} )`, rParenX, y);
    y += 8;

    // Nama dan paraf pengawas — kolom X tetap
    pdf.text('NAMA DAN PARAF PENGAWAS :', rLabelX, y);
    y += 7;

    const sv1 = selectedExam.supervisor_name || '';
    const nameLineX = rLabelX + 8;   // indentasi nama
    const parafX    = W - mR - 50;   // kolom tanda tangan (kanan)
    const nameDots  = '.'.repeat(38);
    const parafDots = '(..........................)';

    // Baris 1 pengawas
    pdf.text('1.', rLabelX, y);
    pdf.text(sv1 || nameDots, nameLineX, y);
    pdf.text(parafDots, parafX, y);
    y += 7;

    // Baris 2 pengawas
    pdf.text('2.', rLabelX, y);
    pdf.text(nameDots, nameLineX, y);
    pdf.text(parafDots, parafX, y);

    // ── HALAMAN 2: DAFTAR HADIR ───────────────────────────────────────────────
    pdf.addPage();

    // Logo halaman 2
    if (logoBase64) {
      pdf.addImage(logoBase64, 'PNG', mL, 6, 22, 22);
    }
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(16);
    pdf.setTextColor(0, 51, 153);
    pdf.text('UNIVERSITAS  SEBELAS  APRIL', textX + textW / 2, 12, { align: 'center' });
    pdf.setFontSize(13);
    pdf.text('FAKULTAS EKONOMI DAN BISNIS', textX + textW / 2, 19, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(7.5);
    pdf.setTextColor(0, 0, 0);
    pdf.text('Alamat: Jalan Angkrek Situ No. 19 Sumedang  Telp. (0261) 202911  Fax. (0261) 210223', textX + textW / 2, 24.5, { align: 'center' });
    pdf.text('Website: www.feb.unsap.ac.id    Email: info@feb.unsap.ac.id', textX + textW / 2, 28.5, { align: 'center' });
    pdf.setDrawColor(0, 51, 153);
    pdf.setLineWidth(1.0);
    pdf.line(mL, 32, W - mR, 32);
    pdf.setLineWidth(0.3);
    pdf.line(mL, 33.5, W - mR, 33.5);
    pdf.setDrawColor(0, 0, 0);
    pdf.setTextColor(0, 0, 0);

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('DAFTAR HADIR UJIAN AKHIR SEMESTER (UAS)', W / 2, 42, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(
      `Mata Ujian: ${selectedExam.course_name}  |  Kelas: ${selectedExam.kelas?.join(', ')}  |  Tanggal: ${formatHariTanggal(date)}`,
      W / 2, 48, { align: 'center' }
    );

    autoTable(pdf, {
      startY: 53,
      head: [['No', 'NIM', 'Nama Mahasiswa', 'Kelas', 'Keterangan', 'Tanda Tangan']],
      body: students.map((s, i) => [
        i + 1,
        s.nim_nip || '-',
        s.full_name || '-',
        s.class_name || '-',
        (attendance[s.uid] || 'alpa').toUpperCase(),
        '',
      ]),
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [0, 51, 153], textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        4: { halign: 'center', cellWidth: 22 },
        5: { cellWidth: 32 },
      },
      alternateRowStyles: { fillColor: [245, 247, 255] },
      margin: { left: mL, right: mR },
    });

    const fileName = `BeritaAcara_${(selectedExam.course_name || 'Ujian').replace(/\s+/g, '_')}_${date.getFullYear()}.pdf`;
    pdf.save(fileName);
  };

  // Hitung rekap untuk UI
  const stats = { hadir: 0, sakit: 0, izin: 0, alpa: 0 };
  students.forEach(s => {
    const st = attendance[s.uid] || 'alpa';
    if (st === 'hadir') stats.hadir++;
    else if (st === 'sakit') stats.sakit++;
    else if (st === 'izin') stats.izin++;
    else stats.alpa++;
  });

  return (
    <AdminLayout headerContent={<h1 className="text-xl font-bold text-slate-800">Absensi &amp; Berita Acara</h1>}>
      <div className="p-6 max-w-6xl mx-auto flex flex-col gap-6">
        <PageGuide text="Pilih sesi ujian untuk melihat daftar mahasiswa di kelas tersebut. Anda bisa menggunakan tombol 'Auto-Detect dari Sesi Ujian' untuk menandai otomatis mahasiswa yang sudah login dan mengerjakan ujian. Klik 'Cetak Berita Acara' untuk mengunduh format PDF yang siap dicetak dan ditandatangani." />
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Manajemen Absensi Ujian</h1>
          <p className="text-slate-500">Absensi otomatis terdeteksi dari data sesi ujian mahasiswa.</p>
        </div>

        {/* Pilih Ujian */}
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <label className="block text-sm font-medium text-slate-700 mb-2">Pilih Sesi Ujian</label>
          <select
            className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:border-[#aa3bff]"
            value={selectedExam?.id || ''}
            onChange={e => handleSelectExam(e.target.value)}
          >
            <option value="">-- Pilih Ujian --</option>
            {exams.map(e => (
              <option key={e.id} value={e.id}>
                {e.title} • {e.course_name} ({e.kelas?.join(', ') || '-'}) • {e.room || 'Tanpa Ruangan'}
              </option>
            ))}
          </select>
        </div>

        {selectedExam && (
          <>
            {/* Kartu Rekap & Aksi */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                <div className="bg-blue-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-blue-700">{students.length}</div>
                  <div className="text-xs text-blue-500 font-medium">Total Mahasiswa</div>
                </div>
                <div className="bg-emerald-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-emerald-700">{stats.hadir}</div>
                  <div className="text-xs text-emerald-500 font-medium">Hadir</div>
                </div>
                <div className="bg-amber-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-amber-700">{stats.sakit + stats.izin}</div>
                  <div className="text-xs text-amber-500 font-medium">Sakit / Izin</div>
                </div>
                <div className="bg-red-50 rounded-lg p-3 text-center">
                  <div className="text-2xl font-bold text-red-700">{stats.alpa}</div>
                  <div className="text-xs text-red-500 font-medium">Alpa / Tidak Hadir</div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Tahun Akademik</label>
                  <input
                    className="w-full p-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#aa3bff]"
                    value={tahunAkademik}
                    onChange={e => setTahunAkademik(e.target.value)}
                    placeholder="Contoh: 2025/2026 Genap"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Catatan Laporan (untuk Berita Acara)</label>
                  <input
                    className="w-full p-2 border border-slate-200 rounded-lg text-sm outline-none focus:border-[#aa3bff]"
                    value={catatan}
                    onChange={e => setCatatan(e.target.value)}
                    placeholder="Hal-hal yang perlu dilaporkan selama ujian..."
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={autoDetectFromSessions}
                  disabled={autoDetecting}
                  className="px-4 py-2 bg-emerald-600 text-white rounded-lg font-bold flex items-center gap-2 hover:bg-emerald-700 transition disabled:opacity-50"
                >
                  {autoDetecting ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />}
                  Auto-Detect dari Sesi Ujian
                </button>
                <button
                  onClick={saveAttendance}
                  disabled={saving}
                  className="px-4 py-2 bg-[#aa3bff] text-white rounded-lg font-bold flex items-center gap-2 hover:bg-[#9024e6] transition disabled:opacity-50"
                >
                  {saving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  Simpan Absensi
                </button>
                <button
                  onClick={generatePDF}
                  className="px-4 py-2 bg-slate-800 text-white rounded-lg font-bold flex items-center gap-2 hover:bg-slate-700 transition"
                >
                  <Printer size={16} /> Cetak Berita Acara (PDF)
                </button>
              </div>
            </div>

            {/* Tabel Absensi */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50">
                <h2 className="font-bold text-slate-800">Daftar Mahasiswa: Kelas {selectedExam.kelas?.join(', ')}</h2>
                <p className="text-xs text-slate-500">
                  Total {students.length} mahasiswa • Klik &quot;Auto-Detect&quot; untuk mengisi absensi otomatis dari sesi ujian
                </p>
              </div>
              <div className="overflow-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 border-b border-slate-200 text-sm sticky top-0 z-10">
                    <tr>
                      <th className="p-4 font-medium text-slate-600 w-12 text-center">No</th>
                      <th className="p-4 font-medium text-slate-600">NIM / Nama Mahasiswa</th>
                      <th className="p-4 font-medium text-slate-600 w-28">Kelas</th>
                      <th className="p-4 font-medium text-slate-600">Keterangan Kehadiran</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {loading ? (
                      <tr><td colSpan={4} className="p-10 text-center text-slate-500"><Loader2 className="animate-spin mx-auto" /></td></tr>
                    ) : students.length === 0 ? (
                      <tr><td colSpan={4} className="p-10 text-center text-slate-500">Tidak ada mahasiswa di kelas ini.</td></tr>
                    ) : (
                      students.map((s, i) => (
                        <tr key={s.uid} className={`hover:bg-slate-50 ${
                          attendance[s.uid] === 'hadir' ? 'bg-emerald-50/30' : ''
                        }`}>
                          <td className="p-4 text-center text-slate-500">{i + 1}</td>
                          <td className="p-4">
                            <div className="font-bold text-slate-800">{s.full_name}</div>
                            <div className="text-xs text-slate-500">{s.nim_nip || '-'}</div>
                          </td>
                          <td className="p-4 text-slate-600">{s.class_name || '-'}</td>
                          <td className="p-4">
                            <div className="flex gap-2">
                              {['hadir', 'sakit', 'izin', 'alpa'].map(st => (
                                <label key={st} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-bold cursor-pointer transition ${
                                  attendance[s.uid] === st
                                    ? (st === 'hadir' ? 'bg-emerald-100 border-emerald-300 text-emerald-700' :
                                       st === 'alpa'  ? 'bg-red-100 border-red-300 text-red-700' :
                                       'bg-amber-100 border-amber-300 text-amber-700')
                                    : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                                }`}>
                                  <input
                                    type="radio"
                                    className="hidden"
                                    checked={attendance[s.uid] === st}
                                    onChange={() => handleAttendanceChange(s.uid, st)}
                                  />
                                  {attendance[s.uid] === st && <CheckCircle2 size={12} />}
                                  {st.toUpperCase()}
                                </label>
                              ))}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
};
