import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';
import 'package:feb_unsap_exam/core/widgets/diagonal_pill.dart';

class HistoryScreen extends ConsumerStatefulWidget {
  const HistoryScreen({super.key});

  @override
  ConsumerState<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends ConsumerState<HistoryScreen> {
  Stream<QuerySnapshot>? _sessionsStream;
  Stream<QuerySnapshot>? _fallbackStream;
  String? _cachedNim;

  String _toGradeLetter(dynamic nilai) {
    final n = (nilai is num) ? nilai.toDouble() : double.tryParse(nilai?.toString() ?? '') ?? -1;
    if (n < 0) return '-';
    if (n >= 80) return 'A';
    if (n >= 70) return 'B';
    if (n >= 60) return 'C';
    if (n >= 50) return 'D';
    return 'E';
  }

  Color _gradeColor(String huruf) {
    switch (huruf) {
      case 'A': return Colors.green.shade700;
      case 'B': return Colors.blue.shade700;
      case 'C': return Colors.amber.shade700;
      case 'D': return Colors.orange.shade700;
      case 'E': return Colors.red.shade700;
      default: return Colors.grey;
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = ref.watch(authProvider);
    final nim = auth.nim ?? auth.userId ?? '';
    final studentName = auth.displayName ?? '-';

    // Cache streams to prevent flickering when parent re-builds
    if (_sessionsStream == null || _cachedNim != nim) {
      _cachedNim = nim;
      _sessionsStream = FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('userId', isEqualTo: nim)
          .orderBy('submittedAt', descending: true)
          .snapshots();
      _fallbackStream = FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('nim', isEqualTo: nim)
          .snapshots();
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F9),
      body: StreamBuilder<QuerySnapshot>(
        stream: _sessionsStream!,
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            return _buildFallbackQuery(nim, studentName);
          }

          if (snapshot.connectionState == ConnectionState.waiting && !snapshot.hasData) {
            return const Center(child: CircularProgressIndicator());
          }

          final docs = snapshot.data?.docs ?? [];
          return _buildHistoryContent(context, docs, studentName, nim);
        },
      ),
    );
  }

  Widget _buildFallbackQuery(String nim, String studentName) {
    return StreamBuilder<QuerySnapshot>(
      stream: _fallbackStream!,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting && !snapshot.hasData) {
          return const Center(child: CircularProgressIndicator());
        }
        final docs = snapshot.data?.docs ?? [];
        return _buildHistoryContent(context, docs, studentName, nim);
      },
    );
  }

  Widget _buildHistoryContent(BuildContext context, List<QueryDocumentSnapshot> docs, String studentName, String studentNim) {
    // Calculate stats in memory
    double totalScore = 0;
    int gradedCount = 0;
    int cleanCount = 0;
    int totalExams = docs.length;

    for (var doc in docs) {
      final data = doc.data() as Map<String, dynamic>;
      final scoreRaw = data['nilai_akhir'] ?? data['total_score'];
      final violations = data['violationCount'] ?? data['total_violations'] ?? 0;

      if (scoreRaw != null) {
        final double? val = (scoreRaw is num) ? scoreRaw.toDouble() : double.tryParse(scoreRaw.toString());
        if (val != null && val >= 0) {
          totalScore += val;
          gradedCount++;
        }
      }
      if (violations == 0) {
        cleanCount++;
      }
    }

    final avgScore = gradedCount > 0 ? (totalScore / gradedCount).round() : 0;

    return Stack(
      children: [
        // Background Header
        Container(
          height: 240,
          width: double.infinity,
          padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
          decoration: const BoxDecoration(
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(30)),
            gradient: LinearGradient(
              colors: [Color(0xFF090722), Color(0xFFEE9108)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: Stack(
            children: [
              const DiagonalPill(width: 150, height: 30, top: -10, left: -20),
              const DiagonalPill(width: 250, height: 50, top: 80, left: 200),
              SafeArea(
                bottom: false,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const SizedBox(height: 10),
                    Text(
                      '$studentName · NIM: $studentNim',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.55),
                        fontSize: 11,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 2),
                    const Text(
                      'Riwayat Ujian',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),

        // Main Content
        SafeArea(
          child: Column(
            children: [
              const SizedBox(height: 90),

              // Summary stats floating card
              Container(
                margin: const EdgeInsets.symmetric(horizontal: 20),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withOpacity(0.05),
                      blurRadius: 10,
                      offset: const Offset(0, 5),
                    ),
                  ],
                ),
                child: Row(
                  children: [
                    _buildSummaryStat('Rata-rata', gradedCount > 0 ? '$avgScore' : '-', 'nilai', const Color(0xFF16A34A)),
                    const SizedBox(width: 8),
                    _buildSummaryStat('Terkumpul', '$totalExams', 'ujian', const Color(0xFFEE9108)),
                    const SizedBox(width: 8),
                    _buildSummaryStat('Bersih', '$cleanCount', 'tanpa pelanggaran', const Color(0xFF3B82F6)),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // List of exams
              Expanded(
                child: docs.isEmpty
                    ? const Center(
                        child: Text(
                          'Belum ada riwayat ujian.',
                          style: TextStyle(color: Colors.grey),
                        ),
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
                        itemCount: docs.length,
                        itemBuilder: (context, index) {
                          final data = docs[index].data() as Map<String, dynamic>;
                          final examTitle = data['examTitle'] ?? data['courseName'] ?? 'Ujian';
                          final courseCode = data['courseCode'] ?? '-';
                          final lecturerName = data['lecturerName'] ?? '-';
                          final status = data['status'] ?? '-';
                          final gradingStatus = data['grading_status'] ?? 'belum_dinilai';
                          final nilaiPublished = data['nilai_published'] == true;
                          final nilaiAkhir = data['nilai_akhir'] ?? data['total_score'];
                          final violations = data['violationCount'] ?? data['total_violations'] ?? 0;

                          DateTime? submittedAt;
                          try {
                            submittedAt = (data['submittedAt'] as Timestamp?)?.toDate() ??
                                (data['endTime'] as Timestamp?)?.toDate();
                          } catch (_) {}

                          final displayDate = submittedAt != null
                              ? DateFormat('dd MMM yyyy, HH:mm').format(submittedAt)
                              : '-';

                          final huruf = _toGradeLetter(nilaiAkhir);
                          final scoreText = (nilaiPublished && nilaiAkhir != null) ? '$nilaiAkhir' : '-';
                          final displayHuruf = (nilaiPublished && nilaiAkhir != null) ? huruf : '-';

                          // Status badge
                          String statusText = 'Terkumpul';
                          if (status == 'submitted' || status == 'completed') {
                            statusText = 'Terkumpul';
                          } else {
                            statusText = status;
                          }

                          return Container(
                            margin: const EdgeInsets.only(bottom: 12),
                            decoration: BoxDecoration(
                              color: Colors.white,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(color: const Color(0xFFF1F5F9)),
                              boxShadow: const [
                                BoxShadow(color: Colors.black12, blurRadius: 4, offset: Offset(0, 1)),
                              ],
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Container(
                                  height: 3,
                                  decoration: BoxDecoration(
                                    gradient: LinearGradient(
                                      colors: [
                                        violations > 0 ? Colors.orange : const Color(0xFF22C55E),
                                        violations > 0 ? Colors.orange.shade300 : const Color(0xFF4ADE80),
                                      ],
                                    ),
                                    borderRadius: const BorderRadius.vertical(top: Radius.circular(16)),
                                  ),
                                ),
                                Padding(
                                  padding: const EdgeInsets.all(16.0),
                                  child: Row(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: [
                                      // Score circle badge
                                      Container(
                                        width: 52,
                                        height: 52,
                                        decoration: BoxDecoration(
                                          color: (nilaiPublished && nilaiAkhir != null)
                                              ? _gradeColor(huruf).withOpacity(0.1)
                                              : Colors.grey.withOpacity(0.1),
                                          shape: BoxShape.circle,
                                          border: Border.all(
                                            color: (nilaiPublished && nilaiAkhir != null)
                                                ? _gradeColor(huruf)
                                                : Colors.grey,
                                          ),
                                        ),
                                        child: Center(
                                          child: Text(
                                            displayHuruf,
                                            style: TextStyle(
                                              color: (nilaiPublished && nilaiAkhir != null)
                                                  ? _gradeColor(huruf)
                                                  : Colors.grey,
                                              fontSize: 18,
                                              fontWeight: FontWeight.bold,
                                            ),
                                          ),
                                        ),
                                      ),
                                      const SizedBox(width: 12),
                                      Expanded(
                                        child: Column(
                                          crossAxisAlignment: CrossAxisAlignment.start,
                                          children: [
                                            Row(
                                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Expanded(
                                                  child: Text(
                                                    examTitle,
                                                    style: const TextStyle(
                                                      fontWeight: FontWeight.bold,
                                                      fontSize: 14,
                                                    ),
                                                  ),
                                                ),
                                                Container(
                                                  padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                                  decoration: BoxDecoration(
                                                    color: const Color(0xFF22C55E).withOpacity(0.1),
                                                    borderRadius: BorderRadius.circular(8),
                                                  ),
                                                  child: Text(
                                                    statusText,
                                                    style: const TextStyle(
                                                      color: Color(0xFF16A34A),
                                                      fontSize: 9,
                                                      fontWeight: FontWeight.bold,
                                                    ),
                                                  ),
                                                ),
                                              ],
                                            ),
                                            const SizedBox(height: 2),
                                            Text(
                                              '$courseCode · Dosen: $lecturerName',
                                              style: const TextStyle(
                                                color: Color(0xFF94A3B8),
                                                fontSize: 10,
                                              ),
                                            ),
                                            const SizedBox(height: 8),
                                            Row(
                                              children: [
                                                const Icon(Icons.calendar_today, size: 10, color: Color(0xFF94A3B8)),
                                                const SizedBox(width: 4),
                                                Text(
                                                  displayDate,
                                                  style: const TextStyle(fontSize: 10, color: Color(0xFF475569)),
                                                ),
                                                const SizedBox(width: 12),
                                                Icon(
                                                  Icons.warning_amber_rounded,
                                                  size: 10,
                                                  color: violations > 0 ? Colors.orange : const Color(0xFF94A3B8),
                                                ),
                                                const SizedBox(width: 4),
                                                Text(
                                                  '$violations Pelanggaran',
                                                  style: TextStyle(
                                                    fontSize: 10,
                                                    color: violations > 0 ? Colors.orange : const Color(0xFF475569),
                                                    fontWeight: violations > 0 ? FontWeight.bold : FontWeight.normal,
                                                  ),
                                                ),
                                              ],
                                            ),
                                            if (nilaiPublished) ...[
                                              const SizedBox(height: 8),
                                              Text(
                                                'Nilai Angka: $scoreText  •  Status Koreksi: ${gradingStatus == 'finalized' ? 'Final' : 'Draft'}',
                                                style: const TextStyle(fontSize: 10, color: Color(0xFF16A34A), fontWeight: FontWeight.bold),
                                              ),
                                            ],
                                          ],
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                          );
                        },
                      ),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildSummaryStat(String label, String val, String sub, Color color) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 12),
        decoration: BoxDecoration(
          color: const Color(0xFFF8FAFC),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: const Color(0xFFF1F5F9)),
        ),
        child: Column(
          children: [
            Text(
              val,
              style: TextStyle(
                color: color,
                fontSize: 20,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              label,
              style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 9),
            ),
            Text(
              sub,
              style: const TextStyle(color: Color(0xFF94A3B8), fontSize: 9),
            ),
          ],
        ),
      ),
    );
  }
}
