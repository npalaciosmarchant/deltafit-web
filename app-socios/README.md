# DeltaFit — App de socios y administración

PWA instalable. Next.js 16 · React 19 · Tailwind 4 · Supabase. Vive dentro de la web: se publica junto con ella en **www.deltafit.cl/app/**.
La estructura, la base de datos y los permisos están en [`docs/ARQUITECTURA.md`](docs/ARQUITECTURA.md).

## Puesta en marcha

Necesitas Node 22 y una cuenta de Supabase. Usa un proyecto **solo para DeltaFit**.

**1. Proyecto de Supabase (listo).** Es `delta-fit` (São Paulo), dentro de la organización `npm`. No toques los otros proyectos de esa organización. Si algún día Delta Fit necesita cuenta propia, se transfiere desde Settings → General.

**2. Base de datos (lista).** Las cinco migraciones ya están aplicadas. **No ejecutes `supabase db push`** en este proyecto: se instalaron con otros números de versión e intentaría crearlas de nuevo. Para instalar una copia en un proyecto vacío sí sirve:
```bash
npx supabase login
npx supabase link --project-ref REF_DEL_PROYECTO_NUEVO
npx supabase db push
```

**3. Conexión.** Las claves no están en el código.
- **En tu computador:** en la carpeta de la web, copia `.env.example` como `.env.local` y completa los tres valores.
- **Al publicar:** en GitHub → Settings → Secrets and variables → Actions están `SUPABASE_URL`, `SUPABASE_KEY` y `VAPID_PUBLICA`. Si falta uno, la publicación se detiene y el sitio queda como estaba.

Estos tres valores llegan igual al navegador de quien entra, porque la app los necesita para conectarse. Están hechos para eso: los datos los protegen los permisos de la base. Las claves secretas (`sb_secret_…`, `VAPID_PRIVADA`, `PUSH_CLAVE`) viven solo en Supabase.

**4. Carga los secretos de las funciones.** Las funciones `admin-socios` y `enviar-push` ya están publicadas. En Supabase → Edge Functions → Secrets agrega:

| Nombre | Valor |
|---|---|
| `APP_URL` | `https://www.deltafit.cl/app` |
| `VAPID_CONTACTO` | `mailto:contacto@deltafit.cl` |
| `VAPID_PUBLICA`, `VAPID_PRIVADA`, `PUSH_CLAVE` | ya cargadas |

Para volver a publicarlas tras un cambio, desde `app-socios`: `npx supabase functions deploy admin-socios enviar-push --no-verify-jwt --project-ref REF_DEL_PROYECTO`.

`APP_URL` es la dirección de la app, sin `/` al final. Para probar el alta de socios en tu computador tendría que ser `http://localhost:3000/app`.

**5. Conecta el envío automático.** En el SQL Editor de Supabase:
```sql
select vault.create_secret('https://REF_DEL_PROYECTO.supabase.co', 'deltafit_url');
select vault.create_secret('LA_MISMA_PUSH_CLAVE', 'deltafit_push_clave');
```

**6. Ajusta el acceso** en Authentication:
- Sign In / Providers → desactiva **Allow new users to sign up**.
- Email → mínimo 8 caracteres y *Email OTP expiration* en `86400` (24 horas).
- URL Configuration → Site URL `https://www.deltafit.cl/app` y Redirect URLs `https://www.deltafit.cl/**` y `http://localhost:3000/**`.

**Correos con Brevo** (invitación al crear un socio y "Olvidé mi contraseña")
1. Crea la cuenta en brevo.com. El plan gratis envía hasta 300 correos al día.
2. Senders, Domains → agrega `deltafit.cl` y copia en el DNS del dominio los registros que te indica. Puede tardar hasta 48 horas. Después crea el remitente `no-responder@deltafit.cl`.
3. SMTP & API → SMTP → genera una **clave SMTP** (no sirve la clave de API).
4. En Supabase, Authentication → Emails → SMTP Settings: activa *Custom SMTP*, remitente `no-responder@deltafit.cl`, nombre `Delta Fit`, host `smtp-relay.brevo.com`, puerto `587`, usuario el *login* SMTP de Brevo y contraseña la clave SMTP.
5. En Authentication → Emails → Templates pega `supabase/templates/invitacion.html` en **Invite user** (asunto: *Crea tu contraseña de Delta Fit*) y `recuperacion.html` en **Reset password** (asunto: *Cambia tu contraseña de Delta Fit*).
6. Crea un socio con un correo tuyo y prueba ambos. La *Site URL* debe ir sin `/` al final: los enlaces se arman con ella.

**7. Crea tu cuenta de administrador.** Authentication → Users → Add user (marca *Auto Confirm*). Luego, en el SQL Editor:
```sql
update public.perfiles set rol = 'admin', nombre = 'Tu nombre' where email = 'tu@correo.cl';
```

**8. Prueba:** desde la carpeta de la web, `npm run dev` → http://localhost:3000. Las notificaciones push y el modo sin conexión solo funcionan con la versión publicada.

## Publicar
Se publica sola con la web: cada cambio que llega a la rama `main` actualiza www.deltafit.cl y www.deltafit.cl/app/.

La carpeta `/app` está definida en `next.config.mjs` (`basePath`) y en `lib/conexion.ts` (`BASE`). Las claves VAPID no se cambian después: todos tendrían que activar los avisos otra vez.

## Uso diario
- **Socio nuevo:** Socios → Nuevo socio. Le llega un correo para crear su contraseña; si no lo ve, envíale el enlace por WhatsApp. Luego, Asignar plan.
- **Contraseña:** Socios → botón Contraseña. Envía un enlace de recuperación (correo o WhatsApp) o define una contraseña nueva. Queda en el registro de cambios.
- **Renovar:** ficha del socio → Membresía → Renovar. Parte al terminar el plan actual.
- **Planes:** "Guardar borrador" no lo ve nadie. "Publicar" avisa al socio y pasa el plan anterior a su historial.
- **Rutinas:** elige el grupo muscular y la lista muestra solo sus ejercicios; con "Otro" escribes uno propio. Las listas están en `lib/ejercicios.ts`. Cada ejercicio se mide en kilos y repeticiones o en minutos. El *esfuerzo* que elige el coach define las calorías.
- **Horarios, contacto, fotos, noticias:** Contenido. **Días de recordatorio:** Ajustes.

## Pruebas
```bash
npm run tipos -w app-socios
psql "URL_DE_LA_BASE" -v ON_ERROR_STOP=1 -f supabase/tests/pruebas.sql   # en un proyecto sin socios; no deja datos
```

## Antes de abrirla a los socios
- [ ] Revisar `app/privacidad/page.tsx` con asesoría legal (Ley 19.628 hoy; la Ley 21.719, más exigente con datos de salud, rige desde el 15 de octubre de 2027).
- [ ] Probar una notificación real en un Android y en un iPhone.
- [ ] Verificar las copias de seguridad del proyecto en Supabase.
