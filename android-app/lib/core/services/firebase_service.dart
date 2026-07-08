// ============================================================
// firebase_service.dart — Service utama Firebase
// Menangani semua operasi ke Firestore, Auth, dan Realtime DB
// ============================================================

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/foundation.dart';

/// Service singleton untuk operasi Firebase
class FirebaseService {
  // Instance Firestore dan Auth
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;
  final FirebaseAuth _auth = FirebaseAuth.instance;

  String _normalizeDate(String dateStr) {
    String cleaned = dateStr.trim().replaceAll(' ', '');
    
    // Try YYYY-MM-DD (e.g. 2002-08-25)
    final ymdReg = RegExp(r'^(\d{4})[-/. ](\d{1,2})[-/. ](\d{1,2})$');
    if (ymdReg.hasMatch(cleaned)) {
      final match = ymdReg.firstMatch(cleaned)!;
      final y = match.group(1)!;
      final m = match.group(2)!.padLeft(2, '0');
      final d = match.group(3)!.padLeft(2, '0');
      return '$d/$m/$y';
    }

    // Try DD-MM-YYYY (e.g. 25-08-2002)
    final dmyReg = RegExp(r'^(\d{1,2})[-/. ](\d{1,2})[-/. ](\d{4})$');
    if (dmyReg.hasMatch(cleaned)) {
      final match = dmyReg.firstMatch(cleaned)!;
      final d = match.group(1)!.padLeft(2, '0');
      final m = match.group(2)!.padLeft(2, '0');
      final y = match.group(3)!;
      return '$d/$m/$y';
    }

    return cleaned;
  }

  // === AUTHENTICATION ===

  /// Login mahasiswa menggunakan NIM dan tanggal lahir.
  /// Di backend, Cloud Function akan memverifikasi dan membuat custom token.
  /// Return: Map berisi data user (full_name, class_name, dst)
  Future<Map<String, dynamic>> loginWithNimAndTanggalLahir({
    required String nim,
    required String tanggalLahir, // Format: DD/MM/YYYY
  }) async {
    try {
      // Login anonymous TERLEBIH DAHULU untuk akses Firestore sesuai aturan keamanan
      await _auth.signInAnonymously();

      // Ambil user di Firestore langsung dari Document ID (NIM)
      // (Kita tidak bisa pakai .where() karena Firestore melarang 'list' query secara publik)
      final docSnapshot = await _firestore
          .collection('users')
          .doc(nim)
          .get();

      if (!docSnapshot.exists) {
        throw FirebaseAuthException(
          code: 'user-not-found',
          message: 'NIM tidak terdaftar dalam sistem.',
        );
      }

      final userData = docSnapshot.data()!;
      
      // Pastikan bukan akun admin yang login lewat aplikasi mahasiswa
      if (userData['role'] != null && userData['role'] != 'student') {
        throw FirebaseAuthException(
          code: 'user-not-found',
          message: 'NIM tidak terdaftar dalam sistem.',
        );
      }

      final storedTanggalLahir = userData['tanggal_lahir'] as String?;

      // Verifikasi tanggal lahir (keduanya dinormalisasi terlebih dahulu)
      if (storedTanggalLahir == null || 
          _normalizeDate(storedTanggalLahir) != _normalizeDate(tanggalLahir)) {
        throw FirebaseAuthException(
          code: 'wrong-password',
          message: 'Tanggal lahir tidak sesuai.',
        );
      }

      final uid = docSnapshot.id;
      debugPrint('[FirebaseService] Login berhasil untuk NIM: $nim, UID: $uid');
      
      
      // Return seluruh data user dari Firestore
      return {
        'uid': uid,
        'nim': nim,
        'full_name': userData['full_name'] ?? userData['name'] ?? userData['nama_lengkap'] ?? '',
        'class_name': userData['class_name'] ?? userData['kelas'] ?? userData['class'] ?? '',
        ...userData,
      };
    } on FirebaseAuthException {
      rethrow;
    } catch (e) {
      throw Exception('Terjadi kesalahan koneksi: $e');
    }
  }

  /// Logout user saat ini
  Future<void> logout() async {
    await _auth.signOut();
  }

  // === DEVICE REGISTRY ===

  /// Catat perangkat yang diblokir ke Firestore
  Future<void> blockDevice({
    required String deviceId,
    required String userId,
    required List<String> reasons,
  }) async {
    try {
      await _firestore.collection('device_registry').doc(deviceId).set({
        'device_id': deviceId,
        'user_id': userId,
        'status': 'blocked',
        'blocked_at': FieldValue.serverTimestamp(),
        'block_reasons': reasons,
        'error_code': 'E-INT02',
      }, SetOptions(merge: true));

      debugPrint('[FirebaseService] Perangkat diblokir: $deviceId');
    } catch (e) {
      debugPrint('[FirebaseService] ERROR saat memblokir perangkat: $e');
    }
  }

  // === VIOLATION LOGS ===

  /// Catat pelanggaran ke koleksi violation_logs
  Future<void> logViolation({
    required String sessionId,
    required String userId,
    required String detectionMethod,
    required String severity,
    required String actionTaken,
    Map<String, dynamic>? additionalData,
  }) async {
    try {
      await _firestore.collection('violation_logs').add({
        'session_id': sessionId,
        'user_id': userId,
        'timestamp': FieldValue.serverTimestamp(),
        'detection_method': detectionMethod,
        'severity': severity,
        'action_taken': actionTaken,
        ...?additionalData,
      });

      debugPrint('[FirebaseService] Pelanggaran dicatat: $detectionMethod');
    } catch (e) {
      debugPrint('[FirebaseService] ERROR saat mencatat pelanggaran: $e');
    }
  }

  // === GEOFENCE CONFIG ===

  /// Ambil konfigurasi geofence kampus dari Firestore
  Future<Map<String, dynamic>?> getGeofenceConfig() async {
    try {
      final snapshot = await _firestore
          .collection('geofence_config')
          .limit(1)
          .get();

      if (snapshot.docs.isNotEmpty) {
        return snapshot.docs.first.data();
      }
      return null;
    } catch (e) {
      debugPrint('[FirebaseService] ERROR ambil geofence config: $e');
      return null;
    }
  }

  // === USER DATA ===

  /// Ambil data user berdasarkan UID
  Future<Map<String, dynamic>?> getUserData(String uid) async {
    try {
      final doc = await _firestore.collection('users').doc(uid).get();
      return doc.data();
    } catch (e) {
      debugPrint('[FirebaseService] ERROR ambil data user: $e');
      return null;
    }
  }

  /// Getter untuk current user Firebase Auth
  User? get currentUser => _auth.currentUser;
}

/// Provider global untuk FirebaseService (dibuat di firebase_service.dart
/// agar bisa diimport dari provider lain)
// Note: Provider aktualnya didefinisikan di masing-masing provider file
// menggunakan ref.read(firebaseServiceProvider)
