"use client";
import { useRef, useState } from "react";
import { prepararFoto, subirPrivado, useFirmada } from "@/lib/archivos";
import { useConsentimientos, useFotos, useGuardar, useMarcas, useMediciones, useObjetivos, useRegistros, vigente } from "@/lib/consultas";
import { fecha, hoy, numero } from "@/lib/formato";
import { Aviso, pedir, supabase } from "@/lib/supabase";
import type { FotoProgreso, Medicion } from "@/lib/tipos";
import { Linea } from "./graficos";
import { Area, Boton, Campo, Confirmar, Datos, Enlace, Entrada, Selector, Tarjeta, Titulo, Vacio, Ventana } from "./ui";

type Medida = "peso_kg" | "estatura_cm" | "cintura_cm" | "cadera_cm" | "pecho_cm" | "brazo_cm" | "muslo_cm" | "grasa_pct";
const MEDIDAS: Record<Medida, [string, string]> = {
  peso_kg: ["Peso corporal", "kg"], estatura_cm: ["Estatura", "cm"], cintura_cm: ["Cintura", "cm"], cadera_cm: ["Cadera", "cm"],
  pecho_cm: ["Pecho", "cm"], brazo_cm: ["Brazo", "cm"], muslo_cm: ["Muslo", "cm"], grasa_pct: ["Grasa corporal", "%"],
};
const CLAVES = Object.keys(MEDIDAS) as Medida[];

function FormMedicion({ socioId, admin, cerrar }: { socioId: string; admin?: boolean; cerrar: () => void }) {
  const guardar = useGuardar((m: Partial<Medicion>) => pedir(supabase.from("mediciones").insert({ ...m, socio_id: socioId })), { exito: "Medición guardada", listo: cerrar });
  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), m: Record<string, unknown> = { fecha: f.get("fecha") };
    for (const k of CLAVES) m[k] = f.get(k) ? Number(f.get(k)) : null;
    m.evaluacion = String(f.get("evaluacion") ?? "").trim() || null;
    guardar.mutate(m);
  }
  return (
    <Ventana titulo="Nueva medición" cerrar={cerrar}>
      <form onSubmit={enviar} className="space-y-4">
        <Entrada etiqueta="Fecha" name="fecha" type="date" defaultValue={hoy()} max={hoy()} required />
        <div className="grid grid-cols-2 gap-4">{CLAVES.map((k) => <Entrada key={k} etiqueta={`${MEDIDAS[k][0]} (${MEDIDAS[k][1]})`} name={k} type="number" step="0.1" min="1" max="400" inputMode="decimal" />)}</div>
        <Area etiqueta={admin ? "Evaluación física" : "Notas"} name="evaluacion" maxLength={3000} />
        <p className="text-sm text-white/60">Completa solo lo que mediste.</p>
        <Boton type="submit" className="w-full" cargando={guardar.isPending}>Guardar</Boton>
      </form>
    </Ventana>
  );
}

function FotoP({ f, borrar }: { f: FotoProgreso; borrar?: () => void }) {
  const url = useFirmada("progreso", f.path);
  return (
    <figure className="relative">
      {url ? <img src={url} alt={`Foto de progreso del ${fecha(f.fecha)}`} loading="lazy" className="aspect-[3/4] w-full object-cover" /> : <div className="aspect-[3/4] animate-pulse bg-white/10" />}
      <figcaption className="mt-1 flex items-center justify-between text-sm text-white/65">{fecha(f.fecha)}{borrar && <Boton chico estilo="texto" icono="borrar" aria-label={`Borrar foto del ${fecha(f.fecha)}`} className="!px-2" onClick={borrar} />}</figcaption>
    </figure>
  );
}

export default function Progreso({ socioId, admin }: { socioId: string; admin?: boolean }) {
  const permiso = useConsentimientos(socioId);
  const mediciones = useMediciones(socioId), objetivos = useObjetivos(socioId), fotos = useFotos(socioId), registros = useRegistros(socioId);
  const [nueva, setNueva] = useState(false);
  const [ejercicio, setEjercicio] = useState("");
  const [borrar, setBorrar] = useState<{ tabla: "mediciones" | "fotos_progreso" | "objetivos"; id: string; path?: string } | null>(null);
  const [comparar, setComparar] = useState<[string, string]>(["", ""]);
  const archivo = useRef<HTMLInputElement>(null);

  const subir = useGuardar(async (f: File) => {
    if (!f.type.startsWith("image/")) throw new Aviso("Elige una imagen.");
    const path = await subirPrivado("progreso", socioId, await prepararFoto(f), "jpg");
    await pedir(supabase.from("fotos_progreso").insert({ socio_id: socioId, path }));
  }, { exito: "Foto guardada" });
  const eliminar = useGuardar(async (b: NonNullable<typeof borrar>) => {
    if (b.path) await pedir(supabase.storage.from("progreso").remove([b.path]));
    await pedir(supabase.from(b.tabla).delete().eq("id", b.id));
  }, { exito: "Eliminado", listo: () => setBorrar(null) });
  const objetivo = useGuardar((o: { id?: string; titulo?: string; fecha_meta?: string | null; logrado_el?: string | null }) =>
    pedir(o.id ? supabase.from("objetivos").update({ logrado_el: o.logrado_el }).eq("id", o.id) : supabase.from("objetivos").insert({ ...o, socio_id: socioId })));

  const records = [...new Map((useMarcas(socioId).data ?? []).map((m) => [m.ejercicio_nombre, m] as const).reverse()).values()];
  const autorizado = vigente(permiso.data, "datos_salud")?.otorgado;
  // Fuerza: mejor peso registrado por día en cada ejercicio.
  const marcas = new Map<string, Map<string, number>>();
  for (const r of registros.data ?? []) if (r.peso_kg != null && r.peso_kg > 0) {
    const m = marcas.get(r.ejercicio_nombre) ?? new Map<string, number>();
    m.set(r.fecha, Math.max(m.get(r.fecha) ?? 0, r.peso_kg));
    marcas.set(r.ejercicio_nombre, m);
  }
  const ejSel = marcas.has(ejercicio) ? ejercicio : [...marcas.keys()][0];
  const [fa, fb] = [fotos.data?.find((f) => f.id === comparar[0]) ?? fotos.data?.at(-1), fotos.data?.find((f) => f.id === comparar[1]) ?? fotos.data?.[0]];

  const fuerza = marcas.size > 0 && (
    <Tarjeta><Titulo>Rendimiento</Titulo>
      {records.length > 0 && <ul className="mb-6 divide-y divide-white/10 border-y border-white/10">{records.slice(0, 8).map((m) => <li key={m.registro_id} className="flex items-baseline justify-between gap-3 py-2.5"><span><b>{m.ejercicio_nombre}</b><span className="block text-sm text-white/55">Máximo del {fecha(m.fecha)}</span></span><span className="display text-xl text-lime">{m.kg > 0 ? `${numero(m.kg, 2)} kg × ${m.reps}` : `${m.reps} rep.`}</span></li>)}</ul>}
      <Selector caja="mb-4" etiqueta="Ejercicio" value={ejSel} onChange={(e) => setEjercicio(e.target.value)} opciones={[...marcas.keys()].map((k) => [k, k])} />
      <Linea titulo="Mejor peso por día" unidad="kg" puntos={[...marcas.get(ejSel)!].map(([f, valor]) => ({ fecha: f, valor })).sort((a, b) => a.fecha.localeCompare(b.fecha))} />
    </Tarjeta>
  );
  if (!autorizado && permiso.data && (admin || !mediciones.data?.length && !fotos.data?.length && !objetivos.data?.length)) return (
    <div className="space-y-6">
      <Vacio titulo={admin ? "Sin autorización del socio" : "Registra tu evolución"}>{admin ? "Para ver o registrar medidas y fotos, el socio debe autorizarlo en su Perfil." : <>Para guardar medidas y fotos necesitamos tu autorización.<br /><Enlace href="/perfil/" chico className="mt-4">Ir a Privacidad</Enlace></>}</Vacio>
      {fuerza}
    </div>
  );

  return (
    <div className="space-y-6">
      {!autorizado && permiso.data && <p className="border border-alerta/60 p-4 text-sm">Quitaste tu autorización: puedes ver y borrar tus registros, pero no agregar nuevos. <Enlace href="/perfil/" chico estilo="texto">Cambiar</Enlace></p>}
      <Tarjeta>
        <Titulo accion={autorizado && <Boton chico icono="mas" onClick={() => setNueva(true)}>Medición</Boton>}>Medidas</Titulo>
        <Datos de={mediciones}>{(l) => {
          if (!l.length) return <Vacio titulo="Sin mediciones">Agrega la primera para empezar a comparar.</Vacio>;
          const con = CLAVES.map((k) => [k, l.filter((m) => m[k] != null).map((m) => ({ fecha: m.fecha, valor: m[k]! }))] as const).filter(([, p]) => p.length);
          return (
            <>
              <div className="grid gap-8 sm:grid-cols-2">{con.filter(([, p]) => p.length > 1).map(([k, p]) => <Linea key={k} titulo={MEDIDAS[k][0]} unidad={MEDIDAS[k][1]} puntos={p} />)}</div>
              {con.some(([, p]) => p.length === 1) && <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{con.filter(([, p]) => p.length === 1).map(([k, p]) => <div key={k}><dt className="text-sm text-white/60">{MEDIDAS[k][0]}</dt><dd className="display text-2xl">{numero(p[0].valor)} {MEDIDAS[k][1]}</dd></div>)}</dl>}
              <details className="mt-5 border-t border-white/10"><summary className="min-h-11 content-center text-sm font-semibold text-white/75 hover:text-lime">Todas las mediciones y evaluaciones</summary>
                <ul className="divide-y divide-white/10">{[...l].reverse().map((m) => (
                  <li key={m.id} className="flex items-start justify-between gap-3 py-3 text-sm"><div><b>{fecha(m.fecha)}</b><p className="text-white/70">{CLAVES.filter((k) => m[k] != null).map((k) => `${MEDIDAS[k][0]} ${numero(m[k]!)} ${MEDIDAS[k][1]}`).join(" · ")}</p>{m.evaluacion && <p className="mt-1 whitespace-pre-line">{m.evaluacion}</p>}</div>
                    <Boton chico estilo="texto" icono="borrar" aria-label={`Borrar medición del ${fecha(m.fecha)}`} className="!px-2" onClick={() => setBorrar({ tabla: "mediciones", id: m.id })} /></li>))}</ul></details>
            </>);
        }}</Datos>
      </Tarjeta>
      {fuerza}
      <Tarjeta><Titulo>Objetivos</Titulo>
        <Datos de={objetivos}>{(l) => <ul className="space-y-1">{l.map((o) => (
          <li key={o.id} className="flex items-center gap-3"><label className="flex min-h-11 flex-1 cursor-pointer items-center gap-3"><input type="checkbox" className="h-5 w-5 accent-[#d4ff00]" checked={!!o.logrado_el} disabled={!autorizado} onChange={(e) => objetivo.mutate({ id: o.id, logrado_el: e.target.checked ? hoy() : null })} /><span className={o.logrado_el ? "text-white/50 line-through" : ""}>{o.titulo}{o.fecha_meta && <span className="text-sm text-white/55"> · {fecha(o.fecha_meta)}</span>}</span></label>
            <Boton chico estilo="texto" icono="borrar" aria-label={`Borrar objetivo ${o.titulo}`} className="!px-2" onClick={() => setBorrar({ tabla: "objetivos", id: o.id })} /></li>))}</ul>}</Datos>
        {autorizado && <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_11rem_auto] sm:items-end" onSubmit={(e) => { e.preventDefault(); const form = e.currentTarget, f = new FormData(form); objetivo.mutate({ titulo: String(f.get("titulo")).trim(), fecha_meta: String(f.get("meta")) || null }, { onSuccess: () => form.reset() }); }}>
          <Entrada etiqueta="Nuevo objetivo" name="titulo" required minLength={2} maxLength={200} placeholder="Ej: 10 dominadas seguidas" /><Entrada etiqueta="Fecha meta" name="meta" type="date" min={hoy()} /><Boton type="submit" cargando={objetivo.isPending}>Agregar</Boton></form>}
      </Tarjeta>
      <Tarjeta>
        <input ref={archivo} type="file" accept="image/*" className="hidden" aria-label="Elegir foto de progreso" onChange={(e) => { const f = e.target.files?.[0]; if (f) subir.mutate(f); e.target.value = ""; }} />
        <Titulo accion={autorizado && !admin && <Boton chico icono="mas" cargando={subir.isPending} onClick={() => archivo.current?.click()}>Foto</Boton>}>Fotos de progreso</Titulo>
        <Datos de={fotos}>{(l) => l.length === 0 ? <Vacio titulo="Sin fotos">{!admin && "Solo tú y la administración del gimnasio pueden verlas."}</Vacio> : (
          <>
            {l.length > 1 && fa && fb && <div className="mb-6 grid grid-cols-2 gap-3">{([[fa, 0], [fb, 1]] as const).map(([f, i]) => (
              <div key={i}><Campo etiqueta={i ? "Después" : "Antes"}>{(id) => <select id={id} value={f.id} onChange={(e) => setComparar(i ? [fa.id, e.target.value] : [e.target.value, fb.id])} className="mb-2 min-h-11 w-full border border-white/20 bg-carbon px-2">{l.map((x) => <option key={x.id} value={x.id}>{fecha(x.fecha)}</option>)}</select>}</Campo><FotoP f={f} /></div>))}</div>}
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{l.map((f) => <FotoP key={f.id} f={f} borrar={admin ? undefined : () => setBorrar({ tabla: "fotos_progreso", id: f.id, path: f.path })} />)}</div>
          </>)}</Datos>
      </Tarjeta>
      {nueva && <FormMedicion socioId={socioId} admin={admin} cerrar={() => setNueva(false)} />}
      {borrar && <Confirmar titulo="¿Borrar este registro?" texto="No se puede recuperar." accion="Borrar" cargando={eliminar.isPending} cerrar={() => setBorrar(null)} confirmar={() => eliminar.mutate(borrar)} />}
    </div>
  );
}
