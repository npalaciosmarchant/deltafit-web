"use client";
import { useRef, useState } from "react";
import { subirContenido, subirPdf, urlContenido } from "@/lib/archivos";
import { useGuardar } from "@/lib/consultas";
import { EJERCICIOS, GRUPOS } from "@/lib/ejercicios";
import { DIAS, hoy, NIVELES } from "@/lib/formato";
import { Aviso, mensajeError, pedir, supabase } from "@/lib/supabase";
import type { Ejercicio, Nivel, Rutina } from "@/lib/tipos";
import { avisar } from "../Avisos";
import { Area, Boton, Entrada, Selector, Ventana } from "../ui";
import CargaPdf, { Origen } from "./CargaPdf";
import ElegirSocios from "./ElegirSocios";

type Fila = { clave: string; id?: string; dia: number; grupo_muscular: string; nombre: string; series: string; repeticiones: string; peso_recomendado: string; descanso_seg: string; media_url: string; nota: string; tipo: Ejercicio["tipo"]; esfuerzo: Ejercicio["esfuerzo"] };
const aFila = (e: Ejercicio, conId: boolean): Fila => ({ clave: e.id, id: conId ? e.id : undefined, dia: e.dia, grupo_muscular: e.grupo_muscular ?? "", nombre: e.nombre, series: String(e.series), repeticiones: e.repeticiones, peso_recomendado: e.peso_recomendado ?? "", descanso_seg: e.descanso_seg?.toString() ?? "", media_url: e.media_url ?? "", nota: e.nota ?? "", tipo: e.tipo, esfuerzo: e.esfuerzo });
const ESFUERZOS: Record<Ejercicio["tipo"], [string, string][]> = {
  fuerza: [["normal", "Normal (8 a 15 rep.)"], ["exigente", "Exigente (sentadilla, peso muerto)"], ["maximo", "Muy exigente (cargas altas)"]],
  cardio: [["normal", "Moderado"], ["exigente", "Exigente"], ["maximo", "Muy exigente"]],
};

const OTRO = "__otro__";

function FormEjercicio({ f, cambiar, quitar, mover }: { f: Fila; cambiar: (c: Partial<Fila>) => void; quitar: () => void; mover: (n: number) => void }) {
  const archivo = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState(false);
  const campo = (k: Exclude<keyof Fila, "dia">) => ({ value: f[k] ?? "", onChange: (e: { target: { value: string } }) => cambiar({ [k]: e.target.value }) });
  // Rutinas antiguas pueden traer un grupo o un ejercicio que no está en las listas: se respetan.
  const delGrupo = EJERCICIOS[f.grupo_muscular] ?? [];
  const [escribe, setEscribe] = useState(Boolean(f.nombre) && !delGrupo.includes(f.nombre));
  const medir = (tipo: Fila["tipo"]): Partial<Fila> => (tipo === f.tipo ? {} : tipo === "cardio" ? { tipo, series: "1", repeticiones: "20", peso_recomendado: "", descanso_seg: "0" } : { tipo, series: "3", repeticiones: "12", descanso_seg: "60" });
  const elegirGrupo = (grupo_muscular: string) => {
    setEscribe(false);
    cambiar({ grupo_muscular, nombre: EJERCICIOS[grupo_muscular]?.includes(f.nombre) ? f.nombre : "", ...medir(grupo_muscular === "Cardio" ? "cardio" : "fuerza") });
  };
  return (
    <li className="border border-white/10 p-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-6">
        <Selector caja="col-span-2" etiqueta="Grupo muscular" value={f.grupo_muscular} onChange={(e) => elegirGrupo(e.target.value)}
          opciones={[["", "Elige un grupo"], ...[...GRUPOS, ...(f.grupo_muscular && !GRUPOS.includes(f.grupo_muscular) ? [f.grupo_muscular] : [])].map((g): [string, string] => [g, g])]} />
        <Selector caja="col-span-2 sm:col-span-4" etiqueta="Ejercicio" disabled={!f.grupo_muscular && !escribe} value={escribe ? OTRO : f.nombre} onChange={(e) => { const otro = e.target.value === OTRO; setEscribe(otro); cambiar({ nombre: otro ? "" : e.target.value }); }}
          opciones={[["", f.grupo_muscular ? `Elige un ejercicio de ${f.grupo_muscular.toLowerCase()}` : "Primero elige el grupo"], ...delGrupo.map((n): [string, string] => [n, n]), [OTRO, "Otro (escribir el nombre)"]]} />
        {escribe && <Entrada caja="col-span-2 sm:col-span-6" etiqueta="Nombre del ejercicio" maxLength={120} {...campo("nombre")} />}
        <Selector caja="sm:col-span-2" etiqueta="Se mide en" value={f.tipo} onChange={(e) => cambiar(medir(e.target.value as Fila["tipo"]))} opciones={[["fuerza", "Kilos y repeticiones"], ["cardio", "Minutos (cardio)"]]} />
        {f.tipo === "cardio" ? <Entrada etiqueta="Minutos" type="number" min={1} max={600} inputMode="numeric" {...campo("repeticiones")} /> : <>
          <Entrada etiqueta="Series" type="number" min={1} max={20} inputMode="numeric" {...campo("series")} />
          <Entrada etiqueta="Repeticiones" maxLength={30} placeholder="10-12" {...campo("repeticiones")} />
          <Entrada etiqueta="Peso sugerido" maxLength={40} placeholder="40 kg" {...campo("peso_recomendado")} />
          <Entrada etiqueta="Descanso (seg)" type="number" min={0} max={900} step={5} inputMode="numeric" {...campo("descanso_seg")} /></>}
        <Selector caja="col-span-2 sm:col-span-3" etiqueta="Esfuerzo (para calcular calorías)" value={f.esfuerzo} onChange={(e) => cambiar({ esfuerzo: e.target.value as Fila["esfuerzo"] })} opciones={ESFUERZOS[f.tipo]} />
      </div>
      <details className="mt-2"><summary className="min-h-11 content-center text-sm font-semibold text-white/75 hover:text-lime">Demostración y observaciones{f.media_url || f.nota ? " ✓" : ""}</summary>
        <div className="space-y-3 pb-2">
          <Entrada etiqueta="Imagen o video" ayuda="Pega un enlace (YouTube, por ejemplo) o sube una foto o video MP4." type="url" placeholder="https://…" {...campo("media_url")} />
          <input ref={archivo} type="file" accept="image/*,video/mp4" className="hidden" aria-label="Subir demostración" onChange={async (e) => { const a = e.target.files?.[0]; e.target.value = ""; if (!a) return; setSubiendo(true); await subirContenido(a).then((p) => cambiar({ media_url: urlContenido(p) })).catch((x) => avisar(mensajeError(x), "error")); setSubiendo(false); }} />
          <Boton chico estilo="borde" cargando={subiendo} onClick={() => archivo.current?.click()}>Subir archivo</Boton>
          <Area etiqueta="Observaciones del entrenador" rows={2} maxLength={1000} {...campo("nota")} />
        </div></details>
      <div className="flex justify-end">{([["subir", "Subir", -1], ["bajar", "Bajar", 1]] as const).map(([i, t, n]) => <Boton key={i} estilo="texto" chico icono={i} aria-label={`${t} ${f.nombre || "ejercicio"}`} className="!px-3" onClick={() => mover(n)} />)}<Boton estilo="texto" chico icono="borrar" aria-label={`Quitar ${f.nombre || "ejercicio"}`} className="!px-3" onClick={quitar} /></div>
    </li>
  );
}

/** Crea una rutina para uno o varios socios, o edita una existente. */
export default function EditorRutina({ socioId, rutina, copiar, cerrar }: { socioId?: string; rutina?: Rutina; copiar?: boolean; cerrar: () => void }) {
  const edita = rutina && !copiar;
  const [socios, setSocios] = useState<string[]>(socioId ? [socioId] : []);
  const [d, setD] = useState({ nombre: rutina?.nombre ?? "", objetivo: rutina?.objetivo ?? "", nivel: rutina?.nivel ?? ("inicial" as Nivel), inicia_el: edita ? rutina.inicia_el : hoy(), termina_el: edita ? rutina.termina_el ?? "" : "", observaciones: rutina?.observaciones ?? "", origen: rutina?.origen ?? ("formulario" as const) });
  const [filas, setFilas] = useState<Fila[]>(() => rutina?.ejercicios.map((e) => aFila(e, !!edita)) ?? []);
  const [dia, setDia] = useState(filas[0]?.dia ?? 1);
  const [pdf, setPdf] = useState<File | null>(null);
  const campo = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });
  const delDia = filas.filter((f) => f.dia === dia);
  const agregar = () => setFilas([...filas, { clave: crypto.randomUUID(), dia, grupo_muscular: delDia.at(-1)?.grupo_muscular ?? "", nombre: "", peso_recomendado: "", media_url: "", nota: "", esfuerzo: "normal", ...(delDia.at(-1)?.grupo_muscular === "Cardio" ? { tipo: "cardio", series: "1", repeticiones: "20", descanso_seg: "0" } : { tipo: "fuerza", series: "3", repeticiones: "12", descanso_seg: "60" }) }]);
  const mover = (f: Fila, n: number) => {
    const otro = delDia[delDia.indexOf(f) + n];
    if (otro) setFilas(filas.map((x) => (x === f ? otro : x === otro ? f : x)));
  };

  const guardar = useGuardar(async (publicar: boolean) => {
    if (!edita && !socios.length) throw new Aviso("Elige al menos un socio.");
    if (d.nombre.trim().length < 2) throw new Aviso("Escribe el nombre del entrenamiento.");
    if (!d.inicia_el) throw new Aviso("Elige la fecha de inicio.");
    if (d.termina_el && d.termina_el < d.inicia_el) throw new Aviso("El término no puede ser anterior al inicio.");
    const esPdf = d.origen === "pdf";
    for (const f of esPdf ? [] : filas) {
      const donde = `${DIAS[f.dia - 1]}: `;
      if (f.nombre.trim().length < 2) throw new Aviso(`${donde}hay un ejercicio sin elegir.`);
      if (!(Number(f.series) >= 1 && Number(f.series) <= 20) || !f.repeticiones.trim()) throw new Aviso(`${donde}revisa series y repeticiones de ${f.nombre}.`);
      if (f.media_url && !f.media_url.startsWith("https://")) throw new Aviso(`${donde}el enlace de ${f.nombre} debe empezar con https://`);
    }
    const ids = edita ? [rutina.socio_id] : socios, pdf_paths: Record<string, string> = {};
    if (esPdf) for (const s of ids) { const p = pdf ? await subirPdf(s, pdf) : edita ? rutina.pdf_path : null; if (p) pdf_paths[s] = p; }
    const ejercicios = esPdf ? [] : filas.map(({ clave: _, ...f }) => ({ ...f, orden: filas.filter((x) => x.dia === f.dia).findIndex((x) => x.clave === _), nombre: f.nombre.trim(), series: Number(f.series), descanso_seg: f.descanso_seg ? Number(f.descanso_seg) : null }));
    return pedir(supabase.rpc("guardar_rutina", { p: { ...d, nombre: d.nombre.trim(), ...(edita ? { id: rutina.id } : {}), pdf_paths, ejercicios }, p_socios: ids, p_publicar: publicar }));
  }, { listo: cerrar, exito: "Rutina guardada" });
  const publicado = edita && rutina.estado === "publicado";
  return (
    <Ventana titulo={edita ? "Editar rutina" : "Nueva rutina"} cerrar={cerrar} ancha>
      <div className="space-y-6">
        {!socioId && !edita && <ElegirSocios elegidos={socios} cambiar={setSocios} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Entrada etiqueta="Nombre del entrenamiento" maxLength={120} {...campo("nombre")} /><Entrada etiqueta="Objetivo" maxLength={500} {...campo("objetivo")} />
          <Selector etiqueta="Nivel" opciones={Object.entries(NIVELES)} {...campo("nivel")} /><div className="grid grid-cols-2 gap-3"><Entrada etiqueta="Inicio" type="date" {...campo("inicia_el")} /><Entrada etiqueta="Término" type="date" min={d.inicia_el} {...campo("termina_el")} /></div>
        </div>
        <Origen valor={d.origen} cambiar={(origen) => setD({ ...d, origen })} />
        {d.origen === "pdf" ? <CargaPdf archivo={pdf} cambiar={setPdf} actual={edita ? rutina.pdf_path : null} nombre={d.nombre} /> : (
          <div>
            <div role="tablist" aria-label="Día" className="mb-4 grid grid-cols-7 gap-1">{DIAS.map((t, i) => { const n = filas.filter((f) => f.dia === i + 1).length; return (
              <button key={t} type="button" role="tab" aria-selected={dia === i + 1} aria-label={`${t}, ${n} ejercicios`} onClick={() => setDia(i + 1)} className={`flex min-h-14 flex-col items-center justify-center border font-condensed font-bold ${dia === i + 1 ? "border-lime bg-lime text-carbon" : "border-white/15 text-white/70"}`}><span className="text-lg leading-tight">{t.slice(0, 2)}</span><span className="text-sm leading-tight">{n || "—"}</span></button>); })}</div>
            <h3 className="mb-3 font-condensed text-lg font-bold uppercase tracking-wide">{DIAS[dia - 1]}</h3>
            <ul className="space-y-3">{delDia.map((f) => <FormEjercicio key={f.clave} f={f} cambiar={(c) => setFilas((l) => l.map((x) => (x.clave === f.clave ? { ...x, ...c } : x)))} quitar={() => setFilas(filas.filter((x) => x !== f))} mover={(n) => mover(f, n)} />)}</ul>
            <Boton estilo="borde" icono="mas" className="mt-3 w-full" onClick={agregar}>Agregar ejercicio</Boton>
          </div>)}
        <Area etiqueta="Observaciones del entrenador" maxLength={3000} {...campo("observaciones")} />
        <div className="flex flex-wrap justify-end gap-3 border-t border-white/10 pt-5">
          {!publicado && <Boton estilo="borde" cargando={guardar.isPending} onClick={() => guardar.mutate(false)}>Guardar borrador</Boton>}
          <Boton cargando={guardar.isPending} onClick={() => guardar.mutate(true)}>{publicado ? "Publicar cambios" : socios.length > 1 ? `Publicar a ${socios.length} socios` : "Publicar y avisar"}</Boton>
        </div>
      </div>
    </Ventana>
  );
}
