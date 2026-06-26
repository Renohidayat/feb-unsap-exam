import 'package:flutter/services.dart';

class KioskService {
  static const MethodChannel _securityChannel =
      MethodChannel('com.febunsap.exam/security');

  /// Mengaktifkan FLAG_SECURE (mencegah screenshot dan screen recording)
  static Future<bool> enableSecureFlag() async {
    try {
      final result = await _securityChannel.invokeMethod<bool>('enableSecureFlag');
      return result ?? false;
    } on PlatformException catch (e) {
      print('Error enableSecureFlag: ${e.message}');
      return false;
    }
  }

  /// Menonaktifkan FLAG_SECURE
  static Future<bool> disableSecureFlag() async {
    try {
      final result = await _securityChannel.invokeMethod<bool>('disableSecureFlag');
      return result ?? false;
    } on PlatformException catch (e) {
      print('Error disableSecureFlag: ${e.message}');
      return false;
    }
  }

  /// Memulai Lock Task Mode (Kiosk Mode)
  static Future<bool> startKioskMode() async {
    try {
      final result = await _securityChannel.invokeMethod<bool>('startKioskMode');
      return result ?? false;
    } on PlatformException catch (e) {
      print('Error startKioskMode: ${e.message}');
      return false;
    }
  }

  /// Menghentikan Lock Task Mode (Kiosk Mode)
  static Future<bool> stopKioskMode() async {
    try {
      final result = await _securityChannel.invokeMethod<bool>('stopKioskMode');
      return result ?? false;
    } on PlatformException catch (e) {
      print('Error stopKioskMode: ${e.message}');
      return false;
    }
  }
}
