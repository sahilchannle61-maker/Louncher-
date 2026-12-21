package com.nexustv.launcher

import android.annotation.SuppressLint
import android.app.role.RoleManager
import android.content.ActivityNotFoundException
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.KeyEvent
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.appcompat.app.AppCompatActivity
import androidx.webkit.WebViewAssetLoader

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val assetLoader = WebViewAssetLoader.Builder()
            .addPathHandler("/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()

        webView = WebView(this).apply {
            setBackgroundColor(0xFF050608.toInt())
            isFocusable = true
            isFocusableInTouchMode = true

            settings.apply {
                javaScriptEnabled = true
                domStorageEnabled = true
                databaseEnabled = true
                mediaPlaybackRequiresUserGesture = false
                cacheMode = WebSettings.LOAD_DEFAULT
                useWideViewPort = true
                loadWithOverviewMode = true
                setSupportZoom(false)
            }

            addJavascriptInterface(NexusBridge(), "NexusAndroidBridge")

            webViewClient = object : WebViewClient() {
                override fun shouldInterceptRequest(
                    view: WebView,
                    request: WebResourceRequest
                ): WebResourceResponse? {
                    return assetLoader.shouldInterceptRequest(request.url)
                }
            }
        }

        setContentView(webView)
        webView.loadUrl("https://appassets.androidplatform.net/index.html")
        webView.requestFocus()
    }

    override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
        // Never allow BACK button to close a persistent HOME launcher
        if (keyCode == KeyEvent.KEYCODE_BACK) {
            webView.evaluateJavascript(
                "window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));",
                null
            )
            return true
        }
        return super.onKeyDown(keyCode, event)
    }

    inner class NexusBridge {

        @JavascriptInterface
        fun isDefaultLauncher(): Boolean {
            val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
            val resolved = packageManager.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
            return resolved?.activityInfo?.packageName == packageName
        }

        @JavascriptInterface
        fun openHomeChooser(): Boolean {
            return try {
                val intent = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    val roleManager = getSystemService(RoleManager::class.java)
                    if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                        roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME)
                    } else {
                        Intent(Settings.ACTION_HOME_SETTINGS)
                    }
                } else {
                    Intent(Settings.ACTION_HOME_SETTINGS)
                }
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                startActivity(intent)
                true
            } catch (_: Exception) {
                startSafe(Intent(Settings.ACTION_HOME_SETTINGS))
            }
        }

        @JavascriptInterface
        fun openSystemSettings(key: String): Boolean {
            val action = when (key) {
                "wifi" -> Settings.ACTION_WIFI_SETTINGS
                "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS
                "display" -> Settings.ACTION_DISPLAY_SETTINGS
                "sound" -> Settings.ACTION_SOUND_SETTINGS
                "storage" -> Settings.ACTION_INTERNAL_STORAGE_SETTINGS
                "device-info" -> Settings.ACTION_DEVICE_INFO_SETTINGS
                "apps" -> Settings.ACTION_MANAGE_ALL_APPLICATIONS_SETTINGS
                "date-time" -> Settings.ACTION_DATE_SETTINGS
                "sleep" -> Settings.ACTION_DREAM_SETTINGS
                else -> Settings.ACTION_SETTINGS
            }
            return startSafe(Intent(action)) || startSafe(Intent(Settings.ACTION_SETTINGS))
        }

        @JavascriptInterface
        fun openApp(pkg: String): Boolean {
            val leanback = packageManager.getLeanbackLaunchIntentForPackage(pkg)
            val launch = leanback ?: packageManager.getLaunchIntentForPackage(pkg)
            return if (launch != null) {
                startSafe(launch)
            } else {
                false
            }
        }

        @JavascriptInterface
        fun openExternalUrl(url: String): Boolean {
            if (!url.startsWith("https://")) return false
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
            return startSafe(intent)
        }

        private fun startSafe(intent: Intent): Boolean {
            return try {
                intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                startActivity(intent)
                true
            } catch (_: ActivityNotFoundException) {
                false
            } catch (_: SecurityException) {
                false
            }
        }
    }
}
