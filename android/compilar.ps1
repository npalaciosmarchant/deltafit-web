# Genera el archivo firmado para Google Play (.aab) y uno para instalar directo (.apk).
. "$PSScriptRoot\java.ps1"
if (-not (Test-Path $clave)) { Write-Host "Primero abre 1-crear-clave.bat" -ForegroundColor Red; exit 1 }
if (-not $env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
$meta = Join-Path $PSScriptRoot "facebook-app-id.txt"
if (Test-Path $meta) { $env:FACEBOOK_APP_ID = (Get-Content $meta -Raw).Trim() }
if ($env:FACEBOOK_APP_ID -notmatch '^\d+$') { $env:FACEBOOK_APP_ID = ""; Write-Host "Aviso: falta facebook-app-id.txt. Las historias de Instagram no se abriran directo." -ForegroundColor Yellow }
function Probar-Clave {
  if (-not $env:FIRMA_CLAVE) { return $false }
  & $keytool -list -keystore $clave -alias deltafit -storepass:env FIRMA_CLAVE | Out-Null
  return $LASTEXITCODE -eq 0
}
$intentos = 0
while (-not (Probar-Clave)) {
  if ($intentos -gt 0) { Write-Host "Esa contrasena no es la de la clave. Intenta de nuevo." -ForegroundColor Red }
  if ($intentos -ge 5) { exit 1 }
  $intentos++
  $s = Read-Host "Contrasena de la clave" -AsSecureString
  $env:FIRMA_CLAVE = [Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($s))
}
Write-Host "Contrasena correcta. Compilando..." -ForegroundColor Green
$env:FIRMA_ARCHIVO = $clave
$env:NUMERO_VERSION = Get-Date -Format "yyMMddHH"
Push-Location $PSScriptRoot
& .\gradlew.bat --no-daemon bundleRelease assembleRelease
$ok = $LASTEXITCODE -eq 0
Pop-Location
Remove-Item Env:FIRMA_CLAVE
if (-not $ok) { Write-Host "No se pudo compilar. Copiale a Claude el texto en rojo." -ForegroundColor Red; exit 1 }
$salida = Split-Path $PSScriptRoot
Copy-Item "$PSScriptRoot\app\build\outputs\bundle\release\app-release.aab" "$salida\DeltaFit-$env:NUMERO_VERSION.aab"
Copy-Item "$PSScriptRoot\app\build\outputs\apk\release\app-release.apk" "$salida\DeltaFit-$env:NUMERO_VERSION.apk"
Write-Host "Listo. Quedaron en: $salida" -ForegroundColor Green
