#!/usr/bin/env bash
# Builds and signs the Life Desk APK with the Android build tools and a JDK, no Gradle.
set -euo pipefail

ROOT=/downloads/lifedesk
BT=${BT:-/tmp/sdk/android-14}
PLAT=${PLAT:-/tmp/sdk/android-34/android.jar}
export JAVA_HOME=${JAVA_HOME:-/tmp/jdk}
export PATH="$JAVA_HOME/bin:$PATH"

OUT=$ROOT/build
VNAME=1.5.18
VCODE=43
NAME=lifedesk-$VNAME.apk
rm -rf "$OUT"
mkdir -p "$OUT/gen" "$OUT/classes" "$OUT/dex"

# 1. bundle the web assets into the apk
rm -rf "$ROOT/android/assets"
mkdir -p "$ROOT/android/assets"
cp "$ROOT"/app/* "$ROOT/android/assets/"

cd "$ROOT/android"

# 2. resources
"$BT/aapt2" compile --dir res -o "$OUT/res.zip"
"$BT/aapt2" link -o "$OUT/unsigned.apk" \
    -I "$PLAT" \
    --manifest AndroidManifest.xml \
    -A assets \
    --java "$OUT/gen" \
    --min-sdk-version 26 \
    --target-sdk-version 34 \
    --version-code "$VCODE" \
    --version-name "$VNAME" \
    "$OUT/res.zip"

# 3. java
javac --release 8 -encoding UTF-8 -nowarn -classpath "$PLAT" -d "$OUT/classes" \
    $(find "$OUT/gen" java -name '*.java')

# 4. dex
"$BT/d8" --lib "$PLAT" --min-api 26 --output "$OUT/dex" \
    $(find "$OUT/classes" -name '*.class')

cd "$OUT/dex"
zip -q -X "$OUT/unsigned.apk" classes.dex
cd "$ROOT/android"

# 5. align
"$BT/zipalign" -f 4 "$OUT/unsigned.apk" "$OUT/aligned.apk"

# 6. sign with the app's own key, kept so later versions install over this one
KEYDIR=$ROOT/keys
mkdir -p "$KEYDIR"
chmod 700 "$KEYDIR"
if [ ! -f "$KEYDIR/store.pass" ]; then
    head -c 24 /dev/urandom | base64 | tr -d '\n=+/' > "$KEYDIR/store.pass"
    chmod 600 "$KEYDIR/store.pass"
fi
PW=$(cat "$KEYDIR/store.pass")
if [ ! -f "$KEYDIR/lifedesk.jks" ]; then
    keytool -genkeypair -keystore "$KEYDIR/lifedesk.jks" -alias lifedesk \
        -keyalg RSA -keysize 2048 -validity 10000 \
        -dname "CN=Life Desk, OU=Personal, O=Mohamed Brollosy, L=Cairo, C=EG" \
        -storepass "$PW" -keypass "$PW" >/dev/null 2>&1
fi

"$BT/apksigner" sign --ks "$KEYDIR/lifedesk.jks" --ks-key-alias lifedesk \
    --ks-pass "pass:$PW" --key-pass "pass:$PW" \
    --v1-signing-enabled true --v2-signing-enabled true \
    --out "$OUT/$NAME" "$OUT/aligned.apk"

"$BT/apksigner" verify --print-certs "$OUT/$NAME" | head -5
ls -la "$OUT/$NAME"
