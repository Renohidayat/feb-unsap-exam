// ============================================================
// geofence_screen.dart — SCR-M05: Geofence & Network Check
// Verifikasi lokasi GPS dan jaringan WiFi kampus
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'dart:math' as math;
import '../providers/geofence_provider.dart';
import '../router/app_router.dart';

/// SCR-M05: Layar pengecekan geofence dan WiFi kampus dengan animasi radar
class GeofenceScreen extends ConsumerStatefulWidget {
  const GeofenceScreen({super.key});

  @override
  ConsumerState<GeofenceScreen> createState() => _GeofenceScreenState();
}

class _GeofenceScreenState extends ConsumerState<GeofenceScreen>
    with TickerProviderStateMixin {
  // Controller untuk animasi radar memutar
  late final AnimationController _radarController;
  // Controller untuk animasi lingkaran mengembang (ripple)
  late final AnimationController _rippleController;

  bool _hasNavigated = false;

  @override
  void initState() {
    super.initState();

    // Radar berputar 360° secara terus-menerus
    _radarController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat();

    // Ripple mengembang dan fade
    _rippleController = AnimationController(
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
    _rippleController.dispose();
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

    return Scaffold(
      backgroundColor: const Color(0xFF0D1B2A),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 28),
          child: Column(
            children: [
              const SizedBox(height: 40),

              // === Header ===
              const Text(
                'Verifikasi Lokasi',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Memastikan Anda berada di area kampus FEB UNSAP\nJaringan bebas — gunakan WiFi atau data seluler',
                textAlign: TextAlign.center,
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.6),
                  fontSize: 14,
                ),
              ),

              const SizedBox(height: 40),

              // === Animasi Radar ===
              SizedBox(
                width: 220,
                height: 220,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    // Lingkaran ripple (ripple effect)
                    ...List.generate(3, (i) {
                      return AnimatedBuilder(
                        animation: _rippleController,
                        builder: (context, child) {
                          final delay = i / 3;
                          final animValue =
                              (_rippleController.value + delay) % 1.0;
                          return Opacity(
                            opacity: (1 - animValue) * 0.4,
                            child: Container(
                              width: 80 + (animValue * 140),
                              height: 80 + (animValue * 140),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                border: Border.all(
                                  color: geofenceState.isPassed
                                      ? const Color(0xFF4CAF50)
                                      : const Color(0xFF4FC3F7),
                                  width: 1.5,
                                ),
                              ),
                            ),
                          );
                        },
                      );
                    }),

                    // Garis radar berputar (sweep line)
                    AnimatedBuilder(
                      animation: _radarController,
                      builder: (context, child) {
                        return CustomPaint(
                          size: const Size(200, 200),
                          painter: _RadarSweepPainter(
                            angle: _radarController.value * 2 * math.pi,
                            color: geofenceState.isPassed
                                ? const Color(0xFF4CAF50)
                                : const Color(0xFF4FC3F7),
                            isActive: geofenceState.isChecking,
                          ),
                        );
                      },
                    ),

                    // Ikon tengah
                    Container(
                      width: 64,
                      height: 64,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: const Color(0xFF0D1B2A),
                        border: Border.all(
                          color: geofenceState.isPassed
                              ? const Color(0xFF4CAF50)
                              : const Color(0xFF4FC3F7),
                          width: 2,
                        ),
                      ),
                      child: Icon(
                        geofenceState.isPassed
                            ? Icons.check_circle
                            : Icons.location_on,
                        color: geofenceState.isPassed
                            ? const Color(0xFF4CAF50)
                            : const Color(0xFF4FC3F7),
                        size: 32,
                      ),
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 40),

              // === Kartu Status GPS ===
              _buildCheckCard(
                icon: Icons.gps_fixed,
                title: 'Lokasi GPS',
                subtitle: result == null
                    ? 'Memeriksa lokasi...'
                    : result.isInsideGeofence
                        ? 'Dalam area kampus FEB UNSAP ✓'
                        : 'Di luar area kampus (${result.distanceMeters?.toStringAsFixed(0) ?? '?'} m)',
                isPassed: result?.isInsideGeofence,
                isLoading: geofenceState.isChecking && result == null,
              ),



              const Spacer(),

              // === Tombol Lanjutkan (aktif hanya jika keduanya lulus) ===
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton(
                  // Tombol aktif jika GPS passed
                  onPressed:
                      geofenceState.isPassed ? () => context.go(AppRoutes.examDashboard) : null,
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF4CAF50),
                    disabledBackgroundColor: Colors.grey.shade700,
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(12),
                    ),
                  ),
                  child: Text(
                    geofenceState.isChecking
                        ? 'Memeriksa...'
                        : geofenceState.isPassed
                            ? 'Lanjutkan ke Ujian  →'
                            : 'Menunggu Verifikasi',
                    style: const TextStyle(
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ),

              const SizedBox(height: 16),

              // === Tombol Coba Lagi ===
              if (geofenceState.isFailed && !_hasNavigated)
                TextButton(
                  onPressed: () {
                    setState(() => _hasNavigated = false);
                    ref.read(geofenceProvider.notifier).runCheck();
                  },
                  child: const Text(
                    'Coba Lagi',
                    style: TextStyle(color: Color(0xFF4FC3F7)),
                  ),
                ),

              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }

  /// Widget kartu pemeriksaan (GPS atau WiFi)
  Widget _buildCheckCard({
    required IconData icon,
    required String title,
    required String subtitle,
    required bool? isPassed,
    required bool isLoading,
  }) {
    Color cardColor;
    Color borderColor;
    Widget statusWidget;

    if (isLoading || isPassed == null) {
      cardColor = Colors.white.withValues(alpha: 0.05);
      borderColor = Colors.white.withValues(alpha: 0.1);
      statusWidget = const SizedBox(
        width: 20,
        height: 20,
        child: CircularProgressIndicator(
          strokeWidth: 2,
          valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF4FC3F7)),
        ),
      );
    } else if (isPassed) {
      cardColor = const Color(0xFF1B4332).withValues(alpha: 0.5);
      borderColor = const Color(0xFF4CAF50).withValues(alpha: 0.4);
      statusWidget = const Icon(Icons.check_circle, color: Color(0xFF4CAF50), size: 24);
    } else {
      cardColor = const Color(0xFF7B0000).withValues(alpha: 0.4);
      borderColor = Colors.red.withValues(alpha: 0.4);
      statusWidget = const Icon(Icons.cancel, color: Colors.red, size: 24);
    }

    return AnimatedContainer(
      duration: const Duration(milliseconds: 400),
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: cardColor,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: borderColor),
      ),
      child: Row(
        children: [
          Icon(
            icon,
            size: 24,
            color: isPassed == null
                ? Colors.white.withValues(alpha: 0.4)
                : isPassed
                    ? const Color(0xFF4CAF50)
                    : Colors.red,
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Text(
                  subtitle,
                  style: TextStyle(
                    color: Colors.white.withValues(alpha: 0.6),
                    fontSize: 12,
                  ),
                ),
              ],
            ),
          ),
          statusWidget,
        ],
      ),
    );
  }
}

/// CustomPainter untuk menggambar garis sweep radar
class _RadarSweepPainter extends CustomPainter {
  final double angle;
  final Color color;
  final bool isActive;

  _RadarSweepPainter({
    required this.angle,
    required this.color,
    required this.isActive,
  });

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);
    final radius = size.width / 2;

    // Gambar lingkaran latar
    final bgPaint = Paint()
      ..color = color.withValues(alpha: 0.05)
      ..style = PaintingStyle.fill;
    canvas.drawCircle(center, radius, bgPaint);

    // Gambar garis-garis lingkaran konsentris
    final circlePaint = Paint()
      ..color = color.withValues(alpha: 0.15)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    canvas.drawCircle(center, radius * 0.33, circlePaint);
    canvas.drawCircle(center, radius * 0.66, circlePaint);
    canvas.drawCircle(center, radius, circlePaint);

    if (!isActive) return;

    // Gambar sweep (pancaran radar berputar) menggunakan gradient arc
    final sweepPaint = Paint()
      ..shader = SweepGradient(
        colors: [Colors.transparent, color.withValues(alpha: 0.4)],
        stops: const [0.0, 1.0],
        startAngle: 0,
        endAngle: math.pi / 2,
        transform: GradientRotation(angle - math.pi / 2),
      ).createShader(Rect.fromCircle(center: center, radius: radius))
      ..style = PaintingStyle.fill;

    canvas.drawArc(
      Rect.fromCircle(center: center, radius: radius),
      angle - math.pi / 2,
      math.pi / 2,
      true,
      sweepPaint,
    );

    // Gambar garis utama sweep
    final linePaint = Paint()
      ..color = color.withValues(alpha: 0.8)
      ..strokeWidth = 2
      ..style = PaintingStyle.stroke;

    final endpoint = Offset(
      center.dx + radius * math.cos(angle),
      center.dy + radius * math.sin(angle),
    );
    canvas.drawLine(center, endpoint, linePaint);
  }

  @override
  bool shouldRepaint(_RadarSweepPainter oldDelegate) => true;
}
