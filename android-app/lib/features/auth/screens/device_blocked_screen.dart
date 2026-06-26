// ============================================================
// device_blocked_screen.dart — SCR-M02a: Device Blocked
// Layar merah penuh jika perangkat tidak aman (tidak ada tombol keluar)
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:feb_unsap_exam/core/providers/device_security_provider.dart';

/// SCR-M02a: Layar pemblokiran perangkat — tidak ada navigasi keluar
class DeviceBlockedScreen extends ConsumerStatefulWidget {
  /// Daftar alasan perangkat diblokir (dinamis dari hasil cek)
  final List<String> blockedReasons;

  const DeviceBlockedScreen({
    super.key,
    required this.blockedReasons,
  });

  @override
  ConsumerState<DeviceBlockedScreen> createState() =>
      _DeviceBlockedScreenState();
}

class _DeviceBlockedScreenState extends ConsumerState<DeviceBlockedScreen>
    with SingleTickerProviderStateMixin {
  // Animasi ikon 🚫 bergetar
  late final AnimationController _shakeController;
  late final Animation<double> _shakeAnimation;

  @override
  void initState() {
    super.initState();

    // Animasi getaran untuk ikon blokir
    _shakeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 500),
    )..repeat(reverse: true);

    _shakeAnimation = Tween<double>(begin: -6, end: 6).animate(
      CurvedAnimation(parent: _shakeController, curve: Curves.elasticIn),
    );

    // Setelah 2 detik, hentikan animasi getaran (cukup sekali)
    Future.delayed(const Duration(seconds: 2), () {
      if (mounted) _shakeController.stop();
    });
  }

  @override
  void dispose() {
    _shakeController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final securityState = ref.watch(deviceSecurityProvider);

    // Gunakan reasons dari provider jika tersedia, jika tidak dari parameter
    final reasons = securityState.failedReasons.isNotEmpty
        ? securityState.failedReasons
        : widget.blockedReasons;

    return Scaffold(
      // Latar belakang MERAH premium penuh
      backgroundColor: const Color(0xFF991B1B),
      body: SafeArea(
        child: PopScope(
          // Nonaktifkan tombol back Android — TIDAK ADA navigasi keluar
          canPop: false,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 28),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Spacer(flex: 2),

                // === Ikon Larangan (🚫) ===
                AnimatedBuilder(
                  animation: _shakeAnimation,
                  builder: (context, child) {
                    return Transform.translate(
                      offset: Offset(_shakeAnimation.value, 0),
                      child: child,
                    );
                  },
                  child: Container(
                    width: 120,
                    height: 120,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: Colors.black.withOpacity(0.2),
                      border: Border.all(
                        color: Colors.white.withOpacity(0.4),
                        width: 3,
                      ),
                    ),
                    child: const Center(
                      child: Text(
                        '🚫',
                        style: TextStyle(fontSize: 64),
                      ),
                    ),
                  ),
                ),

                const SizedBox(height: 32),

                // === Judul ===
                const Text(
                  'PERANGKAT TIDAK AMAN',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 22,
                    fontWeight: FontWeight.w900,
                    letterSpacing: 1.5,
                  ),
                ),

                const SizedBox(height: 12),

                // === Kode Error ===
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 16,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.black.withOpacity(0.3),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(color: Colors.white.withOpacity(0.3)),
                  ),
                  child: const Text(
                    'Kode Error: E-INT02',
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 13,
                      fontFamily: 'Courier',
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),

                const SizedBox(height: 32),

                // === Garis Pemisah ===
                Divider(color: Colors.white.withOpacity(0.2), thickness: 1),

                const SizedBox(height: 20),

                // === Keterangan ===
                Text(
                  'Masalah yang terdeteksi:',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.8),
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),

                const SizedBox(height: 12),

                // === Daftar Alasan (Dinamis) ===
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.black.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.white.withOpacity(0.1)),
                  ),
                  child: reasons.isEmpty
                      ? Text(
                          'Perangkat tidak memenuhi persyaratan keamanan ujian.',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.9),
                            fontSize: 13,
                          ),
                          textAlign: TextAlign.center,
                        )
                      : Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: reasons.map((reason) {
                            return Padding(
                              padding: const EdgeInsets.only(bottom: 8),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    '• ',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 14,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                  Expanded(
                                    child: Text(
                                      reason,
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 13,
                                        height: 1.4,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            );
                          }).toList(),
                        ),
                ),

                const Spacer(flex: 1),

                // === Instruksi ===
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    color: Colors.black.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: Colors.white.withOpacity(0.1)),
                  ),
                  child: Column(
                    children: [
                      const Icon(
                        Icons.info_outline,
                        color: Colors.white,
                        size: 20,
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Hubungi pengawas ujian untuk mendapatkan bantuan '
                        'dan menggunakan perangkat yang telah disetujui.',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.9),
                          fontSize: 13,
                          height: 1.5,
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: 16),

                // === ID Perangkat untuk referensi pengawas ===
                if (securityState.deviceId != null)
                  Text(
                    'ID Perangkat: ${securityState.deviceId}',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.4),
                      fontSize: 11,
                      fontFamily: 'Courier',
                    ),
                  ),

                const Spacer(flex: 1),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
