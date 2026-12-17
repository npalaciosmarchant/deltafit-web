import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/content/site";

export const metadata: Metadata = { title: "Políticas de privacidad", alternates: { canonical: "/privacidad" } };

// EDITAR: texto base. Revísalo con asesoría legal antes de publicar (Ley 19.628 / Ley 21.719).
export default function Privacidad() {
  return (
    <main id="contenido" className="mx-auto max-w-3xl px-5 py-24 text-white/80">
      <Link href="/" className="font-condensed text-sm font-bold uppercase tracking-[0.16em] text-lime">← Volver al inicio</Link>
      <h1 className="display mt-8 text-6xl text-white">Políticas de privacidad</h1>
      <div className="mt-10 space-y-6 leading-relaxed">
        <p>En {site.name} respetamos tu privacidad. El contacto desde esta página se realiza a través de WhatsApp, Instagram o correo electrónico, plataformas que tienen sus propias políticas de privacidad. Si eres socio y entras a tu cuenta, rige además la <a className="text-lime" href="/app/privacidad/">política de la app</a>.</p>
        <p>Los datos que nos compartas voluntariamente (nombre, teléfono, correo) se usarán solo para responder tus consultas y gestionar tu inscripción. No los vendemos ni los cedemos a terceros.</p>
        <p>Puedes solicitar el acceso, rectificación o eliminación de tus datos escribiendo a <a className="text-lime" href={`mailto:${site.contact.email}`}>{site.contact.email}</a>.</p>
        <p className="text-sm text-white/40">Última actualización: 17 de diciembre de 2026.</p>
      </div>
    </main>
  );
}
