"use client";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import Compartir from "@/components/socio/Compartir";
import { textoSerie } from "@/components/socio/FichaEjercicio";
import { CorregirVisita } from "@/components/socio/TarjetaVisita";
import { DeltaSolido } from "@/components/marca";
import { useYo } from "@/components/Sesion";
import { Boton, Cargando, Enlace, Etiqueta, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useMarcas, useMediciones, useRegistros, useRutinas, useVisitas } from "@/lib/consultas";
import { duracion, horaChile, minutosDe, resumenDia } from "@/lib/entrenar";
import { fechaLarga, hoy, numero } from "@/lib/formato";
import type { Visita } from "@/lib/tipos";

function Resultado() {
  const yo = useYo(), q = useSearchParams().get("fecha"), fecha = q && /^\d{4}-\d{2}-\d{2}$/.test(q) ? q : hoy();
  const registros = useRegistros(yo.id).data, visitas = useVisitas(yo.id).data, marcas = useMarcas(yo.id).data, rutinas = useRutinas(yo.id).data;
  const conPeso = useMediciones(yo.id).data?.some((m) => m.peso_kg != null);
  const [corregir, setCorregir] = useState<Visita | null>(null);
  const r = useMemo(() => resumenDia(fecha, registros ?? [], visitas ?? [], marcas ?? []), [fecha, registros, visitas, marcas]);
  if (!registros || !visitas || !rutinas) return <Cargando />;
  const ejercicios = rutinas.flatMap((x) => x.ejercicios), grupos = [...new Set(r.registros.map((x) => ejercicios.find((e) => e.id === x.ejercicio_id)?.grupo_muscular).filter(Boolean))];

  const datos: [string, string][] = [
    ["Tiempo en el gym", r.minutos ? duracion(r.minutos) : "—"], ["Kcal aproximadas", r.kcal ? `≈ ${numero(r.kcal, 0)}` : "—"],
    ["Peso total", r.volumen ? `${numero(r.volumen, 0)} kg` : "—"], ["Ejercicios", String(r.registros.length)],
  ];
  return (
    <div className="space-y-6">
      <div><p className="eyebrow text-lime">{fecha === hoy() ? "Tu resultado de hoy" : "Tu resultado"}</p><h1 className="display mt-2 text-4xl">{fechaLarga(fecha)}</h1></div>
      {!r.registros.length && !r.visitas.length ? <Vacio titulo="Nada registrado este día">Marca tu ingreso y anota tus series para ver tu resultado.<br /><Enlace href="/entrenamiento/" chico className="mt-4">Ir a entrenar</Enlace></Vacio> : (
        <>
          <dl className="grid grid-cols-2 gap-3">{datos.map(([t, v]) => <div key={t} className="border border-white/10 bg-panel p-4"><dt className="text-sm text-white/65">{t}</dt><dd className="display mt-2 text-3xl">{v}</dd></div>)}</dl>
          {r.marcas.map((m) => (
            <div key={m.registro_id} className="flex items-center gap-4 bg-lime p-4 text-carbon"><DeltaSolido className="h-6 w-7 shrink-0" /><p><b className="block">Nuevo máximo: {m.ejercicio_nombre}</b>{textoSerie({ kg: m.kg, reps: m.reps })}. Antes, {textoSerie({ kg: m.anterior_kg, reps: m.anterior_reps })}</p></div>))}
          {(r.minutos > 0 || r.kcal > 0) && <section><Titulo>Comparte tu entrenamiento</Titulo><Compartir key={`${fecha}${grupos.join()}`} r={r} fecha={fecha} tituloInicial={grupos.length ? `Entrenamiento de ${grupos.slice(0, 2).join(" y ").toLowerCase()}` : "Entrenamiento"} /></section>}
          {r.visitas.length > 0 && <Tarjeta><Titulo>Horario</Titulo><ul className="divide-y divide-white/10">{r.visitas.map((v) => (
            <li key={v.id} className="flex items-center justify-between gap-3 py-2"><span>{horaChile(v.entrada)} a {v.salida ? horaChile(v.salida) : "ahora"} · {duracion(minutosDe(v))} {v.estimada && <Etiqueta tono="ambar">Estimado</Etiqueta>}</span>{v.salida && <Boton chico estilo="texto" onClick={() => setCorregir(v)}>Corregir</Boton>}</li>))}</ul></Tarjeta>}
          {r.kcal > 0 && <p className="text-sm text-white/55">Las calorías son una estimación según tus series, el descanso y el esfuerzo de cada ejercicio. {!conPeso && "Usamos un peso de referencia de 70 kg: registra el tuyo en Mi progreso para acercarla más."}</p>}
        </>)}
      {corregir && <CorregirVisita v={corregir} cerrar={() => setCorregir(null)} />}
    </div>
  );
}
export default function Pagina() { return <Suspense><Resultado /></Suspense>; }
