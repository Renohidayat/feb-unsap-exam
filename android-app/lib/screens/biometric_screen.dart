// ============================================================
// biometric_screen.dart — SCR-M04: Biometric Verification
// Verifikasi sidik jari/wajah dengan batas 3 percobaan
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:local_auth/local_auth.dart';
import '../router/app_router.dart';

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
  late final Animation<double> _pulseScale;
  bool _hasNavigated = false;

  @override
  void initState() {
    super.initState();

    // Animasi pulse untuk ikon fingerprint
    _pulseController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    )..repeat(reverse: true);

    _pulseScale = Tween<double>(begin: 0.95, end: 1.05).animate(
      CurvedAnimation(parent: _pulseController, curve: Curves.easeInOut),
    );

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
      context.go(AppRoutes.geofence);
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
      backgroundColor: const Color(0xFFF5F7FA),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 32),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Spacer(flex: 2),

              // === Header ===
              const Text(
                'Verifikasi Identitas',
                style: TextStyle(
                  fontSize: 26,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF0D1B2A),
                ),
              ),
              const SizedBox(height: 8),
              const Text(
                'Gunakan sidik jari atau wajah\nuntuk membuktikan identitas Anda',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 15, color: Colors.grey),
              ),

              const Spacer(flex: 1),

              // === Ikon Fingerprint Animasi ===
              AnimatedBuilder(
                animation: _pulseScale,
                builder: (context, child) {
                  return Transform.scale(
                    scale: biometricState.isAuthenticating
                        ? _pulseScale.value
                        : 1.0,
                    child: child,
                  );
                },
                child: Container(
                  width: 160,
                  height: 160,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      colors: biometricState.isAuthenticating
                          ? [const Color(0xFF1A237E), const Color(0xFF3949AB)]
                          : biometricState.isSuccess
                              ? [const Color(0xFF1B5E20), const Color(0xFF388E3C)]
                              : biometricState.warningMessage != null
                                  ? [Colors.orange.shade700, Colors.orange.shade400]
                                  : [Colors.grey.shade400, Colors.grey.shade300],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    boxShadow: [
                      BoxShadow(
                        color: (biometricState.isAuthenticating
                                ? const Color(0xFF1A237E)
                                : Colors.grey)
                            .withValues(alpha: 0.3),
                        blurRadius: 24,
                        offset: const Offset(0, 8),
                      ),
                    ],
                  ),
                  child: Icon(
                    biometricState.isSuccess
                        ? Icons.check_circle
                        : Icons.fingerprint,
                    size: 88,
                    color: Colors.white,
                  ),
                ),
              ),

              const SizedBox(height: 32),

              // === Indikator Kesempatan Tersisa ===
              _buildAttemptsIndicator(biometricState.attemptsLeft),

              const SizedBox(height: 24),

              // === Pesan Status / Peringatan ===
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 300),
                child: biometricState.warningMessage != null
                    ? Container(
                        key: ValueKey(biometricState.warningMessage),
                        width: double.infinity,
                        padding: const EdgeInsets.all(14),
                        decoration: BoxDecoration(
                          color: Colors.orange.shade50,
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(color: Colors.orange.shade200),
                        ),
                        child: Row(
                          children: [
                            Icon(Icons.warning_amber_rounded,
                                color: Colors.orange.shade700, size: 20),
                            const SizedBox(width: 10),
                            Expanded(
                              child: Text(
                                biometricState.warningMessage!,
                                style: TextStyle(
                                  color: Colors.orange.shade700,
                                  fontSize: 13,
                                ),
                              ),
                            ),
                          ],
                        ),
                      )
                    : Text(
                        biometricState.isAuthenticating
                            ? 'Sedang memverifikasi...'
                            : 'Tekan tombol di bawah untuk mencoba lagi',
                        key: const ValueKey('default'),
                        style: const TextStyle(color: Colors.grey, fontSize: 14),
                      ),
              ),

              const Spacer(flex: 1),

              // === Tombol Coba Lagi ===
              if (!biometricState.isAuthenticating && !biometricState.isSuccess)
                SizedBox(
                  width: double.infinity,
                  height: 52,
                  child: ElevatedButton.icon(
                    onPressed: biometricState.attemptsLeft > 0
                        ? _triggerBiometric
                        : null,
                    icon: const Icon(Icons.fingerprint),
                    label: Text(
                      biometricState.attemptsLeft > 0
                          ? 'Verifikasi Sekarang'
                          : 'Batas Percobaan Habis',
                    ),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: const Color(0xFF1A237E),
                      disabledBackgroundColor: Colors.grey.shade300,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
                ),

              const SizedBox(height: 16),

              // === Loading indicator saat memproses ===
              if (biometricState.isAuthenticating)
                const CircularProgressIndicator(
                  valueColor: AlwaysStoppedAnimation<Color>(Color(0xFF1A237E)),
                ),

              const Spacer(flex: 1),
            ],
          ),
        ),
      ),
    );
  }

  /// Widget indikator titik-titik kesempatan
  Widget _buildAttemptsIndicator(int attemptsLeft) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: List.generate(3, (i) {
        final bool isActive = i < attemptsLeft;
        return Container(
          margin: const EdgeInsets.symmetric(horizontal: 5),
          width: 12,
          height: 12,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: isActive ? const Color(0xFF1A237E) : Colors.grey.shade300,
          ),
        );
      }),
    );
  }
}
