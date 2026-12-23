#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"
: "${ANDROID_HOME:?Définir ANDROID_HOME}"
: "${TERRIER_KEYSTORE:?Fichier PKCS12 de signature requis}"
: "${TERRIER_PASSWORD_FILE:?Fichier de mot de passe requis}"
tools="${ANDROID_BUILD_TOOLS:-$ANDROID_HOME/build-tools/36.0.0}"
platform="$ANDROID_HOME/platforms/android-36/android.jar"
out="$PWD/build"
mkdir -p "$out"
tmp="$(mktemp -d "$out/pack.XXXXXXXX")"
trap 'rm -rf -- "$tmp"' EXIT
mkdir -p "$tmp/assets" "$tmp/classes" "$tmp/dex"
apk="$out/Terrier-1.0.0.apk"
(cd .. && npm run build)
cp ../dist/Terrier.html "$tmp/assets/Terrier.html"

"$tools/aapt2" compile --dir res -o "$tmp/res.zip"
# TERRIER_ID installs a build signed with another key beside the original game.
"$tools/aapt2" link -I "$platform" ${TERRIER_ID:+--rename-manifest-package "$TERRIER_ID"} --manifest AndroidManifest.xml \
  -A "$tmp/assets" -o "$tmp/app.apk" "$tmp/res.zip"
java -m jdk.compiler/com.sun.tools.javac.Main -encoding UTF-8 -source 8 -target 8 \
  -Xlint:-options -bootclasspath "$platform:$tools/core-lambda-stubs.jar" \
  -d "$tmp/classes" src/GardenActivity.java src/GardenLink.java
"$tools/d8" --release --min-api 26 --lib "$platform" --output "$tmp/dex" \
  "$tmp/classes/com/julienots/terrier/"*.class
(cd "$tmp/dex" && zip -q -X "$tmp/app.apk" classes.dex)
"$tools/zipalign" -f -P 16 4 "$tmp/app.apk" "$tmp/aligned.apk"
"$tools/apksigner" sign --ks "$TERRIER_KEYSTORE" --ks-key-alias terrier \
  --ks-pass "file:$TERRIER_PASSWORD_FILE" \
  --v4-signing-enabled false --out "$tmp/signed.apk" "$tmp/aligned.apk"
"$tools/zipalign" -c -P 16 4 "$tmp/signed.apk"
"$tools/apksigner" verify --verbose --print-certs "$tmp/signed.apk"
unzip -p "$tmp/signed.apk" assets/Terrier.html | cmp - ../dist/Terrier.html
mv "$tmp/signed.apk" "$apk"
sha256sum "$apk"
