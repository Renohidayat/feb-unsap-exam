import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:intl/intl.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../providers/auth_provider.dart';

class HistoryScreen extends ConsumerWidget {
  const HistoryScreen({super.key});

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
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authProvider);
    final nim = auth.nim ?? auth.userId ?? '';

    return Scaffold(
      appBar: AppBar(
        title: const Text('Riwayat Ujian'),
        automaticallyImplyLeading: false,
      ),
      body: StreamBuilder<QuerySnapshot>(
        stream: FirebaseFirestore.instance
            .collection('exam_sessions')
            .where('userId', isEqualTo: nim)
            .orderBy('submittedAt', descending: true)
            .snapshots(),
        builder: (context, snapshot) {
          if (snapshot.hasError) {
            // Fallback: coba query dengan field berbeda
            return _buildFallbackQuery(nim);
          }

          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          if (!snapshot.hasData || snapshot.data!.docs.isEmpty) {
            return Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(Icons.history, size: 64, color: Colors.grey.shade300),
                  const SizedBox(height: 16),
                  const Text('Belum ada riwayat ujian.',
                      style: TextStyle(color: Colors.black54)),
                ],
              ),
            );
          }

          return _buildList(snapshot.data!.docs);
        },
      ),
    );
  }

  Widget _buildFallbackQuery(String nim) {
    return StreamBuilder<QuerySnapshot>(
      stream: FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('nim', isEqualTo: nim)
          .snapshots(),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(child: CircularProgressIndicator());
        }
        if (!snapshot.hasData || snapshot.data!.docs.isEmpty) {
          return Center(
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.history, size: 64, color: Colors.grey.shade300),
                const SizedBox(height: 16),
                const Text('Belum ada riwayat ujian.',
                    style: TextStyle(color: Colors.black54)),
              ],
            ),
          );
        }
        return _buildList(snapshot.data!.docs);
      },
    );
  }

  Widget _buildList(List<QueryDocumentSnapshot> docs) {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: docs.length,
      itemBuilder: (context, index) {
        final data = docs[index].data() as Map<String, dynamic>;
        final examTitle = data['examTitle'] ?? data['courseName'] ?? 'Ujian';
        final courseCode = data['courseCode'] ?? '';
        final lecturerName = data['lecturerName'] ?? '';
        final status = data['status'] ?? '-';
        final gradingStatus = data['grading_status'] ?? 'belum_dinilai';
        final nilaiPublished = data['nilai_published'] == true;
        final nilaiAkhir = data['nilai_akhir'] ?? data['total_score'];
        final violations = data['violationCount'] ?? data['total_violations'] ?? 0;
        final platform = data['platform'] ?? '';

        // Tanggal submit
        DateTime? submittedAt;
        try {
          submittedAt = (data['submittedAt'] as Timestamp?)?.toDate() ??
              (data['endTime'] as Timestamp?)?.toDate();
        } catch (_) {}

        final huruf = _toGradeLetter(nilaiAkhir);
        final hurufColor = _gradeColor(huruf);

        // Status badge
        String statusText = 'Terkumpul';
        Color statusColor = Colors.green.shade700;
        Color statusBg = Colors.green.shade50;
        if (status == 'submitted' || status == 'completed') {
          statusText = 'Terkumpul';
        } else {
          statusText = status;
        }

        return Card(
          elevation: 0,
          margin: const EdgeInsets.only(bottom: 12),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(12),
            side: BorderSide(color: Colors.grey.shade200),
          ),
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header
                Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(examTitle,
                              style: const TextStyle(
                                  fontWeight: FontWeight.bold, fontSize: 15)),
                          if (courseCode.isNotEmpty || lecturerName.isNotEmpty)
                            Text(
                              [if (courseCode.isNotEmpty) courseCode,
                               if (lecturerName.isNotEmpty) lecturerName].join(' \u2022 '),
                              style: const TextStyle(fontSize: 12, color: Colors.black54),
                            ),
                        ],
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: statusBg,
                        borderRadius: BorderRadius.circular(20),
                      ),
                      child: Text(statusText,
                          style: TextStyle(
                              color: statusColor,
                              fontSize: 11,
                              fontWeight: FontWeight.bold)),
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                // Info baris
                Row(
                  children: [
                    Expanded(
                      child: _infoChip(
                        Icons.calendar_today_outlined,
                        submittedAt != null
                            ? DateFormat('dd MMM yyyy, HH:mm').format(submittedAt)
                            : '-',
                      ),
                    ),
                    _infoChip(
                      Icons.warning_amber_outlined,
                      '$violations Pelanggaran',
                      color: violations > 0 ? Colors.orange.shade700 : Colors.black54,
                    ),
                  ],
                ),
                const SizedBox(height: 12),

                // Nilai box
                Container(
                  width: double.infinity,
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: nilaiPublished ? Colors.indigo.shade50 : Colors.grey.shade50,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                      color: nilaiPublished ? Colors.indigo.shade200 : Colors.grey.shade200,
                    ),
                  ),
                  child: nilaiPublished && nilaiAkhir != null
                      ? Row(
                          mainAxisAlignment: MainAxisAlignment.spaceAround,
                          children: [
                            Column(
                              children: [
                                const Text('Nilai Akhir',
                                    style: TextStyle(fontSize: 11, color: Colors.black54)),
                                Text('$nilaiAkhir',
                                    style: const TextStyle(
                                        fontSize: 28,
                                        fontWeight: FontWeight.bold,
                                        color: Color(0xFF1A237E))),
                              ],
                            ),
                            Container(height: 40, width: 1, color: Colors.indigo.shade100),
                            Column(
                              children: [
                                const Text('Huruf',
                                    style: TextStyle(fontSize: 11, color: Colors.black54)),
                                Text(huruf,
                                    style: TextStyle(
                                        fontSize: 28,
                                        fontWeight: FontWeight.bold,
                                        color: hurufColor)),
                              ],
                            ),
                            Container(height: 40, width: 1, color: Colors.indigo.shade100),
                            Column(
                              children: [
                                const Text('Status',
                                    style: TextStyle(fontSize: 11, color: Colors.black54)),
                                Text(
                                  gradingStatus == 'finalized' ? 'Final' :
                                  gradingStatus == 'graded' ? 'Draft' : 'Belum',
                                  style: TextStyle(
                                      fontSize: 14,
                                      fontWeight: FontWeight.bold,
                                      color: gradingStatus == 'finalized'
                                          ? Colors.green.shade700
                                          : Colors.orange.shade700),
                                ),
                              ],
                            ),
                          ],
                        )
                      : Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Icon(Icons.hourglass_empty,
                                size: 16, color: Colors.grey.shade400),
                            const SizedBox(width: 6),
                            Text(
                              gradingStatus == 'finalized'
                                  ? 'Nilai belum dipublikasi'
                                  : gradingStatus == 'graded'
                                      ? 'Sedang dikoreksi'
                                      : 'Menunggu koreksi dosen',
                              style: TextStyle(
                                  fontSize: 12, color: Colors.grey.shade500),
                            ),
                          ],
                        ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _infoChip(IconData icon, String text, {Color color = Colors.black54}) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(icon, size: 13, color: color),
        const SizedBox(width: 4),
        Text(text, style: TextStyle(fontSize: 12, color: color)),
      ],
    );
  }
}
