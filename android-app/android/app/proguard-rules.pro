# Proguard rules untuk FEB UNSAP Exam
# Pertahankan class-class yang penting

# Flutter
-keep class io.flutter.** { *; }
-keep class io.flutter.plugins.** { *; }

# Firebase
-keep class com.google.firebase.** { *; }
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.firebase.**

# Local Auth (biometrik)
-keep class androidx.biometric.** { *; }

# Google Maps
-keep class com.google.android.gms.maps.** { *; }

# Jailbreak Detection
-keep class com.scottyab.rootbeer.** { *; }

# Kotlin coroutines
-keepnames class kotlinx.coroutines.internal.MainDispatcherFactory {}
-keepnames class kotlinx.coroutines.CoroutineExceptionHandler {}

# Pertahankan Annotation
-keepattributes *Annotation*
-keepattributes SourceFile,LineNumberTable

# Ignore missing Play Core classes
-dontwarn com.google.android.play.core.**
