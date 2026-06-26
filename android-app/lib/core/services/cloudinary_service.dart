// ============================================================
// cloudinary_service.dart — Service untuk integrasi Cloudinary
// Menangani unggah berkas (gambar/foto) menggunakan REST API
// ============================================================

import 'dart:convert';
import 'dart:io';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:http/http.dart' as http;

/// Service untuk menangani unggahan media ke Cloudinary
class CloudinaryService {
  // === KONFIGURASI CLOUDINARY ===
  // Ganti nilai ini dengan detail akun Cloudinary Anda
  // Disarankan untuk menggunakan Environment Config/DotEnv untuk keamanan produksi
  static const String _cloudName = 'djd8wpxuu'; // Ganti dengan Cloud Name Anda
  static const String _uploadPreset = 'uas_exam_preset'; // Ganti dengan Upload Preset Unsigned Anda

  /// Mengunggah gambar ke Cloudinary menggunakan Unsigned Upload.
  /// Menerima parameter [imageFile] berupa objek File lokal.
  /// Mengembalikan [String] URL publik jika berhasil, atau [null] jika gagal.
  Future<String?> uploadImage(File imageFile) async {
    final url = Uri.parse('https://api.cloudinary.com/v1_1/$_cloudName/image/upload');

    try {
      // Membuat request multipart
      final request = http.MultipartRequest('POST', url)
        ..fields['upload_preset'] = _uploadPreset
        ..fields['folder'] = 'feb_unsap_exam' // Menyimpan di folder khusus
        ..files.add(await http.MultipartFile.fromPath('file', imageFile.path));

      debugPrint('[CloudinaryService] Mulai mengunggah berkas: ${imageFile.path}');
      
      // Mengirim request
      final response = await request.send();
      final responseData = await http.Response.fromStream(response);

      if (response.statusCode == 200 || response.statusCode == 201) {
        final decodedData = json.decode(responseData.body);
        final secureUrl = decodedData['secure_url'] as String?;
        debugPrint('[CloudinaryService] Unggah berhasil. URL: $secureUrl');
        return secureUrl;
      } else {
        debugPrint('[CloudinaryService] Gagal mengunggah berkas. Status: ${response.statusCode}');
        debugPrint('Respon Error: ${responseData.body}');
        return null;
      }
    } catch (e) {
      debugPrint('[CloudinaryService] ERROR saat mengunggah berkas ke Cloudinary: $e');
      return null;
    }
  }
}

/// Provider global untuk CloudinaryService
final cloudinaryServiceProvider = Provider<CloudinaryService>((ref) {
  return CloudinaryService();
});
