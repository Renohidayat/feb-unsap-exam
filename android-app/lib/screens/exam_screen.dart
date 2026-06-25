import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'dart:async';
import '../providers/exam_provider.dart';
import '../providers/timer_provider.dart';
import '../providers/violation_provider.dart';
import '../providers/sync_provider.dart';
import '../providers/auth_provider.dart';
import '../providers/heartbeat_provider.dart';
import '../services/violation_service.dart';
import '../services/kiosk_service.dart';
import '../widgets/watermark_overlay.dart';
import '../widgets/violation_overlays.dart';
import '../widgets/network_banner.dart';
import 'calculator_overlay.dart';
import 'question_nav_panel.dart';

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

  @override
  Widget build(BuildContext context) {
    final examState = ref.watch(examNotifierProvider);
    final timerState = ref.watch(timerNotifierProvider);
    final violationState = ref.watch(violationNotifierProvider);
    final isOffline = ref.watch(syncNotifierProvider);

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
      onWillPop: () async => false, // Disable back button
      child: Scaffold(
        body: Stack(
          children: [
            // 1. MAIN EXAM BODY
            Column(
              children: [
                NetworkBanner(isOffline: isOffline),
                // HEADER
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 20),
                  decoration: BoxDecoration(
                    color: Colors.blue.shade900,
                    boxShadow: [BoxShadow(color: Colors.black26, blurRadius: 4)],
                  ),
                  child: SafeArea(
                    bottom: false,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          widget.examData['courseName'] ?? widget.examData['name'] ?? 'Ujian',
                          style: const TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
                        ),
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
                            const Icon(Icons.timer, color: Colors.white, size: 18),
                            const SizedBox(width: 4),
                            Text(
                              _formatTime(timerState),
                              style: const TextStyle(color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold),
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
                              style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600),
                            ),
                            IconButton(
                              icon: Icon(
                                examState.bookmarked.contains(currentQuestion.id)
                                    ? Icons.bookmark
                                    : Icons.bookmark_border,
                                color: Colors.orange,
                              ),
                              onPressed: () => ref.read(examNotifierProvider.notifier).toggleBookmark(currentQuestion.id),
                            )
                          ],
                        ),
                        const SizedBox(height: 10),
                        // READ-ONLY, NON-SELECTABLE TEXT
                        Expanded(
                          flex: 1,
                          child: SingleChildScrollView(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                SelectableText(
                                  currentQuestion.text,
                                  style: const TextStyle(fontSize: 18, height: 1.5),
                                  toolbarOptions: const ToolbarOptions(copy: false, selectAll: false),
                                ),
                                if (currentQuestion.imageUrl != null && currentQuestion.imageUrl!.isNotEmpty) ...[
                                  const SizedBox(height: 12),
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(8),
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
                                ],
                              ],
                            ),
                          ),
                        ),
                        const Divider(),
                        // ANSWER FIELD
                        Expanded(
                          flex: 2,
                          child: currentQuestion.isEssay
                              ? TextField(
                                  controller: _answerController,
                                  maxLines: null,
                                  expands: true,
                                  readOnly: isKill, // Kunci permanen saat pelanggaran 3
                                  textAlignVertical: TextAlignVertical.top,
                                  decoration: InputDecoration(
                                    hintText: 'Ketik jawaban Anda di sini...',
                                    border: const OutlineInputBorder(),
                                    fillColor: isKill ? Colors.grey.shade200 : Colors.white,
                                    filled: true,
                                  ),
                                  onChanged: (val) => _onAnswerChanged(val, currentQuestion.id),
                                  enableInteractiveSelection: false, // Disable paste menu
                                  keyboardType: TextInputType.multiline,
                                )
                              : ListView.builder(
                                  itemCount: currentQuestion.options?.length ?? 0,
                                  itemBuilder: (context, idx) {
                                    final optionStr = currentQuestion.options![idx];
                                    final parts = optionStr.split(': ');
                                    final optionKey = parts[0];
                                    final optionVal = parts.sublist(1).join(': ');
                                    
                                    final currentAnswer = examState.answers[currentQuestion.id] ?? '';
                                    return Card(
                                      margin: const EdgeInsets.only(bottom: 8),
                                      color: currentAnswer == optionKey ? Colors.blue.shade50 : Colors.white,
                                      elevation: currentAnswer == optionKey ? 2 : 1,
                                      shape: RoundedRectangleBorder(
                                        borderRadius: BorderRadius.circular(8),
                                        side: BorderSide(
                                          color: currentAnswer == optionKey ? Colors.blue.shade300 : Colors.grey.shade300,
                                        ),
                                      ),
                                      child: RadioListTile<String>(
                                        title: Text("${optionKey.toUpperCase()}. $optionVal", style: const TextStyle(fontSize: 16)),
                                        value: optionKey,
                                        groupValue: currentAnswer,
                                        activeColor: Colors.blue.shade900,
                                        onChanged: isKill ? null : (val) {
                                          if (val != null) {
                                            _onAnswerChanged(val, currentQuestion.id);
                                          }
                                        },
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
                  padding: const EdgeInsets.all(16),
                  decoration: const BoxDecoration(
                    color: Colors.white,
                    border: Border(top: BorderSide(color: Colors.black12)),
                  ),
                  child: SafeArea(
                    top: false,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        ElevatedButton.icon(
                          onPressed: examState.currentIndex > 0
                              ? () => ref.read(examNotifierProvider.notifier).previousQuestion()
                              : null,
                          icon: const Icon(Icons.arrow_back),
                          label: const Text('Prev'),
                        ),
                        ElevatedButton.icon(
                          onPressed: () {
                            showModalBottomSheet(
                              context: context,
                              builder: (_) => const QuestionNavPanel(),
                            );
                          },
                          icon: const Icon(Icons.grid_view),
                          label: const Text('Navigasi'),
                        ),
                        if (examState.currentIndex < examState.questions.length - 1)
                          ElevatedButton.icon(
                            onPressed: () => ref.read(examNotifierProvider.notifier).nextQuestion(),
                            icon: const Icon(Icons.arrow_forward),
                            label: const Text('Next'),
                          )
                        else
                          ElevatedButton.icon(
                            style: ElevatedButton.styleFrom(backgroundColor: Colors.green, foregroundColor: Colors.white),
                            onPressed: () {
                              context.push('/submit', extra: {'sessionId': widget.sessionId});
                            },
                            icon: const Icon(Icons.check),
                            label: const Text('Selesai'),
                          )
                      ],
                    ),
                  ),
                )
              ],
            ),

            // 2. WATERMARK OVERLAY
            const WatermarkOverlay(nama: 'MAHASISWA UJIAN', nim: '1234567890'),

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
    );
  }
}
