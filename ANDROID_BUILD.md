# Android APK Build & Signing Guide — Mana Ooru Mana Balam

This project uses **Capacitor** to package the existing React + Vite website (`dist/`) as a native Android application (`in.dattivenkayyapeta.manaoorumanabalam`) without duplicating code.

> **Important Security Note:** Never commit `*.jks`, `*.keystore`, `android/keystore.properties`, or signing passwords to Git. All of these are already ignored in `.gitignore`.

---

## 1. Prerequisites

Install once on your build machine:
1. **Android Studio** (or Android SDK Command-Line Tools) with:
   - Android SDK Platform (API 34 or 35)
   - Android SDK Build-Tools
2. **JDK 17+** (`java -version`)
3. Environment variables configured:
   - `ANDROID_HOME` pointing to your Android SDK (e.g. `C:\Users\<you>\AppData\Local\Android\Sdk`)
   - Add `%ANDROID_HOME%\platform-tools` to `PATH`

---

## 2. Generate a Release Keystore (One-Time Setup)

Keep the generated `.jks` file in a secure folder **outside** this repository (and back it up safely — Google Play and Android require the same key for future app updates).

```powershell
keytool -genkey -v -keystore "$HOME\keystores\mana-ooru-release.jks" `
  -keyalg RSA -keysize 2048 -validity 10000 `
  -alias mana-ooru-key
```

---

## 3. Configure Signing Outside Git

Create `android/keystore.properties` (this file is gitignored):

```properties
storeFile=C:\\Users\\<you>\\keystores\\mana-ooru-release.jks
storePassword=YOUR_STORE_PASSWORD
keyAlias=mana-ooru-key
keyPassword=YOUR_KEY_PASSWORD
```

`android/app/build.gradle` reads `keystore.properties` automatically when present (or environment variables `ANDROID_KEYSTORE_PATH`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` for CI builds).

---

## 4. Build & Sync the Signed Release APK

From the repository root:

```powershell
# 1. Build the latest React + Vite production bundle (including PWA assets)
npm run build

# 2. Sync web assets into the Capacitor Android project
npx cap sync android

# 3. Build the signed release APK
cd android
.\gradlew.bat assembleRelease
cd ..
```

The signed release APK will be generated at:

```text
android/app/build/outputs/apk/release/app-release.apk
```

---

## 5. Publish the APK for In-App Download

Copy the **real, signed** release APK into `public/downloads/`:

```powershell
New-Item -ItemType Directory -Force -Path "public/downloads"
Copy-Item "android/app/build/outputs/apk/release/app-release.apk" "public/downloads/mana-ooru-mana-balam.apk"
```

Then rebuild and redeploy the web app (`npm run build`). The **Install App** dialog on Android devices automatically detects `/downloads/mana-ooru-mana-balam.apk` and activates the **Download APK** button.

*(Note: `public/downloads/**` is excluded from the PWA precache in `vite.config.js` so users never download the APK just to load the website.)*

---

## 6. Verify Before Distributing

- Confirm APK signature:
  ```powershell
  & "$env:ANDROID_HOME\build-tools\<version>\apksigner.bat" verify --verbose "public/downloads/mana-ooru-mana-balam.apk"
  ```
- Install on a test Android device and verify:
  - App opens with **Mana Ooru Mana Balam** name and village emblem icon
  - Public routes (`/`, `/jobs`, `/farmers`, `/report-issue`) load and navigate properly
  - `/report-issue` photo upload works (camera / gallery picker)
  - `/admin/login` and all protected admin routes authenticate and work properly
  - Offline/poor-network errors display cleanly without exposing private cached data
