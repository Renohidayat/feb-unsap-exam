package com.febunsap.feb_unsap_exam

import android.content.Context
import android.os.Bundle
import android.os.UserManager
import android.provider.Settings
import io.flutter.embedding.android.FlutterFragmentActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel

/**
 * MainActivity.kt — Activity utama Flutter FEB UNSAP Exam
 *
 * Mengimplementasikan MethodChannel "com.febunsap.exam/security"
 * untuk menyediakan data keamanan Android ke Flutter:
 *   - isDeveloperOptionsEnabled
 *   - isUsbDebuggingEnabled
 *   - getAndroidUserId (deteksi dual apps)
 */
class MainActivity : FlutterFragmentActivity() {

    // Nama channel harus sama persis dengan yang digunakan di Dart
    private val SECURITY_CHANNEL = "com.febunsap.exam/security"

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)

        // Daftarkan MethodChannel untuk keamanan perangkat
        MethodChannel(
            flutterEngine.dartExecutor.binaryMessenger,
            SECURITY_CHANNEL
        ).setMethodCallHandler { call, result ->
            when (call.method) {

                // =========================================================
                // Cek apakah Developer Options aktif
                // Membaca Settings.Global.DEVELOPMENT_SETTINGS_ENABLED
                // =========================================================
                "isDeveloperOptionsEnabled" -> {
                    try {
                        val devOptions = Settings.Global.getInt(
                            contentResolver,
                            Settings.Global.DEVELOPMENT_SETTINGS_ENABLED,
                            0  // Default 0 = nonaktif
                        )
                        result.success(devOptions == 1)
                    } catch (e: Exception) {
                        // Jika gagal baca, asumsikan nonaktif (lebih aman)
                        result.success(false)
                    }
                }

                // =========================================================
                // Cek apakah USB Debugging aktif
                // Membaca Settings.Global.ADB_ENABLED
                // =========================================================
                "isUsbDebuggingEnabled" -> {
                    try {
                        val adbEnabled = Settings.Global.getInt(
                            contentResolver,
                            Settings.Global.ADB_ENABLED,
                            0  // Default 0 = nonaktif
                        )
                        result.success(adbEnabled == 1)
                    } catch (e: Exception) {
                        result.success(false)
                    }
                }

                // =========================================================
                // Dapatkan Android User ID untuk deteksi Dual Apps
                // userId 0 = user utama (aman)
                // userId != 0 = secondary/clone profile (mencurigakan)
                // =========================================================
                "getAndroidUserId" -> {
                    try {
                        val userManager = getSystemService(Context.USER_SERVICE) as UserManager
                        val userHandle = android.os.Process.myUserHandle()

                        // getUserSerialNumber mengembalikan serial user saat ini
                        // User utama selalu 0, dual space > 0
                        val userSerial = userManager.getSerialNumberForUser(userHandle)
                        result.success(userSerial.toInt())
                    } catch (e: Exception) {
                        // Jika tidak bisa baca, asumsikan user utama (aman)
                        result.success(0)
                    }
                }

                // =========================================================
                // Keamanan Layar & Kiosk Mode
                // =========================================================
                "enableSecureFlag" -> {
                    window.addFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
                    result.success(true)
                }
                "disableSecureFlag" -> {
                    window.clearFlags(android.view.WindowManager.LayoutParams.FLAG_SECURE)
                    result.success(true)
                }
                "startKioskMode" -> {
                    try {
                        startLockTask()
                        result.success(true)
                    } catch (e: Exception) {
                        result.error("KIOSK_ERROR", e.message, null)
                    }
                }
                "stopKioskMode" -> {
                    try {
                        stopLockTask()
                        result.success(true)
                    } catch (e: Exception) {
                        result.error("KIOSK_ERROR", e.message, null)
                    }
                }

                // =========================================================
                // Method tidak dikenal
                // =========================================================
                else -> result.notImplemented()
            }
        }
    }

    /**
     * Aktifkan Immersive Mode agar status bar dan navigation bar
     * tersembunyi saat ujian berlangsung (kiosk-like experience)
     */
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableImmersiveMode()
    }

    override fun onWindowFocusChanged(hasFocus: Boolean) {
        super.onWindowFocusChanged(hasFocus)
        if (hasFocus) {
            enableImmersiveMode()
        }
    }

    private fun enableImmersiveMode() {
        if (android.os.Build.VERSION.SDK_INT >= android.os.Build.VERSION_CODES.R) {
            window.insetsController?.let { controller ->
                controller.hide(
                    android.view.WindowInsets.Type.statusBars() or
                    android.view.WindowInsets.Type.navigationBars()
                )
                controller.systemBarsBehavior =
                    android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
            }
        } else {
            @Suppress("DEPRECATION")
            window.decorView.systemUiVisibility = (
                android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                or android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                or android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                or android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                or android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                or android.view.View.SYSTEM_UI_FLAG_FULLSCREEN
            )
        }
    }
}
