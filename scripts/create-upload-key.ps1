# Windows PowerShell version. Creates your permanent Android upload key and
# copies its base64 text to the clipboard for the GitHub secret.
# keytool ships with Android Studio, e.g.:
#   & "C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe"
# KEEP spark-upload.jks AND ITS PASSWORD SAFE.
param([string]$Out = "spark-upload.jks", [string]$Keytool = "keytool")
if (Test-Path $Out) { Write-Error "$Out already exists; refusing to overwrite your key."; exit 1 }
& $Keytool -genkeypair -v -storetype PKCS12 -keystore $Out -alias spark `
  -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Spark, OU=Spark, O=Spark, C=IN"
$b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path $Out)))
Set-Content -Path "$Out.base64.txt" -Value $b64 -NoNewline
Set-Clipboard -Value $b64
Write-Host "Created $Out. Base64 copied to clipboard (also saved to $Out.base64.txt)."
Write-Host "GitHub secrets: SPARK_KEYSTORE_BASE64 (paste), SPARK_KEY_ALIAS = spark,"
Write-Host "SPARK_KEYSTORE_PASSWORD and SPARK_KEY_PASSWORD = the password you typed."
