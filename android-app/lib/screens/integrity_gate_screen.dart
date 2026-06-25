// ============================================================
// integrity_gate_screen.dart — SCR-M02: OS Integrity Gate
// Pemeriksaan keamanan perangkat berurutan dengan animasi shield
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../providers/device_security_provider.dart';
import '../providers/auth_provider.dart';
import '../services/device_check_service.dart';
import '../router/app_router.dart';

/// SCR-M02: Layar pemeriksaan integritas OS secara real-time
class IntegrityGateScreen extends ConsumerStatefulWidget {
  const IntegrityGateScreen({super.key});

  @override
  ConsumerState<IntegrityGateScreen> createState() =>
      _IntegrityGateScreenState();
}

class _IntegrityGateScreenState extends ConsumerState<IntegrityGateScreen>
    with SingleTickerProviderStateMixin {
  // Controller untuk animasi shield (pulsa)
  late final AnimationController _shieldController;
  late final Animation<double> _shieldScale;
  late final Animation<double> _shieldOpacity;

  bool _hasNavigated = false; // Cegah navigasi ganda

  @override
  void initState() {
    super.initState();

    // Animasi shield bergerak naik-turun (pulse)
    _shieldController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1500),
    )..repeat(reverse: true);

    _shieldScale = Tween<double>(begin: 0.95, end: 1.05).animate(
      CurvedAnimation(parent: _shieldController, curve: Curves.easeInOut),
    );

    _shieldOpacity = Tween<double>(begin: 0.6, end: 1.0).animate(
      CurvedAnimation(parent: _shieldController, curve: Curves.easeInOut),
    );

    // Mulai pemeriksaan keamanan setelah widget mount
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(deviceSecurityProvider.notifier).startSecurityChecks();
    });
  }

  @override
  void dispose() {
    _shieldController.dispose();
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

    return Scaffold(
      backgroundColor: const Color(0xFF0D1B2A),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 28),
          child: Column(
            children: [
              const SizedBox(height: 48),

              // === Header ===
              const Text(
                'Memeriksa Keamanan',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 24,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Perangkat Anda sedang diverifikasi',
                style: TextStyle(
                  color: Colors.white.withValues(alpha: 0.6),
                  fontSize: 14,
                ),
              ),

              const SizedBox(height: 40),

              // === Animasi Shield ===
              AnimatedBuilder(
                animation: _shieldController,
                builder: (context, child) {
                  return Transform.scale(
                    scale: _shieldScale.value,
                    child: Opacity(
                      opacity: _shieldOpacity.value,
                      child: _buildShieldIcon(securityState),
                    ),
                  );
                },
              ),

              const SizedBox(height: 40),

              // === Progress Bar Keseluruhan ===
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        'Progress Verifikasi',
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.7),
                          fontSize: 13,
                        ),
                      ),
                      Text(
                        '${(securityState.progress * 100).toInt()}%',
                        style: const TextStyle(
                          color: Color(0xFF4FC3F7),
                          fontSize: 13,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 300),
                    child: ClipRRect(
                      borderRadius: BorderRadius.circular(8),
                      child: LinearProgressIndicator(
                        value: securityState.progress,
                        minHeight: 8,
                        backgroundColor: Colors.white.withValues(alpha: 0.1),
                        valueColor: AlwaysStoppedAnimation<Color>(
                          securityState.isComplete && !securityState.allPassed
                              ? Colors.red
                              : const Color(0xFF4FC3F7),
                        ),
                      ),
                    ),
                  ),
                ],
              ),

              const SizedBox(height: 32),

              // === Daftar 5 Cek Keamanan ===
              Expanded(
                child: ListView(
                  children: [
                    _buildCheckRow(
                      index: 0,
                      label: 'Root Detection',
                      subtitle: 'Periksa status root perangkat',
                      icon: Icons.security,
                      completedChecks: securityState.completedChecks,
                      totalChecks: 5,
                    ),
                    _buildCheckRow(
                      index: 1,
                      label: 'Custom ROM Detection',
                      subtitle: 'Verifikasi keaslian sistem operasi',
                      icon: Icons.memory,
                      completedChecks: securityState.completedChecks,
                      totalChecks: 5,
                    ),
                    _buildCheckRow(
                      index: 2,
                      label: 'Developer Options',
                      subtitle: 'Periksa opsi developer',
                      icon: Icons.developer_mode,
                      completedChecks: securityState.completedChecks,
                      totalChecks: 5,
                    ),
                    _buildCheckRow(
                      index: 3,
                      label: 'USB Debugging',
                      subtitle: 'Periksa status USB debug',
                      icon: Icons.usb,
                      completedChecks: securityState.completedChecks,
                      totalChecks: 5,
                    ),
                    _buildCheckRow(
                      index: 4,
                      label: 'Dual Apps / Cloned Apps',
                      subtitle: 'Deteksi aplikasi kloning',
                      icon: Icons.content_copy,
                      completedChecks: securityState.completedChecks,
                      totalChecks: 5,
                    ),
                  ],
                ),
              ),

              const SizedBox(height: 24),

              // === Status Footer ===
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 300),
                child: Text(
                  securityState.isRunning
                      ? 'Harap tunggu, jangan tutup aplikasi...'
                      : securityState.isComplete
                          ? securityState.allPassed
                              ? 'Semua pemeriksaan berhasil! Melanjutkan...'
                              : 'Ditemukan masalah keamanan!'
                          : '',
                  key: ValueKey(securityState.isComplete),
                  style: TextStyle(
                    color: securityState.isComplete && !securityState.allPassed
                        ? Colors.red[300]
                        : Colors.white.withValues(alpha: 0.5),
                    fontSize: 13,
                    fontStyle: FontStyle.italic,
                  ),
                ),
              ),
              const SizedBox(height: 32),
            ],
          ),
        ),
      ),
    );
  }

  /// Ikon shield dengan warna dinamis berdasarkan status
  Widget _buildShieldIcon(DeviceSecurityState state) {
    Color shieldColor;
    IconData shieldIcon;

    if (!state.isComplete) {
      shieldColor = const Color(0xFF4FC3F7); // Biru saat scanning
      shieldIcon = Icons.shield;
    } else if (state.allPassed) {
      shieldColor = const Color(0xFF4CAF50); // Hijau jika aman
      shieldIcon = Icons.verified_user;
    } else {
      shieldColor = Colors.red; // Merah jika ada masalah
      shieldIcon = Icons.gpp_bad;
    }

    return Container(
      width: 120,
      height: 120,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        color: shieldColor.withValues(alpha: 0.1),
        border: Border.all(color: shieldColor.withValues(alpha: 0.5), width: 2),
      ),
      child: Icon(shieldIcon, size: 64, color: shieldColor),
    );
  }

  /// Widget untuk satu baris pemeriksaan keamanan
  Widget _buildCheckRow({
    required int index,
    required String label,
    required String subtitle,
    required IconData icon,
    required List<SecurityCheckResult> completedChecks,
    required int totalChecks,
  }) {
    // Tentukan status item ini
    final bool isCompleted = index < completedChecks.length;
    final bool isLoading =
        !isCompleted && index == completedChecks.length;
    final bool isPassed =
        isCompleted ? completedChecks[index].isPassed : false;

    return AnimatedContainer(
      duration: const Duration(milliseconds: 400),
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      decoration: BoxDecoration(
        color: isCompleted
            ? (isPassed
                ? const Color(0xFF1B4332).withValues(alpha: 0.6) // Hijau gelap
                : const Color(0xFF7B0000).withValues(alpha: 0.6)) // Merah gelap
            : Colors.white.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isCompleted
              ? (isPassed
                  ? const Color(0xFF4CAF50).withValues(alpha: 0.4)
                  : Colors.red.withValues(alpha: 0.4))
              : Colors.white.withValues(alpha: 0.1),
        ),
      ),
      child: Row(
        children: [
          // Ikon kategori pemeriksaan
          Icon(
            icon,
            size: 22,
            color: isCompleted
                ? (isPassed ? const Color(0xFF4CAF50) : Colors.red)
                : Colors.white.withValues(alpha: 0.3),
          ),
          const SizedBox(width: 14),

          // Label & subtitile
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    color: isCompleted ? Colors.white : Colors.white.withValues(alpha: 0.5),
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                if (isCompleted && !isPassed && completedChecks[index].failReason != null)
                  Text(
                    completedChecks[index].failReason!,
                    style: const TextStyle(color: Colors.red, fontSize: 11),
                  )
                else
                  Text(
                    subtitle,
                    style: TextStyle(
                      color: Colors.white.withValues(alpha: 0.4),
                      fontSize: 12,
                    ),
                  ),
              ],
            ),
          ),

          // Ikon status hasil
          SizedBox(
            width: 28,
            height: 28,
            child: isLoading
                ? const CircularProgressIndicator(
                    strokeWidth: 2,
                    valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF4FC3F7)),
                  )
                : isCompleted
                    ? Icon(
                        isPassed ? Icons.check_circle : Icons.cancel,
                        color: isPassed ? const Color(0xFF4CAF50) : Colors.red,
                        size: 24,
                      )
                    : Icon(
                        Icons.radio_button_unchecked,
                        color: Colors.white.withValues(alpha: 0.2),
                        size: 22,
                      ),
          ),
        ],
      ),
    );
  }
}
