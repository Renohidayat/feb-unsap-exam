import 'package:flutter/material.dart';

void showKontakPengawasDialog(BuildContext context) {
  showDialog(
    context: context,
    builder: (context) => AlertDialog(
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
      title: const Row(
        children: [
          Icon(Icons.support_agent, color: Color(0xFF090722)),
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
          _KontakItem(icon: Icons.phone, label: '0853-1565-4194'),
          _KontakItem(icon: Icons.location_on, label: 'Meja pengawas di depan ruangan'),
        ],
      ),
      actions: [
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: const Text(
            'Tutup',
            style: TextStyle(color: Color(0xFF090722), fontWeight: FontWeight.bold),
          ),
        ),
      ],
    ),
  );
}

class _KontakItem extends StatelessWidget {
  final IconData icon;
  final String label;

  const _KontakItem({
    required this.icon,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12.0),
      child: Row(
        children: [
          Container(
            padding: const EdgeInsets.all(8),
            decoration: BoxDecoration(
              color: const Color(0xFF090722).withValues(alpha: 0.1),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(icon, size: 20, color: const Color(0xFF090722)),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Text(
              label,
              style: const TextStyle(fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }
}
