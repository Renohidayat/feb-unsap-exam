import { useEffect, useState } from 'react';
import { collection, query, getDocs, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { FileText, FileSpreadsheet } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { PageGuide } from '../components/ui/PageGuide';

export const RecapPage = () => {
  const { profile } = useAuth();
  const [exams, setExams] = useState<any[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchExams = async () => {
      try {
        let q = query(collection(db, 'exams'), where('status', 'in', ['active', 'completed']));
        if (profile?.role === 'dosen') {
          q = query(collection(db, 'exams'), where('lecturer_uid', '==', profile.uid), where('status', 'in', ['active', 'completed']));
        }
        const snap = await getDocs(q);
        setExams(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error(err);
      }
    };
    fetchExams();
  }, [profile]);

  useEffect(() => {
    if (!selectedExamId) return;
    const fetchSubmissions = async () => {
      setLoading(true);
      try {
        // Ambil semua sesi (submitted + completed) agar pilgan yang auto-grade juga masuk
        const snap = await getDocs(
          query(
            collection(db, 'exam_sessions'),
            where('examId', '==', selectedExamId),
            where('status', 'in', ['submitted', 'completed'])
          )
        );
        const mapped = snap.docs.map(d => {
          const data = d.data();
          const nilaiAkhir = data.nilai_akhir ?? data.total_score ?? null;
          return {
            id: d.id,
            student_name: data.studentName || data.name || data.userId || '-',
            student_nim: data.nim || data.userId || '-',
            kelas: data.className || data.kelas || '-',
            submitted_at: data.submittedAt || data.endTime || data.startTime || null,
            total_score: data.total_score ?? null,
            nilai_akhir: nilaiAkhir,
            max_score: data.max_score ?? null,
            grading_status: data.grading_status || 'belum_dinilai',
            nilai_published: data.nilai_published || false,
            violation_count: data.violationCount || data.total_violations || 0,
            platform: data.platform || '-',
          };
        });
        const sorted = [...mapped].sort((a: any, b: any) => (a.student_nim || '').localeCompare(b.student_nim || ''));
        setSubmissions(sorted);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSubmissions();
  }, [selectedExamId]);

  // Gunakan nilai_akhir jika ada, fallback ke total_score
  const scores = submissions.map(s => s.nilai_akhir ?? s.total_score ?? 0);
  const totalStudents = scores.length;
  const mean = totalStudents > 0 ? (scores.reduce((a, b) => a + b, 0) / totalStudents).toFixed(1) : 0;
  const maxScore = totalStudents > 0 ? Math.max(...scores) : 0;
  const minScore = totalStudents > 0 ? Math.min(...scores) : 0;

  const sortedScores = [...scores].sort((a, b) => a - b);
  const median = totalStudents === 0 ? 0 :
    totalStudents % 2 === 0 ?
    ((sortedScores[totalStudents/2 - 1] + sortedScores[totalStudents/2]) / 2).toFixed(1) :
    sortedScores[Math.floor(totalStudents/2)].toFixed(1);

  // Helper: konversi nilai ke huruf
  const toGradeLetter = (n: number) => {
    if (n >= 80) return 'A';
    if (n >= 70) return 'B';
    if (n >= 60) return 'C';
    if (n >= 50) return 'D';
    return 'E';
  };

  // Distribution Data (A: 80-100, B: 70-79, C: 60-69, D: 50-59, E: <50)
  const distribution = [
    { grade: 'A (80-100)', count: scores.filter(s => s >= 80).length, fill: '#4caf50' },
    { grade: 'B (70-79)', count: scores.filter(s => s >= 70 && s < 80).length, fill: '#2196f3' },
    { grade: 'C (60-69)', count: scores.filter(s => s >= 60 && s < 70).length, fill: '#ff9800' },
    { grade: 'D (50-59)', count: scores.filter(s => s >= 50 && s < 60).length, fill: '#ff5722' },
    { grade: 'E (<50)', count: scores.filter(s => s < 50).length, fill: '#f44336' },
  ];

  const finalizedCount = submissions.filter(s => s.grading_status === 'finalized').length;
  const publishedCount = submissions.filter(s => s.nilai_published).length;

  const exportExcel = () => {
    if (submissions.length === 0) return;
    const examDoc = exams.find(e => e.id === selectedExamId);
    const examName = examDoc?.title || 'Rekap_Nilai';
    const worksheet = XLSX.utils.json_to_sheet(submissions.map((s, i) => ({
      'No': i + 1,
      'NIM': s.student_nim,
      'Nama': s.student_name,
      'Kelas': s.kelas || '-',
      'Platform': s.platform || '-',
      'Waktu Kumpul': s.submitted_at?.toDate ? s.submitted_at.toDate().toLocaleString('id-ID') : '-',
      'Pelanggaran': s.violation_count || 0,
      'Nilai Akhir (0-100)': s.nilai_akhir ?? s.total_score ?? '-',
      'Huruf': s.nilai_akhir != null ? toGradeLetter(s.nilai_akhir) : '-',
      'Status Koreksi': s.grading_status === 'finalized' ? 'Final' : s.grading_status === 'graded' ? 'Draft' : 'Belum Dinilai',
      'Nilai Dipublikasi': s.nilai_published ? 'Ya' : 'Tidak',
    })));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Nilai');
    XLSX.writeFile(workbook, `Rekap_${examName.replace(/\s+/g,'_')}.xlsx`);
  };

  const exportPDF = () => {
    if (submissions.length === 0) return;
    const examDoc = exams.find(e => e.id === selectedExamId);
    const examName = examDoc?.title || 'Rekap_Nilai';
    const pdf = new jsPDF();
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(13);
    pdf.text('REKAPITULASI NILAI UJIAN', 105, 15, { align: 'center' });
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(10);
    pdf.text(examName, 105, 22, { align: 'center' });
    pdf.text(`Rata-rata: ${mean}  |  Median: ${median}  |  Tertinggi: ${maxScore}  |  Terendah: ${minScore}`, 14, 30);
    pdf.text(`Total Mahasiswa: ${totalStudents}  |  Sudah Dinilai: ${finalizedCount}  |  Nilai Dipublikasi: ${publishedCount}`, 14, 36);

    import('jspdf-autotable').then(({ default: autoTable }) => {
      autoTable(pdf, {
        startY: 42,
        head: [['No', 'NIM', 'Nama', 'Kelas', 'Nilai', 'Huruf', 'Pelanggaran', 'Status']],
        body: submissions.map((s, i) => [
          i + 1,
          s.student_nim,
          s.student_name,
          s.kelas || '-',
          s.nilai_akhir ?? s.total_score ?? '-',
          s.nilai_akhir != null ? toGradeLetter(s.nilai_akhir) : '-',
          s.violation_count || 0,
          s.grading_status === 'finalized' ? 'Final' : s.grading_status === 'graded' ? 'Draft' : 'Belum'
        ]),
        theme: 'grid',
        styles: { font: 'helvetica', fontSize: 9, cellPadding: 2.5 },
        headStyles: { fillColor: [26, 35, 126], textColor: 255, fontStyle: 'bold' },
        columnStyles: {
          0: { cellWidth: 10, halign: 'center' },
          4: { halign: 'center', cellWidth: 15 },
          5: { halign: 'center', cellWidth: 12 },
          6: { halign: 'center', cellWidth: 20 },
        },
        alternateRowStyles: { fillColor: [245, 247, 255] },
      });
      pdf.save(`Rekap_${examName.replace(/\s+/g,'_')}.pdf`);
    });
  };

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <PageGuide text="Lihat statistik nilai mahasiswa secara keseluruhan, mulai dari rata-rata, median, hingga jumlah mahasiswa yang lulus (A-C). Anda bisa mengekspor data ke Excel atau PDF sebagai laporan akhir." />
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Rekapitulasi Nilai</h1>
          <p className="text-slate-500">Statistik dan ekspor data nilai ujian.</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6 flex gap-4">
          <select 
            className="flex-1 p-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff]"
            value={selectedExamId}
            onChange={e => setSelectedExamId(e.target.value)}
          >
            <option value="">-- Pilih Ujian --</option>
            {exams.map(e => <option key={e.id} value={e.id}>{e.title} ({e.course_name})</option>)}
          </select>
          {selectedExamId && (
            <div className="flex gap-2">
              <button onClick={exportExcel} className="flex items-center gap-2 bg-emerald-500 text-white px-4 py-2 rounded-lg hover:bg-emerald-600 transition">
                <FileSpreadsheet size={18}/> Excel
              </button>
              <button onClick={exportPDF} className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition">
                <FileText size={18}/> PDF
              </button>
            </div>
          )}
        </div>

        {selectedExamId && !loading && submissions.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
              <div className="text-sm text-slate-500 mb-1">Rata-rata Kelas</div>
              <div className="text-4xl font-bold text-[#aa3bff]">{mean}</div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col items-center justify-center">
              <div className="text-sm text-slate-500 mb-1">Nilai Median</div>
              <div className="text-4xl font-bold text-slate-800">{median}</div>
            </div>
            <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex items-center justify-around">
              <div className="text-center">
                <div className="text-sm text-slate-500 mb-1">Tertinggi</div>
                <div className="text-3xl font-bold text-emerald-500">{maxScore}</div>
              </div>
              <div className="h-10 border-r border-slate-200"></div>
              <div className="text-center">
                <div className="text-sm text-slate-500 mb-1">Terendah</div>
                <div className="text-3xl font-bold text-red-500">{minScore}</div>
              </div>
            </div>
          </div>
        )}

        {selectedExamId && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-4 border-b border-slate-200 bg-slate-50">
                <h3 className="font-bold text-slate-800">Daftar Nilai Mahasiswa</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                   <thead>
                     <tr className="bg-slate-50 text-slate-600 text-sm border-b border-slate-200">
                       <th className="p-3 font-medium w-8 text-center">No</th>
                       <th className="p-3 font-medium">NIM &amp; Nama</th>
                       <th className="p-3 font-medium">Kelas</th>
                       <th className="p-3 font-medium text-center">Nilai</th>
                       <th className="p-3 font-medium text-center">Huruf</th>
                       <th className="p-3 font-medium text-center">Pelanggaran</th>
                       <th className="p-3 font-medium text-center">Status</th>
                       <th className="p-3 font-medium text-center">Dipublikasi</th>
                     </tr>
                   </thead>
                   <tbody>
                     {loading ? (
                       <tr><td colSpan={8} className="p-8 text-center text-slate-500">Memuat data...</td></tr>
                     ) : submissions.length === 0 ? (
                       <tr><td colSpan={8} className="p-8 text-center text-slate-500">Belum ada submission.</td></tr>
                     ) : (
                       submissions.map((s, i) => {
                         const nilaiNum = s.nilai_akhir ?? s.total_score ?? null;
                         const huruf = nilaiNum != null ? toGradeLetter(nilaiNum) : '-';
                         const hurufColor = huruf === 'A' ? 'text-emerald-600' : huruf === 'B' ? 'text-blue-600' : huruf === 'C' ? 'text-amber-600' : huruf === 'D' ? 'text-orange-600' : 'text-red-600';
                         return (
                         <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-50">
                           <td className="p-3 text-center text-slate-400 text-sm">{i+1}</td>
                           <td className="p-3">
                             <div className="font-bold text-slate-800 text-sm">{s.student_name}</div>
                             <div className="text-xs text-slate-500">{s.student_nim}</div>
                           </td>
                           <td className="p-3 text-sm text-slate-600">{s.kelas || '-'}</td>
                           <td className="p-3 text-center">
                             <span className="font-bold text-lg text-slate-800">{nilaiNum ?? '-'}</span>
                           </td>
                           <td className="p-3 text-center">
                             <span className={`font-bold text-lg ${hurufColor}`}>{huruf}</span>
                           </td>
                           <td className="p-3 text-center">
                             <span className={`px-2 py-1 rounded-full text-xs font-bold ${(s.violation_count || 0) > 0 ? 'bg-orange-100 text-orange-700' : 'bg-slate-100 text-slate-500'}`}>
                               {s.violation_count || 0}
                             </span>
                           </td>
                           <td className="p-3 text-center">
                             {s.grading_status === 'finalized' ? (
                               <span className="bg-emerald-100 text-emerald-700 text-xs font-bold px-2 py-1 rounded-full">Final</span>
                             ) : s.grading_status === 'graded' ? (
                               <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-1 rounded-full">Draft</span>
                             ) : (
                               <span className="bg-slate-100 text-slate-500 text-xs font-bold px-2 py-1 rounded-full">Belum</span>
                             )}
                           </td>
                           <td className="p-3 text-center">
                             {s.nilai_published
                               ? <span className="text-emerald-600 text-xs font-bold">&#10003; Ya</span>
                               : <span className="text-slate-400 text-xs">Tidak</span>}
                           </td>
                         </tr>
                         );
                       })
                     )}
                   </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 p-4 flex flex-col h-80">
              <h3 className="font-bold text-slate-800 mb-4">Distribusi Nilai</h3>
              {submissions.length > 0 ? (
                <div className="flex-1 min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={distribution} layout="vertical" margin={{top: 0, right: 0, left: 20, bottom: 0}}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="grade" type="category" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#64748b'}} />
                      <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                      <Bar dataKey="count" fill="#aa3bff" radius={[0, 4, 4, 0]} barSize={20} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-slate-400">Tidak ada data</div>
              )}
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
