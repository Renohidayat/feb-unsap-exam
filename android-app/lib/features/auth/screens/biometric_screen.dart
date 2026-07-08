// ============================================================
// biometric_screen.dart — SCR-M04: Biometric Verification
// Verifikasi sidik jari/wajah dengan batas 3 percobaan
// Styled to match reference biometric_screen design
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:local_auth/local_auth.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';
import 'package:feb_unsap_exam/core/router/app_router.dart';

/// Provider untuk LocalAuthentication instance
final localAuthProvider = Provider<LocalAuthentication>((ref) {
  return LocalAuthentication();
});

/// State biometrik
class BiometricState {
  final int attemptsLeft;     // Kesempatan tersisa (mulai 3)
  final bool isAuthenticating;
  final bool isSuccess;
  final String? warningMessage;

  const BiometricState({
    this.attemptsLeft = 3,
    this.isAuthenticating = false,
    this.isSuccess = false,
    this.warningMessage,
  });

  BiometricState copyWith({
    int? attemptsLeft,
    bool? isAuthenticating,
    bool? isSuccess,
    String? warningMessage,
  }) {
    return BiometricState(
      attemptsLeft: attemptsLeft ?? this.attemptsLeft,
      isAuthenticating: isAuthenticating ?? this.isAuthenticating,
      isSuccess: isSuccess ?? this.isSuccess,
      warningMessage: warningMessage,
    );
  }
}

/// Notifier biometrik
class BiometricNotifier extends StateNotifier<BiometricState> {
  final LocalAuthentication _localAuth;

  BiometricNotifier(this._localAuth) : super(const BiometricState());

  /// Cek apakah biometrik tersedia di perangkat
  Future<bool> isBiometricAvailable() async {
    try {
      return await _localAuth.canCheckBiometrics ||
          await _localAuth.isDeviceSupported();
    } catch (e) {
      return false;
    }
  }

  /// Jalankan proses autentikasi biometrik
  Future<bool> authenticate() async {
    if (state.attemptsLeft <= 0) return false;

    state = state.copyWith(isAuthenticating: true, warningMessage: null);

    try {
      final bool isAuthenticated = await _localAuth.authenticate(
        localizedReason:
            'Verifikasi identitas Anda untuk mengakses ujian FEB UNSAP',
        options: const AuthenticationOptions(
          stickyAuth: true,        // Tetap aktif meski user pindah app
          biometricOnly: false,    // Izinkan PIN jika biometrik gagal
          useErrorDialogs: true,
          sensitiveTransaction: true,
        ),
      );

      if (isAuthenticated) {
        // Biometrik berhasil
        state = state.copyWith(isAuthenticating: false, isSuccess: true);
        return true;
      } else {
        // Biometrik dibatalkan atau gagal
        return _handleFailure();
      }
    } catch (e) {
      return _handleFailure();
    }
  }

  /// Handle kegagalan — kurangi kesempatan dan set pesan peringatan
  bool _handleFailure() {
    final newAttempts = state.attemptsLeft - 1;

    String? message;
    if (newAttempts > 0) {
      message = 'Verifikasi gagal. Coba lagi ($newAttempts kesempatan tersisa)';
    } else {
      message = 'Verifikasi gagal 3 kali. Kembali ke halaman login.';
    }

    state = state.copyWith(
      attemptsLeft: newAttempts,
      isAuthenticating: false,
      warningMessage: message,
    );

    return false;
  }

  void reset() {
    state = const BiometricState();
  }
}

/// Provider untuk biometric
final biometricProvider =
    StateNotifierProvider<BiometricNotifier, BiometricState>((ref) {
  final localAuth = ref.watch(localAuthProvider);
  return BiometricNotifier(localAuth);
});

/// SCR-M04: Layar verifikasi biometrik
class BiometricScreen extends ConsumerStatefulWidget {
  const BiometricScreen({super.key});

  @override
  ConsumerState<BiometricScreen> createState() => _BiometricScreenState();
}

class _BiometricScreenState extends ConsumerState<BiometricScreen>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulseController;
  bool _hasNavigated = false;

  @override
  void initState() {
    super.initState();

    // Animasi pulse untuk ikon fingerprint
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 2),
    )..repeat(reverse: true);

    // Prompt otomatis saat layar pertama muncul
    WidgetsBinding.instance.addPostFrameCallback((_) {
      _triggerBiometric();
    });
  }

  @override
  void dispose() {
    _pulseController.dispose();
    super.dispose();
  }

  Future<void> _triggerBiometric() async {
    final notifier = ref.read(biometricProvider.notifier);
    final success = await notifier.authenticate();

    if (success && mounted && !_hasNavigated) {
      _hasNavigated = true;
      context.go(AppRoutes.examDashboard);
    } else if (!success && ref.read(biometricProvider).attemptsLeft <= 0) {
      // Gagal 3x — kembali ke login dengan pesan error
      if (mounted && !_hasNavigated) {
        _hasNavigated = true;
        context.go(
          AppRoutes.login,
          extra: 'Verifikasi biometrik gagal 3 kali. Silakan login ulang.',
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final biometricState = ref.watch(biometricProvider);

    return Scaffold(
      resizeToAvoidBottomInset: false,
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: Colors.white,
        elevation: 0,
        automaticallyImplyLeading: false,
        leading: IconButton(
          icon: const Icon(
            Icons.arrow_back_ios,
            color: Color(0xFF090722),
            size: 20,
          ),
          onPressed: () async {
            await ref.read(authProvider.notifier).logout();
            if (context.mounted) {
              context.go(AppRoutes.login);
            }
          },
        ),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 20.0),
          child: SizedBox(
            width: double.infinity,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                const Text(
                  'VERIFIKASI IDENTITAS',
                  style: TextStyle(
                    color: Color(0xFF090722),
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 1.2,
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  'Gunakan sidik jari atau wajah\nuntuk membuktikan identitas Anda',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Colors.grey.shade600,
                    fontSize: 14,
                    height: 1.5,
                  ),
                ),

                const Spacer(),

                // Fingerprint Animation Area
                GestureDetector(
                  onTap: biometricState.isAuthenticating || biometricState.isSuccess
                      ? null
                      : _triggerBiometric,
                  child: SizedBox(
                    height: 200,
                    width: 200,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        // Pulse effect
                        AnimatedBuilder(
                          animation: _pulseController,
                          builder: (context, child) {
                            return Container(
                              width: 100 + (_pulseController.value * 80),
                              height: 100 + (_pulseController.value * 80),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: biometricState.isSuccess
                                    ? Colors.green.withOpacity(0.2)
                                    : const Color(0xFF090722).withOpacity(
                                        0.2 - (_pulseController.value * 0.1),
                                      ),
                              ),
                            );
                          },
                        ),
                        // Inner pulse
                        AnimatedBuilder(
                          animation: _pulseController,
                          builder: (context, child) {
                            return Container(
                              width: 100 + (_pulseController.value * 40),
                              height: 100 + (_pulseController.value * 40),
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: biometricState.isSuccess
                                    ? Colors.green.withOpacity(0.3)
                                    : const Color(0xFF090722).withOpacity(
                                        0.4 - (_pulseController.value * 0.2),
                                      ),
                              ),
                            );
                          },
                        ),
                        // Fingerprint icon
                        Container(
                          padding: const EdgeInsets.all(20),
                          decoration: BoxDecoration(
                            color: biometricState.isSuccess
                                ? Colors.green
                                : const Color(0xFF090722),
                            shape: BoxShape.circle,
                            boxShadow: [
                              BoxShadow(
                                color: biometricState.isSuccess
                                    ? Colors.green.withOpacity(0.4)
                                    : const Color(0xFF090722).withOpacity(0.3),
                                blurRadius: 15,
                                offset: const Offset(0, 5),
                              ),
                            ],
                          ),
                          child: Icon(
                            biometricState.isSuccess
                                ? Icons.check_circle_outline
                                : Icons.fingerprint,
                            size: 60,
                            color: Colors.white,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),

                const SizedBox(height: 32),

                Text(
                  biometricState.isSuccess
                      ? 'Verifikasi Berhasil'
                      : (biometricState.isAuthenticating
                            ? 'Memindai biometrik...'
                            : biometricState.warningMessage ?? 'Sentuh ikon sidik jari di atas\nuntuk memulai verifikasi.'),
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: biometricState.isSuccess
                        ? Colors.green
                        : (biometricState.isAuthenticating
                              ? const Color(0xFF090722)
                              : Colors.grey.shade700),
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                  ),
                ),

                const Spacer(),

                // Attempt counter
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 20,
                    vertical: 12,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.grey.shade100,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: Colors.grey.shade300),
                  ),
                  child: Column(
                    children: [
                      Text(
                        'Kesempatan: ${biometricState.attemptsLeft} / 3',
                        style: TextStyle(
                          color: Colors.grey.shade800,
                          fontWeight: FontWeight.bold,
                          fontSize: 14,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          _buildDot(biometricState.attemptsLeft >= 1),
                          const SizedBox(width: 8),
                          _buildDot(biometricState.attemptsLeft >= 2),
                          const SizedBox(width: 8),
                          _buildDot(biometricState.attemptsLeft >= 3),
                        ],
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: 60),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildDot(bool isActive) {
    return Container(
      width: 10,
      height: 10,
      decoration: BoxDecoration(
        color: isActive ? const Color(0xFF090722) : Colors.grey.shade300,
        shape: BoxShape.circle,
      ),
    );
  }
}
