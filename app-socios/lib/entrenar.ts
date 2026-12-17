import type { Ejercicio, Marca, Registro, Serie, Visita } from "./tipos";

/** Misma regla que public.clave_ejercicio: reconoce el ejercicio aunque cambie la rutina. */
export const claveEjercicio = (n: string) => n.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");

// ───── Calorías ─────
// MET del Compendium of Physical Activities 2024. Misma fórmula que public.estimar_kcal: si cambias una, cambia la otra.
const MET = { fuerza: { normal: 3.5, exigente: 5, maximo: 6 }, cardio: { normal: 5, exigente: 7, maximo: 9 } } as const;
export function estimarKcal(e: Pick<Ejercicio, "tipo" | "esfuerzo" | "descanso_seg" | "series">, series: Serie[], pesoKg = 70) {
  const descanso = e.descanso_seg ?? 60;
  const min = e.tipo === "cardio" ? series.reduce((s, x) => s + (x.min ?? 0), 0)
    : series.length ? series.reduce((s, x) => s + (x.reps ?? 12) * 4 + descanso, 0) / 60 : (e.series * (48 + descanso)) / 60;
  return Math.round(((MET[e.tipo][e.esfuerzo] * 3.5 * pesoKg) / 200) * min * 10) / 10;
}

// ───── Máximos ─────
export type Maximo = Pick<Marca, "tipo" | "kg" | "reps" | "anterior_kg" | "anterior_reps">;
/** Misma regla que public.calcular_marca; aquí permite felicitar al instante, también sin señal. */
export function buscarMaximo(series: Serie[], previos: Registro[]): Maximo | null {
  const antes = previos.flatMap((r) => r.series).filter((s) => s.reps != null).map((s) => ({ kg: s.kg ?? 0, reps: s.reps! }));
  const ahora = series.filter((s) => s.reps != null).map((s) => ({ kg: s.kg ?? 0, reps: s.reps! })).sort((a, b) => b.kg - a.kg || b.reps - a.reps);
  if (!antes.length || !ahora.length) return null;
  const tope = Math.max(...antes.map((s) => s.kg));
  const mejor = (l: typeof antes) => Math.max(...l.map((s) => s.reps));
  if (ahora[0].kg > tope) return { tipo: "peso", ...ahora[0], anterior_kg: tope, anterior_reps: mejor(antes.filter((s) => s.kg === tope)) };
  for (const s of ahora) {
    if (!antes.some((p) => p.kg === s.kg)) continue;
    const reps = mejor(antes.filter((p) => p.kg >= s.kg));
    if (s.reps > reps) return { tipo: "repeticiones", ...s, anterior_kg: s.kg, anterior_reps: reps };
  }
  return null;
}
export const mejora = (a: Maximo, b: Maximo | null) => !b || a.kg > b.kg || (a.kg === b.kg && a.reps > b.reps);

// ───── Resumen del día ─────
export const fechaChile = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date(iso));
export const horaChile = (iso: string) => new Intl.DateTimeFormat("en-GB", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
export const minutosDe = (v: Visita, ahora = Date.now()) => Math.max(0, Math.round(((v.salida ? Date.parse(v.salida) : ahora) - Date.parse(v.entrada)) / 60000));
export const duracion = (min: number) => (min >= 60 ? `${Math.floor(min / 60)} h ${String(min % 60).padStart(2, "0")} min` : `${min} min`);

export function resumenDia(fecha: string, registros: Registro[], visitas: Visita[], marcas: Marca[]) {
  const reg = registros.filter((r) => r.fecha === fecha && (r.completado || r.series.length > 0));
  const vis = visitas.filter((v) => fechaChile(v.entrada) === fecha);
  return {
    registros: reg, visitas: vis, marcas: marcas.filter((m) => m.fecha === fecha),
    kcal: Math.round(reg.reduce((s, r) => s + r.kcal, 0)),
    minutos: vis.reduce((s, v) => s + minutosDe(v), 0),
    volumen: Math.round(reg.reduce((s, r) => s + r.series.reduce((t, x) => t + (x.kg ?? 0) * (x.reps ?? 0), 0), 0)),
    series: reg.reduce((s, r) => s + r.series.length, 0),
  };
}
export type ResumenDia = ReturnType<typeof resumenDia>;
