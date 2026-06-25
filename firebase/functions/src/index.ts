import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

// In-memory map untuk rate limiting: key = `${examId}_${nim}`, value = { count, firstAttempt }
// Akan reset otomatis setelah 5 menit.
const attemptTracker = new Map<string, { count: number; firstAttempt: number }>();
const MAX_ATTEMPTS = 3;
const WINDOW_MS = 5 * 60 * 1000; // 5 menit

/**
 * Callable function untuk memvalidasi kode terlambat dari sisi server.
 * Mahasiswa tidak bisa membaca late_access_code langsung dari Firestore.
 * Rate limited: max 3 percobaan dalam 5 menit per kombinasi examId + NIM.
 */
export const validateLateCode = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Request tidak terautentikasi.');
  }

  const examId: string = data.examId;
  const inputCode: string = data.code;
  const nim: string = data.nim;

  if (!examId || !inputCode || !nim) {
    throw new functions.https.HttpsError('invalid-argument', 'examId, code, dan nim wajib diisi.');
  }

  // ─── Rate limiting ───
  const trackKey = `${examId}_${nim}`;
  const now = Date.now();
  const tracker = attemptTracker.get(trackKey);

  if (tracker) {
    // Reset window jika sudah lewat 5 menit
    if (now - tracker.firstAttempt > WINDOW_MS) {
      attemptTracker.delete(trackKey);
    } else if (tracker.count >= MAX_ATTEMPTS) {
      const remainSec = Math.ceil((WINDOW_MS - (now - tracker.firstAttempt)) / 1000);
      throw new functions.https.HttpsError(
        'resource-exhausted',
        `Terlalu banyak percobaan. Coba lagi dalam ${remainSec} detik.`
      );
    }
  }

  // ─── Ambil kode dari Firestore (server-side) ───
  const examSnap = await db.doc(`exams/${examId}`).get();
  if (!examSnap.exists) {
    throw new functions.https.HttpsError('not-found', 'Ujian tidak ditemukan.');
  }

  const examData = examSnap.data() as any;
  const storedCode: string = examData.late_access_code ?? '';
  const examStatus: string = examData.status ?? '';

  // Kode hanya valid saat ujian sedang berlangsung
  if (examStatus !== 'active') {
    throw new functions.https.HttpsError('failed-precondition', 'Ujian tidak sedang berlangsung.');
  }

  if (!storedCode) {
    throw new functions.https.HttpsError('not-found', 'Kode akses belum dibuat oleh pengawas.');
  }

  // Catat percobaan
  if (!tracker || now - tracker.firstAttempt > WINDOW_MS) {
    attemptTracker.set(trackKey, { count: 1, firstAttempt: now });
  } else {
    tracker.count += 1;
  }

  // ─── Validasi kode ───
  if (inputCode.trim() !== storedCode.trim()) {
    const remaining = MAX_ATTEMPTS - (attemptTracker.get(trackKey)?.count ?? 1);
    throw new functions.https.HttpsError(
      'invalid-argument',
      `Kode salah. Sisa percobaan: ${remaining}.`
    );
  }

  // Kode valid — hapus tracker
  attemptTracker.delete(trackKey);

  return { success: true };
});

/**
 * Firestore trigger: ketika status ujian berubah menjadi 'active',
 * kirim FCM push notification ke semua mahasiswa yang terdaftar
 * di ujian tersebut (berdasarkan jurusan, semester, dan kelas).
 */
export const notifyExamStarted = functions.firestore
  .document('exams/{examId}')
  .onUpdate(async (change, context) => {
    const before = change.before.data() as any;
    const after = change.after.data() as any;

    // Hanya proses jika status BARU SAJA berubah menjadi 'active'
    if (before.status === after.status || after.status !== 'active') {
      return null;
    }

    const examId = context.params.examId;
    const examTitle: string = after.title ?? after.course_name ?? 'Ujian';
    const examJurusan: string = (after.jurusan ?? after.prodi ?? '').toLowerCase().trim();
    const examSemester: number | null = after.semester ?? null;
    const examKelas: string[] = Array.isArray(after.kelas)
      ? after.kelas.map((k: string) => k.trim().toUpperCase())
      : after.kelas ? [String(after.kelas).trim().toUpperCase()] : [];
    const startTime: admin.firestore.Timestamp | null = after.start_time ?? null;

    const timeStr = startTime
      ? startTime.toDate().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })
      : '';

    console.log(`[notifyExamStarted] examId=${examId}, jurusan=${examJurusan}, kelas=${examKelas.join(',')}`);

    try {
      // Ambil semua mahasiswa yang sesuai jurusan
      let usersQuery = db.collection('users')
        .where('role', '==', 'student')
        .where('jurusan', '==', after.jurusan ?? after.prodi ?? '');

      const usersSnap = await usersQuery.get();
      if (usersSnap.empty) {
        console.log('[notifyExamStarted] Tidak ada mahasiswa ditemukan untuk ujian ini.');
        return null;
      }

      // Filter berdasarkan semester dan kelas
      const isS2 = examJurusan.includes('magister') || examJurusan.includes('pasca');
      const targetTokens: string[] = [];

      for (const userDoc of usersSnap.docs) {
        const userData = userDoc.data();
        const userFcmToken: string | null = userData.fcm_token ?? null;
        if (!userFcmToken) continue;

        // Filter semester (skip untuk S2)
        if (!isS2 && examSemester !== null) {
          const userSemester = Number(userData.semester ?? 0);
          if (userSemester !== examSemester) continue;
        }

        // Filter kelas
        if (examKelas.length > 0) {
          const userKelas = (userData.class_name ?? userData.kelas ?? '').trim().toUpperCase();
          if (!examKelas.includes(userKelas)) continue;
        }

        targetTokens.push(userFcmToken);
      }

      if (targetTokens.length === 0) {
        console.log('[notifyExamStarted] Tidak ada token FCM valid ditemukan.');
        return null;
      }

      console.log(`[notifyExamStarted] Mengirim notifikasi ke ${targetTokens.length} mahasiswa...`);

      // Kirim FCM dalam batch (max 500 per request)
      const batchSize = 500;
      for (let i = 0; i < targetTokens.length; i += batchSize) {
        const batch = targetTokens.slice(i, i + batchSize);
        const message: admin.messaging.MulticastMessage = {
          tokens: batch,
          notification: {
            title: '📢 Sesi Ujian Dimulai!',
            body: `${examTitle}${timeStr ? ' · ' + timeStr + ' WIB' : ''} — Segera masuk ke aplikasi.`,
          },
          data: {
            type: 'exam_started',
            examId: examId,
            route: '/exam-dashboard',
          },
          android: {
            priority: 'high',
            notification: {
              channelId: 'exam_notifications',
              priority: 'high',
              defaultSound: true,
              defaultVibrateTimings: true,
            },
          },
        };
        const response = await admin.messaging().sendEachForMulticast(message);
        console.log(`[notifyExamStarted] Berhasil: ${response.successCount}, Gagal: ${response.failureCount}`);
      }

      return null;
    } catch (e) {
      console.error('[notifyExamStarted] Error:', e);
      return null;
    }
  });

/**
 * Callable function untuk login mahasiswa iOS PWA menggunakan NIM + Tanggal Lahir.
 * Memverifikasi ke Firestore lalu membuat Custom Token Firebase Auth.
 * Rate limited: max 5 percobaan per NIM dalam 10 menit.
 */
const loginAttempts = new Map<string, { count: number; firstAttempt: number }>();
const MAX_LOGIN_ATTEMPTS = 5;
const LOGIN_WINDOW_MS = 10 * 60 * 1000;

function normalizeDate(dateStr: string): string {
  if (!dateStr) return '';
  const cleaned = dateStr.trim().replace(/\s/g, '');
  // yyyy-mm-dd → dd/mm/yyyy
  const ymd = cleaned.match(/^(\d{4})[-/.]( \d{1,2})[-/.](\d{1,2})$/);
  if (ymd) return `${ymd[3].padStart(2,'0')}/${ymd[2].padStart(2,'0')}/${ymd[1]}`;
  // dd-mm-yyyy
  const dmy = cleaned.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmy) return `${dmy[1].padStart(2,'0')}/${dmy[2].padStart(2,'0')}/${dmy[3]}`;
  return cleaned;
}

export const loginWithNim = functions.https.onCall(async (data, _context) => {
  const nim: string = (data.nim || '').trim();
  const dob: string = (data.dob || '').trim();

  if (!nim || !dob) {
    throw new functions.https.HttpsError('invalid-argument', 'NIM dan tanggal lahir wajib diisi.');
  }

  // Rate limiting per NIM
  const now = Date.now();
  const tracker = loginAttempts.get(nim);
  if (tracker) {
    if (now - tracker.firstAttempt > LOGIN_WINDOW_MS) {
      loginAttempts.delete(nim);
    } else if (tracker.count >= MAX_LOGIN_ATTEMPTS) {
      const remainSec = Math.ceil((LOGIN_WINDOW_MS - (now - tracker.firstAttempt)) / 1000);
      throw new functions.https.HttpsError(
        'resource-exhausted',
        `Terlalu banyak percobaan login. Coba lagi dalam ${remainSec} detik.`
      );
    }
  }

  // Cari mahasiswa berdasarkan NIM
  const usersSnap = await db.collection('users')
    .where('nim_nip', '==', nim)
    .where('role', '==', 'student')
    .limit(1)
    .get();

  if (usersSnap.empty) {
    loginAttempts.set(nim, { count: (tracker?.count ?? 0) + 1, firstAttempt: tracker?.firstAttempt ?? now });
    throw new functions.https.HttpsError('not-found', 'NIM tidak ditemukan. Pastikan NIM sudah terdaftar.');
  }

  const userDoc = usersSnap.docs[0];
  const userData = userDoc.data() as any;

  // Verifikasi tanggal lahir
  const storedDob = normalizeDate(userData.tanggal_lahir || userData.dob || '');
  const inputDob = normalizeDate(dob);

  if (storedDob && inputDob && storedDob !== inputDob) {
    loginAttempts.set(nim, { count: (tracker?.count ?? 0) + 1, firstAttempt: tracker?.firstAttempt ?? now });
    throw new functions.https.HttpsError('invalid-argument', 'Tanggal lahir tidak sesuai.');
  }

  // Buat atau ambil Firebase Auth user dengan UID = NIM
  let firebaseUid = nim;
  try {
    await admin.auth().getUser(nim);
  } catch (e: any) {
    if (e.code === 'auth/user-not-found') {
      // Buat user baru dengan UID = NIM
      await admin.auth().createUser({
        uid: nim,
        displayName: userData.full_name || userData.name || nim,
      });
    } else {
      throw e;
    }
  }

  // Buat custom token
  const customToken = await admin.auth().createCustomToken(firebaseUid, {
    role: 'student',
    nim: nim,
  });

  // Reset rate limiter setelah login berhasil
  loginAttempts.delete(nim);

  // Kembalikan token + profil
  return {
    success: true,
    token: customToken,
    profile: {
      uid: firebaseUid,
      nim,
      displayName: userData.full_name || userData.name || `Mahasiswa ${nim}`,
      jurusan: userData.jurusan || '',
      semester: userData.semester?.toString() || '',
      className: userData.class_name || userData.kelas || '',
      tanggalLahir: userData.tanggal_lahir || '',
      email: userData.email || '',
      angkatan: userData.angkatan?.toString() || '',
      status: userData.status || 'Aktif',
    },
  };
});

/**
 * When a new Auth user is created, check if there is a matching admin document
 * (by uid) in the `admins` collection. If so, set a custom claim `role` based on
 * that document. This works for both password‑based sign‑up and Google OAuth.
 */
export const assignAdminRole = functions.auth.user().onCreate(async (user) => {
  const uid = user.uid;
  // Look for an admin record with the same uid
  const adminSnap = await db.doc(`admins/${uid}`).get();
  if (!adminSnap.exists) {
    // Not an admin – nothing to do
    return null;
  }
  const adminData = adminSnap.data() as any;
  const role = adminData.role ?? 'admin';
  // Set the custom claim so the client can read it via getIdTokenResult()
  await admin.auth().setCustomUserClaims(uid, { role });
  console.log(`Custom claim 'role: ${role}' set for uid ${uid}`);
  return null;
});

/**
 * Callable function to manually set or update a role claim. Useful when you
 * create an admin from the UI and want the claim applied immediately without
 * waiting for the onCreate trigger (e.g., when you update an existing user).
 */
export const setAdminClaim = functions.https.onCall(async (data, context) => {
  // Only allow calls from authenticated super admins
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Request not authenticated');
  }

  const callerUid = context.auth.uid;
  const callerSnap = await db.doc(`admins/${callerUid}`).get();
  const callerData = callerSnap.data() as any;
  if (!callerData || callerData.role !== 'super_admin') {
    throw new functions.https.HttpsError('permission-denied', 'Only super admins can set claims');
  }

  const targetUid: string = data.uid;
  const role: string = data.role;
  if (!targetUid || !role) {
    throw new functions.https.HttpsError('invalid-argument', 'uid and role are required');
  }

  await admin.auth().setCustomUserClaims(targetUid, { role });
  console.log(`Manually set role '${role}' for uid ${targetUid}`);
  return { success: true };
});
