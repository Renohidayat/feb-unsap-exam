// ============================================================
// geofence_service.dart — Layanan Pengecekan Lokasi
// Validasi GPS mahasiswa dalam radius kampus FEB UNSAP
// ============================================================

import 'dart:math';
import 'package:flutter/foundation.dart';
import 'package:geolocator/geolocator.dart';
import 'package:feb_unsap_exam/core/services/firebase_service.dart';

/// Model data konfigurasi geofence dari Firestore
class GeofenceConfig {
  final double latitude;
  final double longitude;
  final double radiusMeters;
  final String locationName;

  const GeofenceConfig({
    required this.latitude,
    required this.longitude,
    required this.radiusMeters,
    required this.locationName,
  });

  /// Konfigurasi default FEB UNSAP jika Firestore tidak tersedia
  factory GeofenceConfig.defaultFebUnsap() {
    return const GeofenceConfig(
      latitude: -6.5634,
      longitude: 107.7533,
      radiusMeters: 500.0,
      locationName: 'Kampus FEB UNSAP Subang',
    );
  }

  /// Parsing dari data Firestore
  factory GeofenceConfig.fromFirestore(Map<String, dynamic> data) {
    return GeofenceConfig(
      latitude: (data['latitude'] as num).toDouble(),
      longitude: (data['longitude'] as num).toDouble(),
      radiusMeters: (data['radius_meters'] as num).toDouble(),
      locationName: data['name'] as String? ?? 'Kampus FEB UNSAP',
    );
  }
}

/// Hasil pengecekan geofence (GPS saja)
class GeofenceCheckResult {
  final bool isInsideGeofence;
  final double? distanceMeters;
  final double? currentLat;
  final double? currentLng;
  final String? errorMessage;

  const GeofenceCheckResult({
    required this.isInsideGeofence,
    this.distanceMeters,
    this.currentLat,
    this.currentLng,
    this.errorMessage,
  });

  /// Lulus jika dalam area kampus (WiFi tidak diwajibkan)
  bool get isPassed => isInsideGeofence;

  /// Selalu true — jaringan bebas (tidak dicek)
  bool get isOnCampusNetwork => true;

  /// Tidak ada SSID yang dicek
  String? get currentSsid => null;
}

/// Service untuk pemeriksaan geofence (GPS only)
class GeofenceService {
  final FirebaseService _firebaseService;

  GeofenceService(this._firebaseService);

  /// Minta izin lokasi dari user
  Future<bool> requestLocationPermission() async {
    bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) {
      debugPrint('[GeofenceService] Layanan GPS tidak aktif');
      return false;
    }

    LocationPermission permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
      if (permission == LocationPermission.denied) {
        debugPrint('[GeofenceService] Izin lokasi ditolak');
        return false;
      }
    }

    if (permission == LocationPermission.deniedForever) {
      debugPrint('[GeofenceService] Izin lokasi ditolak permanen');
      return false;
    }

    return true;
  }

  /// Jalankan pengecekan GPS
  Future<GeofenceCheckResult> runCheck() async {
    try {
      final configData = await _firebaseService.getGeofenceConfig();
      final config = configData != null
          ? GeofenceConfig.fromFirestore(configData)
          : GeofenceConfig.defaultFebUnsap();

      return await _checkGpsLocation(config);
    } catch (e) {
      debugPrint('[GeofenceService] Error saat pengecekan: $e');
      return GeofenceCheckResult(
        isInsideGeofence: false,
        errorMessage: 'Gagal melakukan pengecekan lokasi: $e',
      );
    }
  }

  /// Hitung jarak antara dua koordinat menggunakan formula Haversine
  double calculateDistanceMeters({
    required double lat1,
    required double lon1,
    required double lat2,
    required double lon2,
  }) {
    const double R = 6371000;
    final double phi1 = lat1 * pi / 180;
    final double phi2 = lat2 * pi / 180;
    final double deltaPhi = (lat2 - lat1) * pi / 180;
    final double deltaLambda = (lon2 - lon1) * pi / 180;

    final double a = sin(deltaPhi / 2) * sin(deltaPhi / 2) +
        cos(phi1) * cos(phi2) * sin(deltaLambda / 2) * sin(deltaLambda / 2);
    final double c = 2 * atan2(sqrt(a), sqrt(1 - a));

    return R * c;
  }

  Future<GeofenceCheckResult> _checkGpsLocation(GeofenceConfig config) async {
    try {
      final hasPermission = await requestLocationPermission();
      if (!hasPermission) {
        return GeofenceCheckResult(
          isInsideGeofence: false,
          errorMessage: 'Izin GPS tidak diberikan. Aktifkan lokasi di pengaturan.',
        );
      }

      final Position position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.high,
          timeLimit: Duration(seconds: 15),
        ),
      );

      final distance = calculateDistanceMeters(
        lat1: position.latitude,
        lon1: position.longitude,
        lat2: config.latitude,
        lon2: config.longitude,
      );

      final bool isInside = distance <= config.radiusMeters;

      debugPrint('[GeofenceService] Posisi: ${position.latitude}, ${position.longitude}');
      debugPrint('[GeofenceService] Jarak dari kampus: ${distance.toStringAsFixed(0)} meter');

      return GeofenceCheckResult(
        isInsideGeofence: isInside,
        distanceMeters: distance,
        currentLat: position.latitude,
        currentLng: position.longitude,
      );
    } catch (e) {
      debugPrint('[GeofenceService] Error GPS: $e');
      return GeofenceCheckResult(
        isInsideGeofence: false,
        errorMessage: 'Gagal mendapatkan lokasi GPS. Pastikan GPS aktif.',
      );
    }
  }
}
