import 'dart:ui';
import 'package:flutter/material.dart';

/// Overlay peringatan — muncul saat pelanggaran level 1 atau admin kirim WARN.
class WarningPopup extends StatelessWidget {
  final VoidCallback onDismiss;
  /// Pesan khusus (dari admin). Jika null, tampilkan pesan default deteksi otomatis.
  final String? message;

  const WarningPopup({
    super.key,
    required this.onDismiss,
    this.message,
  });

  @override
  Widget build(BuildContext context) {
    final displayMessage = message ??
        'Anda terdeteksi melakukan tindakan mencurigakan '
        '(pindah aplikasi / screenshot). Peringatan ini telah dicatat.';

    return Positioned(
      top: 0,
      left: 0,
      right: 0,
      child: Material(
        color: Colors.transparent,
        child: Container(
          color: Colors.red.shade600,
          padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 30),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(Icons.warning_amber_rounded, color: Colors.white, size: 48),
              const SizedBox(height: 10),
              const Text(
                'PERINGATAN DARI PENGAWAS',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                displayMessage,
                textAlign: TextAlign.center,
                style: const TextStyle(color: Colors.white, fontSize: 14),
              ),
              const SizedBox(height: 15),
              ElevatedButton(
                onPressed: onDismiss,
                style: ElevatedButton.styleFrom(backgroundColor: Colors.white),
                child: const Text(
                  'SAYA MENGERTI',
                  style: TextStyle(color: Colors.red),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Overlay blur — muncul saat pelanggaran level 2 atau admin kirim BLUR.
class BlurOverlay extends StatelessWidget {
  const BlurOverlay({super.key});

  @override
  Widget build(BuildContext context) {
    return Positioned.fill(
      child: BackdropFilter(
        filter: ImageFilter.blur(sigmaX: 50.0, sigmaY: 50.0),
        child: Container(
          color: Colors.black.withOpacity(0.5),
          child: const Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.visibility_off, color: Colors.redAccent, size: 64),
                SizedBox(height: 20),
                Text(
                  'LAYAR DIBLUR OLEH PENGAWAS',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 22,
                    fontWeight: FontWeight.bold,
                  ),
                ),
                SizedBox(height: 10),
                Text(
                  'Layar ujian Anda dikunci sementara.\nMohon tunggu arahan dari pengawas.',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.white70, fontSize: 16),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Overlay kill — muncul saat pelanggaran level 3 atau admin kirim KILL.
class KillOverlay extends StatelessWidget {
  const KillOverlay({super.key});

  @override
  Widget build(BuildContext context) {
    return Positioned.fill(
      child: Container(
        color: Colors.red.shade900,
        child: const Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Icon(Icons.block, color: Colors.white, size: 80),
              SizedBox(height: 20),
              Text(
                'DIKELUARKAN OLEH PENGAWAS',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 28,
                  fontWeight: FontWeight.bold,
                ),
              ),
              SizedBox(height: 10),
              Text(
                'Anda telah dikeluarkan dari sesi ujian.\nSedang memproses...',
                textAlign: TextAlign.center,
                style: TextStyle(color: Colors.white70, fontSize: 16),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
