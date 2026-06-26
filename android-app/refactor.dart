import 'dart:io';

void main() {
  final Map<String, String> fileMap = {
    // Services -> core/services
    'lib/services/cloudinary_service.dart': 'lib/core/services/cloudinary_service.dart',
    'lib/services/device_check_service.dart': 'lib/core/services/device_check_service.dart',
    'lib/services/encryption_service.dart': 'lib/core/services/encryption_service.dart',
    'lib/services/firebase_service.dart': 'lib/core/services/firebase_service.dart',
    'lib/services/geofence_service.dart': 'lib/core/services/geofence_service.dart',
    'lib/services/kiosk_service.dart': 'lib/core/services/kiosk_service.dart',
    'lib/services/notification_service.dart': 'lib/core/services/notification_service.dart',
    'lib/services/sync_service.dart': 'lib/core/services/sync_service.dart',
    'lib/services/violation_service.dart': 'lib/core/services/violation_service.dart',

    // Router -> core/router
    'lib/router/app_router.dart': 'lib/core/router/app_router.dart',

    // Widgets -> core/widgets or exam/widgets
    'lib/widgets/diagonal_pill.dart': 'lib/core/widgets/diagonal_pill.dart',
    'lib/widgets/network_banner.dart': 'lib/core/widgets/network_banner.dart',
    'lib/widgets/autosave_toast.dart': 'lib/features/exam/widgets/autosave_toast.dart',
    'lib/widgets/violation_overlays.dart': 'lib/features/exam/widgets/violation_overlays.dart',
    'lib/widgets/watermark_overlay.dart': 'lib/features/exam/widgets/watermark_overlay.dart',

    // Providers
    'lib/providers/device_security_provider.dart': 'lib/core/providers/device_security_provider.dart',
    'lib/providers/auth_provider.dart': 'lib/features/auth/providers/auth_provider.dart',
    'lib/providers/exam_provider.dart': 'lib/features/exam/providers/exam_provider.dart',
    'lib/providers/exam_provider.g.dart': 'lib/features/exam/providers/exam_provider.g.dart',
    'lib/providers/geofence_provider.dart': 'lib/features/exam/providers/geofence_provider.dart',
    'lib/providers/heartbeat_provider.dart': 'lib/features/exam/providers/heartbeat_provider.dart',
    'lib/providers/heartbeat_provider.g.dart': 'lib/features/exam/providers/heartbeat_provider.g.dart',
    'lib/providers/sync_provider.dart': 'lib/features/exam/providers/sync_provider.dart',
    'lib/providers/sync_provider.g.dart': 'lib/features/exam/providers/sync_provider.g.dart',
    'lib/providers/timer_provider.dart': 'lib/features/exam/providers/timer_provider.dart',
    'lib/providers/timer_provider.g.dart': 'lib/features/exam/providers/timer_provider.g.dart',
    'lib/providers/violation_provider.dart': 'lib/features/exam/providers/violation_provider.dart',
    'lib/providers/violation_provider.g.dart': 'lib/features/exam/providers/violation_provider.g.dart',

    // Screens -> auth
    'lib/screens/splash_screen.dart': 'lib/features/auth/screens/splash_screen.dart',
    'lib/screens/integrity_gate_screen.dart': 'lib/features/auth/screens/integrity_gate_screen.dart',
    'lib/screens/device_blocked_screen.dart': 'lib/features/auth/screens/device_blocked_screen.dart',
    'lib/screens/login_screen.dart': 'lib/features/auth/screens/login_screen.dart',
    'lib/screens/biometric_screen.dart': 'lib/features/auth/screens/biometric_screen.dart',

    // Screens -> dashboard
    'lib/screens/main_shell.dart': 'lib/features/dashboard/screens/main_shell.dart',
    'lib/screens/dashboard_screen.dart': 'lib/features/dashboard/screens/dashboard_screen.dart',
    'lib/screens/history_screen.dart': 'lib/features/dashboard/screens/history_screen.dart',
    'lib/screens/notifications_screen.dart': 'lib/features/dashboard/screens/notifications_screen.dart',
    'lib/screens/profile_screen.dart': 'lib/features/dashboard/screens/profile_screen.dart',

    // Screens -> exam
    'lib/screens/geofence_screen.dart': 'lib/features/exam/screens/geofence_screen.dart',
    'lib/screens/geofence_failure_screen.dart': 'lib/features/exam/screens/geofence_failure_screen.dart',
    'lib/screens/pre_exam_screen.dart': 'lib/features/exam/screens/pre_exam_screen.dart',
    'lib/screens/exam_screen.dart': 'lib/features/exam/screens/exam_screen.dart',
    'lib/screens/post_exam_screen.dart': 'lib/features/exam/screens/post_exam_screen.dart',
    'lib/screens/submit_screen.dart': 'lib/features/exam/screens/submit_screen.dart',
    
    // Extracted widgets already in screens
    'lib/screens/calculator_overlay.dart': 'lib/features/exam/widgets/calculator_overlay.dart',
    'lib/screens/question_nav_panel.dart': 'lib/features/exam/widgets/question_nav_panel.dart',
  };

  final Map<String, String> importMap = {};
  fileMap.forEach((oldPath, newPath) {
    final oldName = oldPath.split('/').last;
    final newPackagePath = 'package:feb_unsap_exam/' + newPath.replaceFirst('lib/', '');
    importMap[oldName] = newPackagePath;
  });

  final dirs = [
    'lib/core/services',
    'lib/core/router',
    'lib/core/widgets',
    'lib/core/providers',
    'lib/features/auth/screens',
    'lib/features/auth/widgets',
    'lib/features/auth/providers',
    'lib/features/dashboard/screens',
    'lib/features/dashboard/widgets',
    'lib/features/dashboard/providers',
    'lib/features/exam/screens',
    'lib/features/exam/widgets',
    'lib/features/exam/providers',
  ];
  for (var d in dirs) {
    Directory(d).createSync(recursive: true);
  }

  final dir = Directory('lib');
  final List<File> dartFiles = dir.listSync(recursive: true).whereType<File>().where((f) => f.path.endsWith('.dart')).toList();

  for (var file in dartFiles) {
    String content = file.readAsStringSync();
    final lines = content.split('\n');
    for (int i = 0; i < lines.length; i++) {
      if (lines[i].startsWith('import') && lines[i].contains("dart'") == false) {
        final match = RegExp(r"import\s+['\u0022](.*)['\u0022];").firstMatch(lines[i]);
        if (match != null) {
          final importPath = match.group(1)!;
          final filename = importPath.split('/').last;
          if (importMap.containsKey(filename)) {
            lines[i] = "import '${importMap[filename]}';";
          }
        }
      }
    }
    file.writeAsStringSync(lines.join('\n'));
  }

  fileMap.forEach((oldPath, newPath) {
    final oldFile = File(oldPath);
    if (oldFile.existsSync()) {
      oldFile.renameSync(newPath);
    }
  });
  
  final oldDirs = ['lib/providers', 'lib/screens', 'lib/services', 'lib/widgets', 'lib/router'];
  for(var d in oldDirs) {
    final dir = Directory(d);
    if(dir.existsSync()) {
      try { dir.deleteSync(recursive: true); } catch(e) {}
    }
  }

  // Also update main.dart imports
  final mainFile = File('lib/main.dart');
  if (mainFile.existsSync()) {
      String mainContent = mainFile.readAsStringSync();
      // ensure we replace properly
      mainContent = mainContent.replaceAll("import 'router/app_router.dart';", "import 'package:feb_unsap_exam/core/router/app_router.dart';");
      mainContent = mainContent.replaceAll("import 'services/firebase_service.dart';", "import 'package:feb_unsap_exam/core/services/firebase_service.dart';");
      mainContent = mainContent.replaceAll("import 'services/notification_service.dart';", "import 'package:feb_unsap_exam/core/services/notification_service.dart';");
      mainFile.writeAsStringSync(mainContent);
  }

  print('Done refactoring!');
}
