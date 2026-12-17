"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import Icono, { type NombreIcono } from "@/components/iconos";
import { Logo } from "@/components/marca";
import { SinSenal, useSesion, useYo, Zona } from "@/components/Sesion";

const NAV: [string, string, NombreIcono][] = [
  ["/admin/", "Resumen", "panel"], ["/admin/socios/", "Socios", "grupo"], ["/admin/planes/", "Planes comerciales", "tarjeta"], ["/admin/entrenamiento/", "Entrenamiento", "pesa"],
  ["/admin/nutricion/", "Nutrición", "nutricion"], ["/admin/notificaciones/", "Notificaciones", "enviar"], ["/admin/contenido/", "Contenido", "editar"], ["/admin/ajustes/", "Ajustes", "ajustes"],
];

function Marco({ children }: { children: ReactNode }) {
  const ruta = usePathname().replace(/\/?$/, "/");
  const yo = useYo();
  const { salir } = useSesion();
  const [abierto, setAbierto] = useState(false);
  useEffect(() => setAbierto(false), [ruta]);
  const activa = (h: string) => (h === "/admin/" ? ruta === h : ruta.startsWith(h) || (h === "/admin/socios/" && ruta.startsWith("/admin/ficha/")));
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[15.5rem_1fr]">
      <header className="seguro-arriba sticky top-0 z-40 border-b border-white/10 bg-carbon lg:h-dvh lg:border-b-0 lg:border-r">
        <div className="flex h-14 items-center justify-between px-5 lg:h-20"><Link href="/admin/" aria-label="Resumen"><Logo /></Link>
          <button type="button" aria-expanded={abierto} aria-controls="menu" aria-label={abierto ? "Cerrar menú" : "Abrir menú"} onClick={() => setAbierto(!abierto)} className="-mr-2 grid h-11 w-11 place-items-center lg:hidden"><Icono n={abierto ? "cerrar" : "menu"} className="h-6 w-6" /></button></div>
        <nav id="menu" aria-label="Administración" className={`${abierto ? "block" : "hidden"} max-h-[calc(100dvh-3.5rem)] overflow-y-auto px-3 pb-5 lg:flex lg:h-[calc(100dvh-5rem)] lg:flex-col`}>
          <ul>{NAV.map(([h, t, i]) => <li key={h}><Link href={h} aria-current={activa(h) ? "page" : undefined} className={`flex min-h-12 items-center gap-3 px-3 font-condensed text-lg font-semibold tracking-wide transition ${activa(h) ? "bg-lime text-carbon" : "text-white/75 hover:bg-white/5 hover:text-white"}`}><Icono n={i} />{t}</Link></li>)}</ul>
          <div className="mt-4 border-t border-white/10 px-3 pt-4 lg:mt-auto"><p className="text-sm text-white/60">{yo.nombre}</p><button type="button" onClick={salir} className="flex min-h-11 items-center gap-2 text-sm font-semibold hover:text-lime"><Icono n="salir" className="h-4 w-4" />Cerrar sesión</button></div>
        </nav>
      </header>
      <main className="min-w-0 px-5 py-7 lg:px-10 lg:py-10"><SinSenal /><div className="mx-auto max-w-6xl">{children}</div></main>
    </div>
  );
}
export default function ZonaAdmin({ children }: { children: ReactNode }) { return <Zona rol="admin"><Marco>{children}</Marco></Zona>; }
