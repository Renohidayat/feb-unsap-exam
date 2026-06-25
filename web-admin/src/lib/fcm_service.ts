// ============================================================
// fcm_service.ts — Notifikasi via Firebase Realtime Database
// Tulis trigger ke RTDB saat sesi ujian dimulai.
// Android listen RTDB dan tampilkan notifikasi lokal.
// Tidak membutuhkan Cloud Functions atau FCM Server Key.
// ============================================================

import { ref as dbRef, set } from 'firebase/database';
import { rtdb } from './firebase';

export interface ExamNotificationPayload {
  examId: string;
  examTitle: string;
  jurusan: string;
  semester: number | null;
  kelas: string[];
  startTimeMs: number | null;
}

/**
 * Tulis notifikasi ke RTDB saat sesi ujian dimulai.
 * Path: notifications/exam_started/{examId}
 * Android listen path ini dan tampilkan notifikasi lokal.
 */
export async function sendExamStartedNotification(
  payload: ExamNotificationPayload & { serverKey?: string }
): Promise<{ sent: number; failed: number; skipped: number }> {
  const { examId, examTitle, jurusan, semester, kelas, startTimeMs } = payload;

  try {
    const timeStr = startTimeMs
      ? new Date(startTimeMs).toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        })
      : '';

    // Tulis ke RTDB — Android akan listen path ini
    // Path: notifications/exam_started/{examId}
    const notifRef = dbRef(rtdb, `notifications/exam_started/${examId}`);
    await set(notifRef, {
      examId,
      title: '\uD83D\uDCE2 Sesi Ujian Dimulai!',
      body: `${examTitle}${timeStr ? ' \u00B7 ' + timeStr + ' WIB' : ''} \u2014 Segera masuk ke aplikasi.`,
      jurusan: jurusan.toLowerCase().trim(),
      semester: semester ?? null,
      kelas: kelas.map(k => k.trim().toUpperCase()),
      started_at: Date.now(),
      type: 'exam_started',
    });

    console.log(`[RTDB] Notifikasi ujian ditulis untuk examId: ${examId}`);
    return { sent: 1, failed: 0, skipped: 0 };
  } catch (e) {
    console.error('[RTDB] Gagal tulis notifikasi:', e);
    return { sent: 0, failed: 1, skipped: 0 };
  }
}
