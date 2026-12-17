# Busca Java: el mismo que usa MiLift o el de Android Studio.
$opciones = @($env:JAVA_HOME) + @(Get-ChildItem "$env:USERPROFILE\.jdks" -Directory -ErrorAction SilentlyContinue | ForEach-Object { $_.FullName }) + @("$env:ProgramFiles\Android\Android Studio\jbr")
$env:JAVA_HOME = $opciones | Where-Object { $_ -and (Test-Path "$_\bin\keytool.exe") } | Select-Object -First 1
if (-not $env:JAVA_HOME) { Write-Host "No encontre Java. Instala Android Studio." -ForegroundColor Red; exit 1 }
$keytool = "$env:JAVA_HOME\bin\keytool.exe"
$carpeta = Join-Path (Split-Path $PSScriptRoot) "clave-delta-fit"
$clave = Join-Path $carpeta "delta-fit.jks"
