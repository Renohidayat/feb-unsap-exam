import 'dart:async';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:connectivity_plus/connectivity_plus.dart';
import '../services/sync_service.dart';

part 'sync_provider.g.dart';

@riverpod
class SyncNotifier extends _$SyncNotifier {
  final SyncService _syncService = SyncService();
  StreamSubscription? _connectivitySubscription;
  bool _isOffline = false;

  @override
  bool build() {
    _init();
    return _isOffline;
  }

  Future<void> _init() async {
    await _syncService.initDatabase();

    // Dengarkan perubahan status konektivitas
    _connectivitySubscription = Connectivity().onConnectivityChanged.listen((result) {
      bool isOfflineNow = false;
      if (result is List<ConnectivityResult>) {
          isOfflineNow = !result.any((r) => r != ConnectivityResult.none);
      } else {
          isOfflineNow = (result as ConnectivityResult) == ConnectivityResult.none;
      }

      if (_isOffline != isOfflineNow) {
        _isOffline = isOfflineNow;
        state = _isOffline;
      }
    });
  }

  Future<void> saveAnswerLocally(String questionId, String answer) async {
    await _syncService.saveAnswer(questionId, answer);
  }

  Future<void> triggerSync(String sessionId, String userId) async {
    if (!state) { // Jika online
      await _syncService.syncUnsyncedAnswers(sessionId, userId);
    }
  }

  void disposeService() {
    _connectivitySubscription?.cancel();
    _syncService.dispose();
  }
}
