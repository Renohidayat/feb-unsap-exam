import { useEffect, useState } from 'react';
import { collection, query, getDocs, doc, updateDoc, Timestamp, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { AdminLayout } from '../components/layout/AdminLayout';
import { useAuth } from '../contexts/AuthContext';
import { ChevronDown, ChevronUp, Save, CheckCircle } from 'lucide-react';
import { PageGuide } from '../components/ui/PageGuide';

interface Answer {
  id: string;
  question_index: number;
  question_text_snapshot: string;
  answer_text: string;
  max_score: number;
  score?: number;
  feedback?: string;
}

export const GradingPage = () => {
  const { profile } = useAuth();
  const [exams, setExams] = useState<any[]>([]);
  const [selectedExamId, setSelectedExamId] = useState('');
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [expandedSubmission, setExpandedSubmission] = useState<string | null>(null);
  const [answersMap, setAnswersMap] = useState<Record<string, Answer[]>>({});
  
  // Local state for grading inputs
  const [gradingState, setGradingState] = useState<Record<string, { score: number | string, feedback: string }>>({});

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
        const qSnap = await getDocs(query(collection(db, 'exam_sessions'), where('examId', '==', selectedExamId), where('status', '==', 'completed')));
        const docs = qSnap.docs.map(d => ({ id: d.id, ...d.data() })) as any[];

        // Ambil juga jawaban dari sub-collection (untuk Android)
        const submissionsWithSubCollectionAnswers = await Promise.all(docs.map(async (docData) => {
          let mergedAnswers = { ...(docData.answers || {}) };
          
          try {
            const ansSubQ = await getDocs(collection(db, 'exam_sessions', docData.id, 'answers'));
            ansSubQ.forEach(ansDoc => {
              const ansData = ansDoc.data();
              if (ansData.question_id && ansData.answer) {
                mergedAnswers[ansData.question_id] = ansData.answer;
              }
            });
          } catch (subErr) {
            console.warn('Gagal fetch subcollection answers untuk', docData.id, subErr);
          }

          return {
            ...docData,
            student_name: docData.studentName || docData.name || docData.userId,
            student_nim: docData.nim || docData.userId,
            submitted_at: docData.endTime || docData.startTime || null,
            answers: mergedAnswers
          };
        }));

        setSubmissions(submissionsWithSubCollectionAnswers);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchSubmissions();
  }, [selectedExamId]);

  const loadAnswers = async (submissionId: string) => {
    if (expandedSubmission === submissionId) {
      setExpandedSubmission(null);
      return;
    }
    setExpandedSubmission(submissionId);
    
    if (!answersMap[submissionId]) {
      try {
        const examDoc = exams.find(e => e.id === selectedExamId);
        const examQuestions: any[] = examDoc?.questions || [];

        // Ambil jawaban dari field `answers` di dokumen exam_sessions
        const submission = submissions.find(s => s.id === submissionId);
        const rawAnswers: Record<string, any> = submission?.answers || {};

        // Ambil grading tersimpan dari subcollection (jika ada)
        let gradingData: Record<string, any> = {};
        try {
          const gradingSnap = await getDocs(collection(db, `exam_sessions/${submissionId}/answers`));
          gradingSnap.docs.forEach(d => { gradingData[d.id] = d.data(); });
        } catch(_) {}

        // Bangun daftar jawaban berdasarkan soal ujian
        const ansData: Answer[] = examQuestions.map((q: any, idx: number) => {
          const qId = q.id;
          const qIndexKey = `q_${idx}`;
          const qNumberKey = q.nomor?.toString();
          const rawIndexKey = `${idx}`;

          // Coba ambil jawaban berdasarkan berbagai kemungkinan format key (Android / iOS / Web)
          const answerText = rawAnswers[qIndexKey] ?? rawAnswers[qId] ?? rawAnswers[rawIndexKey] ?? rawAnswers[qNumberKey] ?? '';
          const saved = gradingData[qId] || gradingData[qIndexKey] || {};
          
          return {
            id: qId || qIndexKey,
            question_index: idx,
            question_text_snapshot: q.teks_soal || '',
            answer_text: typeof answerText === 'string' ? answerText : JSON.stringify(answerText),
            max_score: q.bobot || 10,
            score: saved.score ?? undefined,
            feedback: saved.feedback || '',
            tipe: q.tipe || 'essay',
            gambar_url: q.gambar_url || null,
            pilihan: q.pilihan || null,
            kunci: q.kunci_jawaban || null,
          } as any;
        });

        // Initialize grading state
        const newGradingState = { ...gradingState };
        ansData.forEach(ans => {
          newGradingState[`${submissionId}_${ans.id}`] = {
            score: ans.score ?? 0,
            feedback: ans.feedback || ''
          };
        });
        setGradingState(newGradingState);
        setAnswersMap(prev => ({ ...prev, [submissionId]: ansData }));
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleScoreChange = (submissionId: string, answerId: string, score: number | string) => {
    setGradingState(prev => ({
      ...prev,
      [`${submissionId}_${answerId}`]: { ...prev[`${submissionId}_${answerId}`], score }
    }));
  };

  const handleFeedbackChange = (submissionId: string, answerId: string, feedback: string) => {
    setGradingState(prev => ({
      ...prev,
      [`${submissionId}_${answerId}`]: { ...prev[`${submissionId}_${answerId}`], feedback }
    }));
  };

  const saveGrades = async (submissionId: string, finalize: boolean = false) => {
    try {
      const answers = answersMap[submissionId];
      if (!answers) return;

      const examDoc = exams.find(e => e.id === selectedExamId);
      const examQuestions: any[] = examDoc?.questions || [];

      let totalScore = 0;
      let maxPossible = 0;

      // Hitung total bobot soal non-pilgan (yang perlu dinilai manual)
      // Pilgan sudah otomatis dinilai
      const gradeUpdates: Record<string, any> = {};

      for (const ans of answers as any[]) {
        const grade = gradingState[`${submissionId}_${ans.id}`];
        const q = examQuestions[ans.question_index];
        const bobot = ans.max_score || q?.bobot || 0;
        maxPossible += bobot;

        if (false) {
          // Auto-grade pilgan disable karena dinilai manual
        } else {
          // Manual grade untuk essay/perhitungan/uraian
          const s = Number(grade?.score) || 0;
          totalScore += s;
          gradeUpdates[ans.id] = {
            score: s,
            feedback: grade?.feedback || '',
            graded_by: profile?.uid,
            graded_at: Timestamp.now()
          };
        }
      }

      // Simpan grading ke subcollection answers
      const { setDoc, doc: fsDoc } = await import('firebase/firestore');
      for (const [answerId, gradeData] of Object.entries(gradeUpdates)) {
        await setDoc(fsDoc(db, `exam_sessions/${submissionId}/answers`, answerId), gradeData, { merge: true });
      }

      // Hitung nilai akhir (skala 0-100)
      const nilaiAkhir = maxPossible > 0 ? Math.round((totalScore / maxPossible) * 100) : 0;

      // Update exam_sessions
      await updateDoc(doc(db, 'exam_sessions', submissionId), {
        total_score: totalScore,
        nilai_akhir: nilaiAkhir,
        max_score: maxPossible,
        grading_status: finalize ? 'finalized' : 'graded',
        nilai_published: finalize,
        graded_by: profile?.uid,
        graded_at: Timestamp.now()
      });

      // Update local state
      setSubmissions(prev => prev.map(s => s.id === submissionId ? {
        ...s,
        total_score: totalScore,
        nilai_akhir: nilaiAkhir,
        grading_status: finalize ? 'finalized' : 'graded',
        nilai_published: finalize,
      } : s));

      alert(finalize
        ? `Penilaian dikunci. Nilai ${nilaiAkhir} akan tampil di dashboard mahasiswa.`
        : `Nilai disimpan sementara. Total: ${totalScore}/${maxPossible} (${nilaiAkhir}).`);
    } catch (err) {
      console.error(err);
      alert('Gagal menyimpan nilai');
    }
  };

  return (
    <AdminLayout>
      <div className="p-6 h-full overflow-y-auto">
        <PageGuide text="Di halaman ini Anda dapat memberikan nilai untuk soal bertipe non-pilihan ganda (Essay, Perhitungan, Uraian Singkat). Pilihan Ganda sudah dinilai otomatis oleh sistem. Klik nama mahasiswa untuk melihat jawabannya. Jika sudah selesai, klik 'Finalisasi Nilai' agar rekapitulasi tersimpan permanen." />
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Penilaian & Koreksi</h1>
          <p className="text-slate-500">Berikan nilai untuk jawaban esai mahasiswa.</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4 mb-6 flex gap-4">
          <select 
            className="flex-1 p-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff]"
            value={selectedExamId}
            onChange={e => setSelectedExamId(e.target.value)}
          >
            <option value="">-- Pilih Ujian untuk Dinilai --</option>
            {exams.map(e => <option key={e.id} value={e.id}>{e.title} ({e.course_name})</option>)}
          </select>
        </div>

        {selectedExamId && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <h3 className="font-bold text-slate-800">Daftar Hasil Ujian ({submissions.length} Submit)</h3>
            </div>
            
            {loading ? (
              <div className="p-8 text-center text-slate-500">Memuat data...</div>
            ) : submissions.length === 0 ? (
              <div className="p-8 text-center text-slate-500">Belum ada mahasiswa yang mengumpulkan ujian ini.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {submissions.map(sub => {
                  const isExpanded = expandedSubmission === sub.id;
                  const answers = answersMap[sub.id] || [];
                  const isFinalized = sub.grading_status === 'finalized';

                  return (
                    <div key={sub.id} className="flex flex-col">
                      {/* Submission Header Row */}
                      <div 
                        className={`p-4 flex items-center justify-between cursor-pointer hover:bg-slate-50 transition ${isExpanded ? 'bg-slate-50' : ''}`}
                        onClick={() => loadAnswers(sub.id)}
                      >
                        <div className="flex-1">
                          <div className="font-bold text-slate-800">{sub.student_name}</div>
                          <div className="text-sm text-slate-500">{sub.student_nim} • Submit: {sub.submitted_at?.toDate().toLocaleString('id-ID')}</div>
                        </div>
                        <div className="flex items-center gap-6">
                          <div className="text-center">
                            <div className="text-xs text-slate-500">Total Skor</div>
                            <div className="font-bold text-lg text-slate-800">{sub.total_score !== undefined ? sub.total_score : '-'}</div>
                          </div>
                          <div>
                            {isFinalized ? (
                              <span className="bg-emerald-100 text-emerald-700 px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1"><CheckCircle size={12}/> Final</span>
                            ) : sub.grading_status === 'graded' ? (
                              <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-xs font-bold">Ternilai Sebagian</span>
                            ) : (
                              <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-xs font-bold">Belum Dinilai</span>
                            )}
                          </div>
                          <div className="text-slate-400">
                            {isExpanded ? <ChevronUp /> : <ChevronDown />}
                          </div>
                        </div>
                      </div>

                      {/* Answers Expanded View */}
                      {isExpanded && (
                        <div className="p-6 bg-slate-50 border-t border-slate-100 space-y-6">
                          {answers.length === 0 ? (
                            <div className="text-center text-slate-500">Memuat jawaban...</div>
                          ) : (
                            answers.map((ans, _idx) => {
                              const gradeKey = `${sub.id}_${ans.id}`;
                              const grade = gradingState[gradeKey] || { score: 0, feedback: '' };

                              return (
                                <div key={ans.id} className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                                  <div className="mb-4">
                                    <div className="flex items-center gap-2 mb-2">
                                      <span className="text-sm font-semibold text-slate-500">Soal {ans.question_index + 1}</span>
                                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                        (ans as any).tipe === 'pilgan' ? 'bg-blue-100 text-blue-700' :
                                        (ans as any).tipe === 'perhitungan' ? 'bg-orange-100 text-orange-700' :
                                        'bg-purple-100 text-purple-700'
                                      }`}>{((ans as any).tipe || 'essay').toUpperCase()}</span>
                                      <span className="text-xs text-slate-400 ml-auto">Bobot: {ans.max_score}</span>
                                    </div>
                                    <p className="text-slate-800 font-medium whitespace-pre-wrap">{ans.question_text_snapshot}</p>
                                    {/* Gambar soal dari Cloudinary */}
                                    {(ans as any).gambar_url && (
                                      <img src={(ans as any).gambar_url} alt="Gambar soal"
                                        className="mt-3 max-h-48 rounded-lg border border-slate-200 object-contain"
                                        onError={(e) => (e.currentTarget.style.display = 'none')} />
                                    )}
                                  </div>

                                  {/* Jawaban pilgan: tampilkan pilihan + highlight */}
                                  {(ans as any).tipe === 'pilgan' && (ans as any).pilihan ? (
                                    <div className="mb-4">
                                      <div className="text-xs font-bold text-slate-400 mb-2 uppercase">Pilihan Jawaban:</div>
                                      <div className="grid grid-cols-2 gap-2">
                                        {['a','b','c','d'].map(opt => {
                                          const pil = (ans as any).pilihan;
                                          if (!pil?.[opt]) return null;
                                          const isJawaban = ans.answer_text?.toLowerCase() === opt;
                                          const isKunci = (ans as any).kunci?.toLowerCase() === opt;
                                          return (
                                            <div key={opt} className={`p-2 rounded-lg border text-sm ${
                                              isKunci && isJawaban ? 'bg-emerald-100 border-emerald-400 font-bold' :
                                              isKunci ? 'bg-emerald-50 border-emerald-300' :
                                              isJawaban ? 'bg-red-100 border-red-400 font-bold' :
                                              'bg-white border-slate-200'
                                            }`}>
                                              <strong className="uppercase">{opt}.</strong> {pil[opt]}
                                              {isJawaban && <span className="ml-1 text-xs">(Jawaban)</span>}
                                              {isKunci && !isJawaban && <span className="ml-1 text-xs text-emerald-700">(Kunci)</span>}
                                            </div>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="mb-4 p-4 bg-slate-50 rounded-lg border border-slate-100">
                                      <div className="text-xs font-bold text-slate-400 mb-2 uppercase">Jawaban Mahasiswa:</div>
                                      <p className="text-slate-700 whitespace-pre-wrap">{ans.answer_text || <span className="italic text-slate-400">Tidak dijawab</span>}</p>
                                    </div>
                                  )}

                                  {/* Grading Form */}
                                  <div className="flex gap-4 border-t border-slate-100 pt-4">
                                    <div className="w-1/4">
                                      <label className="block text-xs font-bold text-slate-500 mb-1">Nilai (0 - {ans.max_score || 100})</label>
                                      <input
                                        type="number"
                                        min="0"
                                        max={ans.max_score || 100}
                                        disabled={isFinalized}
                                        value={grade.score}
                                        onChange={e => handleScoreChange(sub.id, ans.id, e.target.value === '' ? '' : parseInt(e.target.value) || 0)}
                                        className="w-full p-2 text-lg font-bold text-center border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff] disabled:bg-slate-100"
                                      />
                                    </div>
                                    <div className="flex-1">
                                      <label className="block text-xs font-bold text-slate-500 mb-1">Komentar / Feedback</label>
                                      <textarea
                                        disabled={isFinalized}
                                        rows={2}
                                        value={grade.feedback}
                                        onChange={e => handleFeedbackChange(sub.id, ans.id, e.target.value)}
                                        placeholder="Tambahkan catatan untuk mahasiswa..."
                                        className="w-full p-2 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-[#aa3bff] disabled:bg-slate-100 text-sm"
                                      />
                                    </div>
                                  </div>
                                </div>
                              );
                            })
                          )}

                          {!isFinalized && answers.length > 0 && (
                            <div className="flex justify-end gap-3 pt-4">
                              <button onClick={() => saveGrades(sub.id, false)} className="px-6 py-2 bg-white border border-[#aa3bff] text-[#aa3bff] font-bold rounded-lg hover:bg-[#aa3bff]/5 transition flex items-center gap-2">
                                <Save size={16} /> Simpan Draft
                              </button>
                              <button onClick={() => saveGrades(sub.id, true)} className="px-6 py-2 bg-[#aa3bff] text-white font-bold rounded-lg hover:bg-opacity-90 transition flex items-center gap-2 shadow-lg shadow-[#aa3bff]/30">
                                <CheckCircle size={16} /> Finalisasi Nilai
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </AdminLayout>
  );
};
