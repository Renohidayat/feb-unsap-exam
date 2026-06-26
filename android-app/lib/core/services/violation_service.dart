import 'dart:async';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_database/firebase_database.dart';

enum ViolationLevel { none, warning, blur, kill }

/// Service untuk menerima perintah pengawas dan mencatat pelanggaran.
///
/// TRANSPORT: Perintah dikirim admin → disimpan di Firestore
///   Collection: exam_sessions/{sessionId}
///   Field: proctor_command (Map: { command, sentAt, processed })
///
/// Android mendengarkan dengan snapshots() — lebih reliable dari RTDB onChildAdded.
class ViolationService {
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  final FirebaseDatabase _rtdb = FirebaseDatabase.instance;

  StreamSubscription<DocumentSnapshot>? _commandSubscription;
  String? _lastProcessedCommandId;

  /// Dengarkan perintah pengawas dari Firestore secara realtime.
  ///
  /// Admin menulis ke: exam_sessions/{sessionId}
  ///   field proctor_command = { command: 'WARN'|'BLUR'|'KILL', sentAt: Timestamp, id: String }
  ///
  /// Android membaca dengan snapshots() — setiap perubahan field langsung diterima.
  void listenToProctorCommands(
    String sessionId,
    void Function(String command) onCommand,
  ) {
    print('🎯 [ViolationService] Starting listener for session: $sessionId');
    
    _commandSubscription?.cancel();
    _lastProcessedCommandId = null;

    _commandSubscription = _firestore
        .collection('exam_sessions')
        .doc(sessionId)
        .snapshots()
        .listen((docSnapshot) {
      print('📡 [ViolationService] Snapshot received - exists: ${docSnapshot.exists}');
      
      if (!docSnapshot.exists) {
        print('⚠️ [ViolationService] Document does not exist');
        return;
      }

      final data = docSnapshot.data();
      if (data == null) {
        print('⚠️ [ViolationService] Document data is null');
        return;
      }

      print('📄 [ViolationService] Document data keys: ${data.keys.toList()}');

      final cmdData = data['proctor_command'];
      if (cmdData == null) {
        print('ℹ️ [ViolationService] No proctor_command field found');
        return;
      }

      print('🔍 [ViolationService] proctor_command found: $cmdData');

      // Pastikan cmdData adalah Map
      if (cmdData is! Map) {
        print('❌ [ViolationService] proctor_command is not a Map: ${cmdData.runtimeType}');
        return;
      }

      final commandStr = cmdData['command']?.toString();
      final commandId = cmdData['id']?.toString() ?? cmdData['sentAt']?.toString() ?? '';
      final processed = cmdData['processed'] as bool? ?? false;

      print('🔍 [ViolationService] Command: $commandStr, ID: $commandId, Processed: $processed');

      // Abaikan jika sudah diproses atau tidak ada command
      if (processed) {
        print('⏭️ [ViolationService] Command already processed, skipping');
        return;
      }
      if (commandStr == null || commandStr.isEmpty) {
        print('⚠️ [ViolationService] Command string is null or empty');
        return;
      }

      // Cegah command yang sama dijalankan dua kali (idempotent)
      if (commandId.isNotEmpty && commandId == _lastProcessedCommandId) {
        print('⏭️ [ViolationService] Command already processed (duplicate), skipping');
        return;
      }
      _lastProcessedCommandId = commandId;

      final cmd = commandStr.toUpperCase().trim();
      
      // Validasi command yang dikenal
      const validCommands = ['WARN', 'BLUR', 'KILL', 'RESET'];
      if (!validCommands.contains(cmd)) {
        print('❓ [ViolationService] Unknown command: $cmd, skipping');
        return;
      }
      
      print('✅ [ViolationService] Executing command: $cmd');

      // Jalankan command
      onCommand(cmd);

      // Tandai sebagai sudah diproses di Firestore
      print('📝 [ViolationService] Marking command as processed...');
      _firestore
          .collection('exam_sessions')
          .doc(sessionId)
          .update({'proctor_command.processed': true})
          .then((_) => print('✅ [ViolationService] Command marked as processed'))
          .catchError((err) => print('❌ [ViolationService] Failed to mark as processed: $err'));
    }, onError: (err) {
      print('❌ [ViolationService] Snapshot listener error: $err');
    });
  }

  /// Catat pelanggaran ke Firestore dan RTDB.
  Future<void> reportViolation({
    required String sessionId,
    required String userId,
    required String type,
    required int newLevel,
  }) async {
    // 1. Log detail ke sub-collection violations
    try {
      await _firestore
          .collection('exam_sessions')
          .doc(sessionId)
          .collection('violations')
          .add({
        'type': type,
        'timestamp': FieldValue.serverTimestamp(),
        'level': newLevel,
        'userId': userId,
      });
    } catch (_) {}

    // 2. Update status level di RTDB agar pengawas langsung tahu di live monitoring
    try {
      await _rtdb.ref('violation_stream/$sessionId/$userId').update({
        'level': newLevel,
        'last_violation': type,
        'timestamp': ServerValue.timestamp,
      });
    } catch (_) {}
  }

  void stopListening() {
    _commandSubscription?.cancel();
    _commandSubscription = null;
    _lastProcessedCommandId = null;
  }
}
