#!/usr/bin/env bash
# Prueba en un Android de verdad (emulador de GitHub): la app abre la web y la pantalla de historias responde.
set -e
APK=$1; STICKER=$(cat app/src/test/resources/sticker-chico.txt)
pantalla() { sleep "${1:-4}"; adb shell uiautomator dump /sdcard/v.xml >/dev/null; adb shell cat /sdcard/v.xml | tr '>' '\n' | grep -oE 'text="[^"]+".*bounds="[^"]+"' | sed -E 's/text="([^"]*)".*package="([^"]*)".*bounds="([^"]*)".*/  \2 | \1 | \3/' || true; }
arriba() { adb shell dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity"; }
historia() { adb shell "am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d deltafit://sticker --es img $STICKER cl.deltafit.app" >/dev/null; }
tocar() { # toca el centro del botón con ese texto
  B=$(adb shell cat /sdcard/v.xml | tr '>' '\n' | grep "text=\"$1\"" | grep -oE 'bounds="[^"]+"' | grep -oE '[0-9]+' | tr '\n' ' '); set -- $B; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); }
adb install -r "$APK"; adb shell wm size
echo "== Historia"; historia; V=$(pantalla); echo "$V"; arriba
for t in "Tu historia" "Sacar foto" "Elegir de la galería" "Seguir sin foto"; do grep -q "$t" <<<"$V"; done
echo "== Sacar foto"; tocar "Sacar foto"; sleep 5; arriba; adb shell input keyevent BACK; sleep 2; arriba
echo "== Galería"; adb shell am force-stop cl.deltafit.app; historia; pantalla >/dev/null; tocar "Elegir de la galería"; sleep 5; arriba; adb shell input keyevent BACK
echo "== Sin Instagram: menú para compartir"; adb shell am force-stop cl.deltafit.app; historia; pantalla >/dev/null; tocar "Seguir sin foto"; sleep 4; arriba; adb shell input keyevent BACK
echo "== Abrir la app"; adb logcat -c; adb shell monkey -p cl.deltafit.app -c android.intent.category.LAUNCHER 1 >/dev/null; sleep 15; arriba; pantalla 5
adb logcat -d | grep -E "android.intent.action.VIEW.*deltafit" | head -3 || true
echo "== Caídas"; ! adb logcat -d -b crash | grep -A12 "cl.deltafit.app"
