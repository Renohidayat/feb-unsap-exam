// ============================================================
// device_security_provider.dart — Riverpod Provider Keamanan Perangkat
// Mengelola state untuk SCR-M02 (Integrity Gate) dan SCR-M02a (Blocked)
// ============================================================

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:feb_unsap_exam/core/services/device_check_service.dart';
import 'package:feb_unsap_exam/core/services/firebase_service.dart';

// Provider untuk service instances
final deviceCheckServiceProvider = Provider<DeviceCheckService>((ref) {
  return DeviceCheckService();
});

final firebaseServiceProvider = Provider<FirebaseService>((ref) {
  return FirebaseService();
});

/// State untuk integrity gate
class DeviceSecurityState {
  final List<SecurityCheckResult> completedChecks; // Hasil yang sudah selesai
  final bool isRunning;          // Sedang memeriksa
  final bool isComplete;         // Semua cek selesai
  final bool allPassed;          // Semua cek lulus
  final String? deviceId;        // ID perangkat untuk logging

  const DeviceSecurityState({
    this.completedChecks = const [],
    this.isRunning = false,
    this.isComplete = false,
    this.allPassed = false,
    this.deviceId,
  });

  /// Hitung persentase progres (0.0 – 1.0)
  double get progress =>
      completedChecks.isEmpty ? 0.0 : completedChecks.length / 5.0;

  /// Kumpulkan semua alasan kegagalan
  List<String> get failedReasons => completedChecks
      .where((c) => !c.isPassed && c.failReason != null)
      .map((c) => c.failReason!)
      .toList();

  DeviceSecurityState copyWith({
    List<SecurityCheckResult>? completedChecks,
    bool? isRunning,
    bool? isComplete,
    bool? allPassed,
    String? deviceId,
  }) {
    return DeviceSecurityState(
      completedChecks: completedChecks ?? this.completedChecks,
      isRunning: isRunning ?? this.isRunning,
      isComplete: isComplete ?? this.isComplete,
      allPassed: allPassed ?? this.allPassed,
      deviceId: deviceId ?? this.deviceId,
    );
  }
}

/// Notifier untuk mengelola state keamanan perangkat
class DeviceSecurityNotifier extends StateNotifier<DeviceSecurityState> {
  final DeviceCheckService _checkService;
  final FirebaseService _firebaseService;

  DeviceSecurityNotifier(this._checkService, this._firebaseService)
      : super(const DeviceSecurityState());

  /// Mulai proses pemeriksaan keamanan perangkat
  Future<void> startSecurityChecks() async {
    // Reset state ke awal
    state = const DeviceSecurityState(isRunning: true);

    final List<SecurityCheckResult> results = [];
    final deviceId = await _checkService.getDeviceId();

    state = state.copyWith(deviceId: deviceId);

    // Stream hasil pemeriksaan satu per satu
    await for (final result in _checkService.runAllChecks()) {
      results.add(result);
      state = state.copyWith(completedChecks: List.from(results));
    }

    // Tentukan apakah semua lolos
    final allPassed = results.every((r) => r.isPassed);

    state = state.copyWith(
      isRunning: false,
      isComplete: true,
      allPassed: allPassed,
    );

    // Jika ada yang gagal, catat ke Firestore
    if (!allPassed) {
      await _firebaseService.blockDevice(
        deviceId: deviceId,
        userId: 'unknown', // Belum login saat ini
        reasons: state.failedReasons,
      );
    }
  }

  /// Reset state (untuk retry jika diperlukan)
  void reset() {
    state = const DeviceSecurityState();
  }
}

/// Provider utama untuk device security
final deviceSecurityProvider =
    StateNotifierProvider<DeviceSecurityNotifier, DeviceSecurityState>((ref) {
  final checkService = ref.watch(deviceCheckServiceProvider);
  final firebaseService = ref.watch(firebaseServiceProvider);
  return DeviceSecurityNotifier(checkService, firebaseService);
});
