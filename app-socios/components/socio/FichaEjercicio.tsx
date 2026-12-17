"use client";
import { useState } from "react";
import { buscarMaximo, estimarKcal, mejora } from "@/lib/entrenar";
import { numero } from "@/lib/formato";
import { useRegistrar } from "@/lib/registrar";
import type { Ejercicio, Registro, Serie } from "@/lib/tipos";
import { avisar } from "../Avisos";
import Icono from "../iconos";
import { felicitar } from "./Felicitacion";

const esVideo = (u: string) => /\.(mp4|webm)(\?|$)/i.test(u);
const esImagen = (u: string) => /\.(jpe?g|png|webp|gif)(\?|$)/i.test(u);
function Demostracion({ url, nombre }: { url: string; nombre: string }) {
  if (esVideo(url)) return <video src={url} controls muted loop playsInline preload="metadata" className="max-h-72 w-full bg-black object-contain" aria-label={`Demostración de ${nombre}`} />;
  if (esImagen(url)) return <img src={url} alt={`Demostración de ${nombre}`} loading="lazy" className="max-h-72 w-full object-contain" />;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-semibold text-lime underline underline-offset-4">Ver demostración</a>;
}

type Texto = { kg: string; reps: string; min: string };
const VACIA: Texto = { kg: "", reps: "", min: "" };
const aTexto = (s?: Serie): Texto => ({ kg: s?.kg != null ? numero(s.kg, 2) : "", reps: s?.reps?.toString() ?? "", min: s?.min != null ? numero(s.min) : "" });
const aNumero = (t: string) => (t.trim() ? Number(t.trim().replace(",", ".")) : null);
const primero = (t: string | null) => t?.match(/\d+(?:[.,]\d+)?/)?.[0].replace(".", ",") ?? "";
export const textoSerie = (s: Serie) => (s.min != null ? `${numero(s.min)} min` : s.kg ? `${numero(s.kg, 2)} kg × ${s.reps}` : `${s.reps} rep.`);

type Props = { e: Ejercicio; socioId: string; rutinaId: string; fecha: string; registro?: Registro; previos: Registro[]; pesoCorporal?: number };
export default function FichaEjercicio({ e, socioId, rutinaId, fecha, registro, previos, pesoCorporal }: Props) {
  const registrar = useRegistrar();
  const cardio = e.tipo === "cardio";
  const series = registro?.series ?? [], hecho = registro?.completado ?? false;
  const [editando, setEditando] = useState<Record<number, Partial<Texto>>>({}); // filas ya guardadas
  const [porHacer, setPorHacer] = useState<Partial<Texto>[]>([]); // filas pendientes
  const [extra, setExtra] = useState(0);
  const pendientes = Math.max(0, (hecho && series.length ? 0 : e.series - series.length)) + extra;
  const ultima = previos[0]?.series ?? [];
  const todas = previos.flatMap((r) => r.series);
  const maximo = cardio || !todas.length ? null : todas.reduce((m, s) => ((s.kg ?? 0) > (m.kg ?? 0) || ((s.kg ?? 0) === (m.kg ?? 0) && (s.reps ?? 0) > (m.reps ?? 0)) ? s : m));

  /** Qué proponer en una serie: lo recién hecho, la misma serie de la vez pasada o lo que indicó el coach. */
  const sugerida = (i: number): Texto => {
    const base = series.at(-1) ?? ultima[series.length + i] ?? ultima.at(-1);
    return base ? aTexto(base) : { kg: primero(e.peso_recomendado), reps: primero(e.repeticiones), min: primero(e.repeticiones) };
  };
  function leer(t: Texto): Serie | null {
    const kg = aNumero(t.kg), reps = aNumero(t.reps), min = aNumero(t.min);
    if (cardio) return min && min > 0 && min <= 600 ? { min } : null;
    return reps && Number.isInteger(reps) && reps > 0 && reps <= 500 && (kg === null || (kg >= 0 && kg < 1000)) ? { kg, reps } : null;
  }
  function guardar(nuevas: Serie[], completado: boolean) {
    const peso = nuevas.reduce<number | null>((m, s) => (s.kg != null ? Math.max(m ?? 0, s.kg) : m), null);
    const logro = buscarMaximo(nuevas, previos);
    registrar.mutate({
      socio_id: socioId, rutina_id: rutinaId, ejercicio_id: e.id, ejercicio_nombre: e.nombre, fecha, completado, series: nuevas, peso_kg: peso,
      repeticiones: nuevas.map((s) => (s.min != null ? `${s.min} min` : s.reps)).join(", ") || null,
      kcal: completado || nuevas.length ? estimarKcal(e, nuevas, pesoCorporal) : 0,
    });
    if (logro && mejora(logro, buscarMaximo(series, previos))) felicitar({ ...logro, ejercicio: e.nombre });
  }
  const errorDe = () => avisar(cardio ? "Escribe los minutos." : "Escribe las repeticiones y revisa el peso.", "error");

  function marcar(i: number) {
    const t = { ...VACIA, ...porHacer[i] }, s = sugerida(i);
    const serie = leer({ kg: t.kg || s.kg, reps: t.reps || s.reps, min: t.min || s.min });
    if (!serie) return errorDe();
    const nuevas = [...series, serie];
    guardar(nuevas, hecho || nuevas.length >= e.series);
    setPorHacer(porHacer.filter((_, j) => j !== i));
    if (extra) setExtra(Math.max(0, extra - (nuevas.length > e.series ? 1 : 0)));
  }
  function corregir(i: number) {
    if (!editando[i]) return;
    const serie = leer({ ...aTexto(series[i]), ...editando[i] });
    if (!serie) return errorDe();
    guardar(series.map((s, j) => (j === i ? serie : s)), hecho);
    setEditando({});
  }
  function quitar(i: number) {
    const nuevas = series.filter((_, j) => j !== i);
    guardar(nuevas, nuevas.length >= e.series);
    setEditando({});
  }

  const caja = "min-h-12 w-full min-w-0 border bg-carbon px-2 text-center text-lg font-bold tabular-nums placeholder:font-semibold placeholder:text-white/35 focus:border-lime focus:outline-none";
  const campos: [keyof Texto, string, "decimal" | "numeric"][] = cardio ? [["min", "Minutos", "decimal"]] : [["kg", "Kg", "decimal"], ["reps", "Repeticiones", "numeric"]];
  const rejilla = cardio ? "grid-cols-[2rem_1fr_3rem]" : "grid-cols-[2rem_1fr_1fr_3rem]";
  return (
    <li className={`border bg-panel transition-colors ${hecho ? "border-lime/60" : "border-white/10"}`}>
      <div className="flex items-start gap-4 p-4">
        <div className="min-w-0 flex-1">
          {e.grupo_muscular && <p className="font-condensed text-sm font-semibold uppercase tracking-wider text-lime">{e.grupo_muscular}</p>}
          <h3 className="text-lg font-bold leading-snug">{e.nombre}</h3>
          <p className="mt-1 text-white/75"><b className="text-white">{cardio ? `${e.repeticiones} min` : `${e.series} × ${e.repeticiones}`}</b>{e.peso_recomendado && ` · ${e.peso_recomendado}`}{!cardio && e.descanso_seg ? ` · ${e.descanso_seg} s de descanso` : ""}</p>
          {ultima.length > 0 && <p className="mt-1 text-sm text-white/55">Última vez: {textoSerie(ultima.reduce((m, s) => ((s.kg ?? s.min ?? 0) > (m.kg ?? m.min ?? 0) ? s : m)))}{maximo && ` · Máximo: ${textoSerie(maximo)}`}</p>}
        </div>
        <button type="button" role="checkbox" aria-checked={hecho} aria-label={`Completar ${e.nombre}`} onClick={() => guardar(series, !hecho)}
          className={`grid h-12 w-12 shrink-0 place-items-center border-2 transition ${hecho ? "border-lime bg-lime text-carbon" : "border-white/30 text-transparent hover:border-lime"}`}>
          <Icono n="listo" className="h-6 w-6" />
        </button>
      </div>
      {(e.nota || e.media_url) && (
        <details className="border-t border-white/10 px-4">
          <summary className="min-h-11 content-center text-sm font-semibold text-white/75 hover:text-lime">Cómo hacerlo</summary>
          <div className="space-y-3 pb-4">{e.media_url && <Demostracion url={e.media_url} nombre={e.nombre} />}{e.nota && <p className="whitespace-pre-line text-sm text-white/75">{e.nota}</p>}</div>
        </details>
      )}
      <div className="border-t border-white/10 p-4">
        <div className={`grid ${rejilla} gap-2 pb-1.5 text-center text-xs text-white/55`} aria-hidden><span /> {campos.map(([k, t]) => <span key={k}>{t}</span>)}<span /></div>
        <ul className="space-y-2">
          {series.map((s, i) => (
            <li key={`h${i}`} className={`grid ${rejilla} items-center gap-2`}>
              <span className="text-center font-condensed font-bold text-lime">{i + 1}</span>
              {campos.map(([k, t, modo]) => <input key={k} aria-label={`${t}, serie ${i + 1} de ${e.nombre}`} inputMode={modo} maxLength={6} value={editando[i]?.[k] ?? aTexto(s)[k]} onChange={(x) => setEditando({ ...editando, [i]: { ...editando[i], [k]: x.target.value } })} onBlur={() => corregir(i)} className={`${caja} border-lime/40`} />)}
              <button type="button" aria-label={`Quitar serie ${i + 1} de ${e.nombre}`} onClick={() => quitar(i)} className="grid h-12 w-12 place-items-center bg-lime text-carbon"><Icono n="listo" /></button>
            </li>))}
          {Array.from({ length: pendientes }, (_, i) => {
            const n = series.length + i + 1, s = sugerida(i);
            return (
              <li key={`p${i}`} className={`grid ${rejilla} items-center gap-2`}>
                <span className="text-center font-condensed font-bold text-white/55">{n}</span>
                {campos.map(([k, t, modo]) => <input key={k} aria-label={`${t}, serie ${n} de ${e.nombre}`} inputMode={modo} maxLength={6} value={porHacer[i]?.[k] ?? ""} placeholder={s[k] || "—"} onChange={(x) => setPorHacer(Array.from({ length: Math.max(porHacer.length, i + 1) }, (_, j) => (j === i ? { ...porHacer[j], [k]: x.target.value } : porHacer[j] ?? {})))} className={`${caja} border-white/20`} />)}
                <button type="button" aria-label={`Guardar serie ${n} de ${e.nombre}`} onClick={() => marcar(i)} className="grid h-12 w-12 place-items-center border-2 border-white/30 text-white/40 transition hover:border-lime hover:text-lime"><Icono n="listo" /></button>
              </li>);
          })}
        </ul>
        <div className="mt-2 flex items-center justify-between gap-3">
          <button type="button" onClick={() => setExtra(extra + 1)} className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-white/65 hover:text-lime"><Icono n="mas" className="h-4 w-4" />{cardio ? "Otro tramo" : "Otra serie"}</button>
          {(registro?.kcal ?? 0) > 0 && <span className="text-sm text-white/65">≈ {numero(registro!.kcal, 0)} kcal</span>}
        </div>
      </div>
    </li>
  );
}
