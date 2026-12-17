import Link from "next/link";

// EDITAR: texto base. Revísalo con asesoría legal antes de publicar (Ley 19.628, modificada por la Ley 21.719).
// Si cambias algo importante, cambia también "Versión" en Administración → Ajustes: la app volverá a pedir la aceptación.
export default function Privacidad() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-12 leading-relaxed text-white/80 [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:font-condensed [&_h2]:text-xl [&_h2]:font-bold [&_h2]:uppercase [&_h2]:text-white">
      <Link href="/" className="font-condensed font-bold uppercase tracking-widest text-lime">← Volver</Link>
      <h1 className="display mt-6 text-5xl text-white">Tu privacidad</h1>
      <h2>Qué guardamos</h2>
      <p>Tus datos de contacto, tu membresía y pagos, tus rutinas y lo que registras al entrenar, y tu plan nutricional. Si lo autorizas, también tus medidas, objetivos y fotos de progreso.</p>
      <h2>Para qué</h2>
      <p>Para administrar tu membresía, entregarte tus planes y avisarte de novedades y vencimientos. No vendemos tus datos.</p>
      <h2>Quién puede verlos</h2>
      <p>Tú y la administración de Delta Fit. Ningún otro socio puede ver tu información. Tu progreso físico solo es visible para la administración mientras mantengas tu autorización.</p>
      <h2>Quién los almacena</h2>
      <p>Usamos Supabase para guardar la información y los servicios de notificaciones de Google, Apple o Mozilla para enviarte avisos. Estos proveedores pueden operar fuera de Chile.</p>
      <h2>Tus derechos</h2>
      <p>Puedes pedir acceso, corrección, copia o eliminación de tus datos en contacto@deltafit.cl. La autorización sobre tu progreso la puedes retirar cuando quieras en Perfil.</p>
    </main>
  );
}
