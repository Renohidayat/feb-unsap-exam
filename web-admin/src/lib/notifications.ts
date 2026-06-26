// ============================================================
// notifications.ts — Layanan Manajemen Notifikasi Real-time
// Digunakan untuk menulis dan memperbarui status baca notifikasi di Firestore.
// ============================================================

import { collection, addDoc, doc, updateDoc, arrayUnion, Timestamp, writeBatch } from 'firebase/firestore';
import { db } from './firebase';

export interface NotificationPayload {
  title: string;
  message: string;
  type: 'exam_submitted' | 'exam_approved' | 'exam_rejected' | 'violation_detected';
  targetRoles: string[];
  targetUserId?: string;
  actionLink: string;
}

/**
 * Membuat notifikasi baru di Firestore.
 */
export async function createNotification(payload: NotificationPayload) {
  try {
    const notifCol = collection(db, 'notifications');
    await addDoc(notifCol, {
      title: payload.title,
      message: payload.message,
      type: payload.type,
      targetRoles: payload.targetRoles,
      targetUserId: payload.targetUserId || null,
      actionLink: payload.actionLink,
      createdAt: Timestamp.now(),
      readBy: []
    });
    console.log(`[Notifikasi] Berhasil membuat notifikasi: "${payload.title}"`);
  } catch (err) {
    console.error('[Notifikasi] Gagal membuat notifikasi:', err);
  }
}

/**
 * Menandai satu notifikasi tertentu sebagai telah dibaca oleh user.
 */
export async function markAsRead(notificationId: string, userId: string) {
  try {
    const notifRef = doc(db, 'notifications', notificationId);
    await updateDoc(notifRef, {
      readBy: arrayUnion(userId)
    });
  } catch (err) {
    console.error('[Notifikasi] Gagal menandai terbaca:', err);
  }
}

/**
 * Menandai seluruh notifikasi aktif yang belum dibaca oleh user sebagai telah dibaca.
 */
export async function markAllAsRead(userId: string, notifications: any[]) {
  try {
    const batch = writeBatch(db);
    let count = 0;
    
    notifications.forEach((notif) => {
      if (!notif.readBy?.includes(userId)) {
        const notifRef = doc(db, 'notifications', notif.id);
        batch.update(notifRef, {
          readBy: arrayUnion(userId)
        });
        count++;
      }
    });

    if (count > 0) {
      await batch.commit();
      console.log(`[Notifikasi] Berhasil menandai ${count} notifikasi sebagai terbaca.`);
    }
  } catch (err) {
    console.error('[Notifikasi] Gagal menandai semua terbaca:', err);
  }
}
