import 'dart:async';
import 'package:riverpod_annotation/riverpod_annotation.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

part 'timer_provider.g.dart';

@riverpod
class TimerNotifier extends _$TimerNotifier {
  Timer? _timer;
  DateTime? _endTime;

  @override
  int build() {
    // State adalah sisa waktu dalam detik. 0 berarti belum dimulai atau sudah habis.
    return 0;
  }

  /// Mengambil waktu server dari Cloud Functions / Firestore
  Future<DateTime> getServerTime() async {
    // Sebagai fallback atau simulasi jika belum ada Cloud Function 'getServerTime':
    // Kita bisa mengambil waktu saat ini.
    // Di real production, panggil FirebaseFunctions.instance.httpsCallable('getServerTime').call()
    return DateTime.now(); 
  }

  Future<void> startTimer(DateTime scheduledEndTime) async {
    final serverTime = await getServerTime();
    final difference = scheduledEndTime.difference(serverTime).inSeconds;

    if (difference > 0) {
      _endTime = scheduledEndTime;
      state = difference;

      _timer?.cancel();
      _timer = Timer.periodic(const Duration(seconds: 1), (timer) {
        if (state > 0) {
          state = state - 1;
        } else {
          timer.cancel();
          // TODO: Trigger auto-submit jika waktu habis
        }
      });
    } else {
      state = 0;
    }
  }

  void stopTimer() {
    _timer?.cancel();
    _timer = null;
    state = 0;
  }
}
