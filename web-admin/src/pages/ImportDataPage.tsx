import React, { useState } from 'react';
import { AdminLayout } from '../components/layout/AdminLayout';
import { Upload, FileText, CheckCircle2, AlertCircle, Loader2, HelpCircle } from 'lucide-react';
import Papa from 'papaparse';
import { db } from '../lib/firebase';
import { writeBatch, doc, serverTimestamp, collection, query, where, getDocs, arrayUnion } from 'firebase/firestore';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, createUserWithEmailAndPassword, signOut } from 'firebase/auth';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyC3YsUn-001ySM3KiIMTHBbU9N4hLA9jaQ",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "feb-unsap-exam.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "feb-unsap-exam",
};

// Use secondary app to create auth users without logging out admin
const secondaryApp = getApps().length > 1 ? getApp("SecondaryApp") : initializeApp(firebaseConfig, "SecondaryApp");
const secondaryAuth = getAuth(secondaryApp);

type ImportType = 'dosen' | 'mahasiswa' | 'matakuliah';

const formatAuthError = (err: any): string => {
  const code = err?.code || '';
  const msg = err?.message || '';

  if (code === 'auth/operation-not-allowed' || msg.includes('OPERATION_NOT_ALLOWED')) {
    return 'Metode login "Email/Password" dinonaktifkan di Firebase Console. Silakan aktifkan di: Firebase Console -> Authentication -> Sign-in method -> Email/Password -> Aktifkan (Enabled).';
  }
  if (code === 'auth/email-already-in-use' || msg.includes('EMAIL_EXISTS')) {
    return 'Email sudah terdaftar di database Firebase.';
  }
  if (code === 'auth/weak-password' || msg.includes('WEAK_PASSWORD')) {
    return 'Kata sandi terlalu lemah (minimal harus 6 karakter).';
  }
  if (code === 'auth/invalid-email' || msg.includes('INVALID_EMAIL')) {
    return 'Format email tidak valid.';
  }
  return msg || err.toString();
};

export const ImportDataPage = () => {
  const [activeTab, setActiveTab] = useState<ImportType>('dosen');
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [errorLogs, setErrorLogs] = useState<string[]>([]);
  const [successMsg, setSuccessMsg] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setErrorLogs([]);
      setSuccessMsg('');
    }
  };

  const processDosen = async (data: any[]) => {
    const batch = writeBatch(db);
    let count = 0;
    const errors: string[] = [];

    for (const row of data) {
      const nip = (row.nuptk || row.nip)?.toString().trim();
      const nama = row.nama?.toString().trim();
      const email = row.email?.toString().trim();
      const jurusan = row.jurusan?.toString().trim();

      if (!nip || !nama || !email || !jurusan) {
        errors.push(`Baris gagal: Data tidak lengkap (${JSON.stringify(row)})`);
        continue;
      }

      // Pastikan password minimal 6 karakter
      let password = `${nip}@unsap`;
      if (password.length < 6) {
        password = `${nip}123456`.substring(0, 12);
      }

      try {
        const { user } = await createUserWithEmailAndPassword(secondaryAuth, email, password);
        
        const userRef = doc(db, 'users', user.uid);
        batch.set(userRef, {
          uid: user.uid,
          nim_nip: nip,
          full_name: nama,
          email: email,
          jurusan: jurusan,
          role: "dosen",
          is_active: true,
          created_at: serverTimestamp()
        });
        count++;
      } catch (err: any) {
        if (err.code === 'auth/email-already-in-use' || err.message?.includes('EMAIL_EXISTS')) {
          try {
            // Cari dokumen user berdasarkan email di Firestore untuk mendapatkan UID
            const q = query(collection(db, 'users'), where('email', '==', email));
            const qSnap = await getDocs(q);
            if (!qSnap.empty) {
              const existingDoc = qSnap.docs[0];
              batch.update(doc(db, 'users', existingDoc.id), {
                nim_nip: nip,
                full_name: nama,
                jurusan: jurusan,
                role: "dosen"
              });
              count++;
            } else {
              // Jika di auth terdaftar tapi di users tidak ada, beritahu admin
              errors.push(`Email ${email} sudah terdaftar di Firebase Auth, namun data profil Firestore tidak ditemukan untuk diupdate.`);
            }
          } catch (dbErr: any) {
            errors.push(`Gagal mengupdate profil dosen ${email}: ${dbErr.message}`);
          }
        } else {
          errors.push(`Gagal buat akun ${email}: ${formatAuthError(err)}`);
        }
      }
    }
    await signOut(secondaryAuth);
    if (count > 0) await batch.commit();
    return { count, errors };
  };

  const normalizeDate = (dateStr: string): string => {
    const cleaned = dateStr.trim().replace(/\s+/g, '');
    
    // Format YYYY-MM-DD atau YYYY/MM/DD
    const ymdMatch = cleaned.match(/^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$/);
    if (ymdMatch) {
      const y = ymdMatch[1];
      const m = ymdMatch[2].padStart(2, '0');
      const d = ymdMatch[3].padStart(2, '0');
      return `${d}/${m}/${y}`;
    }

    // Format DD-MM-YYYY atau DD.MM.YYYY atau DD/MM/YYYY
    const dmyMatch = cleaned.match(/^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$/);
    if (dmyMatch) {
      const d = dmyMatch[1].padStart(2, '0');
      const m = dmyMatch[2].padStart(2, '0');
      const y = dmyMatch[3];
      return `${d}/${m}/${y}`;
    }

    return cleaned;
  };

  const processMahasiswa = async (data: any[]) => {
    const batch = writeBatch(db);
    let count = 0;
    const errors: string[] = [];
    const courseUpdates: Record<string, string[]> = {}; // courseId -> nims

    for (const row of data) {
      const nim = row.nim?.toString().trim();
      const nama = row.nama?.toString().trim();
      const kelas = (row.kelas || row.class_name || '').toString().trim();
      const jurusan = (row.jurusan || row.prodi || '').toString().trim();
      const semester = row.semester?.toString().trim();
      const rawTanggalLahir = row.tanggal_lahir?.toString().trim();

      if (!nim || !nama || !jurusan || !semester || !rawTanggalLahir) {
        errors.push(`Baris gagal: Data tidak lengkap (${JSON.stringify(row)})`);
        continue;
      }

      const tanggal_lahir = normalizeDate(rawTanggalLahir);

      try {
        const userRef = doc(db, 'users', nim); // Requirement: users/{nim}
        batch.set(userRef, {
          uid: nim,
          nim_nip: nim,
          full_name: nama,
          name: nama,
          class_name: kelas,
          kelas: kelas,
          prodi: jurusan,
          jurusan: jurusan,
          semester: Number(semester),
          date_of_birth: tanggal_lahir,
          tanggal_lahir: tanggal_lahir,
          role: "student", // Android APK checks role == 'student'
          is_active: true,
          flagged: false,
          total_violations_alltime: 0,
          created_at: serverTimestamp()
        }, { merge: true });

        // Auto-assign ke MK
        const coursesRef = collection(db, 'courses');
        const q = query(coursesRef, where('jurusan', '==', jurusan), where('semester', '==', Number(semester)));
        const qSnap = await getDocs(q);
        qSnap.forEach(courseDoc => {
          if (!courseUpdates[courseDoc.id]) courseUpdates[courseDoc.id] = [];
          courseUpdates[courseDoc.id].push(nim);
        });

        count++;
      } catch (dbErr: any) {
        errors.push(`Gagal menyimpan data Firestore mahasiswa ${nim}: ${dbErr.message}`);
      }
    }
    
    if (count > 0) {
      await batch.commit();
      
      // Update courses in a new batch due to limits
      const courseBatch = writeBatch(db);
      for (const [courseId, nims] of Object.entries(courseUpdates)) {
        courseBatch.update(doc(db, 'courses', courseId), {
          enrolled_students: arrayUnion(...nims)
        });
      }
      await courseBatch.commit();
    }
    return { count, errors };
  };

  const processMataKuliah = async (data: any[]) => {
    const batch = writeBatch(db);
    let count = 0;
    const errors: string[] = [];

    // Grouping by kode
    const coursesMap = new Map<string, any>();

    try {
      // Fetch existing users (dosen) to match names to uid
      const usersSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'dosen')));
      const dosenList = usersSnap.docs.map(doc => doc.data());

      // Fetch existing courses to merge with them
      const existingCoursesSnap = await getDocs(collection(db, 'courses'));
      const existingCourses: any[] = existingCoursesSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));

      for (const row of data) {
        const kode = row.kode?.toString().trim();
        const nama = row.nama?.toString().trim();
        const sks = row.sks?.toString().trim();
        const semester = row.semester?.toString().trim();
        const jurusan = (row.jurusan || row.prodi)?.toString().trim();
        const kelas = row.kelas?.toString().trim();
        const namaDosen = (row.dosen_pengampu || row.dosen || row.nama_dosen)?.toString().trim();

        if (!kode || !nama || !sks || !semester || !jurusan || !kelas || !namaDosen) {
          const missingFields = [];
          if (!kode) missingFields.push('kode');
          if (!nama) missingFields.push('nama');
          if (!sks) missingFields.push('sks');
          if (!semester) missingFields.push('semester');
          if (!jurusan) missingFields.push('jurusan/prodi');
          if (!kelas) missingFields.push('kelas');
          if (!namaDosen) missingFields.push('dosen (dosen/nama_dosen/dosen_pengampu)');
          
          errors.push(`Baris gagal: Data tidak lengkap. Kolom kosong: [${missingFields.join(', ')}]. Data: (${JSON.stringify(row)})`);
          continue;
        }

        // Cari uid dosen
        const dosen = dosenList.find(d => 
          d.full_name?.toLowerCase() === namaDosen.toLowerCase() || 
          d.nim_nip === namaDosen
        );
        const lecturer_uid = dosen ? dosen.uid : null;

        if (!coursesMap.has(kode)) {
          // Cari apakah sudah ada di database
          const existing = existingCourses.find((c: any) => c.course_code === kode);
          
          if (existing) {
            coursesMap.set(kode, {
              id: existing.id,
              isNew: false,
              data: {
                ...existing,
                classes: existing.classes || [],
                lecturer_uids: existing.lecturer_uids || []
              }
            });
          } else {
            coursesMap.set(kode, {
              id: doc(collection(db, 'courses')).id,
              isNew: true,
              data: {
                course_code: kode,
                course_name: nama,
                sks: Number(sks),
                semester: Number(semester),
                jurusan: jurusan,
                // Tingkat otomatis dari semester
                tingkat: Number(semester) <= 2 ? 'I' : Number(semester) <= 4 ? 'II' : Number(semester) <= 6 ? 'III' : 'IV',
                classes: [],
                lecturer_uids: [],
                enrolled_students: [],
                created_at: serverTimestamp()
              }
            });
          }
        }

        const courseInfo = coursesMap.get(kode);
        
        // Tambahkan kelas jika belum ada di dalam courseInfo.data.classes (cek kombinasi kelas dan dosen)
        const classExists = courseInfo.data.classes.some((c: any) => c.class_name === kelas && c.lecturer_name === namaDosen);
        if (!classExists) {
          courseInfo.data.classes.push({
            class_name: kelas,
            lecturer_name: namaDosen,
            lecturer_uid: lecturer_uid
          });
        }

        if (lecturer_uid && !courseInfo.data.lecturer_uids.includes(lecturer_uid)) {
          courseInfo.data.lecturer_uids.push(lecturer_uid);
        }
        
        count++;
      }

      coursesMap.forEach((courseInfo) => {
        const courseRef = doc(db, 'courses', courseInfo.id);
        if (courseInfo.isNew) {
           batch.set(courseRef, courseInfo.data);
        } else {
           batch.update(courseRef, {
             classes: courseInfo.data.classes,
             lecturer_uids: courseInfo.data.lecturer_uids
           });
        }
      });
      
      if (coursesMap.size > 0) await batch.commit();
    } catch (err: any) {
      errors.push(`Gagal memproses mata kuliah: ${err.message}`);
    }

    return { count, errors };
  };

  const handleImport = () => {
    if (!file) return;
    setLoading(true);
    setProgress(10);
    setErrorLogs([]);
    setSuccessMsg('');

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (header) => header.trim().replace(/^\uFEFF/, ''),
      complete: async (results) => {
        setProgress(50);
        
        // Bersihkan data dari whitespace tambahan
        const cleanedData = results.data.map((row: any) => {
          const cleanRow: any = {};
          for (const key in row) {
            cleanRow[key] = typeof row[key] === 'string' ? row[key].trim() : row[key];
          }
          return cleanRow;
        });

        let res;
        if (activeTab === 'dosen') res = await processDosen(cleanedData);
        else if (activeTab === 'mahasiswa') res = await processMahasiswa(cleanedData);
        else res = await processMataKuliah(cleanedData);

        setProgress(100);
        setLoading(false);
        setFile(null);
        if (res.count > 0) {
          setSuccessMsg(`Berhasil import ${res.count} data ${activeTab}.`);
        }
        if (res.errors.length > 0) {
          setErrorLogs(res.errors);
        }
      },
      error: (error) => {
        setLoading(false);
        setErrorLogs([`Gagal membaca CSV: ${error.message}`]);
      }
    });
  };

  return (
    <AdminLayout headerContent={<h1 className="text-xl font-bold text-slate-800">Import Data Master</h1>}>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        
        {/* Troubleshooting Info Panel */}
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-amber-800 space-y-2">
          <div className="flex items-center gap-2 font-semibold">
            <HelpCircle className="w-5 h-5 shrink-0 text-amber-600" />
            <span>Petunjuk Mengatasi Error Saat Import:</span>
          </div>
          <ul className="list-disc list-inside text-sm space-y-1 ml-1">
            <li>
              <strong>Error 400 (Failed to signUp / OPERATION_NOT_ALLOWED):</strong> Pastikan Anda telah mengaktifkan metode login <strong>Email/Password</strong> di console Firebase Anda (Authentication &gt; Sign-in method &gt; Email/Password).
            </li>
            <li>
              <strong>Error "Failed to fetch / sw.js TypeError":</strong> Buka Chrome DevTools (F12) &gt; Tab <strong>Application</strong> &gt; Menu <strong>Service Workers</strong>, lalu klik <strong>Unregister</strong> pada service worker localhost Anda yang sedang aktif untuk menghindari tabrakan cache.
            </li>
          </ul>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-white rounded-t-lg px-2 pt-2">
          {['dosen', 'mahasiswa', 'matakuliah'].map(tab => (
            <button
              key={tab}
              onClick={() => { setActiveTab(tab as ImportType); setFile(null); setErrorLogs([]); setSuccessMsg(''); }}
              className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors capitalize ${activeTab === tab ? 'border-[#aa3bff] text-[#aa3bff]' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
            >
              Import {tab}
            </button>
          ))}
        </div>

        <div className="bg-white p-6 rounded-b-lg shadow-sm space-y-6">
          <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
            <h3 className="font-semibold text-slate-800 mb-2">Format CSV yang dibutuhkan:</h3>
            <div className="text-sm text-slate-600 font-mono bg-white p-2 border border-slate-200 rounded">
              {activeTab === 'dosen' && "nuptk,nama,email,jurusan"}
              {activeTab === 'mahasiswa' && "nim,nama,kelas,jurusan,semester,tanggal_lahir"}
              {activeTab === 'matakuliah' && "kode,nama,sks,semester,jurusan,kelas,dosen_pengampu"}
            </div>
            <p className="text-xs text-amber-700 mt-2 font-medium">
              * Khusus Mahasiswa, email tidak diperlukan. NIM digunakan sebagai username login dan tanggal_lahir (DD/MM/YYYY) sebagai password di APK Android.
            </p>
            <p className="text-xs text-slate-500 mt-1">Pastikan header CSV sama persis dengan format di atas.</p>
          </div>

          <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 text-center hover:bg-slate-50 transition-colors">
            <input type="file" id="file-upload" accept=".csv" className="hidden" onChange={handleFileChange} />
            <label htmlFor="file-upload" className="cursor-pointer flex flex-col items-center">
              <div className="h-12 w-12 bg-[#aa3bff]/10 text-[#aa3bff] rounded-full flex items-center justify-center mb-4">
                <Upload size={24} />
              </div>
              <span className="text-slate-700 font-medium">{file ? file.name : 'Pilih file CSV'}</span>
              <span className="text-slate-400 text-sm mt-1">atau drag & drop kesini</span>
            </label>
          </div>

          {loading && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-slate-600">
                <span>Memproses...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2">
                <div className="bg-[#aa3bff] h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
              </div>
            </div>
          )}

          <button
            onClick={handleImport}
            disabled={!file || loading}
            className="w-full bg-[#aa3bff] text-white py-3 rounded-lg font-medium hover:bg-[#902ee6] disabled:opacity-50 disabled:cursor-not-allowed flex justify-center items-center gap-2 transition-colors"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : <FileText size={20} />}
            {loading ? 'Memproses Data...' : 'Mulai Import'}
          </button>

          {successMsg && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg flex gap-3 text-green-700">
              <CheckCircle2 className="shrink-0" />
              <p className="text-sm font-medium">{successMsg}</p>
            </div>
          )}

          {errorLogs.length > 0 && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg space-y-2">
              <div className="flex gap-2 text-red-700 font-medium mb-2">
                <AlertCircle className="shrink-0" />
                <span>Terjadi kesalahan pada beberapa baris:</span>
              </div>
              <ul className="text-xs text-red-600 list-disc list-inside space-y-1 max-h-40 overflow-y-auto">
                {errorLogs.map((err, i) => <li key={i}>{err}</li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
};
