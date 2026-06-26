import 'dart:io';

void main() {
  final Map<String, String> fileMap = {
    // Services
    'cloudinary_service.dart': 'package:feb_unsap_exam/core/services/cloudinary_service.dart',
    'device_check_service.dart': 'package:feb_unsap_exam/core/services/device_check_service.dart',
    'encryption_service.dart': 'package:feb_unsap_exam/core/services/encryption_service.dart',
    'firebase_service.dart': 'package:feb_unsap_exam/core/services/firebase_service.dart',
    'geofence_service.dart': 'package:feb_unsap_exam/core/services/geofence_service.dart',
    'kiosk_service.dart': 'package:feb_unsap_exam/core/services/kiosk_service.dart',
    'notification_service.dart': 'package:feb_unsap_exam/core/services/notification_service.dart',
    'sync_service.dart': 'package:feb_unsap_exam/core/services/sync_service.dart',
    'violation_service.dart': 'package:feb_unsap_exam/core/services/violation_service.dart',

    // Router
    'app_router.dart': 'package:feb_unsap_exam/core/router/app_router.dart',

    // Widgets
    'diagonal_pill.dart': 'package:feb_unsap_exam/core/widgets/diagonal_pill.dart',
    'network_banner.dart': 'package:feb_unsap_exam/core/widgets/network_banner.dart',
    'autosave_toast.dart': 'package:feb_unsap_exam/features/exam/widgets/autosave_toast.dart',
    'violation_overlays.dart': 'package:feb_unsap_exam/features/exam/widgets/violation_overlays.dart',
    'watermark_overlay.dart': 'package:feb_unsap_exam/features/exam/widgets/watermark_overlay.dart',
    'calculator_overlay.dart': 'package:feb_unsap_exam/features/exam/widgets/calculator_overlay.dart',
    'question_nav_panel.dart': 'package:feb_unsap_exam/features/exam/widgets/question_nav_panel.dart',

    // Providers
    'device_security_provider.dart': 'package:feb_unsap_exam/core/providers/device_security_provider.dart',
    'auth_provider.dart': 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart',
    'exam_provider.dart': 'package:feb_unsap_exam/features/exam/providers/exam_provider.dart',
    'exam_provider.g.dart': 'package:feb_unsap_exam/features/exam/providers/exam_provider.g.dart',
    'geofence_provider.dart': 'package:feb_unsap_exam/features/exam/providers/geofence_provider.dart',
    'heartbeat_provider.dart': 'package:feb_unsap_exam/features/exam/providers/heartbeat_provider.dart',
    'heartbeat_provider.g.dart': 'package:feb_unsap_exam/features/exam/providers/heartbeat_provider.g.dart',
    'sync_provider.dart': 'package:feb_unsap_exam/features/exam/providers/sync_provider.dart',
    'sync_provider.g.dart': 'package:feb_unsap_exam/features/exam/providers/sync_provider.g.dart',
    'timer_provider.dart': 'package:feb_unsap_exam/features/exam/providers/timer_provider.dart',
    'timer_provider.g.dart': 'package:feb_unsap_exam/features/exam/providers/timer_provider.g.dart',
    'violation_provider.dart': 'package:feb_unsap_exam/features/exam/providers/violation_provider.dart',
    'violation_provider.g.dart': 'package:feb_unsap_exam/features/exam/providers/violation_provider.g.dart',

    // Screens
    'splash_screen.dart': 'package:feb_unsap_exam/features/auth/screens/splash_screen.dart',
    'integrity_gate_screen.dart': 'package:feb_unsap_exam/features/auth/screens/integrity_gate_screen.dart',
    'device_blocked_screen.dart': 'package:feb_unsap_exam/features/auth/screens/device_blocked_screen.dart',
    'login_screen.dart': 'package:feb_unsap_exam/features/auth/screens/login_screen.dart',
    'biometric_screen.dart': 'package:feb_unsap_exam/features/auth/screens/biometric_screen.dart',
    'main_shell.dart': 'package:feb_unsap_exam/features/dashboard/screens/main_shell.dart',
    'dashboard_screen.dart': 'package:feb_unsap_exam/features/dashboard/screens/dashboard_screen.dart',
    'history_screen.dart': 'package:feb_unsap_exam/features/dashboard/screens/history_screen.dart',
    'notifications_screen.dart': 'package:feb_unsap_exam/features/dashboard/screens/notifications_screen.dart',
    'profile_screen.dart': 'package:feb_unsap_exam/features/dashboard/screens/profile_screen.dart',
    'geofence_screen.dart': 'package:feb_unsap_exam/features/exam/screens/geofence_screen.dart',
    'geofence_failure_screen.dart': 'package:feb_unsap_exam/features/exam/screens/geofence_failure_screen.dart',
    'pre_exam_screen.dart': 'package:feb_unsap_exam/features/exam/screens/pre_exam_screen.dart',
    'exam_screen.dart': 'package:feb_unsap_exam/features/exam/screens/exam_screen.dart',
    'post_exam_screen.dart': 'package:feb_unsap_exam/features/exam/screens/post_exam_screen.dart',
    'submit_screen.dart': 'package:feb_unsap_exam/features/exam/screens/submit_screen.dart',
  };

  final dir = Directory('lib');
  final List<File> dartFiles = dir.listSync(recursive: true).whereType<File>().where((f) => f.path.endsWith('.dart')).toList();

  for (var file in dartFiles) {
    String content = file.readAsStringSync();
    bool modified = false;
    final lines = content.split('\n');
    for (int i = 0; i < lines.length; i++) {
      if (lines[i].startsWith('import') && lines[i].contains("package:") == false && lines[i].contains("dart:") == false) {
        final match = RegExp(r"import\s+['\u0022](.*)['\u0022];").firstMatch(lines[i]);
        if (match != null) {
          final importPath = match.group(1)!;
          final filename = importPath.split('/').last;
          if (fileMap.containsKey(filename)) {
            lines[i] = "import '${fileMap[filename]}';";
            modified = true;
          }
        }
      }
    }
    if (modified) {
      file.writeAsStringSync(lines.join('\n'));
    }
  }
  print('Done fixing imports!');
}
