# Keep Gson model classes and annotations
-keepattributes Signature
-keepattributes *Annotation*
-keep class com.aetrix.ai.data.model.** { *; }
-keep class com.aetrix.ai.network.** { *; }
-keepclassmembers class * {
    @com.google.gson.annotations.SerializedName <fields>;
}

# OkHttp
-dontwarn okhttp3.**
-dontwarn okio.**
