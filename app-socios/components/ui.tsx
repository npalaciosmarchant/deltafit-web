"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { useFirmada } from "@/lib/archivos";
import { ESTADOS, iniciales } from "@/lib/formato";
import type { EstadoMembresia, EstadoPlan } from "@/lib/tipos";
import { mensajeError } from "@/lib/supabase";
import Icono, { type NombreIcono } from "./iconos";
import { DeltaSolido } from "./marca";

const estilos = {
  principal: "bg-lime text-carbon hover:bg-white",
  borde: "border border-white/30 text-white hover:border-lime hover:text-lime",
  texto: "text-white/70 hover:text-lime",
  peligro: "border border-peligro/60 text-peligro hover:bg-peligro hover:text-carbon",
};
const base = "inline-flex min-h-11 items-center justify-center gap-2 font-condensed font-bold uppercase tracking-[0.1em] transition disabled:opacity-40";
const medida = (chico?: boolean) => (chico ? "px-3.5 text-sm" : "px-6 py-3 text-base");

type PropsBoton = ComponentProps<"button"> & { estilo?: keyof typeof estilos; chico?: boolean; cargando?: boolean; icono?: NombreIcono };
export function Boton({ estilo = "principal", chico, cargando, icono, className = "", children, disabled, type = "button", ...p }: PropsBoton) {
  return (
    <button type={type} disabled={disabled || cargando} aria-busy={cargando || undefined} className={`${base} ${medida(chico)} ${estilos[estilo]} ${className}`} {...p}>
      {cargando ? <DeltaSolido className="h-3.5 w-3.5 animate-pulse" /> : icono && <Icono n={icono} className="h-4 w-4" />}
      {children}
    </button>
  );
}
export function Enlace({ estilo = "principal", chico, icono, className = "", children, href, ...p }: { estilo?: keyof typeof estilos; chico?: boolean; icono?: NombreIcono; href: string } & Omit<ComponentProps<"a">, "href">) {
  const c = `${base} ${medida(chico)} ${estilos[estilo]} ${className}`;
  const dentro = <>{icono && <Icono n={icono} className="h-4 w-4" />}{children}</>;
  return href.startsWith("/") ? <Link href={href} className={c} {...p}>{dentro}</Link> : <a href={href} target="_blank" rel="noopener noreferrer" className={c} {...p}>{dentro}</a>;
}

const caja = "w-full border border-white/20 bg-carbon px-3.5 py-2.5 text-white placeholder:text-white/35 focus:border-lime focus:outline-none disabled:opacity-50";
export function Campo({ etiqueta, ayuda, className = "", children }: { etiqueta: string; ayuda?: string; className?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-white/80">{etiqueta}</label>
      {children(id)}
      {ayuda && <p className="mt-1 text-xs text-white/55">{ayuda}</p>}
    </div>
  );
}
type Comun = { etiqueta: string; ayuda?: string; caja?: string };
export const Entrada = ({ etiqueta, ayuda, caja: c, className = "", ...p }: Comun & ComponentProps<"input">) => (
  <Campo etiqueta={etiqueta} ayuda={ayuda} className={c}>{(id) => <input id={id} className={`${caja} min-h-11 ${className}`} {...p} />}</Campo>
);
export const Area = ({ etiqueta, ayuda, caja: c, ...p }: Comun & ComponentProps<"textarea">) => (
  <Campo etiqueta={etiqueta} ayuda={ayuda} className={c}>{(id) => <textarea id={id} rows={3} className={caja} {...p} />}</Campo>
);
export const Selector = ({ etiqueta, ayuda, caja: c, opciones, ...p }: Comun & { opciones: [string, string][] } & ComponentProps<"select">) => (
  <Campo etiqueta={etiqueta} ayuda={ayuda} className={c}>
    {(id) => <select id={id} className={`${caja} min-h-11`} {...p}>{opciones.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}
  </Campo>
);
export const Casilla = ({ children, className = "", ...p }: ComponentProps<"input">) => (
  <label className={`flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm leading-relaxed ${className}`}>
    <input type="checkbox" className="mt-0.5 h-5 w-5 shrink-0 accent-[#d4ff00]" {...p} />
    <span>{children}</span>
  </label>
);

export const Tarjeta = ({ className = "", ...p }: ComponentProps<"section">) => <section className={`border border-white/10 bg-panel p-5 ${className}`} {...p} />;
export function Titulo({ children, accion, nivel = 2 }: { children: ReactNode; accion?: ReactNode; nivel?: 1 | 2 }) {
  const T = nivel === 1 ? "h1" : "h2";
  return (
    <div className={`flex flex-wrap items-center justify-between gap-3 ${nivel === 1 ? "mb-6" : "mb-4"}`}>
      <T className={nivel === 1 ? "display text-4xl" : "font-condensed text-xl font-bold uppercase tracking-wide"}>{children}</T>
      {accion}
    </div>
  );
}

const tonos = { lima: "bg-lime text-carbon", ambar: "bg-alerta text-carbon", rojo: "bg-peligro text-carbon", gris: "bg-white/15 text-white", borde: "border border-white/30 text-white/80" };
export const Etiqueta = ({ tono = "gris", children }: { tono?: keyof typeof tonos; children: ReactNode }) => (
  <span className={`inline-block whitespace-nowrap px-2 py-0.5 font-condensed text-[13px] font-bold uppercase tracking-wider ${tonos[tono]}`}>{children}</span>
);
const tonoEstado: Record<EstadoMembresia, keyof typeof tonos> = { activa: "lima", por_vencer: "ambar", vencida: "rojo", suspendida: "gris", programada: "borde", anulada: "borde", sin_plan: "borde" };
export const EstadoSocio = ({ estado }: { estado: EstadoMembresia }) => <Etiqueta tono={tonoEstado[estado]}>{ESTADOS[estado]}</Etiqueta>;
export const EstadoDePlan = ({ estado }: { estado: EstadoPlan }) => (
  <Etiqueta tono={estado === "publicado" ? "lima" : estado === "borrador" ? "ambar" : "borde"}>{{ publicado: "Publicado", borrador: "Borrador", archivado: "Historial" }[estado]}</Etiqueta>
);

export const Cargando = ({ className = "py-16" }: { className?: string }) => (
  <div className={`grid place-items-center ${className}`} role="status"><DeltaSolido className="h-8 w-8 animate-pulse text-lime" /><span className="sr-only">Cargando</span></div>
);
export const Vacio = ({ titulo, children }: { titulo: string; children?: ReactNode }) => (
  <div className="border border-dashed border-white/20 px-5 py-10 text-center">
    <p className="font-condensed text-lg font-bold uppercase tracking-wide">{titulo}</p>
    {children && <div className="mx-auto mt-2 max-w-sm text-sm text-white/60">{children}</div>}
  </div>
);

type Consulta<T> = { data: T | undefined; isPending: boolean; error: unknown; refetch: () => unknown };
/** Carga, error con reintento o contenido. Los datos ya vistos se mantienen aunque falle un refresco. */
export function Datos<T>({ de, children }: { de: Consulta<T>; children: (d: T) => ReactNode }) {
  if (de.data !== undefined) return <>{children(de.data)}</>;
  if (de.isPending) return <Cargando />;
  return <Vacio titulo="No se pudo cargar">{mensajeError(de.error)}<br /><Boton estilo="borde" chico className="mt-4" onClick={() => de.refetch()}>Reintentar</Boton></Vacio>;
}

export const Barra = ({ valor, etiqueta }: { valor: number; etiqueta: string }) => (
  <div role="progressbar" aria-label={etiqueta} aria-valuenow={valor} aria-valuemin={0} aria-valuemax={100} className="h-2 bg-white/10">
    <div className="h-full bg-lime transition-all duration-500" style={{ width: `${valor}%` }} />
  </div>
);

export function Foto({ path, nombre, className = "h-11 w-11 text-sm" }: { path: string | null | undefined; nombre: string; className?: string }) {
  const url = useFirmada("avatares", path);
  return url
    ? <img src={url} alt="" className={`shrink-0 object-cover ${className}`} />
    : <span aria-hidden className={`grid shrink-0 place-items-center bg-white/10 font-condensed font-bold ${className}`}>{iniciales(nombre)}</span>;
}

export function Pestanas<T extends string>({ opciones, valor, cambiar, etiqueta }: { opciones: [T, string][]; valor: T; cambiar: (v: T) => void; etiqueta: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest", inline: "center" }); }, [valor]);
  return (
    <div ref={ref} role="tablist" aria-label={etiqueta} className="sin-barra -mx-5 mb-6 flex overflow-x-auto border-b border-white/15 px-5 lg:mx-0 lg:px-0">
      {opciones.map(([v, t]) => (
        <button key={v} role="tab" type="button" aria-selected={valor === v} onClick={() => cambiar(v)}
          className={`-mb-px min-h-11 shrink-0 border-b-2 px-3.5 font-condensed text-base lg:px-2.5 xl:px-3.5 font-semibold uppercase tracking-wider transition ${valor === v ? "border-lime text-lime" : "border-transparent text-white/60 hover:text-white"}`}>
          {t}
        </button>
      ))}
    </div>
  );
}

/** Ventana nativa: atrapa el foco, cierra con Escape y bloquea el fondo. */
export function Ventana({ titulo, cerrar, ancha, children }: { titulo: string; cerrar: () => void; ancha?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (!d.open) d.showModal();
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); cerrar(); }} aria-label={titulo}
      className={`m-auto max-h-[100dvh] w-full max-w-none border border-white/15 bg-panel p-0 text-white backdrop:bg-black/75 sm:max-h-[92dvh] ${ancha ? "h-[100dvh] sm:h-auto sm:w-[min(60rem,94vw)]" : "sm:w-[min(34rem,94vw)]"}`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-panel px-5 py-3">
        <h2 className="font-condensed text-xl font-bold uppercase tracking-wide">{titulo}</h2>
        <button type="button" onClick={cerrar} aria-label="Cerrar" className="grid h-11 w-11 place-items-center text-white/70 hover:text-lime"><Icono n="cerrar" /></button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  );
}

export function Confirmar({ titulo, texto, accion, cerrar, confirmar, cargando }: { titulo: string; texto: string; accion: string; cerrar: () => void; confirmar: () => void; cargando?: boolean }) {
  return (
    <Ventana titulo={titulo} cerrar={cerrar}>
      <p className="text-white/75">{texto}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3"><Boton estilo="borde" onClick={cerrar}>Volver</Boton><Boton estilo="peligro" cargando={cargando} onClick={confirmar}>{accion}</Boton></div>
    </Ventana>
  );
}

export type Columna<T> = { titulo: string; celda: (f: T) => ReactNode; orden?: (f: T) => string | number; derecha?: boolean };
/** Tabla ordenable. En pantallas angostas cada fila se muestra como ficha. */
export function Tabla<T extends { id: string | number }>({ columnas, filas, ir, porPagina = 25 }: { columnas: Columna<T>[]; filas: T[]; ir?: (f: T) => string; porPagina?: number }) {
  const [orden, setOrden] = useState<{ i: number; asc: boolean } | null>(null);
  const [ver, setVer] = useState(porPagina);
  const clave = orden && columnas[orden.i].orden;
  const lista = clave ? [...filas].sort((a, b) => { const x = clave(a), y = clave(b); return (typeof x === "string" ? x.localeCompare(String(y), "es") : x - Number(y)) * (orden.asc ? 1 : -1); }) : filas;
  return (
    <>
      <table className="w-full text-left text-sm">
        <thead className="hidden border-b border-white/20 md:table-header-group">
          <tr>{columnas.map((c, i) => (
            <th key={c.titulo} scope="col" aria-sort={orden?.i === i ? (orden.asc ? "ascending" : "descending") : undefined} className={`px-3 py-2 font-condensed text-sm font-semibold uppercase tracking-wider text-white/60 ${c.derecha ? "text-right" : ""}`}>
              {c.orden ? <button type="button" className="uppercase tracking-wider hover:text-lime" onClick={() => setOrden({ i, asc: orden?.i === i ? !orden.asc : true })}>{c.titulo}{orden?.i === i ? (orden.asc ? " ↑" : " ↓") : ""}</button> : c.titulo}
            </th>))}</tr>
        </thead>
        <tbody>{lista.slice(0, ver).map((f) => (
          <tr key={f.id} className={`relative block border-b border-white/10 py-3 md:table-row md:py-0 ${ir ? "hover:bg-white/5" : ""}`}>
            {columnas.map((c, i) => (
              <td key={c.titulo} className={`flex items-center justify-between gap-4 py-1 md:table-cell md:px-3 md:py-3 ${c.derecha ? "md:text-right" : ""}`}>
                {i > 0 && c.titulo && <span className="text-white/55 md:hidden">{c.titulo}</span>}
                {i === 0 && ir ? <Link href={ir(f)} className="font-semibold after:absolute after:inset-0">{c.celda(f)}</Link> : c.celda(f)}
              </td>))}
          </tr>))}
        </tbody>
      </table>
      {lista.length > ver && <div className="mt-4 text-center"><Boton estilo="borde" chico onClick={() => setVer(ver + porPagina)}>Ver más ({lista.length - ver})</Boton></div>}
    </>
  );
}
