import 'dart:async';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_database/firebase_database.dart';

part 'heartbeat_provider.g.dart';

@riverpod
class HeartbeatNotifier extends _$HeartbeatNotifier {
  Timer? _timer;
  String? _sessionId;
  String? _userId;
  String? _examId;
  String? _courseName;
  int _totalQuestions = 0;
  int Function()? _getProgress;

  @override
  void build() {
    // Kosong, ini hanya controller untuk heartbeat
  }

  /// BUG FIX 2: startHeartbeat sekarang menerima examId dan courseName
  /// agar live monitoring di admin panel bisa menampilkan data per matkul.
  /// BUG FIX 3: Tambahkan totalQuestions dan getProgress callback
  /// agar progress bisa di-sync ke admin panel.
  void startHeartbeat(
    String sessionId,
    String userId, {
    String examId = '',
    String courseName = '',
    int totalQuestions = 0,
    int Function()? getProgress,
  }) {
    _sessionId = sessionId;
    _userId = userId;
    _examId = examId;
    _courseName = courseName;
    _totalQuestions = totalQuestions;
    _getProgress = getProgress;

    _timer?.cancel();

    // Daftarkan mahasiswa ke live_monitoring saat mulai ujian
    _registerToLiveMonitoring();

    // Kirim heartbeat pertama segera
    _sendHeartbeat(sessionId, userId);

    // Lalu setiap 10 detik
    _timer = Timer.periodic(const Duration(seconds: 10), (_) {
      _sendHeartbeat(sessionId, userId);
    });
  }

  /// Daftarkan mahasiswa ke collection live_monitoring agar admin panel bisa
  /// menampilkan siapa saja yang sedang mengerjakan ujian ini.
  Future<void> _registerToLiveMonitoring() async {
    if (_sessionId == null || _userId == null) return;
    try {
      // Tulis ke RTDB live_sessions (path yang dibaca useMonitor.ts admin panel)
      // path: live_sessions/{sessionId}/last_seen
      await FirebaseDatabase.instance
          .ref('live_sessions/$_sessionId/last_seen')
          .set(ServerValue.timestamp);

      // Juga simpan metadata session di RTDB agar admin tahu userId & examId
      await FirebaseDatabase.instance
          .ref('live_sessions/$_sessionId')
          .update({
        'userId': _userId,
        'examId': _examId,
        'courseName': _courseName,
        'status': 'active',
        'last_seen': ServerValue.timestamp,
        'totalQuestions': _totalQuestions,
        'progress': _getProgress?.call() ?? 0,
      });

      // Juga tulis ke violation_stream path untuk inisialisasi (level 0)
      await FirebaseDatabase.instance
          .ref('violation_stream/$_sessionId/$_userId')
          .update({
        'level': 0,
        'last_violation': '',
        'timestamp': ServerValue.timestamp,
      });
    } catch (e) {
      print('Register live monitoring failed: $e');
    }
  }

  Future<void> _sendHeartbeat(String sessionId, String userId) async {
    try {
      // Gunakan Unix timestamp dalam milidetik (bukan ServerValue)
      // agar useMonitor.ts bisa hitung selisih waktu di client
      final nowMs = DateTime.now().millisecondsSinceEpoch;
      final currentProgress = _getProgress?.call() ?? 0;

      // 1. Update last_seen di RTDB live_sessions dengan Unix timestamp
      await FirebaseDatabase.instance
          .ref('live_sessions/$sessionId/last_seen')
          .set(nowMs);

      // 2. Pastikan metadata lengkap di RTDB — termasuk progress & totalQuestions
      await FirebaseDatabase.instance
          .ref('live_sessions/$sessionId')
          .update({
        'userId': userId,
        'examId': _examId ?? '',
        'courseName': _courseName ?? '',
        'platform': 'android_apk',
        'status': 'active',
        'last_seen': nowMs,
        'progress': currentProgress,
        'totalQuestions': _totalQuestions,
      });

      // 3. Update exam_sessions Firestore — termasuk progress & totalQuestions
      await FirebaseFirestore.instance
          .collection('exam_sessions')
          .doc(sessionId)
          .update({
        'last_heartbeat': FieldValue.serverTimestamp(),
        'progress': currentProgress,
        'totalQuestions': _totalQuestions,
      });
    } catch (e) {
      print('Heartbeat failed: $e');
    }
  }

  /// Dipanggil saat ujian selesai (submit atau force-end oleh admin).
  Future<void> stopHeartbeat() async {
    _timer?.cancel();
    _timer = null;

    if (_sessionId == null || _userId == null) return;

    try {
      // Update status di RTDB live_sessions
      await FirebaseDatabase.instance
          .ref('live_sessions/$_sessionId')
          .update({
        'status': 'completed',
        'last_seen': ServerValue.timestamp,
      });
    } catch (e) {
      print('Stop heartbeat cleanup failed: $e');
    }
  }
}
