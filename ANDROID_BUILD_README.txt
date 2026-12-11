ARKANA: SHATTERED REALMS — Android APK packaging

This project is configured for a native Android wrapper using Capacitor.
The built web app is bundled inside the Android app (webDir=dist), so the game UI can launch without a website/server.
The game's own code may still call online APIs or fetch remote resources; those features must be removed or replaced to guarantee full offline gameplay.

On a PC with Android Studio and Android SDK:
1. npm install
2. npm run build
3. npx cap add android
4. npx cap sync android
5. npx cap open android
6. In Android Studio: Build > Build Bundle(s) / APK(s) > Build APK(s)
7. Copy app-debug.apk to your Android phone and install it.

This ZIP is Android-ready source, not a compiled APK. APK compilation needs Android SDK/build tools.
