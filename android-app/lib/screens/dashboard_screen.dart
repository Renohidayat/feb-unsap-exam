import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../services/notification_service.dart';

/// Toleransi waktu masuk ujian dalam menit.
/// - Mahasiswa boleh masuk mulai [_kToleransiMenitMasuk] menit sebelum waktu ujian.
/// - Setelah [_kToleransiMenitMasuk] menit dari waktu mulai, mahasiswa dianggap terlambat.
const int _kToleransiMenitMasuk = 10;

/// Konversi semester ke tingkat (angka Romawi).
/// Contoh: semester 4 → 'II / 4'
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

/// Tampilkan dialog input kode terlambat.
/// Validasi dilakukan langsung dengan membandingkan kode dari Firestore.
/// Return true jika kode valid, false jika dibatalkan/salah.
Future<bool> _showLateCodeDialog(BuildContext context, String examId, String nim) async {
  final controller = TextEditingController();
  String? errorMsg;
  bool loading = false;

  final result = await showDialog<bool>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setState) => AlertDialog(
        icon: const Icon(Icons.lock_clock, color: Colors.orange, size: 48),
        title: const Text(
          'Akses Terlambat',
          textAlign: TextAlign.center,
          style: TextStyle(fontWeight: FontWeight.bold),
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Text(
              'Waktu toleransi masuk sudah habis.\nMinta kode akses 6 digit dari pengawas atau dosen untuk melanjutkan.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: Colors.black54),
            ),
            const SizedBox(height: 16),
            TextField(
              controller: controller,
              keyboardType: TextInputType.number,
              maxLength: 6,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold, letterSpacing: 10),
              decoration: InputDecoration(
                counterText: '',
                hintText: '000000',
                hintStyle: TextStyle(color: Colors.grey.shade300, letterSpacing: 10),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(8)),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                  borderSide: const BorderSide(color: Colors.orange, width: 2),
                ),
                errorText: errorMsg,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: loading ? null : () => Navigator.pop(ctx, false),
            child: const Text('Batal'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: Colors.orange.shade700,
              foregroundColor: Colors.white,
            ),
            onPressed: loading
                ? null
                : () async {
                    final inputCode = controller.text.trim();
                    if (inputCode.length != 6) {
                      setState(() => errorMsg = 'Kode harus 6 digit');
                      return;
                    }
                    setState(() {
                      loading = true;
                      errorMsg = null;
                    });
                    try {
                      // Ambil kode dari Firestore dan bandingkan langsung
                      final snap = await FirebaseFirestore.instance
                          .collection('exams')
                          .doc(examId)
                          .get();
                      final data = snap.data();
                      if (data == null) {
                        setState(() {
                          loading = false;
                          errorMsg = 'Ujian tidak ditemukan.';
                        });
                        return;
                      }
                      final examStatus = data['status']?.toString() ?? '';
                      if (examStatus != 'active') {
                        setState(() {
                          loading = false;
                          errorMsg = 'Ujian tidak sedang berlangsung.';
                        });
                        return;
                      }
                      // SECURITY TODO: Firestore rules must restrict 'late_access_code'
                      // field to admin/pengawas roles only. Students should not be able
                      // to read this field directly. Consider using a Cloud Function
                      // (validateLateCode) once deployed for true server-side validation.
                      final storedCode = data['late_access_code']?.toString().trim() ?? '';
                      if (storedCode.isEmpty) {
                        setState(() {
                          loading = false;
                          errorMsg = 'Kode belum dibuat pengawas. Hubungi pengawas.';
                        });
                        return;
                      }
                      if (storedCode == inputCode) {
                        if (ctx.mounted) Navigator.pop(ctx, true);
                      } else {
                        setState(() {
                          loading = false;
                          errorMsg = 'Kode salah. Hubungi pengawas.';
                        });
                      }
                    } catch (_) {
                      setState(() {
                        loading = false;
                        errorMsg = 'Gagal memverifikasi kode. Periksa koneksi internet.';
                      });
                    }
                  },
            child: loading
                ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                : const Text('Verifikasi'),
          ),
        ],
      ),
    ),
  );
  return result == true;
}

class DashboardScreen extends ConsumerStatefulWidget {
  const DashboardScreen({super.key});

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends ConsumerState<DashboardScreen> {
  @override
  void initState() {
    super.initState();
    // Setup FCM foreground handler — tampilkan snackbar saat ujian dimulai
    WidgetsBinding.instance.addPostFrameCallback((_) {
      NotificationService.setupForegroundHandler(
        onExamStarted: (examId) {
          if (!mounted) return;
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: const Row(
                children: [
                  Icon(Icons.notifications_active, color: Colors.white),
                  SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Sesi ujian telah dimulai! Segera masuk ke ujian Anda.',
                      style: TextStyle(fontWeight: FontWeight.bold),
                    ),
                  ),
                ],
              ),
              backgroundColor: Colors.green.shade700,
              duration: const Duration(seconds: 6),
              behavior: SnackBarBehavior.floating,
              action: SnackBarAction(
                label: 'Lihat',
                textColor: Colors.white,
                onPressed: () {},
              ),
            ),
          );
        },
      );

      // Setup handler tap notifikasi dari background
      NotificationService.setupBackgroundTapHandler(
        onNavigate: (route) {
          if (mounted) context.go(route);
        },
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    // Tanggal hari ini tanpa jam untuk filter
    final today = DateTime.now();
    final todayStart = DateTime(today.year, today.month, today.day);
    final todayEnd = DateTime(today.year, today.month, today.day, 23, 59, 59);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Dashboard Ujian'),
        automaticallyImplyLeading: false,
      ),
      body: StreamBuilder<QuerySnapshot>(
        stream: FirebaseFirestore.instance
            .collection('exams')
            .where('start_time', isGreaterThanOrEqualTo: Timestamp.fromDate(todayStart))
            .where('start_time', isLessThanOrEqualTo: Timestamp.fromDate(todayEnd))
            .snapshots(),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(child: CircularProgressIndicator());
          }

          final allExams = snapshot.data!.docs;
          
          final authState = ref.watch(authProvider);
          final studentJurusan = authState.jurusan?.toLowerCase().trim() ?? '';
          final studentSemester = int.tryParse(authState.semester?.toString().trim() ?? '');
          final studentKelas = authState.className?.trim() ?? '';
          final studentKelasUpper = studentKelas.toUpperCase();

          // Deteksi apakah mahasiswa Pasca Sarjana (tidak ada filter semester ketat)
          // Cek: 'magister', 'pasca', 's2', atau jurusan mengandung 'magister manajemen'
          final isS2 = studentJurusan.contains('magister') ||
              studentJurusan.contains('pasca') ||
              studentJurusan.contains('s2') ||
              studentJurusan == 'magister manajemen';

            // Hanya tampilkan ujian yang sedang aktif (active)
            // completed/ended bisa dilihat di Riwayat Ujian
            // scheduled/approved = belum mulai sesi, tidak tampil ke mahasiswa
            final exams = allExams.where((doc) {
              final data = doc.data() as Map<String, dynamic>;
              final status = data['status'] as String? ?? '';
              if (status != 'active') {
                return false;
              }

            // Filter Jurusan/Prodi
            final examJurusan = (data['jurusan'] as String?)?.toLowerCase().trim() ??
                (data['prodi'] as String?)?.toLowerCase().trim() ?? '';
            if (examJurusan.isNotEmpty && studentJurusan.isNotEmpty && examJurusan != studentJurusan) {
              return false;
            }

            // Filter Semester (skip untuk S2/Pasca Sarjana)
            if (!isS2) {
              final examSemester = (data['semester'] as num?)?.toInt();
              if (examSemester != null && studentSemester != null && examSemester != studentSemester) {
                return false;
              }
            }

            // Filter Kelas — case-insensitive + trim, support List atau String
            if (studentKelas.isEmpty) return true;
            final studentKelasNorm = studentKelas.trim().toUpperCase();
            final examKelasRaw = data['kelas'];
            bool kelasMatch = false;
            if (examKelasRaw is List) {
              kelasMatch = examKelasRaw
                  .map((k) => k.toString().trim().toUpperCase())
                  .contains(studentKelasNorm);
            } else if (examKelasRaw is String) {
              kelasMatch = examKelasRaw.trim().toUpperCase() == studentKelasNorm;
            }
            if (!kelasMatch) return false;

            return true;
          }).toList();

          if (exams.isEmpty) {
            return const Center(
              child: Padding(
                padding: EdgeInsets.all(24.0),
                child: Text(
                  'Tidak ada jadwal ujian untuk kelas dan semester Anda hari ini.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 16, color: Colors.black54),
                ),
              ),
            );
          }

          return ListView.builder(
            padding: const EdgeInsets.all(16),
            itemCount: exams.length,
            itemBuilder: (context, index) {
              final exam = exams[index].data() as Map<String, dynamic>;
              final examId = exams[index].id;

              // Support both field name formats (snake_case dari admin, camelCase lama)
              final name = exam['title'] ?? exam['course_name'] ?? exam['courseName'] ?? 'Mata Kuliah';

              final startTimestamp = exam['start_time'] ?? exam['startTime'];
              if (startTimestamp == null) return const SizedBox.shrink();
              final startTime = (startTimestamp as Timestamp).toDate();

              final int duration = (exam['duration_minutes'] as num?)?.toInt() ??
                  (exam['duration'] as num?)?.toInt() ?? 120;
                  
              final String sks = exam['sks']?.toString() ?? '-';
              final String semester = exam['semester']?.toString() ?? '-';
              final String prodi = exam['prodi'] ?? exam['jurusan'] ?? '-';
              // Tingkat digenerate otomatis dari semester
              final String tingkat = exam['tingkat']?.toString().isNotEmpty == true
                  ? exam['tingkat'].toString()
                  : _buildTingkat(exam['semester']);
              final String sifatUjian = exam['sifat_ujian'] ?? 'Tutup Buku';
              final String dosenName = exam['lecturer_name'] ?? '-';

              // ── Status dari Firestore (ditulis admin) adalah sumber kebenaran utama ──
              final firestoreStatus = exam['status'] as String? ?? '';

              final now = DateTime.now();
              final startToleransi = startTime.subtract(Duration(minutes: _kToleransiMenitMasuk));
              final endTime = startTime.add(Duration(minutes: duration));

              String statusText;
              Color statusColor;
              bool canStart;

              // Jika admin sudah mengakhiri → tampilkan Selesai, tombol dikunci
              if (firestoreStatus == 'completed' || firestoreStatus == 'ended') {
                statusText = 'Selesai';
                statusColor = Colors.red;
                canStart = false;
              } else if (firestoreStatus == 'cancelled') {
                statusText = 'Dibatalkan';
                statusColor = Colors.red;
                canStart = false;
              } else if (firestoreStatus == 'active') {
                // Admin sudah mulai sesi → bisa masuk selama belum lewat endTime
                canStart = now.isBefore(endTime);
                statusText = canStart ? 'Berlangsung' : 'Selesai';
                statusColor = canStart ? Colors.green : Colors.red;
              } else {
                // Status 'scheduled' / 'draft' → fallback ke perhitungan waktu
                if (now.isAfter(endTime)) {
                  canStart = false;
                  statusText = 'Selesai';
                  statusColor = Colors.red;
                } else if (now.isAfter(startToleransi)) {
                  canStart = true;
                  statusText = 'Berlangsung';
                  statusColor = Colors.green;
                } else {
                  canStart = false;
                  statusText = 'Belum Dimulai';
                  statusColor = Colors.grey;
                }
              }

              // ── Toleransi masuk: _kToleransiMenitMasuk menit setelah start_time ──
              final toleranceEnd = startTime.add(Duration(minutes: _kToleransiMenitMasuk));
              final bool isLate = now.isAfter(toleranceEnd) && now.isBefore(endTime);

              final studentNim = ref.read(authProvider).nim ?? '';

              return StreamBuilder<QuerySnapshot>(
                stream: FirebaseFirestore.instance
                    .collection('exam_sessions')
                    .where('userId', isEqualTo: studentNim)
                    .snapshots(),
                builder: (context, sessionSnapshot) {
                  bool isAlreadyCompleted = false;
                  bool isLoadingSession = sessionSnapshot.connectionState == ConnectionState.waiting;
                  
                  if (sessionSnapshot.hasError) {
                    print('Error fetching exam sessions: ${sessionSnapshot.error}');
                  }

                  if (sessionSnapshot.hasData && sessionSnapshot.data!.docs.isNotEmpty) {
                    const finishedStatuses = ['completed', 'submitted'];
                    for (var doc in sessionSnapshot.data!.docs) {
                      final sessionData = doc.data() as Map<String, dynamic>;
                      // Filter examId secara manual di memori untuk menghindari error Composite Index Firestore
                      if (sessionData['examId'] == examId && finishedStatuses.contains(sessionData['status'])) {
                        isAlreadyCompleted = true;
                        break;
                      }
                    }
                  }

                  String displayStatusText = statusText;
                  Color displayStatusColor = statusColor;
                  bool finalCanStart = canStart;

                  if (isLoadingSession) {
                    displayStatusText = 'Memeriksa...';
                    displayStatusColor = Colors.grey;
                    finalCanStart = false;
                  } else if (isAlreadyCompleted) {
                    displayStatusText = 'Sudah Selesai';
                    displayStatusColor = Colors.grey;
                    finalCanStart = false;
                  }

                  return Card(
                    elevation: 4,
                    margin: const EdgeInsets.only(bottom: 16),
                    child: Padding(
                      padding: const EdgeInsets.all(16),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            mainAxisAlignment: MainAxisAlignment.spaceBetween,
                            children: [
                              Expanded(
                                child: Text(
                                  name,
                                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                                ),
                              ),
                              Container(
                                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: displayStatusColor.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(12),
                                  border: Border.all(color: displayStatusColor),
                                ),
                                child: Text(
                                  displayStatusText,
                                  style: TextStyle(color: displayStatusColor, fontSize: 12),
                                ),
                              )
                            ],
                          ),
                          const SizedBox(height: 8),
                          Text('Jadwal: ${DateFormat('HH:mm').format(startTime)} WIB'),
                          Text('Durasi: $duration Menit'),
                          Text('SKS: $sks  •  Semester: $semester', style: const TextStyle(color: Colors.black87)),
                          const SizedBox(height: 16),
                          SizedBox(
                            width: double.infinity,
                            child: ElevatedButton(
                              onPressed: finalCanStart
                                  ? () async {
                                      final extraData = {
                                        'examId': examId,
                                        'name': name,
                                        'duration': duration,
                                        'courseId': exam['course_id'] ?? exam['courseId'] ?? '',
                                        'courseCode': exam['course_code'] ?? exam['courseCode'] ?? '',
                                        'courseName': exam['course_name'] ?? exam['courseName'] ?? name,
                                        'totalQuestions': (exam['questions'] is List ? (exam['questions'] as List).length : exam['totalQuestions'] ?? 0),
                                        'sks': sks,
                                        'semester': semester,
                                        'prodi': prodi,
                                        'tingkat': tingkat,
                                        'startTime': startTime.toIso8601String(),
                                        'sifatUjian': sifatUjian,
                                        'dosenName': dosenName,
                                      };

                                      if (isLate) {
                                        // Mahasiswa terlambat — minta kode pengawas
                                        if (!context.mounted) return;
                                        final nim = ref.read(authProvider).nim ?? '';
                                        final allowed = await _showLateCodeDialog(context, examId, nim);
                                        if (!allowed) return;
                                      }

                                      if (!context.mounted) return;
                                      context.push('/pre-exam', extra: extraData);
                                    }
                                  : null,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: isAlreadyCompleted
                                    ? Colors.grey
                                    : isLate
                                        ? Colors.orange.shade700
                                        : Colors.blue.shade800,
                                foregroundColor: Colors.white,
                              ),
                              child: Text(
                                isAlreadyCompleted
                                    ? 'Sudah Selesai'
                                    : isLate
                                        ? 'Masuk (Terlambat)'
                                        : 'Mulai Ujian',
                              ),
                            ),
                          )
                        ],
                      ),
                    ),
                  );
                },
              );
            },
          );
        },
      ),
    );
  }
}
