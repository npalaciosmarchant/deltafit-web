"use client";
import { useState } from "react";
import Documento from "@/components/Documento";
import HistorialRegistros from "@/components/HistorialRegistros";
import { DeltaSolido } from "@/components/marca";
import FichaEjercicio from "@/components/socio/FichaEjercicio";
import TarjetaVisita from "@/components/socio/TarjetaVisita";
import { useYo } from "@/components/Sesion";
import { Barra, Boton, Datos, Enlace, Etiqueta, Titulo, Vacio } from "@/components/ui";
import { useCumplimiento, useMediciones, useRegistros, useRutinas } from "@/lib/consultas";
import { claveEjercicio } from "@/lib/entrenar";
import { DIAS, diaSemana, fecha, fechaLarga, hoy, lunesDe, NIVELES, porcentaje, sumarDias } from "@/lib/formato";
import { imprimirRutina } from "@/lib/imprimir";
import type { Registro, Rutina } from "@/lib/tipos";

function Semana({ r, registros }: { r: Rutina; registros: Registro[] }) {
  const ahora = hoy(), lunes = lunesDe(ahora);
  const [dia, setDia] = useState(diaSemana(ahora));
  const avance = useCumplimiento(r.id).data;
  const pesoCorporal = useMediciones(r.socio_id).data?.filter((m) => m.peso_kg != null).at(-1)?.peso_kg ?? undefined;
  const deEseDia = sumarDias(lunes, dia - 1);
  // Se puede entrenar hoy la rutina de otro día, o anotar lo que se hizo ese día.
  const [elDia, setElDia] = useState(false);
  const f = elDia && deEseDia < ahora ? deEseDia : ahora;
  const enSemana = (id: string) => registros.filter((x) => x.ejercicio_id === id && x.fecha >= lunes && x.fecha <= ahora);
  const lista = r.ejercicios.filter((e) => e.dia === dia);
  return (
    <>
      {avance && (
        <div className="mb-6 grid grid-cols-2 gap-4">
          {([["Esta semana", avance.semana_hechos, avance.semana_programados], ["Desde el inicio", avance.total_hechos, avance.total_programados]] as const).map(([t, a, b]) => (
            <div key={t}><p className="mb-1.5 flex items-baseline justify-between text-sm text-white/65">{t}<b className="display text-2xl text-white">{porcentaje(a, b)}%</b></p><Barra valor={porcentaje(a, b)} etiqueta={`Cumplimiento ${t.toLowerCase()}`} /></div>
          ))}
        </div>
      )}
      <div role="tablist" aria-label="Día de la semana" className="mb-5 grid grid-cols-7 gap-1.5">
        {DIAS.map((d, i) => {
          const n = r.ejercicios.filter((e) => e.dia === i + 1), dd = sumarDias(lunes, i);
          const completo = n.length > 0 && n.every((e) => enSemana(e.id).some((x) => x.completado));
          return (
            <button key={d} type="button" role="tab" aria-selected={dia === i + 1} aria-label={`${d}, ${n.length ? `${n.length} ejercicios${completo ? ", completo" : ""}` : "descanso"}`} onClick={() => { setDia(i + 1); setElDia(false); }}
              className={`flex h-16 flex-col items-center justify-center gap-1.5 border transition ${dia === i + 1 ? "border-lime bg-lime text-carbon" : dd === ahora ? "border-white/50" : "border-white/10 bg-panel text-white/75"}`}>
              <span className="font-condensed text-lg font-bold leading-none">{d.slice(0, 2)}</span>
              <DeltaSolido className={`h-2 w-2.5 ${!n.length ? "opacity-0" : completo ? (dia === i + 1 ? "" : "text-lime") : "opacity-30"}`} />
            </button>);
        })}
      </div>
      <h2 className="mb-3 font-condensed text-xl font-bold uppercase tracking-wide">{deEseDia === ahora ? "Hoy" : fechaLarga(deEseDia)}</h2>
      {lista.length > 0 && deEseDia < ahora && (
        <div role="radiogroup" aria-label="Cuándo lo entrenaste" className="mb-4 grid grid-cols-2 border border-white/15 p-1">{([[false, "Lo entreno hoy"], [true, `Lo hice el ${DIAS[dia - 1].toLowerCase()}`]] as const).map(([v, t]) => (
          <button key={t} type="button" role="radio" aria-checked={elDia === v} onClick={() => setElDia(v)} className={`min-h-11 text-sm font-bold ${elDia === v ? "bg-white text-carbon" : "text-white/65"}`}>{t}</button>))}</div>)}
      {lista.length ? (
        <ul className="space-y-3">{lista.map((e) => {
          const registro = enSemana(e.id).find((x) => x.fecha === f) ?? enSemana(e.id)[0], cuando = registro?.fecha ?? f, clave = claveEjercicio(e.nombre);
          return <FichaEjercicio key={`${e.id}${cuando}`} e={e} socioId={r.socio_id} rutinaId={r.id} fecha={cuando} pesoCorporal={pesoCorporal} registro={registro}
            previos={registros.filter((x) => x.fecha < cuando && x.series.length > 0 && claveEjercicio(x.ejercicio_nombre) === clave)} />;
        })}</ul>
      ) : <Vacio titulo="Día de descanso">La recuperación también es parte del entrenamiento.</Vacio>}
    </>
  );
}

export default function Entrenamiento() {
  const yo = useYo();
  const rutinas = useRutinas(yo.id), registros = useRegistros(yo.id);
  return (
    <Datos de={rutinas}>{(l) => {
      const r = l.find((x) => x.estado === "publicado"), antes = l.filter((x) => x.estado === "archivado");
      const ultimo = registros.data?.reduce((u, x) => (x.fecha > u ? x.fecha : u), "");
      return (
        <>
          <div className="mb-6"><TarjetaVisita socioId={yo.id} /></div>
          {r ? (
            <>
              <Etiqueta tono="borde">Nivel {NIVELES[r.nivel].toLowerCase()}</Etiqueta>
              <h1 className="display mt-3 text-4xl">{r.nombre}</h1>
              {r.objetivo && <p className="mt-3 text-white/80">{r.objetivo}</p>}
              <p className="mb-6 mt-2 text-sm text-white/55">Desde el {fecha(r.inicia_el)}{r.termina_el && ` hasta el ${fecha(r.termina_el)}`}</p>
              {r.pdf_path && <Documento path={r.pdf_path} nombre={r.nombre} />}
              {r.origen === "formulario" && <Datos de={registros}>{(reg) => <Semana r={r} registros={reg} />}</Datos>}
              {r.observaciones && <div className="mt-6 border-l-2 border-lime pl-4"><h2 className="font-semibold">Observaciones de tu entrenador</h2><p className="mt-1 whitespace-pre-line text-sm text-white/75">{r.observaciones}</p></div>}
              {ultimo && <Enlace href={`/resultado/?fecha=${ultimo}`} icono="enviar" className="mt-6 min-h-16 w-full !text-xl">Ver y compartir</Enlace>}
              {r.origen === "formulario" && <Boton estilo="borde" icono="descargar" className={`w-full ${ultimo ? "mt-3" : "mt-6"}`} onClick={() => imprimirRutina(r)}>Descargar rutina</Boton>}
            </>
          ) : <><Titulo nivel={1}>Entrenamiento</Titulo><Vacio titulo="Aún no tienes una rutina">Cuando tu entrenador publique una, te llegará un aviso.</Vacio></>}
          {!!registros.data?.length && <section className="mt-10"><Titulo>Entrenamientos anteriores</Titulo><HistorialRegistros propio registros={registros.data} /></section>}
          {antes.length > 0 && <section className="mt-10"><Titulo>Rutinas anteriores</Titulo>
            <ul className="divide-y divide-white/10 border-y border-white/10">{antes.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 py-3"><div><p className="font-semibold">{x.nombre}</p><p className="text-sm text-white/55">Desde el {fecha(x.inicia_el)}</p></div>
                {x.pdf_path ? <Documento path={x.pdf_path} nombre={x.nombre} estilo="borde" chico /> : <Boton chico estilo="borde" icono="descargar" onClick={() => imprimirRutina(x)}>Descargar</Boton>}</li>))}</ul></section>}
        </>
      );
    }}</Datos>
  );
}
