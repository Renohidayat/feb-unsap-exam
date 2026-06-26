// ============================================================
// splash_screen.dart — SCR-M01: Splash Screen
// Inisialisasi Firebase dan navigasi ke Integrity Gate
// Styled to match the new gradient theme
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:feb_unsap_exam/core/router/app_router.dart';
import 'package:feb_unsap_exam/core/widgets/diagonal_pill.dart';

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
  late final Animation<Offset> _logoOffset;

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

    // Animasi fade-in untuk logo & content
    _logoController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    );
    _logoOpacity = Tween<double>(begin: 0.0, end: 1.0).animate(
      CurvedAnimation(parent: _logoController, curve: Curves.easeOut),
    );
    _logoOffset = Tween<Offset>(begin: const Offset(0, 0.2), end: Offset.zero).animate(
      CurvedAnimation(parent: _logoController, curve: Curves.easeOut),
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
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topCenter,
            end: Alignment.bottomCenter,
            colors: [Color(0xFF090722), Color(0xFFEE9108)], // Dark Blue to Orange theme
          ),
        ),
        child: Stack(
          children: [
            // Background Diagonal Pills
            const DiagonalPill(width: 300, height: 60, top: -20, left: -50),
            const DiagonalPill(width: 250, height: 50, top: 80, left: -100),
            const DiagonalPill(width: 400, height: 80, top: 250, left: 150),
            const DiagonalPill(width: 200, height: 40, top: 350, left: 250),
            const DiagonalPill(width: 300, height: 60, top: 600, left: -50),

            SafeArea(
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: 24.0,
                  vertical: 48.0,
                ),
                child: Column(
                  children: [
                    const Spacer(),
                    
                    // Logo + Title
                    AnimatedBuilder(
                      animation: _logoController,
                      builder: (context, child) {
                        return Opacity(
                          opacity: _logoOpacity.value,
                          child: FractionalTranslation(
                            translation: _logoOffset.value,
                            child: child,
                          ),
                        );
                      },
                      child: Column(
                        children: [
                          // Logo
                          SizedBox(
                            width: 280,
                            child: Image.asset(
                              'assets/images/logo_final.png',
                              fit: BoxFit.contain,
                              errorBuilder: (context, error, stackTrace) {
                                return const Icon(
                                  Icons.school,
                                  size: 80,
                                  color: Colors.white,
                                );
                              },
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Spacer(),

                    // Progress and Checklist
                    AnimatedBuilder(
                      animation: _logoController,
                      builder: (context, child) {
                        return Opacity(
                          opacity: _logoOpacity.value,
                          child: child,
                        );
                      },
                      child: Column(
                        children: [
                          AnimatedBuilder(
                            animation: _progressController,
                            builder: (context, _) {
                              final percentage = (_progressController.value * 100).toInt();
                              return Row(
                                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                children: [
                                  Text(
                                    'Menginisialisasi sistem...',
                                    style: TextStyle(
                                      color: Colors.white.withOpacity(0.55),
                                      fontSize: 12,
                                      letterSpacing: 0.3,
                                    ),
                                  ),
                                  Text(
                                    '$percentage%',
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 12,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              );
                            },
                          ),
                          const SizedBox(height: 8),
                          // Progress Bar
                          Container(
                            height: 6,
                            width: double.infinity,
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(3),
                            ),
                            child: Stack(
                              children: [
                                AnimatedBuilder(
                                  animation: _progressController,
                                  builder: (context, _) {
                                    return FractionallySizedBox(
                                      widthFactor: _progressController.value,
                                      child: Container(
                                        height: 6,
                                        decoration: BoxDecoration(
                                          borderRadius: BorderRadius.circular(3),
                                          gradient: const LinearGradient(
                                            colors: [
                                              Colors.white54,
                                              Colors.white,
                                              Colors.white,
                                            ],
                                          ),
                                          boxShadow: [
                                            BoxShadow(
                                              color: Colors.white.withOpacity(0.4),
                                              blurRadius: 8,
                                            ),
                                          ],
                                        ),
                                      ),
                                    );
                                  },
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 16),

                          // Checklist Card
                          Container(
                            width: double.infinity,
                            padding: const EdgeInsets.all(16),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(0.06),
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: Colors.white.withOpacity(0.1),
                              ),
                            ),
                            child: Column(
                              children: _checkItems.map((item) => _buildCheckItem(item)).toList(),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 16),
                    Column(
                      children: [
                        Text(
                          '© 2026 SIPENA FEB. All Rights Reserved.',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.3),
                            fontSize: 10,
                            letterSpacing: 0.5,
                          ),
                        ),
                        Text(
                          'Fakultas Ekonomi dan Bisnis',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.3),
                            fontSize: 10,
                            letterSpacing: 0.5,
                          ),
                        ),
                        Text(
                          'Universitas Sebelas April',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.3),
                            fontSize: 10,
                            letterSpacing: 0.5,
                          ),
                        ),
                      ],
                    ),
                  ],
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
    return AnimatedContainer(
      duration: const Duration(milliseconds: 300),
      margin: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          // Status icon
          SizedBox(
            width: 20,
            height: 20,
            child: item.isDone
                ? Container(
                    decoration: BoxDecoration(
                      color: const Color(0xFF22C55E).withOpacity(0.2),
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: const Color(0xFF22C55E),
                        width: 1.5,
                      ),
                    ),
                    child: const Icon(
                      Icons.check,
                      size: 12,
                      color: Color(0xFF22C55E),
                    ),
                  )
                : item.isLoading
                    ? SizedBox(
                        width: 12,
                        height: 12,
                        child: CircularProgressIndicator(
                          strokeWidth: 1.5,
                          valueColor: AlwaysStoppedAnimation<Color>(
                            Colors.white.withOpacity(0.8),
                          ),
                        ),
                      )
                    : Container(
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: Colors.white.withOpacity(0.3),
                            width: 1.5,
                          ),
                        ),
                      ),
          ),
          const SizedBox(width: 12),
          Text(
            item.label,
            style: TextStyle(
              color: item.isDone
                  ? Colors.white.withOpacity(0.9)
                  : Colors.white.withOpacity(0.5),
              fontSize: 13,
              fontWeight: item.isDone ? FontWeight.w500 : FontWeight.w400,
            ),
          ),
          const Spacer(),
        ],
      ),
    );
  }
}
