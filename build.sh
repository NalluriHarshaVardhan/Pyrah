#!/usr/bin/env bash
# Pyrah manual build (no Gradle): aapt2 + javac + d8 + zipalign + apksigner.
# Requirements: JDK 17 and Android SDK build-tools 34 + platform android-34.
# Override locations with JAVA_HOME / ANDROID_SDK if needed.
set -euo pipefail
cd "$(dirname "$0")"

JAVA_HOME="${JAVA_HOME:-$HOME/workspace/tools/jdk}"
ANDROID_SDK="${ANDROID_SDK:-$HOME/workspace/tools/android-sdk}"
BT="$ANDROID_SDK/build-tools/34.0.0"
ANDROID_JAR="$ANDROID_SDK/platforms/android-34/android.jar"
# Debug keystore lives OUTSIDE the repo and is never committed.
KEYSTORE="${PYRAH_KEYSTORE:-$HOME/.android/pyrah-debug.keystore}"

export JAVA_HOME
export PATH="$JAVA_HOME/bin:$PATH"

rm -rf build
mkdir -p build/compiled build/classes build/dex

echo "== aapt2 compile =="
"$BT/aapt2" compile --dir app/src/main/res -o build/compiled

echo "== aapt2 link =="
"$BT/aapt2" link \
  -o build/unsigned.apk \
  -I "$ANDROID_JAR" \
  --manifest app/src/main/AndroidManifest.xml \
  -A app/src/main/assets \
  build/compiled/*.flat

echo "== javac =="
javac -encoding UTF-8 -source 8 -target 8 -classpath "$ANDROID_JAR" -d build/classes \
  app/src/main/java/com/pyrah/app/*.java

echo "== d8 =="
"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 --output build/dex \
  $(find build/classes -name '*.class')

echo "== package dex =="
(cd build/dex && zip -q ../unsigned.apk classes.dex)

echo "== zipalign =="
"$BT/zipalign" -f 4 build/unsigned.apk build/aligned.apk

if [ ! -f "$KEYSTORE" ]; then
  echo "== generating debug keystore (outside repo): $KEYSTORE =="
  mkdir -p "$(dirname "$KEYSTORE")"
  keytool -genkeypair -v -keystore "$KEYSTORE" -storepass android -keypass android \
    -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 \
    -dname "CN=Android Debug,O=Android,C=US"
fi

echo "== apksigner sign (debug) =="
"$BT/apksigner" sign --ks "$KEYSTORE" --ks-pass pass:android --key-pass pass:android \
  --out build/Pyrah.apk build/aligned.apk

echo "== apksigner verify =="
"$BT/apksigner" verify --verbose build/Pyrah.apk
"$BT/aapt2" dump badging build/Pyrah.apk > build/badging.txt
sed -n '1,5p' build/badging.txt
ls -lh build/Pyrah.apk
sha256sum build/Pyrah.apk
echo "DONE: build/Pyrah.apk"
