import 'dart:async';
import 'package:sqflite/sqflite.dart';
import 'package:path/path.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:feb_unsap_exam/core/services/encryption_service.dart';

class SyncService {
  Database? _db;
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  Timer? _syncTimer;

  Future<void> initDatabase() async {
    final dbPath = await getDatabasesPath();
    final path = join(dbPath, 'exam_autosave.db');

    _db = await openDatabase(
      path,
      version: 1,
      onCreate: (db, version) async {
        await db.execute('''
          CREATE TABLE answers (
            question_id TEXT PRIMARY KEY,
            encrypted_answer TEXT,
            is_synced INTEGER DEFAULT 0,
            timestamp INTEGER
          )
        ''');
      },
    );

    // Mulai periodic sync setiap 30 detik
    _syncTimer = Timer.periodic(const Duration(seconds: 30), (_) => _syncToFirestore());
  }

  /// Autosave jawaban ke SQLite (dengan enkripsi AES-256-GCM)
  Future<void> saveAnswer(String questionId, String answer) async {
    if (_db == null) return;
    
    final encrypted = EncryptionService.encryptData(answer);
    
    await _db!.insert(
      'answers',
      {
        'question_id': questionId,
        'encrypted_answer': encrypted,
        'is_synced': 0,
        'timestamp': DateTime.now().millisecondsSinceEpoch,
      },
      conflictAlgorithm: ConflictAlgorithm.replace,
    );
  }

  /// Membaca jawaban dari SQLite jika ada (dan didekripsi)
  Future<String?> getAnswer(String questionId) async {
    if (_db == null) return null;

    final maps = await _db!.query(
      'answers',
      where: 'question_id = ?',
      whereArgs: [questionId],
    );

    if (maps.isNotEmpty) {
      final encrypted = maps.first['encrypted_answer'] as String;
      return EncryptionService.decryptData(encrypted);
    }
    return null;
  }

  /// Sinkronisasi jawaban yang belum tersync ke Firestore
  Future<void> _syncToFirestore() async {
    if (_db == null) return;

    final connectivityResult = await Connectivity().checkConnectivity();
    final hasConnection = connectivityResult.any((r) => r != ConnectivityResult.none);

    if (!hasConnection) return;

    final unsynced = await _db!.query('answers', where: 'is_synced = 0');
    if (unsynced.isEmpty) return;
    // Session-aware sync handled by syncUnsyncedAnswers().
    // This periodic sync is a no-op without sessionId context.
  }

  /// Versi sync yang lebih aman dengan context sessionId
  Future<void> syncUnsyncedAnswers(String sessionId, String userId) async {
    if (_db == null) return;

    final connectivityResult = await Connectivity().checkConnectivity();
    final hasConnection = connectivityResult.any((r) => r != ConnectivityResult.none);
    
    if (!hasConnection) return;

    final unsynced = await _db!.query('answers', where: 'is_synced = 0');
    if (unsynced.isEmpty) return;

    final batch = _firestore.batch();
    for (var row in unsynced) {
      final qId = row['question_id'] as String;
      final encAns = row['encrypted_answer'] as String;
      
      final docRef = _firestore
          .collection('exam_sessions')
          .doc(sessionId)
          .collection('answers')
          .doc('${userId}_$qId');
          
      batch.set(docRef, {
        'question_id': qId,
        'answer': EncryptionService.decryptData(encAns), // dekripsi untuk disimpan di firestore (atau biarkan terenkripsi)
        'timestamp': FieldValue.serverTimestamp(),
      });
    }

    await batch.commit();

    // Tandai sebagai tersync di lokal
    for (var row in unsynced) {
      await _db!.update(
        'answers',
        {'is_synced': 1},
        where: 'question_id = ?',
        whereArgs: [row['question_id']],
      );
    }
  }

  void dispose() {
    _syncTimer?.cancel();
    _db?.close();
  }
}
