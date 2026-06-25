// ============================================================
// geofence_failure_screen.dart — SCR-M05a: Geofence Failure
// Tampilkan peta + auto-retry GPS setiap 10 detik
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'dart:math' as math;
import '../providers/geofence_provider.dart';
import '../router/app_router.dart';

/// SCR-M05a: Layar kegagalan geofence dengan peta dan auto-retry
class GeofenceFailureScreen extends ConsumerStatefulWidget {
  const GeofenceFailureScreen({super.key});

  @override
  ConsumerState<GeofenceFailureScreen> createState() =>
      _GeofenceFailureScreenState();
}

class _GeofenceFailureScreenState extends ConsumerState<GeofenceFailureScreen>
    with SingleTickerProviderStateMixin {
  // Controller animasi countdown timer
  late final AnimationController _countdownController;

  GoogleMapController? _mapController;
  bool _hasNavigated = false;

  // Koordinat default kampus FEB UNSAP Subang
  static const LatLng _campusLocation = LatLng(-6.5634, 107.7533);
  static const double _campusRadius = 500.0; // meter

  @override
  void initState() {
    super.initState();

    // Animasi untuk countdown bar (10 detik)
    _countdownController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 10),
    );

    // Mulai auto-retry
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _startRetryLoop();
    });
  }

  @override
  void dispose() {
    _countdownController.dispose();
    ref.read(geofenceProvider.notifier).stopAutoRetry();
    super.dispose();
  }

  Future<void> _startRetryLoop() async {
    _countdownController.forward(from: 0);
    ref.read(geofenceProvider.notifier).startAutoRetry();
  }

  @override
  Widget build(BuildContext context) {
    final geofenceState = ref.watch(geofenceProvider);
    final result = geofenceState.result;

    // Jika sekarang sudah lulus, navigasi ke layar berikutnya
    if (geofenceState.isPassed && !_hasNavigated) {
      _hasNavigated = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        context.go(AppRoutes.examDashboard);
      });
    }

    // Reset countdown saat ada retry baru
    if (geofenceState.isChecking) {
      _countdownController.forward(from: 0);
    }

    // Posisi mahasiswa saat ini (jika tersedia)
    final LatLng? studentLocation = result?.currentLat != null
        ? LatLng(result!.currentLat!, result.currentLng!)
        : null;

    return Scaffold(
      backgroundColor: const Color(0xFF0D1B2A),
      body: SafeArea(
        child: Column(
          children: [
            // === Header ===
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 24, 24, 0),
              child: Column(
                children: [
                  // Ikon peringatan
                  Container(
                    width: 64,
                    height: 64,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.orange.withValues(alpha: 0.15),
                      border: Border.all(
                        color: Colors.orange.withValues(alpha: 0.5),
                        width: 2,
                      ),
                    ),
                    child: const Icon(
                      Icons.location_off,
                      color: Colors.orange,
                      size: 32,
                    ),
                  ),

                  const SizedBox(height: 16),

                  const Text(
                    'Di Luar Area Kampus',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                    ),
                  ),

                  const SizedBox(height: 8),

                  Text(
                    'Mohon pindah ke dalam area kampus FEB UNSAP\nuntuk dapat mengakses ujian.',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.7),
                      fontSize: 13,
                      height: 1.5,
                    ),
                  ),

                  const SizedBox(height: 16),

                  // Info jarak jika tersedia
                  if (result?.distanceMeters != null)
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 16,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: Colors.orange.withValues(alpha: 0.15),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: Colors.orange.withValues(alpha: 0.3),
                        ),
                      ),
                      child: Text(
                        'Jarak dari kampus: ${result!.distanceMeters!.toStringAsFixed(0)} meter '
                        '(batas: ${_campusRadius.toInt()} meter)',
                        style: const TextStyle(
                          color: Colors.orange,
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ),
                ],
              ),
            ),

            const SizedBox(height: 16),

            // === Peta Mini (Google Maps) ===
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(16),
                  child: studentLocation != null
                      ? _buildGoogleMap(studentLocation)
                      : _buildMapPlaceholder(),
                ),
              ),
            ),

            // === Panel Bawah: Countdown & Status ===
            Container(
              padding: const EdgeInsets.all(20),
              child: Column(
                children: [
                  // Countdown auto-retry
                  Row(
                    children: [
                      Icon(
                        Icons.refresh,
                        color: Colors.white.withValues(alpha: 0.5),
                        size: 16,
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: AnimatedBuilder(
                          animation: _countdownController,
                          builder: (context, _) {
                            final secondsLeft = ((1 - _countdownController.value) * 10).ceil();
                            return Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  geofenceState.isChecking
                                      ? 'Memeriksa lokasi... (percobaan ${geofenceState.retryCount + 1})'
                                      : 'Cek ulang dalam $secondsLeft detik...',
                                  style: TextStyle(
                                    color: Colors.white.withValues(alpha: 0.6),
                                    fontSize: 12,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                LinearProgressIndicator(
                                  value: geofenceState.isChecking
                                      ? null // Indeterminate saat checking
                                      : 1 - _countdownController.value,
                                  backgroundColor: Colors.white.withValues(alpha: 0.1),
                                  valueColor: const AlwaysStoppedAnimation<Color>(
                                    Color(0xFF4FC3F7),
                                  ),
                                  minHeight: 4,
                                ),
                              ],
                            );
                          },
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  // Tombol Coba Lagi Manual
                  SizedBox(
                    width: double.infinity,
                    height: 48,
                    child: OutlinedButton.icon(
                      onPressed: geofenceState.isChecking
                          ? null
                          : () {
                              setState(() => _hasNavigated = false);
                              _countdownController.forward(from: 0);
                              ref.read(geofenceProvider.notifier).runCheck();
                            },
                      icon: const Icon(Icons.gps_fixed, size: 18),
                      label: Text(
                        geofenceState.isChecking
                            ? 'Memeriksa...'
                            : 'Periksa Lokasi Sekarang',
                      ),
                      style: OutlinedButton.styleFrom(
                        foregroundColor: const Color(0xFF4FC3F7),
                        side: BorderSide(
                          color: const Color(0xFF4FC3F7).withValues(alpha: 0.5),
                        ),
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Google Maps dengan marker mahasiswa dan lingkaran radius kampus
  Widget _buildGoogleMap(LatLng studentLocation) {
    return GoogleMap(
      onMapCreated: (controller) {
        _mapController = controller;
        // Sesuaikan kamera untuk menampilkan kedua titik
        _mapController?.animateCamera(
          CameraUpdate.newLatLngBounds(
            _getLatLngBounds(studentLocation, _campusLocation),
            80,
          ),
        );
      },
      initialCameraPosition: const CameraPosition(
        target: _campusLocation,
        zoom: 14,
      ),
      markers: {
        // Marker posisi mahasiswa
        Marker(
          markerId: const MarkerId('student'),
          position: studentLocation,
          icon: BitmapDescriptor.defaultMarkerWithHue(
            BitmapDescriptor.hueBlue,
          ),
          infoWindow: const InfoWindow(title: 'Posisi Anda'),
        ),
        // Marker posisi kampus
        Marker(
          markerId: const MarkerId('campus'),
          position: _campusLocation,
          icon: BitmapDescriptor.defaultMarkerWithHue(
            BitmapDescriptor.hueRed,
          ),
          infoWindow: const InfoWindow(title: 'FEB UNSAP'),
        ),
      },
      circles: {
        // Lingkaran radius kampus yang diperbolehkan
        Circle(
          circleId: const CircleId('campus_radius'),
          center: _campusLocation,
          radius: _campusRadius,
          fillColor: Colors.blue.withValues(alpha: 0.1),
          strokeColor: Colors.blue.withValues(alpha: 0.5),
          strokeWidth: 2,
        ),
      },
      mapType: MapType.normal,
      myLocationEnabled: true,
      myLocationButtonEnabled: false,
      zoomControlsEnabled: false,
      compassEnabled: false,
    );
  }

  /// Placeholder peta jika lokasi belum tersedia
  Widget _buildMapPlaceholder() {
    return Container(
      color: const Color(0xFF1A2A3A),
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const CircularProgressIndicator(
              valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF4FC3F7)),
            ),
            const SizedBox(height: 16),
            Text(
              'Mengambil koordinat GPS...',
              style: TextStyle(color: Colors.white.withValues(alpha: 0.6)),
            ),
          ],
        ),
      ),
    );
  }

  /// Hitung bounding box untuk dua titik koordinat
  LatLngBounds _getLatLngBounds(LatLng point1, LatLng point2) {
    final double minLat = math.min(point1.latitude, point2.latitude);
    final double maxLat = math.max(point1.latitude, point2.latitude);
    final double minLng = math.min(point1.longitude, point2.longitude);
    final double maxLng = math.max(point1.longitude, point2.longitude);

    return LatLngBounds(
      southwest: LatLng(minLat, minLng),
      northeast: LatLng(maxLat, maxLng),
    );
  }
}
