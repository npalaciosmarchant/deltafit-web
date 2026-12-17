# Delta Fit — App de Android

Abre `www.deltafit.cl/app/` a pantalla completa dentro de una app (Trusted Web Activity). Lo que se publica en la web aparece en la app sin reinstalar.
Lo nativo es la pantalla **Tu historia** (`HistoriaActivity`): recibe el sticker, deja sacar o elegir la foto y entrega todo a las historias de Instagram.

## Compilar
GitHub lo hace solo (`.github/workflows/android.yml`) cuando cambia esta carpeta. El APK de prueba queda en Actions → App Android → Artifacts.

## Secrets de GitHub
- `FACEBOOK_APP_ID`: identificador de la app creada en developers.facebook.com. Instagram lo exige para abrir historias. Sin él, la app ofrece el menú normal para compartir.

## Pendiente para Google Play
- Llave de firma (fuera del repositorio) y su huella en `public/.well-known/assetlinks.json` de la página. Sin la huella, la app muestra la barra con la dirección.
- Compilar el `.aab` firmado.
