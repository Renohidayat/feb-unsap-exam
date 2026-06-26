import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:feb_unsap_exam/core/services/kiosk_service.dart';
import 'package:feb_unsap_exam/features/exam/providers/heartbeat_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/violation_provider.dart';
import 'package:feb_unsap_exam/features/exam/providers/exam_provider.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';

class PreExamScreen extends ConsumerStatefulWidget {
  final Map<String, dynamic> examData;

  const PreExamScreen({super.key, required this.examData});

  @override
  ConsumerState<PreExamScreen> createState() => _PreExamScreenState();
}

class _PreExamScreenState extends ConsumerState<PreExamScreen> {
  bool _agreed = false;
  bool _isLoading = false;

  Future<void> _enterExam() async {
    if (!_agreed) return;

    setState(() => _isLoading = true);

    try {
      final userId = ref.read(authProvider).userId ?? '';
      final examId = widget.examData['examId'];

      // Check if already completed
      final completedQuery = await FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('examId', isEqualTo: examId)
          .where('userId', isEqualTo: userId)
          .get();

      bool isCompleted = false;
      for (var doc in completedQuery.docs) {
        final status = doc.data()['status'];
        if (status == 'completed' || status == 'submitted') {
          isCompleted = true;
          break;
        }
      }

      if (isCompleted) {
        if (!mounted) return;
        setState(() => _isLoading = false);
        await showDialog(
          context: context,
          barrierDismissible: false,
          builder: (_) => AlertDialog(
            icon: const Icon(Icons.check_circle_outline, color: Colors.green, size: 56),
            title: const Text(
              'Ujian Sudah Selesai',
              textAlign: TextAlign.center,
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
            content: const Text(
              'Anda telah mengirimkan jawaban untuk ujian ini.\n\n'
              'Ujian ini sudah terkunci dan tidak dapat diakses kembali.',
              textAlign: TextAlign.center,
            ),
            actions: [
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  onPressed: () {
                    Navigator.pop(context);
                    context.go('/exam-dashboard');
                  },
                  child: const Text('Kembali ke Dashboard'),
                ),
              ),
            ],
          ),
        );
        return;
      }

      // Check if kicked
      final kickedQuery = await FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('examId', isEqualTo: examId)
          .where('userId', isEqualTo: userId)
          .where('status', isEqualTo: 'kicked')
          .limit(1)
          .get();

      if (kickedQuery.docs.isNotEmpty) {
        if (!mounted) return;
        setState(() => _isLoading = false);
        await showDialog(
          context: context,
          barrierDismissible: false,
          builder: (_) => AlertDialog(
            icon: const Icon(Icons.block, color: Colors.red, size: 56),
            title: const Text(
              'Akses Ditolak',
              textAlign: TextAlign.center,
              style: TextStyle(fontWeight: FontWeight.bold),
            ),
            content: const Text(
              'Anda telah dikeluarkan dari sesi ujian oleh pengawas.\n\n'
              'Hubungi pengawas untuk meminta izin masuk kembali.',
              textAlign: TextAlign.center,
            ),
            actions: [
              SizedBox(
                width: double.infinity,
                child: ElevatedButton(
                  style: ElevatedButton.styleFrom(
                    backgroundColor: Colors.red.shade700,
                    foregroundColor: Colors.white,
                  ),
                  onPressed: () => Navigator.pop(context),
                  child: const Text('Mengerti'),
                ),
              ),
            ],
          ),
        );
        return;
      }

      // Enable kiosk mode
      await KioskService.enableSecureFlag();
      await KioskService.startKioskMode();

      String sessionId;

      final existingSessionQuery = await FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('examId', isEqualTo: examId)
          .where('userId', isEqualTo: userId)
          .where('status', isEqualTo: 'active')
          .orderBy('startTime', descending: true)
          .limit(1)
          .get();

      if (existingSessionQuery.docs.isNotEmpty) {
        sessionId = existingSessionQuery.docs.first.id;
        await FirebaseFirestore.instance
            .collection('exam_sessions')
            .doc(sessionId)
            .update({'resumed_at': FieldValue.serverTimestamp()});
      } else {
        final authState = ref.read(authProvider);
        final studentName = authState.displayName ?? '';
        final studentNim = authState.nim ?? userId;
        final studentClass = authState.className ?? '';
        final studentJurusan = authState.jurusan ?? '';
        final studentSemester = authState.semester ?? '';
        
        final sessionRef = await FirebaseFirestore.instance.collection('exam_sessions').add({
          'examId': examId,
          'userId': userId,
          'nim': studentNim,
          'studentName': studentName,
          'name': studentName.isNotEmpty ? studentName : studentNim,
          'className': studentClass,
          'jurusan': studentJurusan,
          'semester': studentSemester,
          'examTitle': widget.examData['courseName'] ?? widget.examData['name'] ?? '',
          'courseName': widget.examData['courseName'] ?? widget.examData['name'] ?? '',
          'courseCode': widget.examData['courseCode'] ?? '',
          'lecturerName': widget.examData['dosenName'] ?? '',
          'platform': 'android_apk',
          'totalQuestions': widget.examData['totalQuestions'] ?? 0,
          'progress': 0,
          'startTime': FieldValue.serverTimestamp(),
          'status': 'active',
        });
        sessionId = sessionRef.id;
      }

      final totalQ = widget.examData['totalQuestions'] as int? ?? 0;
      ref.read(heartbeatNotifierProvider.notifier).startHeartbeat(
        sessionId,
        userId,
        examId: widget.examData['examId'] as String? ?? '',
        courseName: widget.examData['courseName'] as String? ??
            widget.examData['name'] as String? ?? '',
        totalQuestions: totalQ,
        getProgress: () {
          try {
            return ref.read(examNotifierProvider).answers.length;
          } catch (_) {
            return 0;
          }
        },
      );

      ref.read(violationNotifierProvider.notifier).initialize(sessionId, userId);

      if (!mounted) return;
      context.go('/exam', extra: {
        'sessionId': sessionId,
        'examData': widget.examData,
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Gagal memulai ujian: $e')),
        );
      }
      await KioskService.disableSecureFlag();
      await KioskService.stopKioskMode();
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Widget _infoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 140,
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 13,
                color: Color(0xFF64748B),
                fontWeight: FontWeight.w500,
              ),
            ),
          ),
          const Text(': ', style: TextStyle(color: Color(0xFF64748B))),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.bold,
                color: Color(0xFF0F172A),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _divider() => Divider(height: 1, indent: 16, endIndent: 16, color: Colors.grey.shade100);

  String _buildTingkat(dynamic semester) {
    final s = int.tryParse(semester?.toString() ?? '') ?? 0;
    if (s <= 0) return '-';
    String roman;
    if (s <= 2) roman = 'I';
    else if (s <= 4) roman = 'II';
    else if (s <= 6) roman = 'III';
    else roman = 'IV';
    return '$roman / $s';
  }

  String _formatTanggal(dynamic iso) {
    if (iso == null) return '-';
    try {
      final dt = DateTime.parse(iso.toString());
      const hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
      const bulan = ['', 'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
          'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
      return '${hari[dt.weekday - 1]}, ${dt.day} ${bulan[dt.month]} ${dt.year}';
    } catch (_) {
      return '-';
    }
  }

  String _formatWaktu(dynamic iso) {
    if (iso == null) return '-';
    try {
      final dt = DateTime.parse(iso.toString());
      return '${dt.hour.toString().padLeft(2, '0')}.${dt.minute.toString().padLeft(2, '0')} WIB';
    } catch (_) {
      return '-';
    }
  }

  String _formatWaktuSelesai(dynamic iso, dynamic durationMinutes) {
    if (iso == null) return '-';
    try {
      final dt = DateTime.parse(iso.toString());
      final duration = (durationMinutes as num?)?.toInt() ?? 0;
      final end = dt.add(Duration(minutes: duration));
      return '${end.hour.toString().padLeft(2, '0')}.${end.minute.toString().padLeft(2, '0')} WIB';
    } catch (_) {
      return '-';
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF8FAFC),
      appBar: AppBar(
        title: const Text(
          'Konfirmasi Ujian',
          style: TextStyle(
            color: Color(0xFF090722),
            fontWeight: FontWeight.bold,
            fontSize: 18,
          ),
        ),
        backgroundColor: Colors.white,
        elevation: 0,
        automaticallyImplyLeading: false,
        leading: IconButton(
          icon: const Icon(Icons.close, color: Color(0xFF090722)),
          onPressed: () => context.pop(),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              widget.examData['name'] ?? '-',
              style: const TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w800,
                color: Color(0xFF090722),
                letterSpacing: -0.5,
              ),
            ),
            const SizedBox(height: 16),

            // Exam Info Card
            Container(
              width: double.infinity,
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
              child: Column(
                children: [
                  _infoRow('Mata Kuliah', widget.examData['courseName'] ?? widget.examData['name'] ?? '-'),
                  _divider(),
                  _infoRow(
                    'Program Studi / Kelas',
                    '${widget.examData['prodi'] ?? '-'} / ${widget.examData['kelas'] ?? widget.examData['semester'] ?? '-'}',
                  ),
                  _divider(),
                  _infoRow(
                    'Tingkat / Semester',
                    widget.examData['tingkat']?.toString().isNotEmpty == true
                        ? widget.examData['tingkat'].toString()
                        : _buildTingkat(widget.examData['semester']),
                  ),
                  _divider(),
                  _infoRow('Hari / Tanggal', _formatTanggal(widget.examData['startTime'])),
                  _divider(),
                  _infoRow(
                    'Waktu / SKS',
                    '${_formatWaktu(widget.examData['startTime'])} — ${_formatWaktuSelesai(widget.examData['startTime'], widget.examData['duration'])} / ${widget.examData['sks'] ?? '-'} SKS',
                  ),
                  _divider(),
                  _infoRow('Sifat Ujian', widget.examData['sifatUjian'] ?? 'Tutup Buku'),
                  _divider(),
                  _infoRow('Dosen', widget.examData['dosenName'] ?? '-'),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // Warning block
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFFFEF2F2),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: const Color(0xFFFCA5A5)),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Icon(
                    Icons.warning_amber_rounded,
                    color: Color(0xFFDC2626),
                    size: 24,
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'PERHATIAN:',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.bold,
                            color: Color(0xFFDC2626),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          '1. Saat Anda menekan "Masuk Ujian", layar akan dikunci (Kiosk Mode).\n'
                          '2. Anda tidak dapat membuka aplikasi lain, membagi layar, atau melakukan screenshot.\n'
                          '3. Pelanggaran terhadap aturan ini akan dicatat dan dapat mengakibatkan ujian dihentikan secara sepihak oleh pengawas.',
                          style: TextStyle(
                            fontSize: 12,
                            height: 1.6,
                            color: const Color(0xFFDC2626).withOpacity(0.9),
                            fontWeight: FontWeight.w500,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // Agreement checkbox
            Row(
              children: [
                Checkbox(
                  value: _agreed,
                  activeColor: const Color(0xFF090722),
                  shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(4)),
                  onChanged: (val) => setState(() => _agreed = val ?? false),
                ),
                const Expanded(
                  child: Text(
                    'Saya mengerti dan menyetujui semua aturan di atas.',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w500,
                      color: Color(0xFF334155),
                    ),
                  ),
                ),
              ],
            ),

            const SizedBox(height: 20),

            // Submit Button
            GestureDetector(
              onTap: _agreed && !_isLoading ? _enterExam : null,
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 150),
                height: 52,
                width: double.infinity,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(12),
                  color: !_agreed
                      ? const Color(0xFFCBD5E1)
                      : const Color(0xFF090722),
                  boxShadow: _agreed && !_isLoading
                      ? [
                          BoxShadow(
                            color: const Color(0xFF090722).withOpacity(0.2),
                            blurRadius: 10,
                            offset: const Offset(0, 4),
                          )
                        ]
                      : null,
                ),
                child: Center(
                  child: _isLoading
                      ? const SizedBox(
                          width: 24,
                          height: 24,
                          child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2),
                        )
                      : const Text(
                          'Masuk Ujian',
                          style: TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.bold,
                            color: Colors.white,
                          ),
                        ),
                ),
              ),
            ),

            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}