import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:feb_unsap_exam/features/exam/providers/exam_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/timer_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/violation_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/heartbeat_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/sync_provider.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';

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
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text(
          'Konfirmasi Pengumpulan',
          style: TextStyle(
            color: Color(0xFF090722),
            fontWeight: FontWeight.bold,
            fontSize: 18,
          ),
        ),
        backgroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios, color: Color(0xFF090722), size: 20),
          onPressed: () => context.pop(),
        ),
      ),
      body: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 24.0, vertical: 20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.center,
          children: [
            const SizedBox(height: 10),
            Container(
              width: 110,
              height: 110,
              decoration: BoxDecoration(
                color: const Color(0xFF090722).withOpacity(0.05),
                shape: BoxShape.circle,
              ),
              child: const Center(
                child: Icon(
                  Icons.fact_check_outlined,
                  size: 54,
                  color: Color(0xFF090722),
                ),
              ),
            ),
            const SizedBox(height: 24),
            const Text(
              'Apakah Anda yakin ingin menyelesaikan ujian?',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w800,
                color: Color(0xFF090722),
                letterSpacing: -0.5,
              ),
            ),
            const SizedBox(height: 24),
            Container(
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFE2E8F0)),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.02),
                    blurRadius: 8,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              padding: const EdgeInsets.all(8.0),
              child: Column(
                children: [
                  _buildStatRow('Total Soal', totalQuestions.toString(), const Color(0xFF090722)),
                  Divider(height: 1, indent: 16, endIndent: 16, color: Colors.grey.shade100),
                  _buildStatRow('Sudah Dijawab', answered.toString(), const Color(0xFF22C55E)),
                  Divider(height: 1, indent: 16, endIndent: 16, color: Colors.grey.shade100),
                  _buildStatRow(
                    'Belum Dijawab',
                    unanswered.toString(),
                    unanswered > 0 ? const Color(0xFFEF4444) : const Color(0xFF64748B),
                  ),
                ],
              ),
            ),
            const Spacer(),
            if (unanswered > 0)
              Padding(
                padding: const EdgeInsets.only(bottom: 20.0),
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: const Color(0xFFFCA5A5)),
                  ),
                  child: Row(
                    children: [
                      const Icon(Icons.error_outline, color: Color(0xFFDC2626), size: 20),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Text(
                          'Harap jawab semua soal sebelum mengumpulkan jawaban!',
                          style: TextStyle(
                            color: const Color(0xFFDC2626).withOpacity(0.9),
                            fontWeight: FontWeight.bold,
                            fontSize: 12,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            GestureDetector(
              onTap: (_isSubmitting || unanswered > 0) ? null : _submitExam,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                height: 52,
                width: double.infinity,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12),
                  color: unanswered > 0
                      ? const Color(0xFFCBD5E1)
                      : const Color(0xFF22C55E),
                  boxShadow: unanswered > 0
                      ? null
                      : [
                          BoxShadow(
                            color: const Color(0xFF22C55E).withOpacity(0.2),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          )
                        ],
                ),
                child: Center(
                  child: _isSubmitting
                      ? const SizedBox(
                          width: 24,
                          height: 24,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : const Text(
                          'KUMPULKAN JAWABAN',
                          style: TextStyle(
                            fontSize: 15,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                ),
              ),
            ),
            const SizedBox(height: 12),
            GestureDetector(
              onTap: _isSubmitting ? null : () => context.pop(),
              child: Container(
                height: 52,
                width: double.infinity,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: const Color(0xFFE2E8F0)),
                  color: Colors.white,
                ),
                child: const Center(
                  child: Text(
                    'KEMBALI KE UJIAN',
                    style: TextStyle(
                      fontSize: 15,
                      fontWeight: FontWeight.bold,
                      color: Color(0xFF475569),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 10),
          ],
        ),
      ),
    );
  }

  Widget _buildStatRow(String label, String value, Color color) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            label,
            style: const TextStyle(
              fontSize: 14,
              fontWeight: FontWeight.w500,
              color: Color(0xFF475569),
            ),
          ),
          Text(
            value,
            style: TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.bold,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}
