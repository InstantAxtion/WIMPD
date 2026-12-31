#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
: "${ANDROID_HOME:?Set ANDROID_HOME to your SDK with platform 35 and build-tools 35.0.0}"
bt="$ANDROID_HOME/build-tools/35.0.0"
platform="$ANDROID_HOME/platforms/android-35/android.jar"
src=app/src/main
out=$(mktemp -d)
trap 'rm -rf "$out"' EXIT
mkdir -p build "$out"/{classes,dex,gen}
"$bt/aapt2" compile --dir "$src/res" -o "$out/res.zip"
"$bt/aapt2" link -I "$platform" -o "$out/base.apk" --manifest "$src/AndroidManifest.xml" \
  --min-sdk-version 26 --target-sdk-version 35 -A "$src/assets" --java "$out/gen" "$out/res.zip"
javac --release 11 -classpath "$platform" -d "$out/classes" $(find "$src/java" "$out/gen" -name '*.java')
jar cf "$out/app.jar" -C "$out/classes" .
"$bt/d8" --min-api 26 --lib "$platform" --output "$out/dex" "$out/app.jar"
jar uf "$out/base.apk" -C "$out/dex" classes.dex
"$bt/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
if [[ -z "${WIMPD_KEYSTORE:-}" ]]; then
  export WIMPD_KEYSTORE=build/debug.p12 WIMPD_PASSWORD=android
  if [[ ! -f "$WIMPD_KEYSTORE" ]]; then
    keytool -genkeypair -keystore "$WIMPD_KEYSTORE" -storepass:env WIMPD_PASSWORD -alias debug \
      -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug"
  fi
fi
"$bt/apksigner" sign --ks "$WIMPD_KEYSTORE" --ks-pass env:WIMPD_PASSWORD --out build/WIMPD.apk "$out/aligned.apk"
"$bt/apksigner" verify --verbose --print-certs build/WIMPD.apk
