# Arquitectura

```
 App de socios ─┐                       ┌─ PostgreSQL (tablas + RLS + operaciones)
 Panel admin  ──┼─ HTTPS ─► Supabase ───┼─ Auth (cuentas)   Storage (archivos privados)
 Web (acceso) ──┘                       ├─ Función admin-socios (alta y acceso)
                                        └─ Función enviar-push ─► Google / Apple / Mozilla ─► teléfono
```
La app vive dentro de la web, en www.deltafit.cl/app/ (carpeta `app-socios/` del repositorio `deltafit-web`), y se publica junto con ella. El botón **Acceso** de la página inicia la sesión y la app la reconoce, porque comparten dirección. Es estática: no tiene servidor propio. **Toda regla de permiso vive en la base de datos**, así que se cumple aunque alguien llame a la API directamente.

## Carpetas
| Ruta | Contenido |
|---|---|
| `app/(socio)/` | Inicio, entrenamiento, nutrición, mi plan, perfil, progreso, notificaciones |
| `app/admin/` | Resumen, socios, ficha, planes, entrenamiento, nutrición, notificaciones, contenido, ajustes |
| `app/entrar`, `recuperar`, `activar` | Acceso |
| `components/` | Piezas compartidas; `socio/` y `admin/` las de cada zona |
| `lib/` | Conexión, consultas, tipos, archivos, push y formatos |
| `public/sw.js` | Modo sin conexión y recepción de push |
| `supabase/` | Migraciones, funciones y pruebas |

De la web se reutilizan la paleta, las tres tipografías, el logo, el delta invertido, los botones rectos y los datos de `content/site.ts` (precios, horarios, contacto).

## Base de datos
| Tabla | Guarda | Depende de |
|---|---|---|
| `perfiles` | Datos y rol | `auth.users` (1:1) |
| `consentimientos` | Historial de autorizaciones | perfil |
| `observaciones_internas` | Notas de la administración | perfil |
| `planes` | Planes comerciales | — |
| `membresias` | Cada contratación, con copia de precio y servicios | perfil, plan, `renovacion_de` |
| `pagos` | Pagos | perfil, membresía |
| `planes_nutricion` → `comidas` | Planes nutricionales | perfil |
| `rutinas` → `ejercicios` | Rutinas | perfil |
| `registros_entrenamiento` | Series (kg × repeticiones o minutos), calorías y cumplimiento | perfil, ejercicio |
| `marcas` | Máximos personales; los calcula la base | registro |
| `visitas` | Ingreso y salida del gimnasio | perfil |
| `mediciones`, `objetivos`, `fotos_progreso` | Progreso físico | perfil |
| `ajustes`, `entrenadores`, `publicaciones` | Contenido del gimnasio | — |
| `notificaciones`, `envios`, `suscripciones_push` | Avisos, mensajes masivos, dispositivos | perfil |
| `auditoria` | Cambios administrativos | — |

Vistas: `membresias_detalle` (estado, días, pago) y `resumen_socios` (situación actual de cada socio). El estado **se calcula, no se guarda**: nunca queda desactualizado. La vigencia de la membresía es independiente de las fechas de rutinas y planes nutricionales.

## Permisos
| | Socio | Administrador |
|---|---|---|
| Perfil | El suyo: contacto y foto | Todos. Nadie cambia su propio rol |
| Membresías y pagos | Ve los suyos | Gestiona |
| Nutrición y rutinas | Ve los suyos, **ya publicados** | Crea, edita, publica, archiva |
| Registros, máximos y visitas | Los suyos. Los máximos no se pueden escribir a mano | Solo lectura |
| Progreso | El suyo, si dio su consentimiento | Solo mientras el consentimiento siga vigente |
| PDF | Solo si están en un plan suyo publicado | Todos |
| Notas internas, auditoría, indicadores | Nada | Ve. La auditoría no se edita |

Contratar, publicar, notificar y suspender se hacen con funciones de la base: validan el rol y se completan enteras o no se aplican. La auditoría guarda qué campos cambiaron; no copia valores de salud.

## Notificaciones
1. Publicar, renovar o enviar crea una fila en `notificaciones` (aparece en la campana).
2. La base llama a `enviar-push`, que toma los pendientes y los manda cifrados a cada dispositivo.
3. Cada hora se revisan los vencimientos según los días configurados. Cada 5 minutos se reintenta lo que falló (máximo 3 veces).

Sin duplicados por tres vías: clave única por socio y evento, lote tomado por un solo proceso, e identificador que reemplaza el aviso en el teléfono.

## Resultados del entrenamiento
- **Máximo:** más peso que cualquier día anterior en ese ejercicio, o más repeticiones con un peso ya usado (si no las había hecho con más peso). La primera vez solo queda de referencia. Reconoce el ejercicio por su nombre, aunque cambie la rutina. Si se corrige un valor, se recalcula.
- **Calorías (aproximadas):** `MET × 3,5 × peso corporal / 200 × minutos`. En fuerza, los minutos salen de las series: 4 segundos por repetición más el descanso. MET del [Compendium of Physical Activities 2024](https://pacompendium.com/conditioning-exercise): fuerza 3,5 / 5 / 6. En cardio se usan 5 / 7 / 9 como niveles generales. Sin peso registrado o sin autorización, se usan 70 kg.
- **Visitas:** si el socio olvida marcar la salida, se cierra sola a las 5 horas como *estimada* y puede corregirla.
- **Imagen para Instagram:** se dibuja en el teléfono (`lib/tarjeta.ts`). El *sticker* es un PNG transparente que se copia y se pega en la historia: Instagram solo lo recibe directo desde apps instaladas de una tienda. La foto no se sube a Delta Fit.

La regla de máximos y la fórmula están dos veces, en la base y en `lib/entrenar.ts` (para felicitar al instante y sin señal). Si cambias una, cambia la otra.

## Correos
Al crear un socio, `admin-socios` pide la invitación y Supabase la envía por Brevo. "Olvidé mi contraseña" usa el mismo camino. Si Brevo falla al crear, la cuenta queda creada y aparece el enlace para WhatsApp.

## Conectar la web
`info_publica()` entrega precios y horarios sin iniciar sesión. Cuando quieras que www.deltafit.cl los lea desde aquí, reemplaza los valores fijos de `content/site.ts` por esa llamada. Mientras tanto, un cambio de precio se hace en ambos lados.

## Hacia App Store y Google Play
El resultado de `npm run build -w app-socios` se puede empaquetar con Capacitor. Habrá que sumar push nativo (FCM/APNs) en `enviar-push`; la base y las pantallas no cambian.

## App de Android (`android/`)
Trusted Web Activity: abre la misma web en Chrome a pantalla completa, así que los cambios publicados llegan sin reinstalar. `InicioActivity` agrega `?origen=android` y la web muestra "Compartir en historias". El sticker viaja en un enlace `intent://` a `HistoriaActivity`, que lo entrega a Instagram junto con la foto. GitHub compila el APK (`.github/workflows/android.yml`). Pendiente: `FACEBOOK_APP_ID`, llave de firma, `assetlinks.json` y Google Play.
