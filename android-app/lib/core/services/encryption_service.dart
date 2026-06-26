import 'package:encrypt/encrypt.dart' as encrypt;

class EncryptionService {
  // Sebaiknya key ini dihasilkan secara dinamis dan disimpan di flutter_secure_storage.
  // Untuk keperluan exam, kita akan menggunakan key statis sementara (contoh saja).
  // Di production, gunakan key yang di-generate dan aman.
  static final _key = encrypt.Key.fromUtf8('my32lengthsupersecretnooneknows1');
  static final _iv = encrypt.IV.fromLength(16);
  static final _encrypter = encrypt.Encrypter(encrypt.AES(_key, mode: encrypt.AESMode.gcm));

  /// Enkripsi teks (contoh: JSON string dari data jawaban)
  static String encryptData(String plainText) {
    try {
      final encrypted = _encrypter.encrypt(plainText, iv: _iv);
      return encrypted.base64;
    } catch (e) {
      print('Encryption error: $e');
      return plainText; // Fallback untuk mencegah crash jika gagal
    }
  }

  /// Dekripsi teks
  static String decryptData(String encryptedText) {
    try {
      final encrypted = encrypt.Encrypted.fromBase64(encryptedText);
      return _encrypter.decrypt(encrypted, iv: _iv);
    } catch (e) {
      print('Decryption error: $e');
      return encryptedText; // Fallback jika gagal
    }
  }
}
