# NEXUS TV — Android TV APK Build Guide

This folder contains the native Android TV `HOME` launcher wrapper (`com.nexustv.launcher`) that bundles the compiled web launcher inside a hardware-accelerated Android WebView with full `localStorage` persistence and official Android system intents.

## Automated APK Build via GitHub Actions

1. Push/sync this repository to GitHub (use the **GitHub** button in AI Studio chat).
2. Open your repository on GitHub and click the **Actions** tab.
3. Select **Build NEXUS TV Android APK** (runs automatically on push to `main`/`master`, or click **Run workflow**).
4. Once finished, download the artifact named **`nexus-tv-launcher-debug-apk`**, unzip it, and install `app-debug.apk` on your Android TV.

## Installing on Android TV

```bash
adb install -r app-debug.apk
```

After installation:
1. Open **NEXUS TV** on your TV.
2. Go to **Default Setup → Open Home Chooser** and select **NEXUS TV → Always**.
3. Run all 5 scenarios in **Startup Tests** on your real TV hardware before marking persistence verified.
