// ============================================================
// main.dart — Entry Point Aplikasi Ujian FEB UNSAP
// Inisialisasi Flutter, Firebase, Riverpod
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';

import 'package:flutter_localizations/flutter_localizations.dart';

import 'firebase_options.dart';
import 'router/app_router.dart';
import 'services/notification_service.dart';

Future<void> main() async {
  // Pastikan Flutter binding sudah siap sebelum async code
  WidgetsFlutterBinding.ensureInitialized();

  // Kunci orientasi layar ke portrait saja (mode ujian)
  await SystemChrome.setPreferredOrientations([
    DeviceOrientation.portraitUp,
    DeviceOrientation.portraitDown,
  ]);

  // Sembunyikan status bar & navigation bar (kiosk-like mode)
  SystemChrome.setEnabledSystemUIMode(
    SystemUiMode.immersiveSticky,
  );

  // Inisialisasi Firebase
  await Firebase.initializeApp(
    options: DefaultFirebaseOptions.currentPlatform,
  );

  // Daftarkan background message handler SEBELUM runApp
  FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);

  // Inisialisasi FCM (minta izin, setup channel)
  await NotificationService.initialize();

  // Jalankan app dengan ProviderScope (Riverpod container)
  runApp(
    const ProviderScope(
      child: FebUnsapExamApp(),
    ),
  );
}

/// Widget root aplikasi
class FebUnsapExamApp extends ConsumerWidget {
  const FebUnsapExamApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // Ambil instance router dari provider
    final router = ref.watch(appRouterProvider);

    return MaterialApp.router(
      title: 'Ujian FEB UNSAP',
      debugShowCheckedModeBanner: false,

      // === Tema Utama Aplikasi ===
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF1A237E), // Biru FEB UNSAP
          brightness: Brightness.light,
        ),
        useMaterial3: true,
        fontFamily: 'Roboto',
        appBarTheme: const AppBarTheme(
          elevation: 0,
          centerTitle: true,
          backgroundColor: Color(0xFF1A237E),
          foregroundColor: Colors.white,
        ),
        elevatedButtonTheme: ElevatedButtonThemeData(
          style: ElevatedButton.styleFrom(
            backgroundColor: const Color(0xFF1A237E),
            foregroundColor: Colors.white,
            shape: RoundedRectangleBorder(
              borderRadius: BorderRadius.circular(12),
            ),
            padding: const EdgeInsets.symmetric(
              vertical: 16,
              horizontal: 24,
            ),
          ),
        ),
      ),

      // === Lokalisasi untuk DatePicker dll ===
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      supportedLocales: const [
        Locale('id', 'ID'), // Bahasa Indonesia
        Locale('en', 'US'), // English
      ],

      // Gunakan router dari Riverpod
      routerConfig: router,
    );
  }
}