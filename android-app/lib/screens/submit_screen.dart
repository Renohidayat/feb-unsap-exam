import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../providers/exam_provider.dart';
import '../providers/timer_provider.dart';
import '../providers/violation_provider.dart';
import '../providers/heartbeat_provider.dart';
import '../providers/sync_provider.dart';
import '../providers/auth_provider.dart';

class SubmitScreen extends ConsumerStatefulWidget {
  final String sessionId;

  const SubmitScreen({super.key, required this.sessionId});

  @override
  ConsumerState<SubmitScreen> createState() => _SubmitScreenState();
}

class _SubmitScreenState extends ConsumerState<SubmitScreen> {
  bool _isSubmitting = false;

  Future<void> _submitExam() async {
    setState(() => _isSubmitting = true);

    try {
      final examState = ref.read(examNotifierProvider);
      
      // 1. Hentikan Timer, Heartbeat, dan Violation Listener
      ref.read(timerNotifierProvider.notifier).stopTimer();
      ref.read(heartbeatNotifierProvider.notifier).stopHeartbeat();
      ref.read(violationNotifierProvider.notifier).stop();

      // Get user ID from auth provider
      final userId = ref.read(authProvider).userId ?? '';
      
      // 2. Sinkronisasi jawaban lokal ke Firestore (jika gagal, tetap lanjutkan submit)
      try {
        await ref.read(syncNotifierProvider.notifier).triggerSync(widget.sessionId, userId);
      } catch (e) {
        debugPrint('⚠️ Sync failed during manual submit: $e');
      }

      // 3. Update status sesi ujian di Firestore
      await FirebaseFirestore.instance.collection('exam_sessions').doc(widget.sessionId).update({
        'status': 'completed',
        'endTime': FieldValue.serverTimestamp(),
        'submittedAt': FieldValue.serverTimestamp(),
        'totalAnswered': examState.answers.length,
      });

      // 4. Nonaktifkan keamanan (Kiosk Mode & Secure Flag) -> Dipindahkan ke PostExamScreen

      if (!mounted) return;
      context.go('/post-exam');
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Gagal submit: $e')));
      setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final examState = ref.watch(examNotifierProvider);
    final totalQuestions = examState.questions.length;
    final answered = examState.answers.values.where((val) => val.trim().isNotEmpty).length;
    final unanswered = totalQuestions - answered;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Konfirmasi Pengumpulan'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () => context.pop(),
        ),
      ),
      body: Padding(
        padding: const EdgeInsets.all(24.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const Icon(Icons.fact_check, size: 80, color: Colors.blue),
            const SizedBox(height: 20),
            const Text(
              'Apakah Anda yakin ingin menyelesaikan ujian?',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 30),
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16.0),
                child: Column(
                  children: [
                    _buildStatRow('Total Soal', totalQuestions.toString(), Colors.blue),
                    const Divider(),
                    _buildStatRow('Sudah Dijawab', answered.toString(), Colors.green),
                    const Divider(),
                    _buildStatRow('Belum Dijawab', unanswered.toString(), unanswered > 0 ? Colors.red : Colors.grey),
                  ],
                ),
              ),
            ),
            const Spacer(),
            if (unanswered > 0)
              const Padding(
                padding: EdgeInsets.only(bottom: 16.0),
                child: Text(
                  'Harap jawab semua soal sebelum mengumpulkan jawaban!',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: Colors.red, fontWeight: FontWeight.bold),
                ),
              ),
            ElevatedButton(
              onPressed: (_isSubmitting || unanswered > 0) ? null : _submitExam,
              style: ElevatedButton.styleFrom(
                backgroundColor: unanswered > 0 ? Colors.grey : Colors.green.shade700,
                foregroundColor: Colors.white,
                padding: const EdgeInsets.symmetric(vertical: 16),
              ),
              child: _isSubmitting
                  ? const CircularProgressIndicator(color: Colors.white)
                  : const Text('KUMPULKAN JAWABAN', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            ),
            const SizedBox(height: 10),
            OutlinedButton(
              onPressed: _isSubmitting ? null : () => context.pop(),
              style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
              child: const Text('KEMBALI KE UJIAN'),
            )
          ],
        ),
      ),
    );
  }

  Widget _buildStatRow(String label, String value, Color color) {
    return Row(
      mainAxisAlignment: MainAxisAlignment.spaceBetween,
      children: [
        Text(label, style: const TextStyle(fontSize: 18)),
        Text(value, style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: color)),
      ],
    );
  }
}
