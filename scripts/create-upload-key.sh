#!/usr/bin/env bash
# Creates your permanent Android upload key and prints it as base64 for GitHub.
# Requires keytool (bundled with Android Studio and any Java JDK).
# KEEP spark-upload.jks AND ITS PASSWORD SAFE. If you lose them, future APKs
# cannot install over the existing app.
set -euo pipefail
OUT="${1:-spark-upload.jks}"
if [ -e "$OUT" ]; then echo "$OUT already exists; refusing to overwrite your key." >&2; exit 1; fi
keytool -genkeypair -v -storetype PKCS12 -keystore "$OUT" -alias spark \
  -keyalg RSA -keysize 2048 -validity 10000 \
  -dname "CN=Spark, OU=Spark, O=Spark, C=IN"
base64 < "$OUT" | tr -d '\n' > "$OUT.base64.txt"
echo
echo "Created $OUT and $OUT.base64.txt"
echo "GitHub secrets: SPARK_KEYSTORE_BASE64 = contents of $OUT.base64.txt"
echo "                SPARK_KEY_ALIAS = spark"
echo "                SPARK_KEYSTORE_PASSWORD and SPARK_KEY_PASSWORD = the password you just typed"
