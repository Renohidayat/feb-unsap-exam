import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_database/firebase_database.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';
import 'package:feb_unsap_exam/core/widgets/diagonal_pill.dart';

class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  Stream<DatabaseEvent>? _notifStream;
  String? _cachedNim;

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);
    final studentNim = authState.nim ?? '-';
    final studentJurusan = authState.jurusan?.toLowerCase().trim() ?? '';
    final studentSemester = int.tryParse(authState.semester?.toString().trim() ?? '');
    final studentKelas = authState.className?.trim().toUpperCase() ?? '';

    // Cache stream to prevent resetting state on rebuild
    if (_notifStream == null || _cachedNim != studentNim) {
      _cachedNim = studentNim;
      _notifStream = FirebaseDatabase.instance
          .ref('notifications/exam_started')
          .onValue;
    }

    final isS2 = studentJurusan.contains('magister') ||
        studentJurusan.contains('pasca') ||
        studentJurusan == 'magister manajemen';

    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F9),
      body: Stack(
        children: [
          // Background Header Gradient
          Container(
            height: 160,
            width: double.infinity,
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFF090722), Color(0xFFEE9108)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.vertical(bottom: Radius.circular(30)),
            ),
            child: Stack(
              children: const [
                DiagonalPill(width: 150, height: 35, top: -10, left: -20),
                DiagonalPill(width: 200, height: 40, top: 70, left: 240),
              ],
            ),
          ),

          // Header Text & Back Button
          SafeArea(
            bottom: false,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  child: Row(
                    children: [
                      IconButton(
                        icon: const Icon(Icons.arrow_back_ios_new, color: Colors.white, size: 20),
                        onPressed: () => context.pop(),
                      ),
                      const Text(
                        'Notifikasi Ujian',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 20),
                  child: Text(
                    'Nim: $studentNim · Prodi: ${authState.jurusan ?? '-'}',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.7),
                      fontSize: 12,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Notifications List
          SafeArea(
            child: Container(
              margin: const EdgeInsets.only(top: 80),
              child: StreamBuilder<DatabaseEvent>(
                stream: _notifStream!,
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting && !snapshot.hasData) {
                    return const Center(child: CircularProgressIndicator());
                  }

                  if (snapshot.hasError) {
                    return const Center(
                      child: Text(
                        'Gagal memuat notifikasi.',
                        style: TextStyle(color: Colors.red),
                      ),
                    );
                  }

                  final rawValue = snapshot.data?.snapshot.value;
                  if (rawValue == null || rawValue is! Map) {
                    return _buildEmptyState();
                  }

                  final Map<dynamic, dynamic> notifMap = rawValue;
                  final List<Map<String, dynamic>> parsedList = [];

                  notifMap.forEach((key, val) {
                    if (val is Map) {
                      parsedList.add(Map<String, dynamic>.from(val));
                    }
                  });

                  // Filter notifications based on profile
                  final filteredList = parsedList.where((notif) {
                    // Check jurusan
                    final notifJurusan = (notif['jurusan']?.toString() ?? '').toLowerCase().trim();
                    if (notifJurusan.isNotEmpty && notifJurusan != studentJurusan) return false;

                    // Check semester (skip for S2)
                    if (!isS2 && studentSemester != null) {
                      final notifSemester = notif['semester'];
                      if (notifSemester != null) {
                        final ns = int.tryParse(notifSemester.toString());
                        if (ns != null && ns != studentSemester) return false;
                      }
                    }

                    // Check kelas
                    if (studentKelas.isNotEmpty) {
                      final notifKelasRaw = notif['kelas'];
                      if (notifKelasRaw != null) {
                        List<String> kelasList = [];
                        if (notifKelasRaw is List) {
                          kelasList = notifKelasRaw.map((k) => k.toString().trim().toUpperCase()).toList();
                        } else if (notifKelasRaw is String) {
                          kelasList = [notifKelasRaw.trim().toUpperCase()];
                        }
                        if (kelasList.isNotEmpty && !kelasList.contains(studentKelas)) return false;
                      }
                    }

                    return true;
                  }).toList();

                  // Sort by started_at descending
                  filteredList.sort((a, b) {
                    final timeA = a['started_at'] ?? 0;
                    final timeB = b['started_at'] ?? 0;
                    return timeB.compareTo(timeA);
                  });

                  if (filteredList.isEmpty) {
                    return _buildEmptyState();
                  }

                  return ListView.builder(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 80),
                    itemCount: filteredList.length,
                    itemBuilder: (context, idx) {
                      final notif = filteredList[idx];
                      final title = notif['title']?.toString() ?? 'Sesi Ujian Dimulai!';
                      final body = notif['body']?.toString() ?? 'Segera masuk ke aplikasi.';
                      final startedAt = notif['started_at'];
                      final formattedTime = _formatRelativeTime(startedAt);

                      // Check if notification is fresh (less than 15 minutes old)
                      bool isNew = false;
                      if (startedAt != null) {
                        final ms = (startedAt is int) ? startedAt : int.tryParse(startedAt.toString()) ?? 0;
                        if (ms != 0) {
                          final diff = DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch(ms));
                          isNew = diff.inMinutes < 15;
                        }
                      }

                      return Container(
                        margin: const EdgeInsets.only(bottom: 12),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          borderRadius: BorderRadius.circular(16),
                          boxShadow: const [
                            BoxShadow(
                              color: Colors.black12,
                              blurRadius: 4,
                              offset: Offset(0, 2),
                            ),
                          ],
                          border: Border.all(color: const Color(0xFFF1F5F9)),
                        ),
                        child: Column(
                          children: [
                            Padding(
                              padding: const EdgeInsets.all(16),
                              child: Row(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Container(
                                    width: 44,
                                    height: 44,
                                    decoration: BoxDecoration(
                                      color: const Color(0xFFEE9108).withOpacity(0.1),
                                      shape: BoxShape.circle,
                                    ),
                                    child: const Icon(
                                      Icons.campaign,
                                      color: Color(0xFFEE9108),
                                      size: 24,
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
                                                title,
                                                style: const TextStyle(
                                                  fontWeight: FontWeight.bold,
                                                  fontSize: 14,
                                                  color: Color(0xFF090722),
                                                ),
                                              ),
                                            ),
                                            if (isNew)
                                              Container(
                                                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                                                decoration: BoxDecoration(
                                                  color: Colors.red,
                                                  borderRadius: BorderRadius.circular(6),
                                                ),
                                                child: const Text(
                                                  'BARU',
                                                  style: TextStyle(
                                                    color: Colors.white,
                                                    fontSize: 8,
                                                    fontWeight: FontWeight.bold,
                                                  ),
                                                ),
                                              ),
                                          ],
                                        ),
                                        const SizedBox(height: 6),
                                        Text(
                                          body,
                                          style: const TextStyle(
                                            color: Color(0xFF334155),
                                            fontSize: 12.5,
                                            height: 1.4,
                                          ),
                                        ),
                                        const SizedBox(height: 8),
                                        Row(
                                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                                          children: [
                                            Text(
                                              formattedTime,
                                              style: const TextStyle(
                                                color: Color(0xFF94A3B8),
                                                fontSize: 10,
                                              ),
                                            ),
                                            GestureDetector(
                                              onTap: () {
                                                context.go('/exam-dashboard');
                                              },
                                              child: Row(
                                                children: const [
                                                  Text(
                                                    'Lihat Jadwal',
                                                    style: TextStyle(
                                                      color: Color(0xFF090722),
                                                      fontWeight: FontWeight.bold,
                                                      fontSize: 11,
                                                    ),
                                                  ),
                                                  Icon(
                                                    Icons.arrow_forward,
                                                    size: 12,
                                                    color: Color(0xFF090722),
                                                  ),
                                                ],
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
                      );
                    },
                  );
                },
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            padding: const EdgeInsets.all(24),
            decoration: BoxDecoration(
              color: Colors.white,
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(
                  color: Colors.black.withOpacity(0.05),
                  blurRadius: 10,
                ),
              ],
            ),
            child: const Icon(
              Icons.notifications_off_outlined,
              color: Colors.grey,
              size: 48,
            ),
          ),
          const SizedBox(height: 16),
          const Text(
            'Tidak Ada Notifikasi',
            style: TextStyle(
              fontWeight: FontWeight.bold,
              fontSize: 16,
              color: Color(0xFF090722),
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'Belum ada notifikasi tentang sesi ujian baru.',
            style: TextStyle(
              color: Colors.grey,
              fontSize: 12,
            ),
          ),
        ],
      ),
    );
  }

  String _formatRelativeTime(dynamic msRaw) {
    if (msRaw == null) return '';
    final ms = (msRaw is int) ? msRaw : int.tryParse(msRaw.toString()) ?? 0;
    if (ms == 0) return '';

    final diff = DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch(ms));
    if (diff.inSeconds < 60) {
      return 'Baru saja';
    } else if (diff.inMinutes < 60) {
      return '${diff.inMinutes} menit yang lalu';
    } else if (diff.inHours < 24) {
      return '${diff.inHours} jam yang lalu';
    } else {
      return DateFormat('dd MMM yyyy, HH:mm').format(DateTime.fromMillisecondsSinceEpoch(ms));
    }
  }
}
