// ============================================================
// device_check_service.dart — Layanan Pemeriksaan Keamanan Perangkat
// Deteksi root, custom ROM, developer options, USB debug, dual apps
// ============================================================

import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter/services.dart';
import 'package:device_info_plus/device_info_plus.dart';
import 'package:flutter_jailbreak_detection/flutter_jailbreak_detection.dart';

/// Model untuk hasil satu pemeriksaan keamanan
class SecurityCheckResult {
  final String checkName;    // Nama pemeriksaan (tampil di UI)
  final bool isPassed;       // true = aman, false = gagal
  final String? failReason;  // Alasan kegagalan jika ada

  const SecurityCheckResult({
    required this.checkName,
    required this.isPassed,
    this.failReason,
  });
}

/// Service yang menjalankan semua pemeriksaan keamanan perangkat Android
class DeviceCheckService {
  final DeviceInfoPlugin _deviceInfo = DeviceInfoPlugin();

  /// Jalankan semua 5 pemeriksaan secara berurutan.
  /// Mengembalikan [Stream] agar progress bisa ditampilkan real-time di UI.
  Stream<SecurityCheckResult> runAllChecks() async* {
    // === CHECK 1: Root Detection ===
    yield* _checkRoot();
    await Future.delayed(const Duration(milliseconds: 600));

    // === CHECK 2: Custom ROM Detection ===
    yield* _checkCustomRom();
    await Future.delayed(const Duration(milliseconds: 600));

    // === CHECK 3: Developer Options ===
    yield* _checkDeveloperOptions();
    await Future.delayed(const Duration(milliseconds: 600));

    // === CHECK 4: USB Debugging ===
    yield* _checkUsbDebugging();
    await Future.delayed(const Duration(milliseconds: 600));

    // === CHECK 5: Dual Apps / Cloned Apps ===
    yield* _checkDualApps();
  }

  // ---------------------------------------------------------
  // CHECK 1: Deteksi Root
  // Menggunakan package flutter_jailbreak_detection
  // ---------------------------------------------------------
  Stream<SecurityCheckResult> _checkRoot() async* {
    try {
      final bool isJailbroken = await FlutterJailbreakDetection.jailbroken;
      yield SecurityCheckResult(
        checkName: 'Root Detection',
        isPassed: !isJailbroken,
        failReason: isJailbroken
            ? 'Perangkat terdeteksi dalam kondisi root/jailbreak'
            : null,
      );
    } catch (e) {
      // Jika plugin gagal, anggap tidak aman (fail-safe)
      debugPrint('[DeviceCheck] Error root check: $e');
      yield const SecurityCheckResult(
        checkName: 'Root Detection',
        isPassed: false,
        failReason: 'Gagal melakukan verifikasi root detection',
      );
    }
  }

  // ---------------------------------------------------------
  // CHECK 2: Deteksi Custom ROM
  // Periksa fingerprint build untuk AOSP yang tidak resmi
  // ---------------------------------------------------------
  Stream<SecurityCheckResult> _checkCustomRom() async* {
    try {
      if (!Platform.isAndroid) {
        yield const SecurityCheckResult(
          checkName: 'Custom ROM Detection',
          isPassed: true,
        );
        return;
      }

      final AndroidDeviceInfo androidInfo = await _deviceInfo.androidInfo;
      final buildFingerprint = androidInfo.fingerprint.toLowerCase();
      final buildTags = androidInfo.tags.toLowerCase();

      // release-keys adalah tanda ROM resmi
      final bool hasReleaseKeys = buildTags.contains('release-keys');
      final bool isEmulator = !androidInfo.isPhysicalDevice;

      // Gagal jika bukan release-keys atau berjalan di emulator
      final bool isPassed = hasReleaseKeys && !isEmulator;

      yield SecurityCheckResult(
        checkName: 'Custom ROM Detection',
        isPassed: isPassed,
        failReason: !isPassed
            ? (isEmulator
                ? 'Perangkat adalah emulator/virtual device'
                : 'Terdeteksi Custom ROM (build tags: $buildTags)')
            : null,
      );

      debugPrint('[DeviceCheck] ROM Fingerprint: $buildFingerprint');
      debugPrint('[DeviceCheck] ROM Tags: $buildTags');
    } catch (e) {
      debugPrint('[DeviceCheck] Error custom ROM check: $e');
      yield const SecurityCheckResult(
        checkName: 'Custom ROM Detection',
        isPassed: false,
        failReason: 'Gagal memverifikasi integritas ROM',
      );
    }
  }

  // ---------------------------------------------------------
  // CHECK 3: Deteksi Developer Options
  // Membaca Settings.Global.DEVELOPMENT_SETTINGS_ENABLED via platform channel
  // ---------------------------------------------------------
  Stream<SecurityCheckResult> _checkDeveloperOptions() async* {
    try {
      // Gunakan MethodChannel untuk membaca setting Android
      const platform = MethodChannel('com.febunsap.exam/security');
      final bool devOptionsEnabled = await platform.invokeMethod(
        'isDeveloperOptionsEnabled',
      );

      yield SecurityCheckResult(
        checkName: 'Developer Options Detection',
        isPassed: kDebugMode ? true : !devOptionsEnabled,
        failReason: (!kDebugMode && devOptionsEnabled)
            ? 'Developer Options aktif. Nonaktifkan di Pengaturan → Sistem'
            : null,
      );
    } on MissingPluginException {
      // Jika channel belum diimplementasi (development), lewati
      debugPrint('[DeviceCheck] Platform channel belum tersedia (dev mode)');
      yield const SecurityCheckResult(
        checkName: 'Developer Options Detection',
        isPassed: true, // Anggap lolos saat development
      );
    } catch (e) {
      debugPrint('[DeviceCheck] Error dev options check: $e');
      yield const SecurityCheckResult(
        checkName: 'Developer Options Detection',
        isPassed: false,
        failReason: 'Gagal memverifikasi Developer Options',
      );
    }
  }

  // ---------------------------------------------------------
  // CHECK 4: Deteksi USB Debugging
  // Membaca ADB_ENABLED via platform channel
  // ---------------------------------------------------------
  Stream<SecurityCheckResult> _checkUsbDebugging() async* {
    try {
      const platform = MethodChannel('com.febunsap.exam/security');
      final bool usbDebugEnabled = await platform.invokeMethod(
        'isUsbDebuggingEnabled',
      );

      yield SecurityCheckResult(
        checkName: 'USB Debugging Detection',
        isPassed: kDebugMode ? true : !usbDebugEnabled,
        failReason: (!kDebugMode && usbDebugEnabled)
            ? 'USB Debugging aktif. Nonaktifkan di Pengaturan → Developer Options'
            : null,
      );
    } on MissingPluginException {
      debugPrint('[DeviceCheck] Platform channel belum tersedia (dev mode)');
      yield const SecurityCheckResult(
        checkName: 'USB Debugging Detection',
        isPassed: true,
      );
    } catch (e) {
      debugPrint('[DeviceCheck] Error USB debug check: $e');
      yield const SecurityCheckResult(
        checkName: 'USB Debugging Detection',
        isPassed: false,
        failReason: 'Gagal memverifikasi status USB Debugging',
      );
    }
  }

  // ---------------------------------------------------------
  // CHECK 5: Deteksi Dual Apps / Cloned Apps
  // Periksa apakah app berjalan di dalam user profile kloning
  // ---------------------------------------------------------
  Stream<SecurityCheckResult> _checkDualApps() async* {
    try {
      // Deteksi dual space / app cloner melalui user ID Android
      // userId != 0 berarti berjalan di secondary/clone user profile
      const platform = MethodChannel('com.febunsap.exam/security');
      final int androidUserId = await platform.invokeMethod('getAndroidUserId');

      final bool isDualApp = androidUserId != 0;

      yield SecurityCheckResult(
        checkName: 'Dual Apps Detection',
        isPassed: !isDualApp,
        failReason: isDualApp
            ? 'Aplikasi berjalan di dalam Dual Space / App Clone'
            : null,
      );
    } on MissingPluginException {
      debugPrint('[DeviceCheck] Platform channel belum tersedia (dev mode)');
      yield const SecurityCheckResult(
        checkName: 'Dual Apps Detection',
        isPassed: true,
      );
    } catch (e) {
      debugPrint('[DeviceCheck] Error dual apps check: $e');
      yield const SecurityCheckResult(
        checkName: 'Dual Apps Detection',
        isPassed: false,
        failReason: 'Gagal memverifikasi status Dual Apps',
      );
    }
  }

  /// Ambil ID unik perangkat untuk keperluan logging
  Future<String> getDeviceId() async {
    try {
      final AndroidDeviceInfo androidInfo = await _deviceInfo.androidInfo;
      return androidInfo.id; // Android ID
    } catch (e) {
      return 'unknown_device_${DateTime.now().millisecondsSinceEpoch}';
    }
  }
}
