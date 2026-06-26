import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:feb_unsap_exam/core/services/violation_service.dart';

part 'violation_provider.g.dart';

@Riverpod(keepAlive: true)
class ViolationNotifier extends _$ViolationNotifier {
  final _service = ViolationService();
  String? _sessionId;
  String? _userId;

  // Callback yang dipanggil saat perintah KILL diterima dari admin.
  void Function()? onKillCommand;

  @override
  ViolationLevel build() {
    return ViolationLevel.none;
  }

  /// Inisialisasi listener perintah pengawas.
  void initialize(
    String sessionId,
    String userId, {
    void Function()? onKill,
  }) {
    print('🚀 [ViolationProvider] Initializing with sessionId: $sessionId, userId: $userId');

    // Jika sessionId sama, jangan re-initialize (hindari listener ganda)
    if (_sessionId == sessionId) {
      print('♻️ [ViolationProvider] Same sessionId, skipping re-initialize');
      // Update onKillCommand callback saja (mungkin context baru)
      if (onKill != null) onKillCommand = onKill;
      return;
    }

    _sessionId = sessionId;
    _userId = userId;
    if (onKill != null) onKillCommand = onKill;

    // Reset state untuk session baru
    state = ViolationLevel.none;
    print('🔄 [ViolationProvider] State reset to none for new session');

    _service.listenToProctorCommands(sessionId, (command) {
      print('📨 [ViolationProvider] Received command from service: $command');

      switch (command) {
        case 'WARN':
          print('⚠️ [ViolationProvider] Handling WARN command');
          _handleViolation(ViolationLevel.warning, 'REMOTE_WARN');
          break;
        case 'BLUR':
          print('🔒 [ViolationProvider] Handling BLUR command');
          _handleViolation(ViolationLevel.blur, 'REMOTE_BLUR');
          break;
        case 'KILL':
          print('🚫 [ViolationProvider] Handling KILL command');
          _handleViolation(ViolationLevel.kill, 'REMOTE_KILL');
          print('🚪 [ViolationProvider] Calling onKillCommand callback');
          Future.microtask(() => onKillCommand?.call());
          break;
        case 'RESET':
          print('♻️ [ViolationProvider] Handling RESET command');
          _forceReset();
          break;
        default:
          print('❓ [ViolationProvider] Unknown command: $command');
      }
    });
  }

  void reportAppSwitch() {
    if (state == ViolationLevel.none) {
      _handleViolation(ViolationLevel.warning, 'APP_SWITCH');
    } else if (state == ViolationLevel.warning) {
      _handleViolation(ViolationLevel.blur, 'APP_SWITCH');
    } else if (state == ViolationLevel.blur) {
      _handleViolation(ViolationLevel.kill, 'APP_SWITCH');
    }
  }

  void _handleViolation(ViolationLevel newLevel, String type) {
    print('🎯 [ViolationProvider] _handleViolation - newLevel: $newLevel, currentState: $state');

    if (newLevel.index > state.index) {
      print('📈 [ViolationProvider] State: ${state.index} → ${newLevel.index}');
      state = newLevel;
      print('✅ [ViolationProvider] State AFTER assignment: $state');

      if (_sessionId != null && _userId != null) {
        _service.reportViolation(
          sessionId: _sessionId!,
          userId: _userId!,
          type: type,
          newLevel: newLevel.index,
        );
      }
    } else {
      print('⏭️ [ViolationProvider] Skipping - ${newLevel.index} not > ${state.index}');
    }
  }

  void _forceReset() {
    if (state == ViolationLevel.kill) {
      print('⛔ [ViolationProvider] Cannot RESET from KILL state');
      return;
    }
    print('♻️ [ViolationProvider] Force reset from ${state.index} to 0');
    state = ViolationLevel.none;

    if (_sessionId != null && _userId != null) {
      _service.reportViolation(
        sessionId: _sessionId!,
        userId: _userId!,
        type: 'ADMIN_RESET',
        newLevel: 0,
      );
    }
  }

  void clearWarning() {
    if (state == ViolationLevel.warning) {
      state = ViolationLevel.none;
    }
  }

  void stop() {
    _service.stopListening();
    _sessionId = null;
    _userId = null;
    onKillCommand = null;
    // JANGAN reset state di sini — biarkan state tetap untuk referensi post-exam
    // State akan reset saat initialize() dipanggil dengan session baru
  }
}