# Android app

A Trusted Web Activity: it opens https://tuloza.vercel.app full screen in the phone's browser engine, so a change to the site reaches the app without a new upload. Package name `com.tuloza.app`, target API 36.

- **Site link:** `public/.well-known/assetlinks.json` lists the certificates that may open the site without an address bar. It needs the upload key and, once the app is on Google Play, the *app signing key* from Play Console (Test and release > App integrity).
- **Build:** JDK 17 and Android SDK 36, then `./gradlew bundleRelease assembleRelease`. The result is unsigned; sign the `.aab` with `jarsigner` and the `.apk` with `apksigner`, alias `tuloza`.
- **The signing key is not in this repository.** Never commit it.
- **New upload:** raise `versionCode` and `versionName` in `app/build.gradle`.
- **New address:** change `hostName`, the share address and `webManifestUrl` in `app/build.gradle` and `assetStatements` in `app/src/main/res/values/strings.xml`.
