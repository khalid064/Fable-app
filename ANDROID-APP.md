# FABLE Android App

FABLE uses Capacitor to package the existing Next.js static export as an Android application.

## App identity

- App name: FABLE
- Android application ID: `com.khalid064.fable`
- Web assets: `out/`

## Build

The GitHub Actions workflow at `.github/workflows/android-apk.yml` builds a debug APK when code is pushed to `main` or `android-apk`, or when the workflow is started manually.

After a successful workflow run:

1. Open the repository's **Actions** tab.
2. Open **Build FABLE Android APK**.
3. Open the completed run.
4. Download the **FABLE-Android-APK** artifact.

The artifact contains `app-debug.apk`. It is an installable test build, not a signed production release.

## Local build

Requirements: Node.js 24, Java 21, Android Studio and Android SDK.

```bash
npm install
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

The APK is created at:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

Whenever the web app changes, rebuild it and run `npx cap sync android` before building the APK again.
