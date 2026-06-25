import { useEffect, useState } from 'react';
import { collection, query, getDocs, doc, setDoc, Timestamp, where, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { Loader2, Printer, Save, CheckCircle2, RefreshCw } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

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
          where('status', 'in', ['active', 'completed', 'scheduled']),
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
      const usersQuery = jurusanExam
        ? query(collection(db, 'users'), where('role', '==', 'student'), where('jurusan', '==', jurusanExam))
        : query(collection(db, 'users'), where('role', '==', 'student'));
      const snap = await getDocs(usersQuery);
      let stds: Student[] = snap.docs.map(d => ({
        uid: d.id,
        full_name: d.data().full_name || d.data().name || '-',
        nim_nip: d.data().nim_nip || d.data().nim || '-',
        class_name: d.data().class_name || d.data().kelas || '-',
      }));
      if (exam.kelas?.length > 0) {
        const kelasNorm = exam.kelas.map(k => k.trim().toUpperCase());
        stds = stds.filter(s => kelasNorm.includes((s.class_name || '').trim().toUpperCase()));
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
      alert('Gagal mengambil data mahasiswa');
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
      alert(`Auto-detect selesai: ${hadirCount} mahasiswa terdeteksi hadir.`);
    } catch (e) {
      console.error(e);
      alert('Gagal auto-detect absensi');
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
      alert('Absensi berhasil disimpan!');
    } catch (e) {
      console.error(e);
      alert('Gagal menyimpan absensi');
    } finally {
      setSaving(false);
    }
  };

  const generatePDF = () => {
    if (!selectedExam) return;
    const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const date = selectedExam.start_time?.toDate ? selectedExam.start_time.toDate() : new Date();
    const W = 210, mL = 20, mR = 20, cW = W - mL - mR;

    // KOP SURAT
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(15);
    pdf.text('UNIVERSITAS SEBELAS APRIL', W/2, 16, { align: 'center' });
    pdf.setFontSize(13);
    pdf.text('FAKULTAS EKONOMI DAN BISNIS', W/2, 23, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.text('Alamat: Jalan Angkrek Situ No. 19 Sumedang  Telp. (0261) 202911  Fax. (0261) 210223', W/2, 29, { align: 'center' });
    pdf.text('Website: www.feb.unsap.ac.id    Email: info@feb.unsap.ac.id', W/2, 34, { align: 'center' });
    pdf.setLineWidth(1.2);
    pdf.line(mL, 37, W-mR, 37);
    pdf.setLineWidth(0.3);
    pdf.line(mL, 38.5, W-mR, 38.5);

    // JUDUL
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text('BERITA ACARA', W/2, 48, { align: 'center' });
    pdf.setFontSize(11);
    pdf.text('UJIAN AKHIR SEMESTER (UAS)', W/2, 55, { align: 'center' });

    // PENGANTAR
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    const intro = 'KAMI PENGAWAS UJIAN AKHIR SEMESTER (UAS) BIDANG ILMU EKONOMI PADA FAKULTAS EKONOMI DAN BISNIS UNSAP, MENYATAKAN BAHWA :';
    const introLines = pdf.splitTextToSize(intro, cW);
    pdf.text(introLines, mL, 63);

    // DATA UJIAN
    const cLabel = mL, cColon = mL+62, cVal = mL+66;
    let y = 63 + introLines.length * 5 + 2;
    const jurusan = selectedExam.jurusan || selectedExam.prodi || '-';
    const tingkat = selectedExam.tingkat || '-';
    const rows: [string, string][] = [
      ['MATA UJIAN',        selectedExam.course_name || selectedExam.title || '-'],
      ['KELAS',             selectedExam.kelas?.join(', ') || '-'],
      ['JURUSAN',           jurusan],
      ['DISELENGGARAKAN DI','Kampus Fakultas Ekonomi Dan Bisnis Unsap'],
      ['PADA HARI',         formatHariTanggal(date)],
      ['RUANG',             selectedExam.room || '-'],
      ['WAKTU',             formatWaktu(date, selectedExam.duration_minutes)],
      ['TAHUN AKADEMIK',    tahunAkademik || '-'],
      ['TINGKAT / SEMESTER',tingkat],
    ];
    pdf.setFontSize(9.5);
    rows.forEach(([label, value]) => {
      pdf.setFont('helvetica', 'bold');
      pdf.text(label, cLabel, y);
      pdf.setFont('helvetica', 'normal');
      pdf.text(':', cColon, y);
      pdf.text(value, cVal, y);
      y += 6.5;
    });

    // CATATAN
    y += 2;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.text('HAL-HAL YANG PERLU DILAPORKAN SELAMA UJIAN BERLANGSUNG:', mL, y);
    y += 5;
    pdf.setFont('helvetica', 'normal');
    pdf.setLineWidth(0.3);
    pdf.rect(mL, y, cW, 20);
    if (catatan) pdf.text(pdf.splitTextToSize(catatan, cW-4), mL+2, y+5);
    y += 24;

    // PENUTUP
    const penutup = 'DEMIKIAN BERITA ACARA INI KAMI BUAT DENGAN SEBENARNYA UNTUK DIKETAHUI DAN DIPERGUNAKAN SEPERLUNYA.';
    const penutupLines = pdf.splitTextToSize(penutup, cW);
    pdf.setFontSize(9.5);
    pdf.text(penutupLines, mL, y);
    y += penutupLines.length * 5 + 6;

    // REKAP & TTD
    let hadir = 0, tidakHadir = 0;
    students.forEach(s => { if (attendance[s.uid] === 'hadir') hadir++; else tidakHadir++; });
    const mid = W/2;

    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.text(`JUMLAH MAHASISWA   ( ${students.length} )`, mL, y);
    pdf.setFont('helvetica', 'normal');
    pdf.text(`HADIR                           ( ${hadir} )`, mL, y+7);
    pdf.text(`TIDAK HADIR                  ( ${tidakHadir} )`, mL, y+14);

    pdf.setFont('helvetica', 'bold');
    pdf.text('NAMA DAN PARAF PENGAWAS :', mid+5, y);
    pdf.setFont('helvetica', 'normal');
    const sv = selectedExam.supervisor_name || '.....................';
    pdf.text(`1.  ${sv}`, mid+5, y+7);
    pdf.text('    ( .................. )', mid+5, y+13);
    pdf.text('2.  .....................', mid+5, y+21);
    pdf.text('    ( .................. )', mid+5, y+27);

    // HALAMAN 2: DAFTAR HADIR
    pdf.addPage();
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(12);
    pdf.text('DAFTAR HADIR UJIAN AKHIR SEMESTER', W/2, 15, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9);
    pdf.text(
      `Mata Ujian: ${selectedExam.course_name}  |  Kelas: ${selectedExam.kelas?.join(', ')}  |  Tanggal: ${formatHariTanggal(date)}`,
      W/2, 21, { align: 'center' }
    );
    autoTable(pdf, {
      startY: 26,
      head: [['No','NIM','Nama Mahasiswa','Kelas','Keterangan','Tanda Tangan']],
      body: students.map((s, i) => [
        i+1, s.nim_nip||'-', s.full_name||'-', s.class_name||'-',
        (attendance[s.uid]||'alpa').toUpperCase(), ''
      ]),
      theme: 'grid',
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.5 },
      headStyles: { fillColor: [26,35,126], textColor: 255, fontStyle: 'bold' },
      columnStyles: {
        0: { cellWidth: 10, halign: 'center' },
        4: { halign: 'center', cellWidth: 22 },
        5: { cellWidth: 32 },
      },
      alternateRowStyles: { fillColor: [245,247,255] },
      margin: { left: mL, right: mR },
    });

    pdf.save(`BeritaAcara_${(selectedExam.course_name||'Ujian').replace(/\s+/g,'_')}_${date.getFullYear()}.pdf`);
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
