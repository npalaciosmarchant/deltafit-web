# Delta Fit — App de Android

Abre `www.deltafit.cl/app/` a pantalla completa dentro de una app (Trusted Web Activity). Lo que se publica en la web aparece en la app sin reinstalar.
Lo nativo es la pantalla **Tu historia** (`HistoriaActivity`): recibe el sticker, deja sacar o elegir la foto y entrega todo a las historias de Instagram.

## Compilar
GitHub lo hace solo (`.github/workflows/android.yml`) cuando cambia esta carpeta. El APK de prueba queda en Actions → App Android → Artifacts.

## Secrets de GitHub
- `FACEBOOK_APP_ID`: identificador de la app creada en developers.facebook.com. Instagram lo exige para abrir historias. Sin él, la app ofrece el menú normal para compartir.

## Versión firmada para Google Play (en Windows, igual que MiLift)
1. `1-crear-clave.bat`, una sola vez: crea `clave-delta-fit` junto a esta carpeta. Respáldala fuera del PC; nunca va al repositorio.
2. `facebook-app-id.txt`, en esta carpeta: solo el número del identificador de la app de Meta.
3. `2-compilar.bat`: deja el `.aab` (Google Play) y el `.apk` (instalar directo) junto a esta carpeta. El número de versión sale de la fecha y hora.

## Pendiente
Huellas SHA-256 en `public/.well-known/assetlinks.json` de la página: la de `certificado.pem` y la de Google (Play Console → Firma de apps). Sin ellas, la app muestra la barra con la dirección.
