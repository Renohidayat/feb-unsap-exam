import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:feb_unsap_exam/features/auth/providers/auth_provider.dart';
import 'package:feb_unsap_exam/core/services/kiosk_service.dart';
import 'package:feb_unsap_exam/core/widgets/diagonal_pill.dart';

class ProfileScreen extends ConsumerWidget {
  const ProfileScreen({super.key});

  Future<Map<String, dynamic>> _fetchExtraData(String nim) async {
    if (nim.isEmpty || nim == '-') return {};
    try {
      final snap = await FirebaseFirestore.instance
          .collection('users')
          .where('nim_nip', isEqualTo: nim)
          .where('role', isEqualTo: 'student')
          .limit(1)
          .get();
      if (snap.docs.isNotEmpty) return snap.docs.first.data();
    } catch (_) {}
    return {};
  }

  String _getTingkat(String sem) {
    final s = int.tryParse(sem) ?? 0;
    if (s <= 0) return '-';
    if (s <= 2) return 'I';
    if (s <= 4) return 'II';
    if (s <= 6) return 'III';
    return 'IV';
  }

  Future<int> _fetchExamsCount(String nim) async {
    try {
      final snap = await FirebaseFirestore.instance
          .collection('exam_sessions')
          .where('userId', isEqualTo: nim)
          .get();
      return snap.docs.length;
    } catch (_) {
      return 0;
    }
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final auth = ref.watch(authProvider);
    final name = auth.displayName ?? '-';
    final nim = auth.nim ?? '-';
    final jurusan = auth.jurusan ?? '-';
    final semester = auth.semester ?? '-';
    final kelas = auth.className ?? '-';
    final initial = name.isNotEmpty && name != '-' ? name[0].toUpperCase() : 'M';

    return Scaffold(
      backgroundColor: const Color(0xFFF1F5F9),
      body: FutureBuilder<Map<String, dynamic>>(
        future: _fetchExtraData(nim),
        builder: (context, snapshot) {
          final extra = snapshot.data ?? {};
          final tanggalLahir = extra['tanggal_lahir']?.toString() ?? '-';
          final email = extra['email']?.toString() ?? '-';
          final statusMhs = extra['status']?.toString() ?? 'Aktif';

          String angkatan = extra['angkatan']?.toString() ?? '';
          if (angkatan.isEmpty || angkatan == '-') {
            final semInt = int.tryParse(auth.semester?.toString() ?? '') ?? 0;
            if (semInt > 0) {
              final tahunMasuk = DateTime.now().year - ((semInt - 1) ~/ 2);
              angkatan = tahunMasuk.toString();
            } else {
              angkatan = '-';
            }
          }

          return FutureBuilder<int>(
            future: _fetchExamsCount(nim),
            builder: (context, countSnapshot) {
              final totalExams = countSnapshot.data ?? 0;

              return ListView(
                padding: const EdgeInsets.only(bottom: 100),
                children: [
                  // Hero Header Gradient
                  Container(
                    padding: const EdgeInsets.only(
                      top: 18,
                      left: 16,
                      right: 16,
                      bottom: 28,
                    ),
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
                        const DiagonalPill(width: 200, height: 40, top: -20, left: -40),
                        const DiagonalPill(width: 250, height: 50, top: 120, left: 150),
                        SafeArea(
                          bottom: false,
                          child: Column(
                            children: [
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.center,
                                children: [
                                  Container(
                                    width: 66,
                                    height: 66,
                                    decoration: BoxDecoration(
                                      shape: BoxShape.circle,
                                      border: Border.all(color: Colors.white, width: 2.5),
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
                                      children: [
                                        Text(
                                          'Hi, $name',
                                          style: const TextStyle(
                                            color: Colors.white,
                                            fontSize: 20,
                                            fontWeight: FontWeight.bold,
                                          ),
                                          overflow: TextOverflow.ellipsis,
                                        ),
                                        const SizedBox(height: 2),
                                        Text(
                                          'NIM: $nim',
                                          style: TextStyle(
                                            color: Colors.white.withOpacity(0.5),
                                            fontSize: 12,
                                          ),
                                        ),
                                        const SizedBox(height: 8),
                                        Row(
                                          children: [
                                            _buildBadge(statusMhs, const Color(0xFF22C55E)),
                                            const SizedBox(width: 6),
                                            Flexible(
                                              child: _buildBadge(
                                                '$jurusan · Sem $semester',
                                                Colors.white,
                                                isOutlined: true,
                                              ),
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 24),
                              Row(
                                children: [
                                  _buildQuickStat('$totalExams', 'Ujian'),
                                  const SizedBox(width: 8),
                                  _buildQuickStat(totalExams > 0 ? '$totalExams' : '-', 'Lulus'),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),

                  // Informasi Akademik Card
                  const SizedBox(height: 16),
                  _buildSectionCard(
                    title: 'Informasi Akademik',
                    children: [
                      _buildMenuRow(
                        Icons.school,
                        'Program Studi',
                        jurusan,
                        const Color(0xFF2563EB),
                      ),
                      _buildMenuRow(
                        Icons.layers,
                        'Tingkat',
                        _getTingkat(semester.toString()),
                        const Color(0xFFF59E0B),
                      ),
                      _buildMenuRow(
                        Icons.calendar_today,
                        'Semester & Kelas',
                        'Semester $semester · Kelas $kelas',
                        const Color(0xFF7C3AED),
                      ),
                      _buildMenuRow(
                        Icons.verified_user_outlined,
                        'Angkatan',
                        angkatan,
                        const Color(0xFF0891B2),
                      ),
                    ],
                  ),

                  // Informasi Akun Card
                  const SizedBox(height: 16),
                  _buildSectionCard(
                    title: 'Informasi Akun',
                    children: [
                      _buildMenuRow(
                        Icons.account_circle,
                        'Nama Lengkap',
                        name,
                        const Color(0xFFEE9108),
                      ),
                      _buildMenuRow(
                        Icons.badge,
                        'NIM / Tanggal Lahir',
                        '$nim · $tanggalLahir',
                        const Color(0xFF475569),
                      ),
                    ],
                  ),

                  // Logout Button
                  const SizedBox(height: 24),
                  Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 16.0),
                    child: ElevatedButton(
                      onPressed: () async {
                        final confirm = await showDialog<bool>(
                          context: context,
                          useRootNavigator: true,
                          builder: (dialogContext) => AlertDialog(
                            title: const Text('Keluar'),
                            content: const Text('Apakah Anda yakin ingin keluar dari akun ini?'),
                            actions: [
                              TextButton(
                                onPressed: () => Navigator.of(dialogContext).pop(false),
                                child: const Text('Batal'),
                              ),
                              TextButton(
                                onPressed: () => Navigator.of(dialogContext).pop(true),
                                child: const Text('Keluar', style: TextStyle(color: Colors.red)),
                              ),
                            ],
                          ),
                        );
                        if (confirm == true) {
                          await KioskService.disableSecureFlag();
                          await KioskService.stopKioskMode();
                          await ref.read(authProvider.notifier).logout();
                          if (context.mounted) context.go('/login');
                        }
                      },
                      style: ElevatedButton.styleFrom(
                        backgroundColor: const Color(0xFFFFF3F3),
                        foregroundColor: const Color(0xFFDC2626),
                        elevation: 0,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(16),
                          side: const BorderSide(color: Color(0xFFFECACA)),
                        ),
                        padding: const EdgeInsets.symmetric(vertical: 16),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: const [
                          Icon(Icons.logout),
                          SizedBox(width: 8),
                          Text('Keluar', style: TextStyle(fontWeight: FontWeight.bold)),
                        ],
                      ),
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

  Widget _buildBadge(String text, Color color, {bool isOutlined = false}) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: isOutlined ? Colors.transparent : color.withOpacity(0.18),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: isOutlined ? color.withOpacity(0.3) : color.withOpacity(0.3),
        ),
      ),
      child: Text(
        text,
        style: TextStyle(
          color: color,
          fontSize: 9,
          fontWeight: FontWeight.bold,
        ),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
      ),
    );
  }

  Widget _buildQuickStat(String val, String label) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(
          color: Colors.white.withOpacity(0.08),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.white.withOpacity(0.09)),
        ),
        child: Column(
          children: [
            Text(
              val,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.bold,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: TextStyle(
                color: Colors.white.withOpacity(0.4),
                fontSize: 8,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildSectionCard({
    required String title,
    required List<Widget> children,
  }) {
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 16),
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
          Padding(
            padding: const EdgeInsets.only(left: 16, top: 12, bottom: 8),
            child: Text(
              title.toUpperCase(),
              style: const TextStyle(
                color: Color(0xFF94A3B8),
                fontSize: 10,
                fontWeight: FontWeight.bold,
                letterSpacing: 1,
              ),
            ),
          ),
          const Divider(height: 1, color: Color(0xFFF8FAFC)),
          ...children,
        ],
      ),
    );
  }

  Widget _buildMenuRow(
    IconData icon,
    String label,
    String value,
    Color accent,
  ) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      child: Row(
        children: [
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              color: accent.withOpacity(0.1),
              borderRadius: BorderRadius.circular(12),
            ),
            child: Icon(icon, color: accent, size: 18),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: const TextStyle(
                    fontWeight: FontWeight.bold,
                    fontSize: 13,
                    color: Color(0xFF0F172A),
                  ),
                ),
                Text(
                  value,
                  style: const TextStyle(
                    color: Color(0xFF64748B),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
