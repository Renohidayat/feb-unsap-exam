import 'package:flutter/material.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';
import 'package:feb_unsap_exam/core/services/notification_service.dart';
import 'package:feb_unsap_exam/core/widgets/diagonal_pill.dart';

const int _kToleransiMenitMasuk = 10;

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

Future<bool> _showLateCodeDialog(BuildContext context, String examId, String nim) async {
  final controller = TextEditingController();
  String? errorMsg;
  bool loading = false;

  final result = await showDialog<bool>(
    context: context,
    barrierDismissible: false,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setState) => AlertDialog(
        backgroundColor: Colors.white,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        icon: const Icon(Icons.lock_clock, color: Colors.orange, size: 48),
        title: const Text(
          'Akses Terlambat',
          textAlign: TextAlign.center,
          style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF090722)),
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
              style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold, letterSpacing: 10, color: Color(0xFF090722)),
              decoration: InputDecoration(
                counterText: '',
                hintText: '000000',
                hintStyle: TextStyle(color: Colors.grey.shade300, letterSpacing: 10),
                border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(12),
                  borderSide: const BorderSide(color: Color(0xFFEE9108), width: 2),
                ),
                errorText: errorMsg,
              ),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: loading ? null : () => Navigator.pop(ctx, false),
            child: const Text('Batal', style: TextStyle(color: Colors.grey)),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFFEE9108),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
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
  String _filter = 'Semua';
  Stream<QuerySnapshot>? _examsStream;
  Stream<QuerySnapshot>? _sessionsStream;
  String? _cachedNim;
  DateTime? _cachedDate;

  @override
  void initState() {
    super.initState();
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

      NotificationService.setupBackgroundTapHandler(
        onNavigate: (route) {
          if (mounted) context.go(route);
        },
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    final today = DateTime.now();
    final todayStart = DateTime(today.year, today.month, today.day);
    final todayEnd = DateTime(today.year, today.month, today.day, 23, 59, 59);

    final authState = ref.watch(authProvider);
    final studentName = authState.displayName ?? '-';
    final studentNim = authState.nim ?? '-';
    final studentJurusan = authState.jurusan?.toLowerCase().trim() ?? '';
    final studentSemester = int.tryParse(authState.semester?.toString().trim() ?? '');
    final studentKelas = authState.className?.trim() ?? '';

    // Cache streams to prevent flickering (ConnectionState.waiting reset) on filter state changes
    if (_examsStream == null || _cachedDate == null || _cachedDate!.day != today.day) {
      _cachedDate = today;
      // Tarik data ujian dari 7 hari ke belakang (agar history Selesai tetap ada) hingga masa depan tak terbatas
      final fetchStart = todayStart.subtract(const Duration(days: 7));
      _examsStream = FirebaseFirestore.instance
          .collection('exams')
          .where('start_time', isGreaterThanOrEqualTo: Timestamp.fromDate(fetchStart))
          .snapshots();
    }

    if (_sessionsStream == null || _cachedNim != studentNim) {
      _cachedNim = studentNim;
      _sessionsStream = FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('userId', isEqualTo: studentNim)
          .snapshots();
    }

    final initial = studentName.isNotEmpty && studentName != '-' ? studentName[0].toUpperCase() : 'M';

    final isS2 = studentJurusan.contains('magister') ||
        studentJurusan.contains('pasca') ||
        studentJurusan.contains('s2') ||
        studentJurusan == 'magister management';

    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F9),
      body: StreamBuilder<QuerySnapshot>(
        stream: _examsStream!,
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting && !snapshot.hasData) {
            return const Center(child: CircularProgressIndicator());
          }

          final allExamsDocs = snapshot.data?.docs ?? [];

          // Filter exams for student
          final filteredExams = allExamsDocs.where((doc) {
            final data = doc.data() as Map<String, dynamic>;
            final status = data['status'] as String? ?? '';
            // Tampilkan ujian yang aktif, selesai, standby, atau sudah dijadwalkan ruangannya
            if (status != 'active' && status != 'completed' && status != 'ended' && status != 'scheduled' && status != 'standby') {
              return false;
            }

            final examJurusan = (data['jurusan'] as String?)?.toLowerCase().trim() ??
                (data['prodi'] as String?)?.toLowerCase().trim() ?? '';
            
            if (examJurusan.isNotEmpty && studentJurusan.isNotEmpty) {
               if (isS2) {
                  if (!examJurusan.contains('magister') && !examJurusan.contains('pasca') && !examJurusan.contains('s2')) {
                    return false;
                  }
               } else if (examJurusan != studentJurusan && !examJurusan.contains(studentJurusan) && !studentJurusan.contains(examJurusan)) {
                  return false;
               }
            }

            if (!isS2) {
              final examSemester = (data['semester'] as num?)?.toInt();
              if (examSemester != null && studentSemester != null && examSemester != studentSemester) {
                return false;
              }
            }

            if (studentKelas.isNotEmpty) {
              final studentKelasNorm = studentKelas.trim().toUpperCase();
              final examKelasRaw = data['kelas'];
              bool kelasMatch = false;
              List<String> ekList = [];
              if (examKelasRaw is List) {
                ekList = examKelasRaw.map((k) => k.toString().trim().toUpperCase()).toList();
              } else if (examKelasRaw is String) {
                ekList = [examKelasRaw.trim().toUpperCase()];
              }
              
              for (var ek in ekList) {
                if (ek.isEmpty) continue;
                // Perfect match OR partial match. For safety with short classes like 'A', 
                // we allow it if the student class ends with 'A' (like 'AKB-6A') or is 'KELAS A'.
                if (studentKelasNorm == ek || 
                    studentKelasNorm.contains(' $ek') || 
                    studentKelasNorm.endsWith('-$ek') || 
                    studentKelasNorm.endsWith(ek) ||
                    ek.contains(studentKelasNorm)) {
                  kelasMatch = true;
                  break;
                }
              }
              
              if (ekList.isNotEmpty && !kelasMatch) return false;
            }

            return true;
          }).toList();

          return StreamBuilder<QuerySnapshot>(
            stream: _sessionsStream!,
            builder: (context, sessionSnapshot) {
              final finishedSessionIds = <String>{};
              if (sessionSnapshot.hasData) {
                const finishedStatuses = ['completed', 'submitted'];
                for (var doc in sessionSnapshot.data!.docs) {
                  final sessionData = doc.data() as Map<String, dynamic>;
                  final exId = sessionData['examId'];
                  if (exId != null && finishedStatuses.contains(sessionData['status'])) {
                    finishedSessionIds.add(exId);
                  }
                }
              }

              // Calculate metrics based on time & firestore statuses
              int berlangsung = 0;
              int belum = 0;
              int selesai = 0;
              final now = DateTime.now();

              for (var doc in filteredExams) {
                final exam = doc.data() as Map<String, dynamic>;
                final examId = doc.id;
                final status = exam['status'] as String? ?? '';
                final duration = (exam['duration_minutes'] as num?)?.toInt() ??
                    (exam['duration'] as num?)?.toInt() ?? 120;
                final startTimestamp = exam['start_time'] ?? exam['startTime'];
                final startTime = (startTimestamp as Timestamp).toDate();
                final endTime = startTime.add(Duration(minutes: duration));

                if (finishedSessionIds.contains(examId) || status == 'completed' || status == 'ended') {
                  selesai++;
                } else if (now.isAfter(endTime)) {
                  selesai++;
                } else if (now.isAfter(startTime.subtract(const Duration(minutes: _kToleransiMenitMasuk)))) {
                  berlangsung++;
                } else {
                  belum++;
                }
              }

              // Apply UI filter chips dynamically
              final displayList = filteredExams.where((doc) {
                if (_filter == 'Semua') return true;
                final exam = doc.data() as Map<String, dynamic>;
                final examId = doc.id;
                final status = exam['status'] as String? ?? '';
                final duration = (exam['duration_minutes'] as num?)?.toInt() ??
                    (exam['duration'] as num?)?.toInt() ?? 120;
                final startTimestamp = exam['start_time'] ?? exam['startTime'];
                final startTime = (startTimestamp as Timestamp).toDate();
                final endTime = startTime.add(Duration(minutes: duration));
                final isCompleted = finishedSessionIds.contains(examId) || now.isAfter(endTime) || status == 'completed' || status == 'ended';

                if (_filter == 'Hari Ini') {
                  // Sedang berjalan atau sudah masuk waktu toleransi
                  return !now.isBefore(startTime.subtract(const Duration(minutes: _kToleransiMenitMasuk))) && !isCompleted;
                } else if (_filter == 'Mendatang') {
                  // Belum dimulai (jam masih di masa depan)
                  return now.isBefore(startTime.subtract(const Duration(minutes: _kToleransiMenitMasuk))) && !isCompleted;
                } else if (_filter == 'Selesai') {
                  return isCompleted;
                }
                return true;
              }).toList();

              displayList.sort((a, b) {
                int getPriority(QueryDocumentSnapshot doc) {
                  final exam = doc.data() as Map<String, dynamic>;
                  final examId = doc.id;
                  final status = exam['status'] as String? ?? '';
                  final duration = (exam['duration_minutes'] as num?)?.toInt() ??
                      (exam['duration'] as num?)?.toInt() ?? 120;
                  final startTimestamp = exam['start_time'] ?? exam['startTime'];
                  if (startTimestamp == null) return 3;
                  final startTime = (startTimestamp as Timestamp).toDate();
                  final endTime = startTime.add(Duration(minutes: duration));

                  if (finishedSessionIds.contains(examId) || now.isAfter(endTime) || status == 'completed' || status == 'ended') {
                    return 3; // Selesai
                  } else if (now.isAfter(startTime.subtract(const Duration(minutes: _kToleransiMenitMasuk)))) {
                    return 1; // Berlangsung
                  } else {
                    return 2; // Menunggu (Mendatang)
                  }
                }

                final pA = getPriority(a);
                final pB = getPriority(b);
                if (pA != pB) return pA.compareTo(pB);

                final timeA = ((a.data() as Map<String, dynamic>)['start_time'] as Timestamp?)?.toDate() ?? DateTime.now();
                final timeB = ((b.data() as Map<String, dynamic>)['start_time'] as Timestamp?)?.toDate() ?? DateTime.now();
                return timeA.compareTo(timeB);
              });

              return Stack(
                children: [
                  // Background Header
                  Container(
                    height: 240,
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        colors: [Color(0xFF090722), Color(0xFFEE9108)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      borderRadius: BorderRadius.vertical(bottom: Radius.circular(30)),
                    ),
                    child: Stack(
                      children: [
                        const DiagonalPill(width: 250, height: 40, top: -10, left: -50),
                        const DiagonalPill(width: 300, height: 50, top: 100, left: 200),
                        const DiagonalPill(width: 150, height: 30, top: 180, left: 20),
                        SafeArea(
                          bottom: false,
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(20, 20, 20, 0),
                            child: Row(
                              children: [
                                Container(
                                  width: 50,
                                  height: 50,
                                  decoration: BoxDecoration(
                                    shape: BoxShape.circle,
                                    border: Border.all(color: Colors.white, width: 2),
                                    color: Colors.white,
                                    image: const DecorationImage(
                                      image: AssetImage('assets/images/logo_final.png'),
                                      fit: BoxFit.contain,
                                    ),
                                  ),
                                ),
                                const SizedBox(width: 16),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Text(
                                        'Hi, $studentName',
                                        style: const TextStyle(
                                          color: Colors.white,
                                          fontSize: 18,
                                          fontWeight: FontWeight.bold,
                                        ),
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      const SizedBox(height: 4),
                                      const Text(
                                        'Temukan Jadwal Ujian Anda',
                                        style: TextStyle(
                                          color: Colors.white70,
                                          fontSize: 13,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                GestureDetector(
                                  onTap: () => context.push('/notifications'),
                                  child: const Icon(
                                    Icons.notifications_none,
                                    color: Colors.white,
                                    size: 28,
                                  ),
                                ),
                              ],
                            ),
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

                        // Floating Card Statistics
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
                          child: Column(
                            children: [
                              Row(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: const [
                                  Icon(Icons.stars, color: Color(0xFFF59E0B), size: 24),
                                  SizedBox(width: 8),
                                  Text(
                                    'Ayo Kejar Prestasimu!',
                                    style: TextStyle(
                                      fontSize: 16,
                                      fontWeight: FontWeight.bold,
                                      color: Color(0xFF1E293B),
                                    ),
                                  ),
                                  SizedBox(width: 8),
                                  Icon(Icons.school, color: Color(0xFFF59E0B), size: 24),
                                ],
                              ),
                              const SizedBox(height: 16),
                              Row(
                                mainAxisAlignment: MainAxisAlignment.spaceAround,
                                children: [
                                  _buildStatCol('Berlangsung', '$berlangsung', const Color(0xFF22C55E), Icons.play_circle_fill),
                                  _buildStatCol('Menunggu', '$belum', const Color(0xFFF59E0B), Icons.access_time_filled),
                                  _buildStatCol('Selesai', '$selesai', const Color(0xFF3B82F6), Icons.check_circle),
                                ],
                              ),
                            ],
                          ),
                        ),
                        const SizedBox(height: 16),

                        // Filters Chips
                        SizedBox(
                          height: 50,
                          child: ListView(
                            scrollDirection: Axis.horizontal,
                            padding: const EdgeInsets.symmetric(horizontal: 16),
                            children: [
                              _buildFilterChip('Semua'),
                              _buildFilterChip('Hari Ini'),
                              _buildFilterChip('Mendatang'),
                              _buildFilterChip('Selesai'),
                            ],
                          ),
                        ),

                        const Padding(
                          padding: EdgeInsets.fromLTRB(20, 12, 20, 8),
                          child: Align(
                            alignment: Alignment.centerLeft,
                            child: Text(
                              'Daftar Ujian',
                              style: TextStyle(
                                fontSize: 16,
                                fontWeight: FontWeight.bold,
                                color: Color(0xFF1E293B),
                              ),
                            ),
                          ),
                        ),

                        // List of exams
                        Expanded(
                          child: displayList.isEmpty
                              ? const Center(
                                  child: Text(
                                    'Tidak ada jadwal ujian untuk sesi ini.',
                                    style: TextStyle(color: Colors.grey),
                                  ),
                                )
                              : ListView.builder(
                                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 100),
                                  itemCount: displayList.length,
                                  itemBuilder: (context, idx) {
                                    final doc = displayList[idx];
                                    final examData = doc.data() as Map<String, dynamic>;
                                    final examId = doc.id;

                                    final name = examData['title'] ?? examData['course_name'] ?? examData['courseName'] ?? 'Mata Kuliah';
                                    final startTimestamp = examData['start_time'] ?? examData['startTime'];
                                    if (startTimestamp == null) return const SizedBox.shrink();
                                    final startTime = (startTimestamp as Timestamp).toDate();

                                    final int duration = (examData['duration_minutes'] as num?)?.toInt() ??
                                        (examData['duration'] as num?)?.toInt() ?? 120;

                                    final String sks = examData['sks']?.toString() ?? '-';
                                    final String semester = examData['semester']?.toString() ?? '-';
                                    final String prodi = examData['prodi'] ?? examData['jurusan'] ?? '-';
                                    final String tingkat = examData['tingkat']?.toString().isNotEmpty == true
                                        ? examData['tingkat'].toString()
                                        : _buildTingkat(examData['semester']);
                                    final String sifatUjian = examData['sifat_ujian'] ?? 'Tutup Buku';
                                    final String dosenName = examData['lecturer_name'] ?? '-';
                                    final String supervisorName = examData['supervisor_name'] ?? 'Belum Ditentukan';
                                    final String code = examData['course_code'] ?? examData['courseCode'] ?? '-';
                                    final String room = examData['room'] ?? '-';

                                    final firestoreStatus = examData['status'] as String? ?? '';
                                    final endTime = startTime.add(Duration(minutes: duration));

                                    String statusText;
                                    Color statusColor;
                                    bool canStart;

                                    if (firestoreStatus == 'completed' || firestoreStatus == 'ended') {
                                      statusText = 'SELESAI';
                                      statusColor = const Color(0xFF3B82F6);
                                      canStart = false;
                                    } else if (firestoreStatus == 'cancelled') {
                                      statusText = 'DIBATALKAN';
                                      statusColor = Colors.red;
                                      canStart = false;
                                    } else {
                                      if (now.isAfter(endTime)) {
                                        canStart = false;
                                        statusText = 'SELESAI';
                                        statusColor = const Color(0xFF3B82F6);
                                      } else if (now.isAfter(startTime.subtract(const Duration(minutes: _kToleransiMenitMasuk)))) {
                                        canStart = (firestoreStatus == 'active');
                                        statusText = canStart ? 'BERLANGSUNG' : 'MENUNGGU';
                                        statusColor = canStart ? const Color(0xFF22C55E) : const Color(0xFFF59E0B);
                                      } else {
                                        canStart = false;
                                        statusText = 'MENDATANG';
                                        statusColor = const Color(0xFFF59E0B);
                                      }
                                    }

                                    final toleranceEnd = startTime.add(const Duration(minutes: _kToleransiMenitMasuk));
                                    final bool isLate = now.isAfter(toleranceEnd) && now.isBefore(endTime);

                                    final isAlreadyCompleted = finishedSessionIds.contains(examId);

                                    if (isAlreadyCompleted) {
                                      statusText = 'SELESAI';
                                      statusColor = const Color(0xFF3B82F6);
                                      canStart = false;
                                    }

                                    return Container(
                                      margin: const EdgeInsets.only(bottom: 12),
                                      decoration: BoxDecoration(
                                        color: Colors.white,
                                        borderRadius: BorderRadius.circular(16),
                                        boxShadow: const [
                                          BoxShadow(color: Colors.black12, blurRadius: 4, offset: Offset(0, 2)),
                                        ],
                                        border: Border.all(color: const Color(0xFFF1F5F9)),
                                      ),
                                      child: Column(
                                        children: [
                                          Padding(
                                            padding: const EdgeInsets.all(16.0),
                                            child: Row(
                                              crossAxisAlignment: CrossAxisAlignment.start,
                                              children: [
                                                Container(
                                                  width: 48,
                                                  height: 48,
                                                  decoration: BoxDecoration(
                                                    color: statusColor.withOpacity(0.1),
                                                    borderRadius: BorderRadius.circular(12),
                                                  ),
                                                  child: Center(
                                                    child: Text(
                                                      statusText == 'BERLANGSUNG' ? 'H-0' : (statusText == 'MENUNGGU' ? 'H-1' : '✓'),
                                                      style: TextStyle(
                                                        color: statusColor,
                                                        fontWeight: FontWeight.bold,
                                                        fontSize: 14,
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
                                                        children: [
                                                          Expanded(
                                                            child: Text(
                                                              name,
                                                              style: const TextStyle(
                                                                fontWeight: FontWeight.bold,
                                                                fontSize: 14,
                                                              ),
                                                              overflow: TextOverflow.ellipsis,
                                                            ),
                                                          ),
                                                          Container(
                                                            padding: const EdgeInsets.symmetric(
                                                              horizontal: 8,
                                                              vertical: 4,
                                                            ),
                                                            decoration: BoxDecoration(
                                                              color: statusColor.withOpacity(0.1),
                                                              borderRadius: BorderRadius.circular(8),
                                                            ),
                                                            child: Text(
                                                              statusText,
                                                              style: TextStyle(
                                                                color: statusColor,
                                                                fontSize: 9,
                                                                fontWeight: FontWeight.bold,
                                                              ),
                                                            ),
                                                          ),
                                                        ],
                                                      ),
                                                      const SizedBox(height: 4),
                                                      Text(
                                                        '$code · $sks SKS',
                                                        style: const TextStyle(
                                                          color: Color(0xFF94A3B8),
                                                          fontSize: 11,
                                                        ),
                                                      ),
                                                      const SizedBox(height: 8),

                                                      Container(
                                                        padding: const EdgeInsets.all(8),
                                                        decoration: BoxDecoration(
                                                          color: const Color(0xFFF8FAFC),
                                                          borderRadius: BorderRadius.circular(8),
                                                          border: Border.all(color: const Color(0xFFE2E8F0)),
                                                        ),
                                                        child: Row(
                                                          children: [
                                                            Expanded(
                                                              child: Column(
                                                                crossAxisAlignment: CrossAxisAlignment.start,
                                                                children: [
                                                                  Row(
                                                                    children: [
                                                                      const Icon(
                                                                        Icons.business_center,
                                                                        size: 10,
                                                                        color: Color(0xFF475569),
                                                                      ),
                                                                      const SizedBox(width: 4),
                                                                      Expanded(
                                                                        child: Text(
                                                                          '$prodi · Smtr $semester',
                                                                          style: const TextStyle(
                                                                            fontSize: 10,
                                                                            color: Color(0xFF334155),
                                                                          ),
                                                                          overflow: TextOverflow.ellipsis,
                                                                        ),
                                                                      ),
                                                                    ],
                                                                  ),
                                                                  const SizedBox(height: 4),
                                                                  Row(
                                                                    children: [
                                                                      const Icon(
                                                                        Icons.meeting_room,
                                                                        size: 10,
                                                                        color: Color(0xFF475569),
                                                                      ),
                                                                      const SizedBox(width: 4),
                                                                      Expanded(
                                                                        child: Text(
                                                                          'Kelas: $studentKelas | Ruang: $room',
                                                                          style: const TextStyle(
                                                                            fontSize: 10,
                                                                            color: Color(0xFF334155),
                                                                            fontWeight: FontWeight.w600,
                                                                          ),
                                                                          overflow: TextOverflow.ellipsis,
                                                                        ),
                                                                      ),
                                                                    ],
                                                                  ),
                                                                  const SizedBox(height: 4),
                                                                  Row(
                                                                    children: [
                                                                      const Icon(
                                                                        Icons.visibility,
                                                                        size: 10,
                                                                        color: Color(0xFF475569),
                                                                      ),
                                                                      const SizedBox(width: 4),
                                                                      Expanded(
                                                                        child: Text(
                                                                          'Pengawas: $supervisorName',
                                                                          style: const TextStyle(
                                                                            fontSize: 10,
                                                                            color: Color(0xFF334155),
                                                                          ),
                                                                          overflow: TextOverflow.ellipsis,
                                                                        ),
                                                                      ),
                                                                    ],
                                                                  ),
                                                                ],
                                                              ),
                                                            ),
                                                            Container(
                                                              width: 1,
                                                              height: 24,
                                                              color: const Color(0xFFCBD5E1),
                                                              margin: const EdgeInsets.symmetric(horizontal: 8),
                                                            ),
                                                            Column(
                                                              crossAxisAlignment: CrossAxisAlignment.start,
                                                              children: [
                                                                const Row(
                                                                  children: [
                                                                    Icon(
                                                                      Icons.access_time,
                                                                      size: 10,
                                                                      color: Color(0xFF475569),
                                                                    ),
                                                                    SizedBox(width: 4),
                                                                    Text(
                                                                      'Jam Ujian',
                                                                      style: TextStyle(
                                                                        fontSize: 9,
                                                                        color: Color(0xFF64748B),
                                                                      ),
                                                                    ),
                                                                  ],
                                                                ),
                                                                const SizedBox(height: 2),
                                                                Text(
                                                                  DateFormat('HH:mm').format(startTime),
                                                                  style: const TextStyle(
                                                                    fontSize: 10,
                                                                    fontWeight: FontWeight.bold,
                                                                    color: Color(0xFF0F172A),
                                                                  ),
                                                                ),
                                                              ],
                                                            ),
                                                          ],
                                                        ),
                                                      ),
                                                    ],
                                                  ),
                                                ),
                                              ],
                                            ),
                                          ),
                                          if (canStart) ...[
                                            if (isLate) ...[
                                              Container(
                                                margin: const EdgeInsets.symmetric(horizontal: 16),
                                                padding: const EdgeInsets.all(12),
                                                decoration: BoxDecoration(
                                                  color: Colors.red.withOpacity(0.08),
                                                  borderRadius: BorderRadius.circular(12),
                                                  border: Border.all(color: Colors.red.withOpacity(0.2)),
                                                ),
                                                child: Row(
                                                  crossAxisAlignment: CrossAxisAlignment.start,
                                                  children: const [
                                                    Icon(Icons.lock_outline, color: Colors.red, size: 16),
                                                    SizedBox(width: 8),
                                                    Expanded(
                                                      child: Column(
                                                        crossAxisAlignment: CrossAxisAlignment.start,
                                                        children: [
                                                          Text(
                                                            'Akses Dikunci — Toleransi Habis',
                                                            style: TextStyle(
                                                              color: Colors.red,
                                                              fontWeight: FontWeight.bold,
                                                              fontSize: 11,
                                                            ),
                                                          ),
                                                          SizedBox(height: 2),
                                                          Text(
                                                            'Diperlukan kode dari pengawas untuk masuk.',
                                                            style: TextStyle(color: Colors.red, fontSize: 11),
                                                          ),
                                                        ],
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                              const SizedBox(height: 12),
                                            ],
                                            Padding(
                                              padding: const EdgeInsets.only(left: 16, right: 16, bottom: 16),
                                              child: ElevatedButton(
                                                onPressed: () async {
                                                  final extraData = {
                                                    'examId': examId,
                                                    'name': name,
                                                    'duration': duration,
                                                    'courseId': examData['course_id'] ?? examData['courseId'] ?? '',
                                                    'courseCode': examData['course_code'] ?? examData['courseCode'] ?? '',
                                                    'courseName': examData['course_name'] ?? examData['courseName'] ?? name,
                                                    'totalQuestions': (examData['questions'] is List ? (examData['questions'] as List).length : examData['totalQuestions'] ?? 0),
                                                    'sks': sks,
                                                    'semester': semester,
                                                    'prodi': prodi,
                                                    'tingkat': tingkat,
                                                    'startTime': startTime.toIso8601String(),
                                                    'sifatUjian': sifatUjian,
                                                    'dosenName': dosenName,
                                                  };

                                                  if (isLate) {
                                                    if (!context.mounted) return;
                                                    final allowed = await _showLateCodeDialog(context, examId, studentNim);
                                                    if (!allowed) return;
                                                  }

                                                  if (!context.mounted) return;
                                                  context.push('/pre-exam', extra: extraData);
                                                },
                                                style: ElevatedButton.styleFrom(
                                                  backgroundColor: isLate
                                                      ? const Color(0xFF991B1B)
                                                      : const Color(0xFF090722),
                                                  minimumSize: const Size(double.infinity, 44),
                                                  shape: RoundedRectangleBorder(
                                                    borderRadius: BorderRadius.circular(12),
                                                  ),
                                                  padding: EdgeInsets.zero,
                                                ),
                                                child: Row(
                                                  mainAxisAlignment: MainAxisAlignment.center,
                                                  children: [
                                                    Icon(
                                                      isLate ? Icons.lock_outline : Icons.lock_open,
                                                      color: Colors.white,
                                                      size: 16,
                                                    ),
                                                    const SizedBox(width: 8),
                                                    Text(
                                                      isLate ? 'Gunakan Kode Pengawas' : 'MULAI UJIAN',
                                                      style: const TextStyle(
                                                        color: Colors.white,
                                                        fontWeight: FontWeight.bold,
                                                      ),
                                                    ),
                                                  ],
                                                ),
                                              ),
                                            ),
                                          ],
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
            },
          );
        },
      ),
    );
  }

  Widget _buildStatCol(String label, String val, Color color, IconData icon) {
    return Column(
      children: [
        Icon(icon, color: color, size: 28),
        const SizedBox(height: 4),
        Text(
          val,
          style: const TextStyle(
            fontSize: 18,
            fontWeight: FontWeight.bold,
            color: Color(0xFF1E293B),
          ),
        ),
        Text(
          label,
          style: const TextStyle(
            fontSize: 12,
            color: Color(0xFF64748B),
          ),
        ),
      ],
    );
  }

  Widget _buildFilterChip(String label) {
    bool active = _filter == label;
    return GestureDetector(
      onTap: () => setState(() => _filter = label),
      child: Container(
        margin: const EdgeInsets.only(right: 8, top: 4, bottom: 4),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
        decoration: BoxDecoration(
          color: active ? const Color(0xFF090722) : Colors.transparent,
          borderRadius: BorderRadius.circular(20),
        ),
        child: Center(
          child: Text(
            label,
            style: TextStyle(
              color: active ? Colors.white : const Color(0xFF94A3B8),
              fontWeight: active ? FontWeight.bold : FontWeight.normal,
              fontSize: 12,
            ),
          ),
        ),
      ),
    );
  }
}
