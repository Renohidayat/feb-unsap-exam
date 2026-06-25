import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:cloud_firestore/cloud_firestore.dart';
import '../providers/auth_provider.dart';
import '../services/kiosk_service.dart';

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
      appBar: AppBar(
        title: const Text('Profil Mahasiswa'),
        automaticallyImplyLeading: false,
      ),
      body: FutureBuilder<Map<String, dynamic>>(
        future: _fetchExtraData(nim),
        builder: (context, snapshot) {
          final extra = snapshot.data ?? {};
          final tanggalLahir = extra['tanggal_lahir']?.toString() ?? '-';
          final email = extra['email']?.toString() ?? '-';
          // Angkatan: ambil dari Firestore, fallback hitung dari semester + tahun sekarang
          String angkatan = extra['angkatan']?.toString() ?? '';
          if (angkatan.isEmpty || angkatan == '-') {
            // Estimasi angkatan dari semester mahasiswa
            // Contoh: semester 4 → masuk 2 tahun lalu
            final semInt = int.tryParse(auth.semester?.toString() ?? '') ?? 0;
            if (semInt > 0) {
              final tahunMasuk = DateTime.now().year - ((semInt - 1) ~/ 2);
              angkatan = tahunMasuk.toString();
            } else {
              angkatan = '-';
            }
          }
          final statusMhs = extra['status']?.toString() ?? 'Aktif';

          return SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                const SizedBox(height: 8),

                // ── Avatar ──
                CircleAvatar(
                  radius: 44,
                  backgroundColor: const Color(0xFF1A237E),
                  child: Text(
                    initial,
                    style: const TextStyle(
                      fontSize: 36,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  name,
                  style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: 4),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4),
                  decoration: BoxDecoration(
                    color: const Color(0xFF1A237E).withOpacity(0.1),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    'NIM: $nim',
                    style: const TextStyle(
                      fontSize: 13,
                      color: Color(0xFF1A237E),
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),

                const SizedBox(height: 24),

                // ── Informasi Akademik ──
                _sectionCard(
                  title: 'Informasi Akademik',
                  icon: Icons.school_outlined,
                  children: [
                    _infoRow('Program Studi', jurusan),
                    _divider(),
                    _infoRow('Semester', 'Semester $semester'),
                    _divider(),
                    _infoRow('Tingkat', _buildTingkat(semester)),
                    _divider(),
                    _infoRow('Kelas', kelas),
                    _divider(),
                    _infoRow('Angkatan', angkatan),
                    _divider(),
                    _infoRow(
                      'Status Mahasiswa',
                      statusMhs,
                      valueColor: statusMhs.toLowerCase() == 'aktif'
                          ? Colors.green.shade700
                          : Colors.red.shade700,
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // ── Informasi Akun ──
                _sectionCard(
                  title: 'Informasi Akun',
                  icon: Icons.badge_outlined,
                  children: [
                    _infoRow('NIM', nim),
                    _divider(),
                    _infoRow('Tanggal Lahir', tanggalLahir),
                    _divider(),
                    _infoRow('Email', email),
                  ],
                ),

                const SizedBox(height: 32),

                // ── Logout ──
                SizedBox(
                  width: double.infinity,
                  child: OutlinedButton.icon(
                    onPressed: () async {
                      final confirm = await showDialog<bool>(
                        context: context,
                        useRootNavigator: true,
                        builder: (dialogContext) => AlertDialog(
                          title: const Text('Keluar'),
                          content: const Text(
                              'Apakah Anda yakin ingin keluar dari akun ini?'),
                          actions: [
                            TextButton(
                              onPressed: () => Navigator.of(dialogContext).pop(false),
                              child: const Text('Batal'),
                            ),
                            TextButton(
                              onPressed: () => Navigator.of(dialogContext).pop(true),
                              child: const Text('Keluar',
                                  style: TextStyle(color: Colors.red)),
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
                    icon: const Icon(Icons.logout, color: Colors.red),
                    label: const Text('Keluar',
                        style: TextStyle(color: Colors.red, fontSize: 15)),
                    style: OutlinedButton.styleFrom(
                      side: const BorderSide(color: Colors.red),
                      padding: const EdgeInsets.symmetric(vertical: 14),
                      shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(12)),
                    ),
                  ),
                ),

                const SizedBox(height: 20),
                Text(
                  'FEB UNSAP Exam System v1.1.0',
                  style: TextStyle(fontSize: 11, color: Colors.grey.shade400),
                ),
                const SizedBox(height: 8),
              ],
            ),
          );
        },
      ),
    );
  }

  Widget _sectionCard({
    required String title,
    required IconData icon,
    required List<Widget> children,
  }) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Padding(
          padding: const EdgeInsets.only(left: 4, bottom: 8),
          child: Row(
            children: [
              Icon(icon, size: 16, color: const Color(0xFF1A237E)),
              const SizedBox(width: 6),
              Text(
                title,
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.bold,
                  color: Color(0xFF1A237E),
                  letterSpacing: 0.5,
                ),
              ),
            ],
          ),
        ),
        Container(
          width: double.infinity,
          decoration: BoxDecoration(
            color: Colors.white,
            borderRadius: BorderRadius.circular(12),
            border: Border.all(color: Colors.grey.shade200),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.04),
                blurRadius: 6,
                offset: const Offset(0, 2),
              ),
            ],
          ),
          child: Column(children: children),
        ),
      ],
    );
  }

  Widget _infoRow(String label, String value, {Color? valueColor}) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 130,
            child: Text(
              label,
              style: const TextStyle(
                fontSize: 13,
                color: Colors.black54,
              ),
            ),
          ),
          const Text(': ',
              style: TextStyle(color: Colors.black38, fontSize: 13)),
          Expanded(
            child: Text(
              value,
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: valueColor ?? Colors.black87,
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _divider() =>
      Divider(height: 1, indent: 16, endIndent: 16, color: Colors.grey.shade100);

  String _buildTingkat(dynamic semester) {
    final s = int.tryParse(semester?.toString() ?? '') ?? 0;
    if (s <= 0) return '-';
    String roman;
    if (s <= 2) roman = 'I';
    else if (s <= 4) roman = 'II';
    else if (s <= 6) roman = 'III';
    else roman = 'IV';
    return roman;
  }
}
