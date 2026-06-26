import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'dart:async';
import 'package:feb_unsap_exam/features/exam/providers/exam_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/timer_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/violation_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/sync_provider.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/heartbeat_provider.dart';
import 'package:feb_unsap_exam/core/services/violation_service.dart';
import 'package:feb_unsap_exam/core/services/kiosk_service.dart';
import 'package:feb_unsap_exam/features/exam/widgets/watermark_overlay.dart';
import 'package:feb_unsap_exam/features/exam/widgets/violation_overlays.dart';
import 'package:feb_unsap_exam/core/widgets/network_banner.dart';
import 'package:feb_unsap_exam/features/exam/widgets/calculator_overlay.dart';
import 'package:feb_unsap_exam/features/exam/widgets/question_nav_panel.dart';

class ExamScreen extends ConsumerStatefulWidget {
  final String sessionId;
  final Map<String, dynamic> examData;

  const ExamScreen({super.key, required this.sessionId, required this.examData});

  @override
  ConsumerState<ExamScreen> createState() => _ExamScreenState();
}

class _ExamScreenState extends ConsumerState<ExamScreen> with WidgetsBindingObserver {
  bool _showCalculator = false;
  final TextEditingController _answerController = TextEditingController();
  bool _isLoadingQuestions = true;
  String? _loadError;

  // Listener untuk mendeteksi saat admin menghentikan ujian
  StreamSubscription<DocumentSnapshot>? _examStatusSubscription;
  // Listener untuk mendeteksi saat admin mengubah status exam_session (force-end)
  StreamSubscription<DocumentSnapshot>? _sessionStatusSubscription;
  bool _isForceEnded = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);

    WidgetsBinding.instance.addPostFrameCallback((_) {
      _fetchQuestionsFromFirestore();
      _listenExamStatus();
      _listenSessionStatus();

      // Daftarkan callback KILL agar admin bisa force-keluar mahasiswa dari ujian.
      // Ini di-set di sini (ExamScreen) karena hanya di sini ada context navigasi.
      ref.read(violationNotifierProvider.notifier).onKillCommand = () {
        if (!mounted || _isForceEnded) return;
        _forceEndExam(
          reason: 'Anda dikeluarkan paksa dari ujian oleh pengawas.',
          isKilledByProctor: true,
        );
      };
    });
  }

  /// Dengarkan perubahan status ujian dari admin secara real-time.
  /// Dipanggil segera setelah screen terbuka — jika status sudah bukan 'active'
  /// saat pertama kali dibaca, langsung force-end tanpa tunggu perubahan berikutnya.
  void _listenExamStatus() {
    final examId = widget.examData['examId'] as String? ?? '';
    if (examId.isEmpty) return;

    _examStatusSubscription = FirebaseFirestore.instance
        .collection('exams')
        .doc(examId)
        .snapshots()
        .listen((doc) {
      if (!mounted || _isForceEnded) return;
      if (!doc.exists) return;

      final status = doc.data()?['status'] as String? ?? '';
      // Tangkap semua nilai status yang berarti "ujian selesai oleh admin"
      if (status == 'completed' || status == 'ended' || status == 'cancelled') {
        _forceEndExam(reason: 'Sesi ujian telah diakhiri oleh pengawas/admin.');
      }
    });
  }

  /// Dengarkan perubahan di exam_session individu mahasiswa ini.
  /// Admin bisa force-end session per-mahasiswa dari live monitoring.
  void _listenSessionStatus() {
    if (widget.sessionId.isEmpty) return;

    _sessionStatusSubscription = FirebaseFirestore.instance
        .collection('exam_sessions')
        .doc(widget.sessionId)
        .snapshots()
        .listen((doc) {
      if (!mounted || _isForceEnded) return;
      if (!doc.exists) return;

      final status = doc.data()?['status'] as String? ?? '';
      if (status == 'force_ended' || status == 'terminated' || status == 'completed') {
        // Hanya trigger jika dihentikan oleh admin (bukan oleh mahasiswa sendiri)
        final endedBy = doc.data()?['ended_by'] as String? ?? '';
        if (endedBy == 'admin') {
          _forceEndExam(reason: 'Sesi ujian Anda dihentikan oleh pengawas.');
        }
      }
    });
  }

  /// Dipanggil otomatis saat admin mengakhiri sesi — submit jawaban,
  /// nonaktifkan kiosk mode, lalu navigasi ke halaman selesai.
  /// [isKilledByProctor] = true saat admin kirim command KILL (bisa direaktivasi).
  /// [isKilledByProctor] = false saat admin akhiri seluruh sesi ujian (tidak bisa lanjut).
  Future<void> _forceEndExam({required String reason, bool isKilledByProctor = false}) async {
    if (_isForceEnded) return;
    _isForceEnded = true;

    // Hentikan semua proses background
    ref.read(timerNotifierProvider.notifier).stopTimer();
    ref.read(heartbeatNotifierProvider.notifier).stopHeartbeat();
    ref.read(violationNotifierProvider.notifier).stop();

    // Batalkan listener agar tidak trigger lagi
    _examStatusSubscription?.cancel();
    _sessionStatusSubscription?.cancel();

    final examState = ref.read(examNotifierProvider);
    final userId = ref.read(authProvider).userId ?? '';

    // Sync jawaban lokal ke Firestore
    try {
      await ref.read(syncNotifierProvider.notifier).triggerSync(widget.sessionId, userId);
    } catch (_) {}

    // Update session mahasiswa ini berdasarkan alasan diakhiri
    try {
      final sessionDoc = await FirebaseFirestore.instance
          .collection('exam_sessions')
          .doc(widget.sessionId)
          .get();
      final currentStatus = sessionDoc.data()?['status'] as String? ?? '';
      if (currentStatus == 'active') {
        // Bedakan KILL dari admin (kicked - bisa direaktivasi)
        // vs sesi diakhiri admin secara keseluruhan (completed - tidak bisa lanjut)
        final newStatus = isKilledByProctor ? 'kicked' : 'completed';
        await FirebaseFirestore.instance
            .collection('exam_sessions')
            .doc(widget.sessionId)
            .update({
          'status': newStatus,
          'endTime': FieldValue.serverTimestamp(),
          'totalAnswered': examState.answers.length,
          'ended_by': 'admin',
        });
      }
    } catch (_) {}

    // Nonaktifkan kiosk mode agar mahasiswa bisa menggunakan perangkat kembali
    await KioskService.disableSecureFlag();
    await KioskService.stopKioskMode();

    if (!mounted) return;

    // Tampilkan dialog informasi — tidak bisa ditutup sebelum tekan OK
    await showDialog(
      context: context,
      barrierDismissible: false,
      builder: (_) => AlertDialog(
        icon: const Icon(Icons.info_outline, color: Colors.orange, size: 48),
        title: const Text(
          'Sesi Ujian Diakhiri',
          textAlign: TextAlign.center,
        ),
        content: Text(
          reason,
          textAlign: TextAlign.center,
        ),
        actions: [
          SizedBox(
            width: double.infinity,
            child: ElevatedButton(
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.blue.shade800,
                foregroundColor: Colors.white,
              ),
              onPressed: () => Navigator.pop(context),
              child: const Text('OK, Mengerti'),
            ),
          ),
        ],
      ),
    );

    if (!mounted) return;
    context.go('/post-exam');
  }

  /// Fetch soal dari field array 'questions' di dokumen exams/{examId}
  Future<void> _fetchQuestionsFromFirestore() async {
    final examId = widget.examData['examId'] as String? ?? '';

    if (examId.isEmpty) {
      setState(() {
        _loadError = 'ID ujian tidak ditemukan. Hubungi pengawas.';
        _isLoadingQuestions = false;
      });
      return;
    }

    try {
      final docSnapshot = await FirebaseFirestore.instance
          .collection('exams')
          .doc(examId)
          .get();

      if (!docSnapshot.exists) {
        setState(() {
          _loadError = 'Ujian tidak ditemukan. Hubungi pengawas.';
          _isLoadingQuestions = false;
        });
        return;
      }

      final examData = docSnapshot.data();
      final questionsListRaw = examData?['questions'];
      List<dynamic> questionsList = [];

      if (questionsListRaw is List) {
        questionsList = questionsListRaw;
      } else if (questionsListRaw is Map) {
        // Jika bertipe Map (e.g. { "0": {...}, "1": {...} }), urutkan berdasarkan key integer
        final sortedKeys = questionsListRaw.keys.toList()
          ..sort((a, b) {
            final aInt = int.tryParse(a.toString()) ?? 0;
            final bInt = int.tryParse(b.toString()) ?? 0;
            return aInt.compareTo(bInt);
          });
        questionsList = sortedKeys.map((k) => questionsListRaw[k]).toList();
      } else {
        setState(() {
          _loadError = 'Format data soal tidak dikenali. Hubungi pengawas.';
          _isLoadingQuestions = false;
        });
        return;
      }

      if (questionsList.isEmpty) {
        setState(() {
          _loadError = 'Belum ada soal untuk ujian ini. Hubungi pengawas.';
          _isLoadingQuestions = false;
        });
        return;
      }

      final List<Question> questions = [];
      for (int i = 0; i < questionsList.length; i++) {
        final qMap = Map<String, dynamic>.from(questionsList[i] as Map);
        
        final tipe = qMap['tipe'] as String? ?? 'essay';
        final isEssay = tipe != 'pilgan';
        
        List<String>? options;
        if (qMap['pilihan'] != null) {
          final pilihanRaw = qMap['pilihan'];
          if (pilihanRaw is List) {
            options = [];
            for (int j = 0; j < pilihanRaw.length; j++) {
              final key = String.fromCharCode(97 + j); // ASCII 'a'
              options.add("$key: ${pilihanRaw[j]}");
            }
          } else if (pilihanRaw is Map) {
            final sortedOptKeys = pilihanRaw.keys.toList()
              ..sort((a, b) => a.toString().compareTo(b.toString()));
            options = sortedOptKeys.map((k) => "${k.toString()}: ${pilihanRaw[k]}").toList();
          }
        }

        questions.add(Question(
          id: qMap['nomor']?.toString() ?? i.toString(),
          text: qMap['teks_soal'] as String? ?? '',
          options: options,
          isEssay: isEssay,
          maxScore: (qMap['bobot'] as num?)?.toInt() ?? 0,
          imageUrl: qMap['gambar_url'] as String?,
        ));
      }

      if (!mounted) return;

      ref.read(examNotifierProvider.notifier).loadQuestions(questions);

      // Mulai timer setelah soal berhasil dimuat
      int durationMinutes = (widget.examData['duration'] as num?)?.toInt() ?? 120;
      final endTime = DateTime.now().add(Duration(minutes: durationMinutes));
      ref.read(timerNotifierProvider.notifier).startTimer(endTime);

      setState(() => _isLoadingQuestions = false);
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loadError = 'Gagal memuat soal: $e';
        _isLoadingQuestions = false;
      });
    }
  }

  @override
  void dispose() {
    _examStatusSubscription?.cancel();
    _sessionStatusSubscription?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    _answerController.dispose();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused || state == AppLifecycleState.inactive) {
      // Deteksi App Switch / Minimize
      ref.read(violationNotifierProvider.notifier).reportAppSwitch();
    }
  }

  void _onAnswerChanged(String val, String qId) {
    ref.read(examNotifierProvider.notifier).setAnswer(qId, val);
    
    // Autosave lokal tiap kali ngetik (Debounce sebaiknya diterapkan di real app)
    ref.read(syncNotifierProvider.notifier).saveAnswerLocally(qId, val);
    // Tampilkan toast secara periodik atau pakai debounce logic
    // AutosaveToast.show(context);
  }

  String _formatTime(int seconds) {
    final h = seconds ~/ 3600;
    final m = (seconds % 3600) ~/ 60;
    final s = seconds % 60;
    if (h > 0) return '${h.toString().padLeft(2, '0')}:${m.toString().padLeft(2, '0')}:${s.toString().padLeft(2, '0')}';
    return '${m.toString().padLeft(2, '0')}:${s.toString().padLeft(2, '0')}';
  }

  void _showFullScreenImage(String imageUrl) {
    showDialog(
      context: context,
      builder: (context) => Dialog(
        backgroundColor: Colors.transparent,
        insetPadding: EdgeInsets.zero,
        child: Stack(
          alignment: Alignment.center,
          fit: StackFit.expand,
          children: [
            InteractiveViewer(
              panEnabled: true,
              minScale: 1.0,
              maxScale: 5.0,
              child: Image.network(
                imageUrl,
                fit: BoxFit.contain,
                loadingBuilder: (context, child, progress) {
                  if (progress == null) return child;
                  return const Center(child: CircularProgressIndicator(color: Colors.white));
                },
              ),
            ),
            Positioned(
              top: 40,
              right: 20,
              child: Container(
                decoration: const BoxDecoration(
                  color: Colors.black54,
                  shape: BoxShape.circle,
                ),
                child: IconButton(
                  icon: const Icon(Icons.close, color: Colors.white, size: 28),
                  onPressed: () => Navigator.pop(context),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final examState = ref.watch(examNotifierProvider);
    final timerState = ref.watch(timerNotifierProvider);
    final violationState = ref.watch(violationNotifierProvider);
    final isOffline = ref.watch(syncNotifierProvider);
    final authState = ref.watch(authProvider);

    // Debug logging untuk state
    print('🖥️ [ExamScreen] build() - violationState: $violationState');

    if (_isLoadingQuestions) {
      return Scaffold(
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const CircularProgressIndicator(),
              const SizedBox(height: 16),
              Text(
                'Memuat soal ujian ${widget.examData['name'] ?? ''}...',
                style: const TextStyle(fontSize: 16),
              ),
            ],
          ),
        ),
      );
    }

    if (_loadError != null) {
      return Scaffold(
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24.0),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.error_outline, size: 64, color: Colors.red),
                const SizedBox(height: 16),
                Text(
                  _loadError!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(fontSize: 16, color: Colors.red),
                ),
                const SizedBox(height: 24),
                ElevatedButton.icon(
                  onPressed: () {
                    setState(() {
                      _isLoadingQuestions = true;
                      _loadError = null;
                    });
                    _fetchQuestionsFromFirestore();
                  },
                  icon: const Icon(Icons.refresh),
                  label: const Text('Coba Lagi'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    if (examState.questions.isEmpty) {
      return const Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final currentQuestion = examState.questions[examState.currentIndex];
    
    // Sinkronkan text controller jika pindah soal
    if (_answerController.text != (examState.answers[currentQuestion.id] ?? '')) {
      _answerController.text = examState.answers[currentQuestion.id] ?? '';
    }

    bool isKill = violationState == ViolationLevel.kill;
    bool isBlur = violationState == ViolationLevel.blur;

    return WillPopScope(
      onWillPop: () async {
        // Dismiss keyboard when back gesture / swipe occurs
        FocusScope.of(context).unfocus();
        return false; // Remain on exam screen
      },
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () {
          // Dismiss keyboard when tapping outside input fields
          FocusScope.of(context).unfocus();
        },
        child: Scaffold(
          backgroundColor: const Color(0xFFF8FAFC),
        body: Stack(
          children: [
            // 1. MAIN EXAM BODY
            Column(
              children: [
                NetworkBanner(isOffline: isOffline),
                // HEADER
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
                  decoration: const BoxDecoration(
                    color: Color(0xFF090722),
                    boxShadow: [BoxShadow(color: Colors.black12, blurRadius: 4, offset: Offset(0, 2))],
                  ),
                  child: SafeArea(
                    bottom: false,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: Row(
                            children: [
                              if (widget.examData['courseCode']?.toString().isNotEmpty == true) ...[
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFEE9108).withOpacity(0.12),
                                    borderRadius: BorderRadius.circular(8),
                                    border: Border.all(
                                      color: const Color(0xFFEE9108).withOpacity(0.25),
                                    ),
                                  ),
                                  child: Text(
                                    widget.examData['courseCode'].toString().toUpperCase(),
                                    style: const TextStyle(
                                      color: Color(0xFFEE9108),
                                      fontSize: 11,
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 8),
                              ],
                              Expanded(
                                child: Text(
                                  widget.examData['courseName'] ?? widget.examData['name'] ?? 'Ujian',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontWeight: FontWeight.bold,
                                    fontSize: 15,
                                  ),
                                  overflow: TextOverflow.ellipsis,
                                ),
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(width: 12),
                        Row(
                          children: [
                            IconButton(
                              padding: EdgeInsets.zero,
                              constraints: const BoxConstraints(),
                              icon: const Icon(Icons.calculate, color: Colors.white, size: 24),
                              onPressed: () => setState(() => _showCalculator = !_showCalculator),
                              tooltip: 'Buka Kalkulator',
                            ),
                            const SizedBox(width: 16),
                            const Icon(Icons.timer, color: Color(0xFFEE9108), size: 18),
                            const SizedBox(width: 4),
                            Text(
                              _formatTime(timerState),
                              style: const TextStyle(
                                color: Color(0xFFEE9108),
                                fontSize: 18,
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ],
                        )
                      ],
                    ),
                  ),
                ),
                
                // BODY
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.all(16.0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text(
                              'Soal ${examState.currentIndex + 1} dari ${examState.questions.length}',
                              style: const TextStyle(
                                fontSize: 15,
                                fontWeight: FontWeight.bold,
                                color: Color(0xFF475569),
                              ),
                            ),
                            IconButton(
                              icon: Icon(
                                examState.bookmarked.contains(currentQuestion.id)
                                    ? Icons.bookmark
                                    : Icons.bookmark_border,
                                color: const Color(0xFFEE9108),
                              ),
                              onPressed: () => ref.read(examNotifierProvider.notifier).toggleBookmark(currentQuestion.id),
                            )
                          ],
                        ),
                        const SizedBox(height: 8),
                        // READ-ONLY, NON-SELECTABLE TEXT
                        Expanded(
                          flex: 3,
                          child: Container(
                            width: double.infinity,
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: const Color(0xFFE2E8F0)),
                              boxShadow: [
                                BoxShadow(
                                  color: Colors.black.withOpacity(0.01),
                                  blurRadius: 6,
                                  offset: const Offset(0, 3),
                                ),
                              ],
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                                  decoration: const BoxDecoration(
                                    color: Color(0xFF090722),
                                    borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
                                  ),
                                  child: Row(
                                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                    children: [
                                      Text(
                                        'PERTANYAAN SOAL ${examState.currentIndex + 1}',
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontWeight: FontWeight.bold,
                                          fontSize: 12,
                                          letterSpacing: 0.5,
                                        ),
                                      ),
                                      Text(
                                        '${currentQuestion.maxScore} Poin',
                                        style: const TextStyle(
                                          color: Color(0xFFEE9108),
                                          fontSize: 12,
                                          fontWeight: FontWeight.bold,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                Expanded(
                                  child: SingleChildScrollView(
                                    padding: const EdgeInsets.all(16.0),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        SelectableText(
                                          currentQuestion.text,
                                          style: const TextStyle(
                                            fontSize: 16,
                                            height: 1.6,
                                            color: Color(0xFF1E293B),
                                          ),
                                          toolbarOptions: const ToolbarOptions(copy: false, selectAll: false),
                                        ),
                                        if (currentQuestion.imageUrl != null && currentQuestion.imageUrl!.isNotEmpty) ...[
                                          const SizedBox(height: 16),
                                          GestureDetector(
                                            onTap: () => _showFullScreenImage(currentQuestion.imageUrl!),
                                            child: Stack(
                                              alignment: Alignment.bottomRight,
                                              children: [
                                                ClipRRect(
                                                  borderRadius: BorderRadius.circular(12),
                                                  child: Image.network(
                                                    currentQuestion.imageUrl!,
                                                    loadingBuilder: (context, child, loadingProgress) {
                                                      if (loadingProgress == null) return child;
                                                      return const Center(child: CircularProgressIndicator());
                                                    },
                                                    errorBuilder: (context, error, stackTrace) {
                                                      return const Row(
                                                        children: [
                                                          Icon(Icons.broken_image, color: Colors.red),
                                                          SizedBox(width: 8),
                                                          Text('Gagal memuat gambar soal', style: TextStyle(color: Colors.red)),
                                                        ],
                                                      );
                                                    },
                                                  ),
                                                ),
                                                Container(
                                                  margin: const EdgeInsets.all(8),
                                                  padding: const EdgeInsets.all(6),
                                                  decoration: const BoxDecoration(
                                                    color: Colors.black54,
                                                    shape: BoxShape.circle,
                                                  ),
                                                  child: const Icon(Icons.zoom_out_map, color: Colors.white, size: 16),
                                                ),
                                              ],
                                            ),
                                          ),
                                        ],
                                      ],
                                    ),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(height: 16),
                        // ANSWER FIELD
                        Expanded(
                          flex: 2,
                          child: currentQuestion.isEssay
                              ? Container(
                                  decoration: BoxDecoration(
                                    color: Colors.white,
                                    borderRadius: BorderRadius.circular(16),
                                    border: Border.all(color: const Color(0xFFE2E8F0)),
                                    boxShadow: [
                                      BoxShadow(
                                        color: Colors.black.withOpacity(0.01),
                                        blurRadius: 6,
                                        offset: const Offset(0, 3),
                                      ),
                                    ],
                                  ),
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      Container(
                                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                                        decoration: const BoxDecoration(
                                          color: Color(0xFFF8FAFC),
                                          borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
                                        ),
                                        child: Row(
                                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                          children: [
                                            const Text(
                                              'JAWABAN ANDA',
                                              style: TextStyle(
                                                color: Color(0xFF475569),
                                                fontWeight: FontWeight.bold,
                                                fontSize: 12,
                                              ),
                                            ),
                                            Row(
                                              children: [
                                                // Tutup Keyboard Button
                                                TextButton.icon(
                                                  style: TextButton.styleFrom(
                                                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 0),
                                                    minimumSize: Size.zero,
                                                    tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                                                  ),
                                                  onPressed: () {
                                                    FocusScope.of(context).unfocus();
                                                  },
                                                  icon: const Icon(Icons.keyboard_hide, size: 14, color: Color(0xFF090722)),
                                                  label: const Text(
                                                    'Tutup Keyboard',
                                                    style: TextStyle(
                                                      color: Color(0xFF090722),
                                                      fontSize: 11,
                                                      fontWeight: FontWeight.bold,
                                                    ),
                                                  ),
                                                ),
                                                const SizedBox(width: 12),
                                                Container(
                                                  width: 6,
                                                  height: 6,
                                                  decoration: const BoxDecoration(
                                                    color: Colors.green,
                                                    shape: BoxShape.circle,
                                                  ),
                                                ),
                                                const SizedBox(width: 6),
                                                const Text(
                                                  'Auto-save aktif',
                                                  style: TextStyle(
                                                    color: Colors.green,
                                                    fontSize: 10,
                                                    fontWeight: FontWeight.bold,
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ],
                                        ),
                                      ),
                                      Expanded(
                                        child: Padding(
                                          padding: const EdgeInsets.all(16.0),
                                          child: TextField(
                                            controller: _answerController,
                                            maxLines: null,
                                            expands: true,
                                            readOnly: isKill, // Kunci permanen saat pelanggaran 3
                                            textAlignVertical: TextAlignVertical.top,
                                            decoration: const InputDecoration.collapsed(
                                              hintText: 'Ketik jawaban Anda di sini...',
                                            ),
                                            onChanged: (val) => _onAnswerChanged(val, currentQuestion.id),
                                            enableInteractiveSelection: false, // Disable paste menu
                                            keyboardType: TextInputType.multiline,
                                            style: const TextStyle(fontSize: 15, color: Color(0xFF0F172A), height: 1.5),
                                          ),
                                        ),
                                      ),
                                    ],
                                  ),
                                )
                              : ListView.builder(
                                  itemCount: currentQuestion.options?.length ?? 0,
                                  itemBuilder: (context, idx) {
                                    final optionStr = currentQuestion.options![idx];
                                    final parts = optionStr.split(': ');
                                    final optionKey = parts[0];
                                    final optionVal = parts.sublist(1).join(': ');
                                    
                                    final currentAnswer = examState.answers[currentQuestion.id] ?? '';
                                    final isSelected = currentAnswer == optionKey;
                                    
                                    return GestureDetector(
                                      onTap: isKill ? null : () => _onAnswerChanged(optionKey, currentQuestion.id),
                                      child: Container(
                                        margin: const EdgeInsets.only(bottom: 12),
                                        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
                                        decoration: BoxDecoration(
                                          color: isSelected ? const Color(0xFFEE9108).withOpacity(0.06) : Colors.white,
                                          borderRadius: BorderRadius.circular(12),
                                          border: Border.all(
                                            color: isSelected ? const Color(0xFFEE9108) : const Color(0xFFE2E8F0),
                                            width: isSelected ? 1.8 : 1,
                                          ),
                                          boxShadow: isSelected
                                              ? [
                                                  BoxShadow(
                                                    color: const Color(0xFFEE9108).withOpacity(0.1),
                                                    blurRadius: 8,
                                                    offset: const Offset(0, 4),
                                                  )
                                                ]
                                              : [
                                                  BoxShadow(
                                                    color: Colors.black.withOpacity(0.01),
                                                    blurRadius: 4,
                                                    offset: const Offset(0, 2),
                                                  )
                                                ],
                                        ),
                                        child: Row(
                                          children: [
                                            Container(
                                              width: 32,
                                              height: 32,
                                              decoration: BoxDecoration(
                                                color: isSelected ? const Color(0xFFEE9108) : const Color(0xFFF1F5F9),
                                                shape: BoxShape.circle,
                                                border: Border.all(
                                                  color: isSelected ? const Color(0xFFEE9108) : const Color(0xFFCBD5E1),
                                                  width: 1.5,
                                                ),
                                              ),
                                              child: Center(
                                                child: Text(
                                                  optionKey.toUpperCase(),
                                                  style: TextStyle(
                                                    color: isSelected ? Colors.white : const Color(0xFF475569),
                                                    fontWeight: FontWeight.bold,
                                                    fontSize: 14,
                                                  ),
                                                ),
                                              ),
                                            ),
                                            const SizedBox(width: 16),
                                            Expanded(
                                              child: Text(
                                                optionVal,
                                                style: TextStyle(
                                                  color: isSelected ? const Color(0xFF0F172A) : const Color(0xFF334155),
                                                  fontSize: 15,
                                                  fontWeight: isSelected ? FontWeight.w600 : FontWeight.normal,
                                                ),
                                              ),
                                            ),
                                            if (isSelected)
                                              const Icon(
                                                Icons.check_circle,
                                                color: Color(0xFFEE9108),
                                                size: 20,
                                              ),
                                          ],
                                        ),
                                      ),
                                    );
                                  },
                                ),
                        ),
                      ],
                    ),
                  ),
                ),

                // FOOTER
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    boxShadow: [
                      BoxShadow(
                        color: Colors.black.withOpacity(0.05),
                        blurRadius: 10,
                        offset: const Offset(0, -4),
                      ),
                    ],
                  ),
                  child: SafeArea(
                    top: false,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(
                          child: OutlinedButton(
                            onPressed: examState.currentIndex > 0
                                ? () {
                                    FocusScope.of(context).unfocus();
                                    ref.read(examNotifierProvider.notifier).previousQuestion();
                                  }
                                : null,
                            style: OutlinedButton.styleFrom(
                              side: BorderSide(
                                color: examState.currentIndex > 0 ? const Color(0xFF090722) : const Color(0xFFE2E8F0),
                              ),
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                              padding: const EdgeInsets.symmetric(vertical: 14),
                            ),
                            child: Text(
                              'Prev',
                              style: TextStyle(
                                color: examState.currentIndex > 0 ? const Color(0xFF090722) : const Color(0xFF94A3B8),
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: ElevatedButton(
                            onPressed: () {
                              showModalBottomSheet(
                                context: context,
                                backgroundColor: Colors.transparent,
                                builder: (_) => const QuestionNavPanel(),
                              );
                            },
                            style: ElevatedButton.styleFrom(
                              backgroundColor: const Color(0xFF090722),
                              foregroundColor: Colors.white,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                              padding: const EdgeInsets.symmetric(vertical: 14),
                              elevation: 0,
                            ),
                            child: const Text(
                              'Navigasi',
                              style: TextStyle(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                          ),
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: examState.currentIndex < examState.questions.length - 1
                              ? ElevatedButton(
                                  onPressed: () {
                                    FocusScope.of(context).unfocus();
                                    ref.read(examNotifierProvider.notifier).nextQuestion();
                                  },
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: const Color(0xFFEE9108),
                                    foregroundColor: Colors.white,
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                    padding: const EdgeInsets.symmetric(vertical: 14),
                                    elevation: 0,
                                  ),
                                  child: const Text(
                                    'Next',
                                    style: TextStyle(
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                )
                              : ElevatedButton(
                                  onPressed: () {
                                    context.push('/submit', extra: {'sessionId': widget.sessionId});
                                  },
                                  style: ElevatedButton.styleFrom(
                                    backgroundColor: const Color(0xFF22C55E),
                                    foregroundColor: Colors.white,
                                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
                                    padding: const EdgeInsets.symmetric(vertical: 14),
                                    elevation: 0,
                                  ),
                                  child: const Text(
                                    'Selesai',
                                    style: TextStyle(
                                      fontWeight: FontWeight.bold,
                                    ),
                                  ),
                                ),
                        ),
                      ],
                    ),
                  ),
                )
              ],
            ),

            // 2. WATERMARK OVERLAY
            WatermarkOverlay(
              nama: authState.displayName ?? 'MAHASISWA UJIAN', 
              nim: authState.userId ?? '-'
            ),

            // 3. CALCULATOR OVERLAY
            if (_showCalculator && !isKill && !isBlur)
              CalculatorOverlay(onClose: () => setState(() => _showCalculator = false)),

            // 4. VIOLATION OVERLAYS (BLUR / KILL / WARNING)
            if (isBlur) ...[
              Builder(builder: (context) {
                print('🔒 [ExamScreen] Rendering BlurOverlay');
                return const BlurOverlay();
              }),
            ],
            if (isKill) ...[
              Builder(builder: (context) {
                print('🚫 [ExamScreen] Rendering KillOverlay');
                return const KillOverlay();
              }),
            ],
            if (violationState == ViolationLevel.warning) ...[
              Builder(builder: (context) {
                print('⚠️ [ExamScreen] Rendering WarningPopup');
                return WarningPopup(
                  onDismiss: () => ref.read(violationNotifierProvider.notifier).clearWarning(),
                );
              }),
            ],
          ],
        ),
      ),
    ),
  );
}
}
