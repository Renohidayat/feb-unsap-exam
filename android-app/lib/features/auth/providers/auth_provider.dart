// ============================================================
// auth_provider.dart — Riverpod Provider Autentikasi
// Mengelola state login mahasiswa (SCR-M03)
// ============================================================

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:feb_unsap_exam/core/services/firebase_service.dart';
import 'package:feb_unsap_exam/core/services/notification_service.dart';
import 'package:feb_unsap_exam/core/providers/device_security_provider.dart';

/// Status proses autentikasi
enum AuthStatus {
  idle,       // Belum melakukan apa-apa
  loading,    // Sedang memproses login
  success,    // Login berhasil
  error,      // Login gagal
}

/// State untuk autentikasi
class AuthState {
  final AuthStatus status;
  final String? errorMessage;
  final String? userId;        // NIM mahasiswa
  final String? displayName;   // Nama lengkap mahasiswa
  final String? className;     // Kelas mahasiswa (misal: AKB-6A)
  final String? nim;           // NIM eksplisit (sama dengan userId)
  final String? jurusan;       // Program studi mahasiswa
  final String? semester;      // Semester mahasiswa

  const AuthState({
    this.status = AuthStatus.idle,
    this.errorMessage,
    this.userId,
    this.displayName,
    this.className,
    this.nim,
    this.jurusan,
    this.semester,
  });

  bool get isLoading => status == AuthStatus.loading;
  bool get isSuccess => status == AuthStatus.success;
  bool get hasError => status == AuthStatus.error;

  AuthState copyWith({
    AuthStatus? status,
    String? errorMessage,
    String? userId,
    String? displayName,
    String? className,
    String? nim,
    String? jurusan,
    String? semester,
  }) {
    return AuthState(
      status: status ?? this.status,
      errorMessage: errorMessage ?? this.errorMessage,
      userId: userId ?? this.userId,
      displayName: displayName ?? this.displayName,
      className: className ?? this.className,
      nim: nim ?? this.nim,
      jurusan: jurusan ?? this.jurusan,
      semester: semester ?? this.semester,
    );
  }
}

/// Notifier untuk mengelola state autentikasi
class AuthNotifier extends StateNotifier<AuthState> {
  final FirebaseService _firebaseService;

  AuthNotifier(this._firebaseService) : super(const AuthState());

  /// Proses login dengan NIM dan tanggal lahir
  Future<void> login({
    required String nim,
    required String tanggalLahir,
  }) async {
    state = const AuthState(status: AuthStatus.loading);

    try {
      final userData = await _firebaseService.loginWithNimAndTanggalLahir(
        nim: nim,
        tanggalLahir: tanggalLahir,
      );

      // Simpan data login untuk auto-login berikutnya
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('saved_nim', nim);
      await prefs.setString('saved_tanggal_lahir', tanggalLahir);
      // Cache nama dan kelas untuk offline
      final fullName = userData['full_name'] as String? ?? userData['name'] as String? ?? '';
      final className = userData['class_name'] as String? ?? '';
      final jurusan = userData['jurusan'] as String? ?? userData['prodi'] as String? ?? '';
      final semester = userData['semester']?.toString() ?? '';
      if (fullName.isNotEmpty) await prefs.setString('cached_full_name', fullName);
      if (className.isNotEmpty) await prefs.setString('cached_class_name', className);
      if (jurusan.isNotEmpty) await prefs.setString('cached_jurusan', jurusan);
      if (semester.isNotEmpty) await prefs.setString('cached_semester', semester);

      state = AuthState(
        status: AuthStatus.success,
        userId: nim,
        nim: nim,
        displayName: fullName.isNotEmpty ? fullName : 'Mahasiswa $nim',
        className: className,
        jurusan: jurusan,
        semester: semester,
      );

      // Set profil mahasiswa di NotificationService untuk filter RTDB
      NotificationService.setStudentProfile(
        jurusan: jurusan,
        semester: semester,
        kelas: className,
      );

      // Mulai listen RTDB untuk notifikasi ujian
      NotificationService.startListening();

      // Update last_seen di Firestore
      await NotificationService.saveTokenForUser(nim);
    } on FirebaseAuthException catch (e) {
      state = AuthState(
        status: AuthStatus.error,
        errorMessage: _translateFirebaseError(e.code),
      );
    } catch (e) {
      state = const AuthState(
        status: AuthStatus.error,
        errorMessage: 'Kesalahan koneksi. Periksa jaringan internet Anda.',
      );
    }
  }

  /// Coba lakukan auto-login dengan data tersimpan di SharedPreferences
  Future<bool> tryAutoLogin() async {
    try {
      final prefs = await SharedPreferences.getInstance();
      final nim = prefs.getString('saved_nim');
      final tanggalLahir = prefs.getString('saved_tanggal_lahir');

      if (nim != null && tanggalLahir != null) {
        state = const AuthState(status: AuthStatus.loading);

        String fullName = prefs.getString('cached_full_name') ?? '';
        String className = prefs.getString('cached_class_name') ?? '';
        String jurusan = prefs.getString('cached_jurusan') ?? '';
        String semester = prefs.getString('cached_semester') ?? '';

        try {
          final userData = await _firebaseService.loginWithNimAndTanggalLahir(
            nim: nim,
            tanggalLahir: tanggalLahir,
          );
          if (userData != null) {
            fullName = userData['full_name'] as String? ?? userData['name'] as String? ?? fullName;
            className = userData['class_name'] as String? ?? className;
            jurusan = userData['jurusan'] as String? ?? userData['prodi'] as String? ?? jurusan;
            semester = userData['semester']?.toString() ?? semester;

            // Update cache
            if (fullName.isNotEmpty) await prefs.setString('cached_full_name', fullName);
            if (className.isNotEmpty) await prefs.setString('cached_class_name', className);
            if (jurusan.isNotEmpty) await prefs.setString('cached_jurusan', jurusan);
            if (semester.isNotEmpty) await prefs.setString('cached_semester', semester);
          }
        } catch (e) {
          if (e is FirebaseAuthException &&
              (e.code == 'user-not-found' || e.code == 'wrong-password' || e.code == 'user-disabled')) {
            await prefs.remove('saved_nim');
            await prefs.remove('saved_tanggal_lahir');
            state = const AuthState();
            return false;
          }
          // Network error — gunakan data cache
        }

        state = AuthState(
          status: AuthStatus.success,
          userId: nim,
          nim: nim,
          displayName: fullName.isNotEmpty ? fullName : 'Mahasiswa $nim',
          className: className,
          jurusan: jurusan,
          semester: semester,
        );

        // Set profil dan mulai listen RTDB saat auto-login
        NotificationService.setStudentProfile(
          jurusan: jurusan,
          semester: semester,
          kelas: className,
        );
        NotificationService.startListening();

        return true;
      }
    } catch (e) {
      // Abaikan error pembacaan prefs
    }
    return false;
  }

  /// Logout dan hapus data saved login
  Future<void> logout() async {
    try {
      // Hentikan RTDB listener
      NotificationService.stopListening();

      final prefs = await SharedPreferences.getInstance();
      // Hapus kredensial tersimpan
      await prefs.remove('saved_nim');
      await prefs.remove('saved_tanggal_lahir');
      // Hapus semua cache profil
      await prefs.remove('cached_full_name');
      await prefs.remove('cached_class_name');
      await prefs.remove('cached_jurusan');
      await prefs.remove('cached_semester');
      await prefs.remove('fcm_token');

      // Sign out dari Firebase Auth
      await _firebaseService.logout();
    } catch (e) {
      debugPrint('[AuthProvider] Error saat logout: $e');
    } finally {
      // Reset state ke idle
      state = const AuthState();
    }
  }

  /// Reset state ke idle (digunakan saat kembali ke layar login)
  void reset() {
    state = const AuthState();
  }

  /// Terjemahkan kode error Firebase ke Bahasa Indonesia
  String _translateFirebaseError(String code) {
    switch (code) {
      case 'user-not-found':
        return 'NIM tidak ditemukan dalam sistem. Pastikan NIM sudah benar.';
      case 'wrong-password':
        return 'Tanggal lahir tidak sesuai. Periksa kembali tanggal lahir Anda.';
      case 'network-request-failed':
        return 'Tidak ada koneksi internet. Pastikan perangkat terhubung ke WiFi kampus.';
      case 'too-many-requests':
        return 'Terlalu banyak percobaan login. Tunggu beberapa menit dan coba lagi.';
      case 'user-disabled':
        return 'Akun Anda dinonaktifkan. Hubungi pengawas ujian.';
      default:
        return 'Terjadi kesalahan. Kode: $code. Hubungi pengawas ujian.';
    }
  }
}

/// Provider untuk AuthNotifier
final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final firebaseService = ref.watch(firebaseServiceProvider);
  return AuthNotifier(firebaseService);
});

/// Provider untuk Firebase current user stream (reactive)
final authStateProvider = StreamProvider<User?>((ref) {
  return FirebaseAuth.instance.authStateChanges();
});
