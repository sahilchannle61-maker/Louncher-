# Keep JS bridge methods exposed to WebView
-keepattributes *Annotation*
-keepclassmembers class com.nexustv.launcher.MainActivity$NexusBridge {
    @android.webkit.JavascriptInterface <methods>;
}
