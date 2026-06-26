// ============================================================
// geofence_failure_screen.dart — SCR-M05a: Geofence Failure
// Tampilkan peta + auto-retry GPS setiap 10 detik
// Styled to match reference geofence_screen failure UI
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'dart:math' as math;
import 'package:feb_unsap_exam/features/exam/providers/geofence_provider.dart';
import 'package:feb_unsap_exam/core/router/app_router.dart';

class GeofenceFailureScreen extends ConsumerStatefulWidget {
  const GeofenceFailureScreen({super.key});

  @override
  ConsumerState<GeofenceFailureScreen> createState() =>
      _DeviceBlockedScreenState();
}

class _DeviceBlockedScreenState extends ConsumerState<GeofenceFailureScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _countdownController;
  GoogleMapController? _mapController;
  bool _hasNavigated = false;

  // Koordinat default kampus FEB UNSAP Subang
  static const LatLng _campusLocation = LatLng(-6.5634, 107.7533);
  static const double _campusRadius = 500.0; // meter

  @override
  void initState() {
    super.initState();

    _countdownController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 10),
    );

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

    if (geofenceState.isPassed && !_hasNavigated) {
      _hasNavigated = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        context.go(AppRoutes.examDashboard);
      });
    }

    if (geofenceState.isChecking) {
      _countdownController.forward(from: 0);
    }

    final LatLng? studentLocation = result?.currentLat != null
        ? LatLng(result!.currentLat!, result.currentLng!)
        : null;

    final distanceStr = result?.distanceMeters != null
        ? '${(result!.distanceMeters! / 1000).toStringAsFixed(1)} km'
        : 'di luar jangkauan';

    return Scaffold(
      backgroundColor: const Color(0xFF060F1E),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        automaticallyImplyLeading: false,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios, color: Colors.white, size: 20),
          onPressed: () {
            context.go(AppRoutes.geofence);
          },
        ),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 10.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: const [
                  Icon(
                    Icons.warning_amber_rounded,
                    color: Color(0xFFEF4444),
                    size: 28,
                  ),
                  SizedBox(width: 8),
                  Text(
                    'LOKASI TIDAK VALID',
                    style: TextStyle(
                      color: Color(0xFFEF4444),
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1.0,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 16),
              Container(height: 1, color: Colors.white.withOpacity(0.1)),
              const SizedBox(height: 20),

              // Mini Map Widget
              Expanded(
                child: Container(
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.05),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.white.withOpacity(0.1)),
                  ),
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(16),
                    child: studentLocation != null
                        ? GoogleMap(
                            onMapCreated: (controller) {
                              _mapController = controller;
                              _mapController?.animateCamera(
                                CameraUpdate.newLatLngBounds(
                                  _getLatLngBounds(studentLocation, _campusLocation),
                                  60,
                                ),
                              );
                            },
                            initialCameraPosition: const CameraPosition(
                              target: _campusLocation,
                              zoom: 14,
                            ),
                            markers: {
                              Marker(
                                markerId: const MarkerId('student'),
                                position: studentLocation,
                                icon: BitmapDescriptor.defaultMarkerWithHue(BitmapDescriptor.hueBlue),
                              ),
                              Marker(
                                markerId: const MarkerId('campus'),
                                position: _campusLocation,
                                icon: BitmapDescriptor.defaultMarkerWithHue(BitmapDescriptor.hueRed),
                              ),
                            },
                            circles: {
                              Circle(
                                circleId: const CircleId('campus_radius'),
                                center: _campusLocation,
                                radius: _campusRadius,
                                fillColor: Colors.blue.withOpacity(0.1),
                                strokeColor: Colors.blue.withOpacity(0.5),
                                strokeWidth: 2,
                              ),
                            },
                            zoomControlsEnabled: false,
                            myLocationButtonEnabled: false,
                          )
                        : _buildMapPlaceholder(),
                  ),
                ),
              ),

              const SizedBox(height: 20),

              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: const Color(0xFFEF4444).withOpacity(0.1),
                  border: Border.all(
                    color: const Color(0xFFEF4444).withOpacity(0.5),
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    const Icon(Icons.error_outline, color: Color(0xFFEF4444)),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Text(
                        'Anda terdeteksi berada $distanceStr dari kampus FEB UNSAP',
                        style: const TextStyle(color: Colors.white, fontSize: 13),
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 20),
              Text(
                'Silakan pindah ke area kampus\nFEB UNSAP untuk melanjutkan.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Colors.white.withOpacity(0.7),
                  fontSize: 14,
                  height: 1.5,
                ),
              ),

              const Spacer(),

              // Auto-retry banner
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.05),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Row(
                  children: [
                    const SizedBox(
                      width: 20,
                      height: 20,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        valueColor: AlwaysStoppedAnimation<Color>(
                          Color(0xFFEE9108),
                        ),
                      ),
                    ),
                    const SizedBox(width: 16),
                    Expanded(
                      child: AnimatedBuilder(
                        animation: _countdownController,
                        builder: (context, _) {
                          final secondsLeft = ((1 - _countdownController.value) * 10).ceil();
                          return Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              const Text(
                                'Memeriksa ulang...',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w600,
                                  fontSize: 13,
                                ),
                              ),
                              Text(
                                'Auto-retry dalam: $secondsLeft detik',
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.5),
                                  fontSize: 11,
                                ),
                              ),
                            ],
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 12),

              TextButton(
                onPressed: () {}, // Optional helper contact logic
                child: const Text(
                  'Hubungi Pengawas',
                  style: TextStyle(
                    color: Color(0xFFEE9108),
                    decoration: TextDecoration.underline,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMapPlaceholder() {
    return Container(
      color: Colors.white.withOpacity(0.05),
      child: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(
              Icons.map,
              size: 80,
              color: Colors.white.withOpacity(0.1),
            ),
            const SizedBox(height: 12),
            const CircularProgressIndicator(
              valueColor: AlwaysStoppedAnimation<Color>(Color(0xFFEE9108)),
            ),
          ],
        ),
      ),
    );
  }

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
