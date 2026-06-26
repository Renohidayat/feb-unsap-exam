// ============================================================
// geofence_provider.dart — Riverpod Provider Geofence & Jaringan
// Mengelola state pengecekan lokasi dan WiFi (SCR-M05)
// ============================================================

import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:feb_unsap_exam/core/services/geofence_service.dart';
import 'package:feb_unsap_exam/core/providers/device_security_provider.dart';

/// Status pengecekan geofence
enum GeofenceStatus {
  idle,       // Belum dimulai
  checking,   // Sedang memeriksa
  passed,     // Lulus semua cek
  failed,     // Gagal (di luar area atau jaringan salah)
}

/// State untuk geofence provider
class GeofenceState {
  final GeofenceStatus status;
  final GeofenceCheckResult? result;
  final String? errorMessage;
  final int retryCount;         // Hitungan percobaan ulang GPS

  const GeofenceState({
    this.status = GeofenceStatus.idle,
    this.result,
    this.errorMessage,
    this.retryCount = 0,
  });

  bool get isChecking => status == GeofenceStatus.checking;
  bool get isPassed => status == GeofenceStatus.passed;
  bool get isFailed => status == GeofenceStatus.failed;

  GeofenceState copyWith({
    GeofenceStatus? status,
    GeofenceCheckResult? result,
    String? errorMessage,
    int? retryCount,
  }) {
    return GeofenceState(
      status: status ?? this.status,
      result: result ?? this.result,
      errorMessage: errorMessage,
      retryCount: retryCount ?? this.retryCount,
    );
  }
}

/// Provider untuk GeofenceService
final geofenceServiceProvider = Provider<GeofenceService>((ref) {
  final firebaseService = ref.watch(firebaseServiceProvider);
  return GeofenceService(firebaseService);
});

/// Notifier untuk geofence state
class GeofenceNotifier extends StateNotifier<GeofenceState> {
  final GeofenceService _geofenceService;
  Timer? _retryTimer; // Timer untuk auto-retry setiap 10 detik

  GeofenceNotifier(this._geofenceService) : super(const GeofenceState());

  /// Jalankan pengecekan geofence dan jaringan
  Future<void> runCheck() async {
    state = state.copyWith(
      status: GeofenceStatus.checking,
      errorMessage: null,
    );

    final result = await _geofenceService.runCheck();

    if (result.isPassed) {
      // Semua cek lulus
      _retryTimer?.cancel();
      state = state.copyWith(
        status: GeofenceStatus.passed,
        result: result,
      );
    } else {
      // Ada yang gagal
      state = state.copyWith(
        status: GeofenceStatus.failed,
        result: result,
        errorMessage: result.errorMessage,
      );
    }
  }

  /// Mulai auto-retry GPS setiap 10 detik (untuk SCR-M05a)
  void startAutoRetry() {
    _retryTimer?.cancel();
    _retryTimer = Timer.periodic(const Duration(seconds: 10), (_) async {
      state = state.copyWith(retryCount: state.retryCount + 1);
      await runCheck();
    });
  }

  /// Hentikan auto-retry
  void stopAutoRetry() {
    _retryTimer?.cancel();
    _retryTimer = null;
  }

  /// Reset state
  void reset() {
    stopAutoRetry();
    state = const GeofenceState();
  }

  @override
  void dispose() {
    _retryTimer?.cancel();
    super.dispose();
  }
}

/// Provider utama geofence
final geofenceProvider =
    StateNotifierProvider<GeofenceNotifier, GeofenceState>((ref) {
  final geofenceService = ref.watch(geofenceServiceProvider);
  return GeofenceNotifier(geofenceService);
});
