// ============================================================
// app_router.dart — Konfigurasi Navigasi Go Router
// Mengelola semua rute aplikasi ujian FEB UNSAP
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:feb_unsap_exam/features/auth/screens/splash_screen.dart';
import 'package:feb_unsap_exam/features/auth/screens/integrity_gate_screen.dart';
import 'package:feb_unsap_exam/features/auth/screens/device_blocked_screen.dart';
import 'package:feb_unsap_exam/features/auth/screens/login_screen.dart';
import 'package:feb_unsap_exam/features/auth/screens/biometric_screen.dart';
import 'package:feb_unsap_exam/features/exam/screens/geofence_screen.dart';
import 'package:feb_unsap_exam/features/exam/screens/geofence_failure_screen.dart';
import 'package:feb_unsap_exam/features/dashboard/screens/main_shell.dart';
import 'package:feb_unsap_exam/features/dashboard/screens/dashboard_screen.dart';
import 'package:feb_unsap_exam/features/dashboard/screens/history_screen.dart';
import 'package:feb_unsap_exam/features/dashboard/screens/profile_screen.dart';
import 'package:feb_unsap_exam/features/exam/screens/pre_exam_screen.dart';
import 'package:feb_unsap_exam/features/exam/screens/exam_screen.dart';
import 'package:feb_unsap_exam/features/exam/screens/submit_screen.dart';
import 'package:feb_unsap_exam/features/exam/screens/post_exam_screen.dart';
import 'package:feb_unsap_exam/features/dashboard/screens/notifications_screen.dart';

/// Daftar nama rute sebagai konstanta untuk menghindari typo
class AppRoutes {
  static const String splash = '/';
  static const String notifications = '/notifications';
  static const String integrityGate = '/integrity-gate';
  static const String deviceBlocked = '/device-blocked';
  static const String login = '/login';
  static const String biometric = '/biometric';
  static const String geofence = '/geofence';
  static const String geofenceFailure = '/geofence-failure';
  // Tab utama (dalam ShellRoute)
  static const String examDashboard = '/exam-dashboard';
  static const String history = '/history';
  static const String profile = '/profile';
  // Rute ujian (di luar shell — tidak punya bottom nav)
  static const String preExam = '/pre-exam';
  static const String exam = '/exam';
  static const String submit = '/submit';
  static const String postExam = '/post-exam';
}

/// Provider untuk GoRouter
final appRouterProvider = Provider<GoRouter>((ref) {
  return GoRouter(
    initialLocation: AppRoutes.splash,
    debugLogDiagnostics: true,

    routes: [
      // === SCR-M01: Splash Screen ===
      GoRoute(
        path: AppRoutes.splash,
        name: 'splash',
        builder: (context, state) => const SplashScreen(),
      ),

      // === Notifikasi ===
      GoRoute(
        path: AppRoutes.notifications,
        name: 'notifications',
        builder: (context, state) => const NotificationsScreen(),
      ),

      // === SCR-M02: OS Integrity Gate ===
      GoRoute(
        path: AppRoutes.integrityGate,
        name: 'integrity-gate',
        builder: (context, state) => const IntegrityGateScreen(),
      ),

      // === SCR-M02a: Device Blocked ===
      GoRoute(
        path: AppRoutes.deviceBlocked,
        name: 'device-blocked',
        builder: (context, state) {
          final blockedReasons = state.extra as List<String>? ?? [];
          return DeviceBlockedScreen(blockedReasons: blockedReasons);
        },
      ),

      // === SCR-M03: Login ===
      GoRoute(
        path: AppRoutes.login,
        name: 'login',
        builder: (context, state) {
          final errorMessage = state.extra as String?;
          return LoginScreen(errorMessage: errorMessage);
        },
      ),

      // === SCR-M04: Biometric Verification ===
      GoRoute(
        path: AppRoutes.biometric,
        name: 'biometric',
        builder: (context, state) => const BiometricScreen(),
      ),

      // === SCR-M05: Geofence & Network Check ===
      GoRoute(
        path: AppRoutes.geofence,
        name: 'geofence',
        builder: (context, state) => const GeofenceScreen(),
      ),

      // === SCR-M05a: Geofence Failure ===
      GoRoute(
        path: AppRoutes.geofenceFailure,
        name: 'geofence-failure',
        builder: (context, state) => const GeofenceFailureScreen(),
      ),

      // === Shell: Bottom Navigation (Beranda, Riwayat, Profil) ===
      ShellRoute(
        builder: (context, state, child) => MainShell(child: child),
        routes: [
          // Tab 0 — Beranda
          GoRoute(
            path: AppRoutes.examDashboard,
            name: 'exam-dashboard',
            builder: (context, state) => const DashboardScreen(),
          ),
          // Tab 1 — Riwayat
          GoRoute(
            path: AppRoutes.history,
            name: 'history',
            builder: (context, state) => const HistoryScreen(),
          ),
          // Tab 2 — Profil
          GoRoute(
            path: AppRoutes.profile,
            name: 'profile',
            builder: (context, state) => const ProfileScreen(),
          ),
        ],
      ),

      // === Rute Ujian (tanpa bottom nav) ===
      GoRoute(
        path: AppRoutes.preExam,
        name: 'pre-exam',
        builder: (context, state) {
          final examData = state.extra as Map<String, dynamic>? ?? {};
          return PreExamScreen(examData: examData);
        },
      ),

      GoRoute(
        path: AppRoutes.exam,
        name: 'exam',
        builder: (context, state) {
          final extra = state.extra as Map<String, dynamic>? ?? {};
          return ExamScreen(
            sessionId: extra['sessionId'] ?? '',
            examData: extra['examData'] ?? {},
          );
        },
      ),

      GoRoute(
        path: AppRoutes.submit,
        name: 'submit',
        builder: (context, state) {
          final extra = state.extra as Map<String, dynamic>? ?? {};
          return SubmitScreen(sessionId: extra['sessionId'] ?? '');
        },
      ),

      GoRoute(
        path: AppRoutes.postExam,
        name: 'post-exam',
        builder: (context, state) => const PostExamScreen(),
      ),
    ],

    errorBuilder: (context, state) => Scaffold(
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 64, color: Colors.red),
            const SizedBox(height: 16),
            Text(
              'Halaman tidak ditemukan: \${state.error}',
              textAlign: TextAlign.center,
            ),
          ],
        ),
      ),
    ),
  );
});
