import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Política de privacidad de la app Delta Fit" };

// EDITAR: texto base. Revísalo con asesoría legal antes de publicar (Ley 19.628, modificada por la Ley 21.719).
// Si cambias algo importante, cambia también "Versión" en Administración → Ajustes: la app volverá a pedir la aceptación.
const CORREO = "franconavarro841@gmail.com";

export default function Privacidad() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 leading-relaxed text-white/80 [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:font-condensed [&_h2]:text-xl [&_h2]:font-bold [&_h2]:uppercase [&_h2]:text-white">
      <Link href="/" className="font-condensed font-bold uppercase tracking-widest text-lime">← Volver</Link>
      <h1 className="display mt-6 text-5xl text-white">Política de privacidad</h1>
      <p className="mt-4">Esta política explica cómo la app Delta Fit (web y Android) usa los datos de los socios del gimnasio Delta Fit, Av. 18 de Septiembre N°3731, Chépica, Chile. Contacto: <a href={`mailto:${CORREO}`} className="text-lime underline underline-offset-4">{CORREO}</a>.</p>
      <h2>Qué guardamos</h2>
      <p>Tu nombre, correo, teléfono, fecha de nacimiento, contacto de emergencia y foto de perfil; tu membresía y los pagos que registra el gimnasio; tus rutinas y lo que anotas al entrenar; tus ingresos y salidas del gimnasio, y tu plan nutricional. Si lo autorizas, también tus medidas, objetivos y fotos de progreso. Si activas los avisos, guardamos el identificador que necesita tu teléfono para recibirlos.</p>
      <p className="mt-2">La app no usa tu ubicación, no muestra publicidad y no pide datos de tarjetas.</p>
      <h2>Para qué</h2>
      <p>Para administrar tu membresía, entregarte tus planes, mostrarte tu avance y avisarte de novedades y vencimientos. No vendemos tus datos ni los usamos para publicidad de terceros.</p>
      <h2>Quién puede verlos</h2>
      <p>Tú y la administración de Delta Fit. Ningún otro socio puede ver tu información. Tu progreso físico solo es visible para la administración mientras mantengas tu autorización. La foto que usas para compartir en Instagram no se sube a Delta Fit.</p>
      <h2>Quién los almacena</h2>
      <p>Usamos Supabase para guardar la información, Brevo para enviar los correos de acceso y los servicios de notificaciones de Google, Apple o Mozilla para los avisos. Estos proveedores pueden operar fuera de Chile y solo tratan los datos para prestarnos el servicio. La información viaja cifrada.</p>
      <h2>Menores de edad</h2>
      <p>La app es para socios desde los 14 años. Si tienes menos de 16, tu madre, padre o tutor debe autorizar el uso de tus datos de salud: plan nutricional, medidas, objetivos y fotos de progreso.</p>
      <h2 id="eliminar">Tus derechos y cómo eliminar tu cuenta</h2>
      <p>Puedes pedir acceso, corrección, copia o eliminación de tus datos escribiendo a {CORREO} desde el correo de tu cuenta. Al eliminarla borramos tus datos, salvo los registros de pago que la ley nos obligue a conservar. La autorización sobre tu progreso la puedes retirar cuando quieras en Perfil.</p>
      <p className="mt-8 text-sm text-white/55">Última actualización: 17 de diciembre de 2026.</p>
    </main>
  );
}
