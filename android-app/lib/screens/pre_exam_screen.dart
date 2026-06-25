import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../services/kiosk_service.dart';
import '../providers/heartbeat_provider.dart';
import '../providers/violation_provider.dart';
import '../providers/exam_provider.dart';
import '../providers/auth_provider.dart';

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

      // ─── CEK 0: Apakah mahasiswa sudah menyelesaikan ujian ini? ───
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

      // ─── CEK 1: Apakah ada sesi 'kicked' untuk ujian + mahasiswa ini? ───
      // Jika ada, mahasiswa TIDAK boleh masuk sampai admin aktifkan kembali.
      final kickedQuery = await FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('examId', isEqualTo: examId)
          .where('userId', isEqualTo: userId)
          .where('status', isEqualTo: 'kicked')
          .limit(1)
          .get();

      if (kickedQuery.docs.isNotEmpty) {
        // Mahasiswa masih dalam status dikeluarkan — tampilkan dialog blokir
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

      // ─── Sesi 'kicked' tidak ada — lanjutkan masuk ujian ───

      // 1. Aktivasi FLAG_SECURE & Kiosk Mode
      await KioskService.enableSecureFlag();
      await KioskService.startKioskMode();

      // ─── CEK 2: Apakah ada sesi 'active' yang bisa di-resume? ───
      // Kasus ini terjadi saat admin mereaktivasi sesi (kicked → active).
      String sessionId;
      bool isResuming = false;

      final existingSessionQuery = await FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('examId', isEqualTo: examId)
          .where('userId', isEqualTo: userId)
          .where('status', isEqualTo: 'active')
          .orderBy('startTime', descending: true)
          .limit(1)
          .get();

      if (existingSessionQuery.docs.isNotEmpty) {
        // Sesi aktif ditemukan → lanjutkan, JANGAN buat sesi baru
        sessionId = existingSessionQuery.docs.first.id;
        isResuming = true;
        print('♻️ [PreExamScreen] Melanjutkan sesi existing: $sessionId');

        await FirebaseFirestore.instance
            .collection('exam_sessions')
            .doc(sessionId)
            .update({'resumed_at': FieldValue.serverTimestamp()});
      } else {
        // Tidak ada sesi → buat baru
        final authState = ref.read(authProvider);
        final studentName = authState.displayName ?? '';
        final studentNim = authState.nim ?? userId;
        final studentClass = authState.className ?? '';
        final studentJurusan = authState.jurusan ?? '';
        final studentSemester = authState.semester ?? '';
        
        final sessionRef = await FirebaseFirestore.instance.collection('exam_sessions').add({
          'examId': examId,
          'userId': userId,          // NIM — dipakai sebagai identifier unik
          'nim': studentNim,         // NIM eksplisit
          'studentName': studentName, // Nama lengkap mahasiswa
          'name': studentName.isNotEmpty ? studentName : studentNim, // fallback ke NIM
          'className': studentClass,  // Kelas mahasiswa (misal: AKB-6A)
          'jurusan': studentJurusan,  // Program studi mahasiswa
          'semester': studentSemester,// Semester mahasiswa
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
        print('🆕 [PreExamScreen] Sesi baru dibuat: $sessionId (${studentName.isNotEmpty ? studentName : studentNim})');
      }

      // 3. Mulai heartbeat & violation listener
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

      print('🎯 [PreExamScreen] Initializing violation listener - sessionId: $sessionId, isResuming: $isResuming');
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

  // ── Helper: baris info di kartu ──
  Widget _infoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 150,
            child: Text(
              label,
              style: const TextStyle(fontSize: 13, color: Colors.black54, fontWeight: FontWeight.w500),
            ),
          ),
          const Text(': ', style: TextStyle(color: Colors.black54)),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Colors.black87),
            ),
          ),
        ],
      ),
    );
  }

  Widget _divider() => Divider(height: 1, indent: 16, endIndent: 16, color: Colors.grey.shade200);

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
      appBar: AppBar(
        title: const Text('Konfirmasi Ujian'),
        automaticallyImplyLeading: false, // User tidak boleh gampang kembali
        leading: IconButton(
          icon: const Icon(Icons.close),
          onPressed: () => context.pop(),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20.0),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // ── Header judul ujian ──
            Text(
              widget.examData['name'] ?? '-',
              style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
            ),
            const SizedBox(height: 16),

            // ── Kartu Informasi Ujian ──
            Container(
              width: double.infinity,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.grey.shade300),
                boxShadow: [
                  BoxShadow(
                    color: Colors.black.withOpacity(0.05),
                    blurRadius: 8,
                    offset: const Offset(0, 2),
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

            // ── Peraturan ──
            Container(
              width: double.infinity,
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: Colors.red.shade50,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.red.shade200),
              ),
              child: const Text(
                'PERHATIAN:\n\n'
                '1. Saat Anda menekan "Masuk Ujian", layar akan dikunci (Kiosk Mode).\n'
                '2. Anda tidak dapat membuka aplikasi lain, membagi layar, atau melakukan screenshot.\n'
                '3. Pelanggaran terhadap aturan ini akan dicatat dan dapat mengakibatkan ujian dihentikan secara sepihak oleh pengawas.',
                style: TextStyle(fontSize: 14, height: 1.6, color: Colors.redAccent),
              ),
            ),

            const SizedBox(height: 20),

            // ── Checkbox persetujuan ──
            Row(
              children: [
                Checkbox(
                  value: _agreed,
                  onChanged: (val) => setState(() => _agreed = val ?? false),
                ),
                const Expanded(
                  child: Text('Saya mengerti dan menyetujui semua aturan di atas.'),
                ),
              ],
            ),

            const SizedBox(height: 16),

            // ── Tombol Masuk ──
            SizedBox(
              width: double.infinity,
              height: 50,
              child: ElevatedButton(
                onPressed: _agreed && !_isLoading ? _enterExam : null,
                style: ElevatedButton.styleFrom(
                  backgroundColor: Colors.blue.shade800,
                  foregroundColor: Colors.white,
                ),
                child: _isLoading
                    ? const CircularProgressIndicator(color: Colors.white)
                    : const Text('Masuk Ujian', style: TextStyle(fontSize: 18)),
              ),
            ),

            const SizedBox(height: 16),
          ],
        ),
      ),
    );
  }
}