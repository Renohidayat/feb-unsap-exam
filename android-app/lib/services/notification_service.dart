// ============================================================
// notification_service.dart — Notifikasi via RTDB listener
// Tidak butuh FCM Server Key / Cloud Functions.
// Admin tulis ke RTDB → Android dengarkan → tampilkan notifikasi lokal.
// ============================================================

import 'dart:async';
import 'dart:typed_data';
import 'package:firebase_database/firebase_database.dart';
import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

final FlutterLocalNotificationsPlugin _localNotif =
    FlutterLocalNotificationsPlugin();

/// Placeholder top-level untuk kompatibilitas main.dart yang sudah ada
Future<void> firebaseMessagingBackgroundHandler(dynamic message) async {}

class NotificationService {
  static StreamSubscription? _rtdbSub;
  static void Function(String)? _onForegroundExamStarted;

  // Data mahasiswa aktif (diisi setelah login)
  static String _studentJurusan = '';
  static int? _studentSemester;
  static String _studentKelas = '';

  /// Inisialisasi flutter_local_notifications
  static Future<void> initialize() async {
    const AndroidInitializationSettings androidSettings =
        AndroidInitializationSettings('logo_final');

    const InitializationSettings initSettings = InitializationSettings(
      android: androidSettings,
    );

    await _localNotif.initialize(initSettings);

    // Buat notification channel (Android 8+)
    const AndroidNotificationChannel channel = AndroidNotificationChannel(
      'exam_notifications_v2',
      'Notifikasi Ujian',
      description: 'Notifikasi saat sesi ujian dimulai',
      importance: Importance.high,
      playSound: true,
      enableVibration: true,
      sound: RawResourceAndroidNotificationSound('exam_alert'),
    );

    final androidImplementation = _localNotif.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
    await androidImplementation?.createNotificationChannel(channel);
    
    // Request permission for Android 13+
    await androidImplementation?.requestNotificationsPermission();

    debugPrint('[NotifService] Initialized.');
  }

  /// Tampilkan notifikasi lokal
  static Future<void> _showLocalNotification({
    required String title,
    required String body,
    String? payload,
  }) async {
    final vibrationPattern = Int64List.fromList([0, 500, 200, 500, 200, 500]);

    final AndroidNotificationDetails androidDetails = AndroidNotificationDetails(
      'exam_notifications_v2',
      'Notifikasi Ujian',
      channelDescription: 'Notifikasi saat sesi ujian dimulai',
      importance: Importance.high,
      priority: Priority.high,
      playSound: true,
      sound: const RawResourceAndroidNotificationSound('exam_alert'),
      enableVibration: true,
      vibrationPattern: vibrationPattern,
      icon: 'logo_final',
    );

    final NotificationDetails notifDetails = NotificationDetails(
      android: androidDetails,
    );

    await _localNotif.show(
      DateTime.now().millisecondsSinceEpoch ~/ 1000,
      title,
      body,
      notifDetails,
      payload: payload,
    );
  }

  /// Set data mahasiswa aktif — dipanggil setelah login
  static void setStudentProfile({
    required String jurusan,
    required String? semester,
    required String kelas,
  }) {
    _studentJurusan = jurusan.toLowerCase().trim();
    _studentSemester = int.tryParse(semester ?? '');
    _studentKelas = kelas.trim().toUpperCase();
    debugPrint('[NotifService] Profile set: jurusan=$_studentJurusan, semester=$_studentSemester, kelas=$_studentKelas');
  }

  /// Mulai listen RTDB path: notifications/exam_started/{examId}
  /// Dipanggil setelah login berhasil
  static void startListening({
    VoidCallback? onExamStarted,
  }) {
    // Batalkan listener sebelumnya jika ada
    _rtdbSub?.cancel();

    final rtdb = FirebaseDatabase.instance;
    final notifRef = rtdb.ref('notifications/exam_started');

    debugPrint('[NotifService] Mulai listen RTDB...');

    // Catat waktu mulai listen — abaikan notifikasi lama
    final listenStartMs = DateTime.now().millisecondsSinceEpoch;

    _rtdbSub = notifRef.onChildAdded.listen((event) async {
      final data = event.snapshot.value;
      if (data == null || data is! Map) return;

      final Map<String, dynamic> notif = Map<String, dynamic>.from(data);

      debugPrint('[NotifService] RTDB event: $notif');

      // Abaikan notifikasi lama (lebih dari 2 menit sebelum app listen)
      final startedAt = notif['started_at'];
      if (startedAt != null) {
        final notifMs = (startedAt is int) ? startedAt : int.tryParse(startedAt.toString()) ?? 0;
        final ageMs = listenStartMs - notifMs;
        if (ageMs > 2 * 60 * 1000) {
          debugPrint('[NotifService] Notifikasi lama (usia ${ageMs ~/ 1000}s), diabaikan.');
          return;
        }
      }

      // Cek apakah notifikasi ini untuk mahasiswa ini
      if (!_isForMe(notif)) {
        debugPrint('[NotifService] Notifikasi bukan untuk mahasiswa ini, skip.');
        return;
      }

      final String title = notif['title']?.toString() ?? '\uD83D\uDCE2 Sesi Ujian Dimulai!';
      final String body = notif['body']?.toString() ?? 'Segera masuk ke aplikasi ujian.';
      final String examId = notif['examId']?.toString() ?? '';

      // Tampilkan notifikasi lokal
      await _showLocalNotification(
        title: title,
        body: body,
        payload: 'exam_started:$examId',
      );

      debugPrint('[NotifService] Notifikasi lokal ditampilkan.');

      // Callback ke UI jika app sedang terbuka
      onExamStarted?.call();
      _onForegroundExamStarted?.call(examId);
    }, onError: (e) {
      debugPrint('[NotifService] RTDB error: $e');
    });
  }

  /// Hentikan listener (saat logout)
  static void stopListening() {
    _rtdbSub?.cancel();
    _rtdbSub = null;
    debugPrint('[NotifService] RTDB listener dihentikan.');
  }

  /// Cek apakah notifikasi ini relevan untuk mahasiswa yang sedang login
  static bool _isForMe(Map<String, dynamic> notif) {
    if (_studentJurusan.isEmpty) return false;

    // Cek jurusan
    final notifJurusan = (notif['jurusan']?.toString() ?? '').toLowerCase().trim();
    if (notifJurusan.isNotEmpty && notifJurusan != _studentJurusan) return false;

    // Deteksi S2
    final isS2 = _studentJurusan.contains('magister') ||
        _studentJurusan.contains('pasca') ||
        _studentJurusan == 'magister manajemen';

    // Cek semester (skip untuk S2)
    if (!isS2 && _studentSemester != null) {
      final notifSemester = notif['semester'];
      if (notifSemester != null) {
        final ns = int.tryParse(notifSemester.toString());
        if (ns != null && ns != _studentSemester) return false;
      }
    }

    // Cek kelas
    if (_studentKelas.isNotEmpty) {
      final notifKelasRaw = notif['kelas'];
      if (notifKelasRaw != null) {
        List<String> kelasList = [];
        if (notifKelasRaw is List) {
          kelasList = notifKelasRaw.map((k) => k.toString().trim().toUpperCase()).toList();
        } else if (notifKelasRaw is String) {
          kelasList = [notifKelasRaw.trim().toUpperCase()];
        }
        if (kelasList.isNotEmpty && !kelasList.contains(_studentKelas)) return false;
      }
    }

    return true;
  }

  /// Simpan FCM token ke Firestore (opsional, untuk future use)
  static Future<void> saveTokenForUser(String nim) async {
    if (nim.isEmpty) return;
    try {
      final snap = await FirebaseFirestore.instance
          .collection('users')
          .where('nim_nip', isEqualTo: nim)
          .where('role', isEqualTo: 'student')
          .limit(1)
          .get();
      if (snap.docs.isNotEmpty) {
        await snap.docs.first.reference.update({
          'rtdb_active': true,
          'last_seen': FieldValue.serverTimestamp(),
        });
      }
    } catch (e) {
      debugPrint('[NotifService] saveTokenForUser error: $e');
    }
  }

  /// Setup foreground handler (wrapper untuk kompatibilitas dashboard_screen)
  static void setupForegroundHandler({
    required void Function(String examId) onExamStarted,
  }) {
    _onForegroundExamStarted = onExamStarted;
  }

  /// Setup background tap handler (wrapper untuk kompatibilitas)
  static void setupBackgroundTapHandler({
    required void Function(String route) onNavigate,
  }) {
    // Handle tap notifikasi lokal
    _localNotif.initialize(
      const InitializationSettings(
        android: AndroidInitializationSettings('logo_final'),
      ),
      onDidReceiveNotificationResponse: (NotificationResponse response) {
        final payload = response.payload ?? '';
        if (payload.startsWith('exam_started:')) {
          onNavigate('/exam-dashboard');
        }
      },
    );
  }
}
