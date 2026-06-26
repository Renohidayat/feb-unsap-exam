// ============================================================
// integrity_gate_screen.dart — SCR-M02: OS Integrity Gate
// Pemeriksaan keamanan perangkat berurutan dengan animasi shield
// Styled to match reference security_screen design
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:feb_unsap_exam/core/providers/device_security_provider.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';
import 'package:feb_unsap_exam/core/router/app_router.dart';

enum CheckStatus { waiting, checking, pass, fail }

class IntegrityGateScreen extends ConsumerStatefulWidget {
  const IntegrityGateScreen({super.key});

  @override
  ConsumerState<IntegrityGateScreen> createState() =>
      _IntegrityGateScreenState();
}

class _IntegrityGateScreenState extends ConsumerState<IntegrityGateScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulseController;
  bool _hasNavigated = false;

  @override
  void initState() {
    super.initState();
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat();

    // Mulai pemeriksaan keamanan setelah widget mount
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(deviceSecurityProvider.notifier).startSecurityChecks();
    });
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final securityState = ref.watch(deviceSecurityProvider);

    // Navigasi setelah semua cek selesai
    if (securityState.isComplete && !_hasNavigated) {
      _hasNavigated = true;
      WidgetsBinding.instance.addPostFrameCallback((_) async {
        if (securityState.allPassed) {
          if (mounted) {
            final router = GoRouter.of(context);
            // Cek apakah ada data auto-login
            final loggedIn = await ref.read(authProvider.notifier).tryAutoLogin();
            if (mounted) {
              if (loggedIn) {
                router.go(AppRoutes.examDashboard);
              } else {
                router.go(AppRoutes.login);
              }
            }
          }
        } else {
          // Ada yang gagal → ke SCR-M02a Device Blocked
          if (mounted) {
            context.go(
              AppRoutes.deviceBlocked,
              extra: securityState.failedReasons,
            );
          }
        }
      });
    }

    final progressPercent = (securityState.progress * 100).toInt();

    // Map existing checks to reference UI indices
    final List<Map<String, dynamic>> checkItemsMeta = [
      {
        'label': 'Root / Jailbreak',
        'subtitle': 'Periksa status root perangkat',
      },
      {
        'label': 'Custom ROM',
        'subtitle': 'Verifikasi keaslian sistem operasi',
      },
      {
        'label': 'Developer Options',
        'subtitle': 'Periksa opsi developer',
      },
      {
        'label': 'USB Debugging',
        'subtitle': 'Periksa status USB debug',
      },
      {
        'label': 'Aplikasi Kloningan',
        'subtitle': 'Deteksi aplikasi kloning',
      },
    ];

    return Scaffold(
      body: Container(
        width: double.infinity,
        height: double.infinity,
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [Color(0xFF090722), Color(0xFFEE9108), Color(0xFFEE9108)],
          ),
        ),
        child: SafeArea(
          child: Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: 20.0,
              vertical: 40.0,
            ),
            child: Column(
              children: [
                // Header
                Column(
                  children: [
                    const Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text('', style: TextStyle(fontSize: 20)),
                        SizedBox(width: 8),
                        Text(
                          'PEMERIKSAAN KEAMANAN',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Container(
                      height: 1,
                      width: double.infinity,
                      color: Colors.white.withOpacity(0.1),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Sistem sedang memverifikasi integritas perangkat Anda...',
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.5),
                        fontSize: 12,
                      ),
                    ),
                  ],
                ),

                const Spacer(),

                // Shield Animation
                Container(
                  padding: const EdgeInsets.symmetric(vertical: 16),
                  width: double.infinity,
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.04),
                    border: Border.all(color: Colors.white.withOpacity(0.08)),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: _buildShieldAnimation(securityState),
                ),

                const Spacer(),

                // Checklist
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Checklist Keamanan:',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.5),
                        fontSize: 12,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Container(
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.05),
                        border: Border.all(
                          color: Colors.white.withOpacity(0.08),
                        ),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Column(
                        children: List.generate(checkItemsMeta.length, (idx) {
                          final meta = checkItemsMeta[idx];
                          return Column(
                            children: [
                              Padding(
                                padding: const EdgeInsets.symmetric(
                                  horizontal: 16,
                                  vertical: 12,
                                ),
                                child: Row(
                                  children: [
                                    _buildStatusIcon(idx, securityState),
                                    const SizedBox(width: 12),
                                    Expanded(
                                      child: Column(
                                        crossAxisAlignment:
                                            CrossAxisAlignment.start,
                                        children: [
                                          Text(
                                            meta['label'],
                                            style: TextStyle(
                                              color: Colors.white.withOpacity(0.85),
                                              fontSize: 13,
                                              fontWeight: FontWeight.w500,
                                            ),
                                          ),
                                          _buildStatusText(idx, securityState, meta['subtitle']),
                                        ],
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              if (idx < checkItemsMeta.length - 1)
                                Padding(
                                  padding: const EdgeInsets.only(left: 16),
                                  child: Container(
                                    height: 1,
                                    color: Colors.white.withOpacity(0.06),
                                  ),
                                ),
                            ],
                          );
                        }),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // Progress bar
                Column(
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          securityState.isRunning
                              ? 'Pemeriksaan keamanan...'
                              : 'Pemeriksaan selesai.',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.4),
                            fontSize: 11,
                          ),
                        ),
                        Text(
                          '$progressPercent%',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 11,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Container(
                      height: 5,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.08),
                        borderRadius: BorderRadius.circular(2.5),
                      ),
                      child: Stack(
                        children: [
                          FractionallySizedBox(
                            widthFactor: securityState.progress,
                            child: Container(
                              height: 5,
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(2.5),
                                gradient: const LinearGradient(
                                  colors: [
                                    Colors.white,
                                    Colors.white,
                                    Colors.white,
                                  ],
                                ),
                                boxShadow: [
                                  BoxShadow(
                                    color: const Color(0xFFFFFFFF).withOpacity(0.5),
                                    blurRadius: 8,
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildShieldAnimation(DeviceSecurityState state) {
    final bool isComplete = state.isComplete;
    return SizedBox(
      height: 140,
      child: Center(
        child: SizedBox(
          width: 120,
          height: 120,
          child: Stack(
            alignment: Alignment.center,
            children: [
              // Outer pulse rings
              for (int i = 1; i <= 3; i++)
                AnimatedBuilder(
                  animation: _pulseController,
                  builder: (context, child) {
                    double t = (_pulseController.value + (i * 0.3)) % 1.0;
                    double easeOut = 1.0 - (1.0 - t) * (1.0 - t);
                    double size = 60 + (easeOut * 60);
                    double opacity = 0.8 * (1.0 - easeOut);

                    return Container(
                      width: size,
                      height: size,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        border: Border.all(
                          color: const Color(0xFFFFFFFF).withOpacity(opacity * 0.3),
                        ),
                      ),
                    );
                  },
                ),

              // Shield Body
              AnimatedScale(
                scale: isComplete ? 1.08 : 1.0,
                duration: const Duration(milliseconds: 400),
                curve: Curves.elasticOut,
                child: Container(
                  width: 72,
                  height: 80,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: [Color(0xFF090722), Color(0xFFEE9108)],
                    ),
                    border: Border.all(
                      color: Colors.white,
                      width: 2,
                    ),
                    borderRadius: const BorderRadius.only(
                      topLeft: Radius.circular(8),
                      topRight: Radius.circular(8),
                      bottomLeft: Radius.circular(36),
                      bottomRight: Radius.circular(36),
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: Colors.white.withOpacity(0.2),
                        blurRadius: 16,
                      ),
                    ],
                  ),
                  child: Center(
                    child: AnimatedBuilder(
                      animation: _pulseController,
                      builder: (context, child) {
                        double t = _pulseController.value;
                        double opacity = 0.7 + (0.3 * (0.5 - (0.5 - t).abs()) * 2);
                        return Opacity(
                          opacity: opacity,
                          child: Icon(
                            isComplete
                                ? (state.allPassed ? Icons.verified_user : Icons.gpp_bad)
                                : Icons.security,
                            size: 36,
                            color: Colors.white,
                          ),
                        );
                      },
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildStatusIcon(int index, DeviceSecurityState state) {
    final bool isCompleted = index < state.completedChecks.length;
    final bool isLoading = !isCompleted && index == state.completedChecks.length;
    final bool isPassed = isCompleted ? state.completedChecks[index].isPassed : false;

    if (isCompleted) {
      if (isPassed) {
        return Container(
          width: 22,
          height: 22,
          decoration: BoxDecoration(
            color: const Color(0xFF22C55E).withOpacity(0.15),
            shape: BoxShape.circle,
            border: Border.all(color: const Color(0xFF22C55E), width: 1.5),
          ),
          child: const Icon(Icons.check, size: 12, color: Color(0xFF22C55E)),
        );
      } else {
        return Container(
          width: 22,
          height: 22,
          decoration: BoxDecoration(
            color: const Color(0xFFEF4444).withOpacity(0.15),
            shape: BoxShape.circle,
            border: Border.all(color: const Color(0xFFEF4444), width: 1.5),
          ),
          child: const Icon(Icons.close, size: 12, color: Color(0xFFEF4444)),
        );
      }
    }

    if (isLoading) {
      return Container(
        width: 22,
        height: 22,
        padding: const EdgeInsets.all(2),
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          border: Border.all(color: Colors.white.withOpacity(0.1), width: 1.5),
        ),
        child: const CircularProgressIndicator(
          strokeWidth: 1.5,
          valueColor: AlwaysStoppedAnimation<Color>(Colors.white),
        ),
      );
    }

    return Container(
      width: 22,
      height: 22,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        border: Border.all(color: Colors.white.withOpacity(0.2), width: 1.5),
      ),
    );
  }

  Widget _buildStatusText(int index, DeviceSecurityState state, String fallbackSubtitle) {
    final bool isCompleted = index < state.completedChecks.length;
    final bool isLoading = !isCompleted && index == state.completedChecks.length;
    final bool isPassed = isCompleted ? state.completedChecks[index].isPassed : false;

    String text;
    Color color;

    if (isCompleted) {
      if (isPassed) {
        text = 'Tidak Terdeteksi';
        color = const Color(0xFF22C55E);
      } else {
        text = state.completedChecks[index].failReason ?? 'Terdeteksi!';
        color = const Color(0xFFEF4444);
      }
    } else if (isLoading) {
      text = 'Memeriksa...';
      color = Colors.white;
    } else {
      text = fallbackSubtitle;
      color = Colors.white.withOpacity(0.3);
    }

    return Text(text, style: TextStyle(color: color, fontSize: 11));
  }
}
