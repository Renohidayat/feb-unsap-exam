import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:feb_unsap_exam/core/services/kiosk_service.dart';

class PostExamScreen extends StatelessWidget {
  const PostExamScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32.0),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Icon(Icons.check_circle, color: Colors.green, size: 100),
              const SizedBox(height: 24),
              const Text(
                'Ujian Selesai!',
                style: TextStyle(fontSize: 28, fontWeight: FontWeight.bold),
              ),
              const SizedBox(height: 16),
              const Text(
                'Jawaban Anda telah berhasil dikirim dan disimpan dengan aman. Anda sekarang dapat keluar dari aplikasi atau kembali ke Dashboard.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 16, color: Colors.grey),
              ),
              const SizedBox(height: 40),
              SizedBox(
                width: double.infinity,
                height: 50,
                child: ElevatedButton(
                  onPressed: () async {
                    // Nonaktifkan keamanan (Kiosk Mode & Secure Flag) saat kembali ke dashboard
                    await KioskService.disableSecureFlag();
                    await KioskService.stopKioskMode();
                    if (context.mounted) {
                      context.go('/exam-dashboard');
                    }
                  },
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.blue.shade800,
                    foregroundColor: Colors.white,
                  ),
                  child: const Text('Kembali ke Dashboard', style: TextStyle(fontSize: 18)),
                ),
              )
            ],
          ),
        ),
      ),
    );
  }
}
