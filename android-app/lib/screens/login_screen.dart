// ============================================================
// login_screen.dart — SCR-M03: Login Screen
// Input NIM + Tanggal Lahir, validasi Firebase Auth
// ============================================================

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:intl/intl.dart';
import '../providers/auth_provider.dart';
import '../router/app_router.dart';

/// SCR-M03: Layar login mahasiswa dengan NIM dan Tanggal Lahir
class LoginScreen extends ConsumerStatefulWidget {
  /// Pesan error dari layar sebelumnya (misal: biometrik gagal 3x)
  final String? errorMessage;

  const LoginScreen({super.key, this.errorMessage});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen>
    with SingleTickerProviderStateMixin {
  final _formKey = GlobalKey<FormState>();
  final _nimController = TextEditingController();

  // Simpan tanggal terpilih
  DateTime? _selectedDate;

  // Controller animasi fade masuk form
  late final AnimationController _fadeController;
  late final Animation<double> _fadeAnimation;

  bool _hasNavigated = false;

  @override
  void initState() {
    super.initState();
    _fadeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
    )..forward();
    _fadeAnimation = CurvedAnimation(
      parent: _fadeController,
      curve: Curves.easeIn,
    );

    // Reset state auth saat layar ini muncul
    WidgetsBinding.instance.addPostFrameCallback((_) {
      ref.read(authProvider.notifier).reset();
    });
  }

  @override
  void dispose() {
    _nimController.dispose();
    _fadeController.dispose();
    super.dispose();
  }

  /// Buka date picker untuk tanggal lahir
  Future<void> _pickTanggalLahir() async {
    final DateTime? picked = await showDatePicker(
      context: context,
      initialDate: DateTime(2000, 1, 1),
      firstDate: DateTime(1980),
      lastDate: DateTime.now(),
      locale: const Locale('id', 'ID'),
      helpText: 'Pilih Tanggal Lahir',
      cancelText: 'Batal',
      confirmText: 'Pilih',
      builder: (context, child) {
        return Theme(
          data: Theme.of(context).copyWith(
            colorScheme: const ColorScheme.light(
              primary: Color(0xFF1A237E),
              onPrimary: Colors.white,
              surface: Colors.white,
              onSurface: Color(0xFF0D1B2A),
            ),
          ),
          child: child!,
        );
      },
    );

    if (picked != null) {
      setState(() => _selectedDate = picked);
    }
  }

  /// Format tanggal untuk tampilan
  String get _formattedDate {
    if (_selectedDate == null) return '';
    return DateFormat('dd/MM/yyyy').format(_selectedDate!);
  }

  /// Proses login saat tombol "Masuk" ditekan
  Future<void> _handleLogin() async {
    if (!_formKey.currentState!.validate()) return;

    await ref.read(authProvider.notifier).login(
          nim: _nimController.text.trim(),
          tanggalLahir: _formattedDate,
        );
  }

  /// Tampilkan dialog info kontak pengawas
  void _showKontakPengawasDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
        title: const Row(
          children: [
            Icon(Icons.support_agent, color: Color(0xFF1A237E)),
            SizedBox(width: 8),
            Text('Bantuan Login'),
          ],
        ),
        content: const Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Jika Anda mengalami kesulitan login, hubungi pengawas ujian:',
              style: TextStyle(fontSize: 14),
            ),
            SizedBox(height: 16),
            _KontakItem(icon: Icons.person, label: 'Pengawas Ruangan'),
            _KontakItem(icon: Icons.phone, label: '0812-3456-7890'),
            _KontakItem(icon: Icons.location_on, label: 'Meja pengawas di depan ruangan'),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(context).pop(),
            child: const Text(
              'Tutup',
              style: TextStyle(color: Color(0xFF1A237E)),
            ),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final authState = ref.watch(authProvider);

    // Navigasi ke SCR-M04 saat login berhasil
    if (authState.isSuccess && !_hasNavigated) {
      _hasNavigated = true;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        context.go(AppRoutes.biometric);
      });
    }

    return Scaffold(
      backgroundColor: const Color(0xFFF5F7FA),
      body: SafeArea(
        child: FadeTransition(
          opacity: _fadeAnimation,
          child: SingleChildScrollView(
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 28),
              child: Column(
                children: [
                  const SizedBox(height: 60),

                  // === Logo FEB UNSAP ===
                  Container(
                    width: 100,
                    height: 100,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: const LinearGradient(
                        colors: [Color(0xFF1A237E), Color(0xFF283593)],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF1A237E).withValues(alpha: 0.3),
                          blurRadius: 20,
                          offset: const Offset(0, 8),
                        ),
                      ],
                    ),
                    child: const Icon(Icons.school, size: 50, color: Color(0xFFFFD700)),
                  ),

                  const SizedBox(height: 20),

                  const Text(
                    'Ujian FEB UNSAP',
                    style: TextStyle(
                      color: Color(0xFF0D1B2A),
                      fontSize: 24,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                  const SizedBox(height: 4),
                  const Text(
                    'Silakan login untuk melanjutkan',
                    style: TextStyle(color: Colors.grey, fontSize: 14),
                  ),

                  const SizedBox(height: 40),

                  // === Form Login ===
                  Container(
                    padding: const EdgeInsets.all(24),
                    decoration: BoxDecoration(
                      color: Colors.white,
                      borderRadius: BorderRadius.circular(20),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.06),
                          blurRadius: 20,
                          offset: const Offset(0, 4),
                        ),
                      ],
                    ),
                    child: Form(
                      key: _formKey,
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          // === Error dari layar sebelumnya ===
                          if (widget.errorMessage != null) ...[
                            _buildErrorBanner(widget.errorMessage!),
                            const SizedBox(height: 16),
                          ],

                          // === Error dari proses login ===
                          if (authState.hasError) ...[
                            _buildErrorBanner(authState.errorMessage ?? ''),
                            const SizedBox(height: 16),
                          ],

                          // === Input NIM ===
                          const _InputLabel(text: 'Nomor Induk Mahasiswa (NIM)'),
                          const SizedBox(height: 8),
                          TextFormField(
                            controller: _nimController,
                            keyboardType: TextInputType.number,
                            maxLength: 10,
                            enabled: !authState.isLoading,
                            inputFormatters: [
                              FilteringTextInputFormatter.digitsOnly,
                            ],
                            decoration: _inputDecoration(
                              hint: 'Masukkan NIM (10 digit)',
                              icon: Icons.badge_outlined,
                            ),
                            validator: (value) {
                              if (value == null || value.isEmpty) {
                                return 'NIM tidak boleh kosong';
                              }
                              if (value.length < 8) {
                                return 'NIM minimal 8 digit';
                              }
                              return null;
                            },
                          ),

                          const SizedBox(height: 16),

                          // === Input Tanggal Lahir ===
                          const _InputLabel(text: 'Tanggal Lahir'),
                          const SizedBox(height: 8),
                          GestureDetector(
                            onTap: authState.isLoading ? null : _pickTanggalLahir,
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 16,
                                vertical: 16,
                              ),
                              decoration: BoxDecoration(
                                border: Border.all(
                                  color: _selectedDate != null
                                      ? const Color(0xFF1A237E)
                                      : Colors.grey.shade300,
                                ),
                                borderRadius: BorderRadius.circular(12),
                                color: authState.isLoading
                                    ? Colors.grey.shade50
                                    : Colors.white,
                              ),
                              child: Row(
                                children: [
                                  Icon(
                                    Icons.calendar_today_outlined,
                                    size: 20,
                                    color: _selectedDate != null
                                        ? const Color(0xFF1A237E)
                                        : Colors.grey,
                                  ),
                                  const SizedBox(width: 12),
                                  Text(
                                    _selectedDate == null
                                        ? 'Pilih tanggal lahir (DD/MM/YYYY)'
                                        : _formattedDate,
                                    style: TextStyle(
                                      color: _selectedDate == null
                                          ? Colors.grey
                                          : const Color(0xFF0D1B2A),
                                      fontSize: 15,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),

                          // Validasi tanggal lahir
                          if (_selectedDate == null &&
                              authState.status != AuthStatus.idle)
                            const Padding(
                              padding: EdgeInsets.only(top: 4, left: 12),
                              child: Text(
                                'Tanggal lahir harus dipilih',
                                style: TextStyle(
                                  color: Colors.red,
                                  fontSize: 12,
                                ),
                              ),
                            ),

                          const SizedBox(height: 28),

                          // === Tombol Masuk ===
                          SizedBox(
                            width: double.infinity,
                            height: 52,
                            child: ElevatedButton(
                              onPressed: authState.isLoading || _selectedDate == null
                                  ? null
                                  : _handleLogin,
                              style: ElevatedButton.styleFrom(
                                backgroundColor: const Color(0xFF1A237E),
                                disabledBackgroundColor: Colors.grey.shade300,
                                shape: RoundedRectangleBorder(
                                  borderRadius: BorderRadius.circular(12),
                                ),
                              ),
                              child: authState.isLoading
                                  ? const SizedBox(
                                      width: 22,
                                      height: 22,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2.5,
                                        valueColor: AlwaysStoppedAnimation<Color>(
                                          Colors.white,
                                        ),
                                      ),
                                    )
                                  : const Text(
                                      'Masuk',
                                      style: TextStyle(
                                        fontSize: 16,
                                        fontWeight: FontWeight.bold,
                                        letterSpacing: 1,
                                      ),
                                    ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 24),

                  // === Link Bantuan ===
                  TextButton.icon(
                    onPressed: _showKontakPengawasDialog,
                    icon: const Icon(Icons.help_outline, size: 18),
                    label: const Text('Butuh Bantuan? Hubungi Pengawas'),
                    style: TextButton.styleFrom(
                      foregroundColor: const Color(0xFF1A237E).withValues(alpha: 0.7),
                    ),
                  ),

                  const SizedBox(height: 32),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildErrorBanner(String message) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: Colors.red.shade50,
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: Colors.red.shade200),
      ),
      child: Row(
        children: [
          Icon(Icons.error_outline, color: Colors.red.shade700, size: 18),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              message,
              style: TextStyle(color: Colors.red.shade700, fontSize: 13),
            ),
          ),
        ],
      ),
    );
  }

  InputDecoration _inputDecoration({required String hint, required IconData icon}) {
    return InputDecoration(
      hintText: hint,
      hintStyle: const TextStyle(color: Colors.grey, fontSize: 14),
      prefixIcon: Icon(icon, size: 20, color: Colors.grey),
      counterText: '', // Sembunyikan counter maxLength
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: Colors.grey.shade300),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: Colors.grey.shade300),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Color(0xFF1A237E), width: 2),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: const BorderSide(color: Colors.red),
      ),
      filled: true,
      fillColor: Colors.grey.shade50,
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
    );
  }
}

// Widget helper: label input field
class _InputLabel extends StatelessWidget {
  final String text;
  const _InputLabel({required this.text});

  @override
  Widget build(BuildContext context) {
    return Text(
      text,
      style: const TextStyle(
        fontSize: 13,
        fontWeight: FontWeight.w600,
        color: Color(0xFF0D1B2A),
      ),
    );
  }
}

// Widget helper: item kontak di dialog
class _KontakItem extends StatelessWidget {
  final IconData icon;
  final String label;
  const _KontakItem({required this.icon, required this.label});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Icon(icon, size: 18, color: const Color(0xFF1A237E)),
          const SizedBox(width: 8),
          Text(label, style: const TextStyle(fontSize: 14)),
        ],
      ),
    );
  }
}
