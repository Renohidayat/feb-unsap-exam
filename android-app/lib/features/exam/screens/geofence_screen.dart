// ============================================================
// geofence_screen.dart — SCR-M05: Geofence & Network Check
// Verifikasi lokasi GPS dan jaringan WiFi kampus
// Styled to match reference geofence_screen design
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:feb_unsap_exam/features/exam/providers/geofence_provider.dart';
import 'package:feb_unsap_exam/core/router/app_router.dart';

class GeofenceScreen extends ConsumerStatefulWidget {
  const GeofenceScreen({super.key});

  @override
  ConsumerState<GeofenceScreen> createState() => _GeofenceScreenState();
}

class _GeofenceScreenState extends ConsumerState<GeofenceScreen>
    with TickerProviderStateMixin {
  late final AnimationController _radarController;
  bool _hasNavigated = false;

  @override
  void initState() {
    super.initState();

    _radarController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat();

    // Mulai pengecekan otomatis
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(geofenceProvider.notifier).runCheck();
    });
  }

  @override
  void dispose() {
    _radarController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final geofenceState = ref.watch(geofenceProvider);

    // Navigasi jika lulus
    if (geofenceState.isPassed && !_hasNavigated) {
      _hasNavigated = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        context.go(AppRoutes.examDashboard);
      });
    }

    // Navigasi ke failure screen jika GPS gagal
    if (geofenceState.isFailed &&
        geofenceState.result != null &&
        !geofenceState.result!.isInsideGeofence &&
        !_hasNavigated) {
      _hasNavigated = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        context.go(AppRoutes.geofenceFailure);
      });
    }

    final result = geofenceState.result;
    final isGpsValid = result?.isInsideGeofence ?? false;
    final isChecking = geofenceState.isChecking;

    return Scaffold(
      backgroundColor: const Color(0xFF060F1E),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        automaticallyImplyLeading: false,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios, color: Colors.white, size: 20),
          onPressed: () {
            context.go(AppRoutes.biometric);
          },
        ),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 10.0),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              const Text(
                'VALIDASI LOKASI & JARINGAN',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.0,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Memastikan Anda berada di area\nkampus FEB UNSAP.',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Colors.white.withOpacity(0.6),
                  fontSize: 14,
                  height: 1.5,
                ),
              ),

              const SizedBox(height: 40),

              // Radar Animation
              SizedBox(
                height: 160,
                width: 160,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    Container(
                      width: 140,
                      height: 140,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: const Color(0xFF22C55E).withOpacity(0.3),
                          width: 2,
                        ),
                      ),
                    ),
                    Container(
                      width: 70,
                      height: 70,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: const Color(0xFF22C55E).withOpacity(0.5),
                          width: 2,
                        ),
                      ),
                    ),
                    if (isChecking)
                      RotationTransition(
                        turns: _radarController,
                        child: Container(
                          width: 140,
                          height: 140,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            gradient: SweepGradient(
                              colors: [
                                Colors.transparent,
                                const Color(0xFF22C55E).withOpacity(0.1),
                                const Color(0xFF22C55E).withOpacity(0.5),
                              ],
                              stops: const [0.5, 0.8, 1.0],
                            ),
                          ),
                        ),
                      ),
                    Icon(
                      Icons.location_on,
                      color: isGpsValid ? const Color(0xFF22C55E) : Colors.white,
                      size: 40,
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 40),

              // Status Cards
              Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'Status Pemeriksaan:',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.6),
                    fontSize: 13,
                  ),
                ),
              ),
              const SizedBox(height: 12),

              _buildStatusCard(
                icon: Icons.location_on_outlined,
                title: 'Lokasi GPS',
                isValid: isGpsValid,
                isLoading: isChecking && result == null,
                validText: result == null
                    ? 'Memeriksa...'
                    : 'Dalam Radius\nFEB UNSAP (${result.distanceMeters?.toStringAsFixed(0) ?? '?'}m)',
              ),

              const Spacer(),

              // Continue Button
              SizedBox(
                width: double.infinity,
                height: 54,
                child: ElevatedButton(
                  onPressed: geofenceState.isPassed
                      ? () => context.go(AppRoutes.examDashboard)
                      : null,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF090722),
                    disabledBackgroundColor: Colors.white.withOpacity(0.1),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        'LANJUTKAN',
                        style: TextStyle(
                          color: geofenceState.isPassed
                              ? Colors.white
                              : Colors.white.withOpacity(0.3),
                          fontWeight: FontWeight.bold,
                          fontSize: 16,
                          letterSpacing: 1.0,
                        ),
                      ),
                      if (geofenceState.isPassed) ...[
                        const SizedBox(width: 8),
                        const Icon(
                          Icons.check_circle,
                          color: Colors.white,
                          size: 20,
                        ),
                      ],
                    ],
                  ),
                ),
              ),
              if (geofenceState.isFailed && !_hasNavigated) ...[
                const SizedBox(height: 12),
                TextButton(
                  onPressed: () {
                    setState(() => _hasNavigated = false);
                    ref.read(geofenceProvider.notifier).runCheck();
                  },
                  child: const Text(
                    'Coba Lagi',
                    style: TextStyle(color: Color(0xFFEE9108), fontWeight: FontWeight.bold),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStatusCard({
    required IconData icon,
    required String title,
    required bool isValid,
    required bool isLoading,
    required String validText,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.05),
        border: Border.all(color: Colors.white.withOpacity(0.1)),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: Colors.white.withOpacity(0.8), size: 24),
          const SizedBox(width: 16),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                    fontSize: 15,
                  ),
                ),
                const SizedBox(height: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 12,
                    vertical: 8,
                  ),
                  decoration: BoxDecoration(
                    color: isValid
                        ? const Color(0xFF22C55E).withOpacity(0.1)
                        : Colors.white.withOpacity(0.05),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(
                      color: isValid
                          ? const Color(0xFF22C55E).withOpacity(0.5)
                          : Colors.transparent,
                    ),
                  ),
                  child: Row(
                    children: [
                      if (isValid)
                        const Icon(
                          Icons.check_circle,
                          color: Color(0xFF22C55E),
                          size: 16,
                        )
                      else if (isLoading)
                        SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            valueColor: AlwaysStoppedAnimation<Color>(
                              Colors.white.withOpacity(0.5),
                            ),
                          ),
                        )
                      else
                        const Icon(
                          Icons.cancel,
                          color: Colors.red,
                          size: 16,
                        ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          isValid ? validText : (isLoading ? 'Memeriksa...' : 'Di luar radius kampus'),
                          style: TextStyle(
                            color: isValid
                                ? const Color(0xFF22C55E)
                                : (isLoading ? Colors.white.withOpacity(0.6) : Colors.red),
                            fontSize: 13,
                            fontWeight: isValid ? FontWeight.w500 : FontWeight.normal,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
