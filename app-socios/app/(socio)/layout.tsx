"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import Consentimiento from "@/components/socio/Consentimiento";
import Felicitacion from "@/components/socio/Felicitacion";
import Icono, { type NombreIcono } from "@/components/iconos";
import { DeltaSolido, Logo } from "@/components/marca";
import { SinSenal, useYo, Zona } from "@/components/Sesion";
import { useNotificaciones } from "@/lib/consultas";
import { supabase } from "@/lib/supabase";
import { useQueryClient } from "@tanstack/react-query";

const NAV: [string, string, NombreIcono][] = [
  ["/inicio/", "Inicio", "inicio"], ["/entrenamiento/", "Entrenar", "pesa"], ["/nutricion/", "Nutrición", "nutricion"], ["/mi-plan/", "Mi plan", "tarjeta"], ["/perfil/", "Perfil", "persona"],
];

function Marco({ children }: { children: ReactNode }) {
  const ruta = usePathname();
  const yo = useYo();
  const qc = useQueryClient();
  const sinLeer = useNotificaciones(yo.id).data?.filter((n) => !n.leida_en).length ?? 0;

  // Llegó tocando una notificación push: se marca leída.
  useEffect(() => {
    const u = new URL(location.href), id = u.searchParams.get("aviso");
    if (!id) return;
    u.searchParams.delete("aviso");
    history.replaceState(null, "", u);
    supabase.from("notificaciones").update({ leida_en: new Date().toISOString() }).eq("id", id).is("leida_en", null).then(() => qc.invalidateQueries({ queryKey: ["notificaciones"] }));
  }, [ruta, qc]);

  return (
    <div className="mx-auto min-h-dvh max-w-2xl pb-28">
      <header className="seguro-arriba sticky top-0 z-30 border-b border-white/5 bg-carbon/90 backdrop-blur-xl">
        <div className="flex h-14 items-center justify-between px-5">
          <Link href="/inicio/" aria-label="Delta Fit, inicio"><Logo /></Link>
          <Link href="/notificaciones/" aria-label={sinLeer ? `Notificaciones, ${sinLeer} sin leer` : "Notificaciones"} className="relative -mr-2 grid h-11 w-11 place-items-center hover:text-lime">
            <Icono n="campana" className="h-6 w-6" />
            {sinLeer > 0 && <span className="absolute right-0.5 top-0.5 grid h-5 min-w-5 place-items-center bg-lime px-1 text-xs font-extrabold text-carbon">{sinLeer > 9 ? "9+" : sinLeer}</span>}
          </Link>
        </div>
      </header>
      <SinSenal />
      <main className="px-5 pt-6">{children}</main>
      <Felicitacion />
      <nav aria-label="Principal" className="seguro-abajo fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-carbon/95 backdrop-blur-xl">
        <ul className="mx-auto flex max-w-2xl">{NAV.map(([href, t, i]) => {
          const activa = ruta.startsWith(href.slice(0, -1));
          return (
            <li key={href} className="flex-1">
              <Link href={href} aria-current={activa ? "page" : undefined} className={`relative flex h-16 flex-col items-center justify-center gap-1 transition-colors ${activa ? "text-lime" : "text-white/60"}`}>
                {activa && <DeltaSolido className="absolute top-0 h-2 w-3" />}
                <Icono n={i} className="h-6 w-6" /><span className="font-condensed text-[13px] font-semibold tracking-wide">{t}</span>
              </Link>
            </li>);
        })}</ul>
      </nav>
    </div>
  );
}

export default function ZonaSocio({ children }: { children: ReactNode }) {
  return <Zona rol="socio"><Consentimiento><Marco>{children}</Marco></Consentimiento></Zona>;
}
