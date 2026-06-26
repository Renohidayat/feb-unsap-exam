import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'dart:ui' as ui;
import 'dart:math' as math;

class WatermarkOverlay extends StatelessWidget {
  final String nama;
  final String nim;

  const WatermarkOverlay({
    super.key,
    required this.nama,
    required this.nim,
  });

  @override
  Widget build(BuildContext context) {
    // Tanggal dan jam yang statis atau diperbarui secara real-time.
    // Untuk performa, bisa dibiarkan tidak real-time jika hanya untuk watermark,
    // atau di-update periodic jika diperlukan.
    final now = DateTime.now();
    final tanggal = DateFormat('dd MMM yyyy').format(now);
    final jam = DateFormat('HH:mm').format(now);
    final text = '$nama · $nim · $tanggal · $jam WIB  ';

    return IgnorePointer(
      child: Opacity(
        opacity: 0.08,
        child: LayoutBuilder(
          builder: (context, constraints) {
            // Gunakan list view / wrap untuk repeat, atau gunakan custom painter.
            // Custom Painter lebih efisien untuk watermark berulang.
            return CustomPaint(
              size: Size(constraints.maxWidth, constraints.maxHeight),
              painter: WatermarkPainter(text: text),
            );
          },
        ),
      ),
    );
  }
}

class WatermarkPainter extends CustomPainter {
  final String text;

  WatermarkPainter({required this.text});

  @override
  void paint(Canvas canvas, Size size) {
    final textStyle = const TextStyle(
      color: Colors.black,
      fontSize: 18,
      fontWeight: FontWeight.bold,
    );
    final textSpan = TextSpan(text: text, style: textStyle);
    final textPainter = TextPainter(
      text: textSpan,
      textDirection: ui.TextDirection.ltr,
    );

    textPainter.layout();

    final double stepX = textPainter.width * 1.5;
    final double stepY = textPainter.height * 4;

    canvas.save();
    // Putar canvas 45 derajat (dalam radian)
    // Titik pusat rotasi disesuaikan agar menutupi seluruh layar
    canvas.translate(size.width / 2, size.height / 2);
    canvas.rotate(-math.pi / 4);
    canvas.translate(-size.width, -size.height);

    for (double x = -size.width; x < size.width * 2; x += stepX) {
      for (double y = -size.height; y < size.height * 2; y += stepY) {
        textPainter.paint(canvas, Offset(x, y));
      }
    }

    canvas.restore();
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) {
    return false;
  }
}
