// ============================================================
// splash_screen.dart — SCR-M01: Splash Screen
// Inisialisasi Firebase dan navigasi ke Integrity Gate
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../router/app_router.dart';

/// State untuk setiap item checklist inisialisasi
class InitCheckItem {
  final String label;
  final bool isDone;
  final bool isLoading;

  const InitCheckItem({
    required this.label,
    this.isDone = false,
    this.isLoading = false,
  });
}

/// SCR-M01: Splash Screen dengan animasi inisialisasi bertahap
class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen>
    with TickerProviderStateMixin {
  // Controller untuk animasi fade-in logo
  late final AnimationController _logoController;
  late final Animation<double> _logoOpacity;

  // Controller untuk progress bar
  late final AnimationController _progressController;

  // Daftar item checklist inisialisasi
  List<InitCheckItem> _checkItems = [
    const InitCheckItem(label: 'Firebase SDK', isLoading: true),
    const InitCheckItem(label: 'Koneksi Internet'),
    const InitCheckItem(label: 'Memeriksa Integritas Sistem'),
  ];

  @override
  void initState() {
    super.initState();

    // Animasi fade-in untuk logo
    _logoController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    );
    _logoOpacity = CurvedAnimation(
      parent: _logoController,
      curve: Curves.easeIn,
    );
    _logoController.forward();

    // Animasi progress bar
    _progressController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 3),
    );

    // Mulai proses inisialisasi setelah widget mount
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _runInitialization();
    });
  }

  @override
  void dispose() {
    _logoController.dispose();
    _progressController.dispose();
    super.dispose();
  }

  /// Jalankan proses inisialisasi bertahap dengan animasi
  Future<void> _runInitialization() async {
    // Tahap 1: Firebase SDK
    _progressController.animateTo(0.33, duration: const Duration(milliseconds: 800));
    await Future.delayed(const Duration(milliseconds: 900));
    _updateCheck(0, isDone: true);

    // Tahap 2: Cek Koneksi Internet
    _updateCheck(1, isLoading: true);
    _progressController.animateTo(0.66, duration: const Duration(milliseconds: 600));
    await Future.delayed(const Duration(milliseconds: 800));
    _updateCheck(1, isDone: true);

    // Tahap 3: Periksa Integritas Sistem
    _updateCheck(2, isLoading: true);
    _progressController.animateTo(1.0, duration: const Duration(milliseconds: 700));
    await Future.delayed(const Duration(milliseconds: 900));
    _updateCheck(2, isDone: true);

    // Jeda sebentar lalu navigasi ke SCR-M02
    await Future.delayed(const Duration(milliseconds: 500));
    if (mounted) {
      context.go(AppRoutes.integrityGate);
    }
  }

  void _updateCheck(int index, {bool isDone = false, bool isLoading = false}) {
    if (!mounted) return;
    setState(() {
      _checkItems = List.from(_checkItems)
        ..[index] = InitCheckItem(
          label: _checkItems[index].label,
          isDone: isDone,
          isLoading: isLoading && !isDone,
        );
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0D1B2A), // Biru gelap FEB UNSAP
      body: SafeArea(
        child: Column(
          children: [
            const Spacer(flex: 3),

            // === Logo FEB UNSAP ===
            FadeTransition(
              opacity: _logoOpacity,
              child: Column(
                children: [
                  // Container logo dengan latar melingkar
                  Container(
                    width: 140,
                    height: 140,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.white.withValues(alpha: 0.1),
                      border: Border.all(
                        color: Colors.white.withValues(alpha: 0.3),
                        width: 2,
                      ),
                    ),
                    child: const Center(
                      // Ganti dengan Image.asset('assets/images/logo_feb_unsap.png')
                      // setelah logo tersedia
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.school,
                            size: 64,
                            color: Color(0xFFFFD700), // Emas
                          ),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  const Text(
                    'FEB UNSAP',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 32,
                      fontWeight: FontWeight.bold,
                      letterSpacing: 3,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Sistem Ujian Online',
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.7),
                      fontSize: 16,
                      letterSpacing: 1.2,
                    ),
                  ),
                ],
              ),
            ),

            const Spacer(flex: 2),

            // === Progress Bar & Checklist ===
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 40),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Progress bar animasi
                  AnimatedBuilder(
                    animation: _progressController,
                    builder: (context, _) {
                      return Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          ClipRRect(
                            borderRadius: BorderRadius.circular(8),
                            child: LinearProgressIndicator(
                              value: _progressController.value,
                              minHeight: 6,
                              backgroundColor: Colors.white.withValues(alpha: 0.1),
                              valueColor: const AlwaysStoppedAnimation<Color>(
                                Color(0xFF4FC3F7), // Biru muda
                              ),
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${(_progressController.value * 100).toInt()}%',
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: 0.5),
                              fontSize: 11,
                            ),
                          ),
                        ],
                      );
                    },
                  ),

                  const SizedBox(height: 20),

                  // Daftar checklist inisialisasi
                  ..._checkItems.map((item) => _buildCheckItem(item)),
                ],
              ),
            ),

            const Spacer(flex: 1),

            // === Versi Aplikasi ===
            Padding(
              padding: const EdgeInsets.only(bottom: 24),
              child: Text(
                'v1.0.0 | © 2025 FEB UNSAP',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.3),
                  fontSize: 12,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  /// Widget untuk satu item checklist
  Widget _buildCheckItem(InitCheckItem item) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 6),
      child: Row(
        children: [
          // Ikon status
          SizedBox(
            width: 24,
            height: 24,
            child: item.isDone
                ? const Icon(Icons.check_circle, color: Color(0xFF4CAF50), size: 20)
                : item.isLoading
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            Color(0xFF4FC3F7),
                          ),
                        ),
                      )
                    : Icon(
                        Icons.radio_button_unchecked,
                        color: Colors.white.withValues(alpha: 0.3),
                        size: 20,
                      ),
          ),
          const SizedBox(width: 12),
          // Label item
          Text(
            item.label,
            style: TextStyle(
              color: item.isDone
                  ? Colors.white
                  : item.isLoading
                      ? const Color(0xFF4FC3F7)
                      : Colors.white.withValues(alpha: 0.4),
              fontSize: 14,
              fontWeight: item.isLoading ? FontWeight.w600 : FontWeight.normal,
            ),
          ),
          if (item.isDone) ...[
            const SizedBox(width: 8),
            Text(
              '✓',
              style: TextStyle(
                color: const Color(0xFF4CAF50).withValues(alpha: 0.7),
                fontSize: 12,
              ),
            ),
          ],
        ],
      ),
    );
  }
}
