import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Términos de uso", alternates: { canonical: "/terminos" } };

// EDITAR: texto base. Revísalo con asesoría legal (Ley 19.496 de protección al consumidor / Ley 21.719 de datos personales).
export default function Terminos() {
  const c = site.contact;
  const correo = <a className="text-lime" href={`mailto:${c.email}`}>{c.email}</a>;
  return (
    <main id="contenido" className="mx-auto max-w-3xl px-5 py-24 text-white/80">
      <Link href="/" className="font-condensed text-sm font-bold uppercase tracking-[0.16em] text-lime">← Volver al inicio</Link>
      <h1 className="display mt-8 text-6xl text-white">Términos de uso</h1>
      <div className="mt-10 space-y-4 leading-relaxed [&_h2]:pt-6 [&_h2]:font-condensed [&_h2]:text-xl [&_h2]:font-bold [&_h2]:uppercase [&_h2]:text-white">
        <p>Estos términos se aplican a la página {site.url.replace("https://", "")} y a la app {site.name} (web y Android) del gimnasio {site.name}, {c.address}, {c.city}. Al usarlas, los aceptas.</p>

        <h2>Tu cuenta</h2>
        <p>La app es para socios desde los 14 años. El gimnasio crea tu cuenta al inscribirte. Es personal: mantén tu contraseña en reserva y avísanos si crees que alguien más la usa. Si eres menor de 18 años, tu madre, padre o tutor debe conocer y aceptar estos términos.</p>

        <h2>Planes y pagos</h2>
        <p>Los pagos se hacen directamente con el gimnasio. La app solo muestra tu membresía y los pagos registrados; no cobra ni pide datos de tarjetas. El precio, la duración y las condiciones de tu plan son los que te informamos al contratarlo. Nada de lo escrito aquí limita tus derechos como consumidor.</p>

        <h2>Entrenamiento y salud</h2>
        <p>Las rutinas, los planes nutricionales y las calorías son una guía. Las calorías son aproximadas. Nada de esto reemplaza la atención de un médico o nutricionista. Consulta a un profesional antes de empezar si tienes una lesión, una enfermedad, estás embarazada o tienes dudas sobre tu salud. Si sientes dolor, mareos o falta de aire, detente y pide ayuda.</p>

        <h2>Uso correcto</h2>
        <p>No uses la página ni la app para acceder a cuentas o datos de otras personas, alterar su funcionamiento, subir contenido ofensivo o ilegal, o hacerte pasar por alguien más. Si ocurre, podemos suspender el acceso a la app.</p>

        <h2>Tu contenido</h2>
        <p>Las fotos y los datos que subes son tuyos. Solo los usamos para entregarte el servicio. Si compartes tu entrenamiento en Instagram u otra red, se aplican las reglas de esa red. Pide permiso antes de publicar a otras personas.</p>

        <h2>Nuestro contenido</h2>
        <p>El nombre, el logo, los textos, las fotos y el diseño de {site.name} no se pueden usar con fines comerciales sin autorización.</p>

        <h2>Disponibilidad</h2>
        <p>Trabajamos para que todo funcione bien, pero puede haber interrupciones por mantención, fallas o falta de internet. Podemos mejorar, cambiar o retirar funciones.</p>

        <h2>Privacidad</h2>
        <p>El uso de tus datos se explica en la <Link href="/privacidad" className="text-lime">política de privacidad</Link> y en la <a className="text-lime" href="/app/privacidad/">política de la app</a>. Para eliminar tu cuenta, escríbenos a {correo}.</p>

        <h2>Cambios y contacto</h2>
        <p>Si cambiamos algo importante, lo avisaremos en la página o en la app. Estos términos se rigen por las leyes de Chile. Dudas o reclamos: {correo} o WhatsApp {c.whatsappDisplay}.</p>

        <p className="pt-6 text-sm text-white/40">Última actualización: 17 de diciembre de 2026.</p>
      </div>
    </main>
  );
}
