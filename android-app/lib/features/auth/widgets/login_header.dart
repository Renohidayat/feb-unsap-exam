import 'package:flutter/material.dart';

class LoginHeader extends StatelessWidget {
  const LoginHeader({super.key});

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        // Logo
        SizedBox(
          width: 240,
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
        const SizedBox(height: 16),
        Text(
          'Masuk dengan akun mahasiswa',
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.5),
            fontSize: 12,
          ),
        ),
        const SizedBox(height: 32),
        Text(
          '© 2026 SIPENA FEB. All Rights Reserved.\nFakultas Ekonomi dan Bisnis\nUniversitas Sebelas April',
          textAlign: TextAlign.center,
          style: TextStyle(
            color: Colors.white.withValues(alpha: 0.3),
            fontSize: 10,
          ),
        ),
      ],
    );
  }
}
