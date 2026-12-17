#!/usr/bin/env bash
# Prueba en un Android de verdad (emulador de GitHub): la app abre la web y la pantalla de historias responde.
set -e
APK=$1; STICKER=$(cat app/src/test/resources/sticker-chico.txt)
pantalla() { sleep "${1:-4}"; adb shell rm -f /sdcard/v.xml; for _ in 1 2 3; do adb shell uiautomator dump /sdcard/v.xml >/dev/null 2>&1 && break; sleep 5; done; adb shell cat /sdcard/v.xml | tr '>' '\n' | grep -oE 'text="[^"]+".*bounds="[^"]+"' | sed -E 's/text="([^"]*)".*package="([^"]*)".*bounds="([^"]*)".*/  \2 | \1 | \3/' || true; }
arriba() { adb shell dumpsys activity activities | grep -m1 -E "topResumedActivity|mResumedActivity|mFocusedActivity"; }
historia() { adb shell "am start -W -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d deltafit://sticker --es img $STICKER cl.deltafit.app" >/dev/null; }
insistir() { # abre algo hasta que aparece un texto: el emulador de GitHub es lento
  local busca=$1 v; shift; for _ in 1 2 3 4; do adb shell "$*" >/dev/null; v=$(pantalla 20); echo "$v"; grep -qi "$busca" <<<"$v" && return; done; return 1; }
tocar() { # toca el centro del botón con ese texto
  B=$(adb shell cat /sdcard/v.xml | tr '>' '\n' | grep "text=\"$1\"" | grep -oE 'bounds="[^"]+"' | grep -oE '[0-9]+' | tr '\n' ' '); set -- $B; adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); }
adb shell settings put global hide_error_dialogs 1; sleep 20
adb install -r "$APK"; adb shell wm size
echo "== Historia"; historia; V=$(pantalla); echo "$V"; arriba
for t in "Tu historia" "Sacar foto" "Elegir de la galería" "Seguir sin foto"; do grep -q "$t" <<<"$V"; done
echo "== Sacar foto"; tocar "Sacar foto"; sleep 5; arriba; adb shell input keyevent BACK; sleep 2; arriba
echo "== Galería"; adb shell am force-stop cl.deltafit.app; historia; pantalla >/dev/null; tocar "Elegir de la galería"; sleep 5; arriba; adb shell input keyevent BACK
echo "== Sin Instagram: menú para compartir"; adb shell am force-stop cl.deltafit.app; historia; pantalla >/dev/null; tocar "Seguir sin foto"; sleep 4; arriba; adb shell input keyevent BACK
[ -n "$SOLO_NATIVO" ] && { echo "== Caídas"; ! adb logcat -d -b crash | grep -A12 "cl.deltafit.app"; exit; }
# Chrome sin pantallas de bienvenida
adb shell pm grant com.android.chrome android.permission.POST_NOTIFICATIONS
adb shell am set-debug-app --persistent com.android.chrome
adb shell 'echo "chrome --disable-fre --no-first-run --no-default-browser-check" > /data/local/tmp/chrome-command-line'
echo "== Sticker de tamaño real, desde una página en Chrome"
W=$(mktemp -d); { echo '<meta name=viewport content="width=device-width"><button style="width:100%;height:60vh;font-size:40px" onclick="location.href=this.dataset.e" data-e="'; cat app/src/test/resources/enlace.txt; echo '">COMPARTIR</button>'; } | tr -d '\n' > "$W/index.html"
python3 -m http.server 8099 -d "$W" >/dev/null 2>&1 & SERVIDOR=$!
adb shell am force-stop cl.deltafit.app; insistir COMPARTIR am start -a android.intent.action.VIEW -d http://10.0.2.2:8099/ com.android.chrome
adb shell input tap 540 1000; V=$(pantalla 6); echo "$V"; arriba; kill $SERVIDOR
grep -q "Sacar foto" <<<"$V"
echo "== Abrir la app"; adb shell am force-stop cl.deltafit.app; adb shell am force-stop com.android.chrome; insistir "Entrar" am start -n cl.deltafit.app/.InicioActivity; arriba
echo "== Caídas"; ! adb logcat -d -b crash | grep -A12 "cl.deltafit.app"
