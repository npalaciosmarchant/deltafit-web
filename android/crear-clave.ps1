# Crea la clave que identifica la app Delta Fit. Se hace una sola vez.
. "$PSScriptRoot\java.ps1"
if (Test-Path $clave) { Write-Host "La clave ya existe: $clave"; exit 0 }
New-Item -ItemType Directory -Force $carpeta | Out-Null
$pem = Join-Path $carpeta "certificado.pem"
$fija = @(); if ($env:FIRMA_CLAVE) { $fija = @("-storepass", $env:FIRMA_CLAVE) }
Write-Host "Inventa una contrasena (minimo 6 caracteres) y guardala. Al escribir no se ve nada: es normal." -ForegroundColor Yellow
& $keytool -genkeypair -keystore $clave -storetype PKCS12 -alias deltafit -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Delta Fit, O=Delta Fit, C=CL" @fija
if (-not (Test-Path $clave)) { Write-Host "No se creo la clave. Intenta de nuevo." -ForegroundColor Red; exit 1 }
Write-Host "Escribela una vez mas para sacar el certificado publico." -ForegroundColor Yellow
& $keytool -exportcert -rfc -keystore $clave -alias deltafit -file $pem @fija
if (-not (Test-Path $pem)) { Write-Host "La clave se creo, pero falto el certificado. Avisale a Claude." -ForegroundColor Red; exit 1 }
Write-Host "Listo. Respalda esta carpeta fuera del PC: $carpeta" -ForegroundColor Green
