"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useVisitas } from "@/lib/consultas";
import { duracion, fechaChile, horaChile, minutosDe } from "@/lib/entrenar";
import { hoy } from "@/lib/formato";
import { useGuardarVisita } from "@/lib/registrar";
import type { Visita } from "@/lib/tipos";
import { Boton, Entrada, Ventana } from "../ui";

const reloj = (desde: string, ahora: number) => {
  const s = Math.max(0, Math.floor((ahora - Date.parse(desde)) / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
};
/** Hora de Chile (HH:MM) del día de la visita, como fecha completa. */
function aIso(v: Visita, hora: string, tras?: string) {
  const [h, m] = hora.split(":").map(Number), [h0, m0] = horaChile(v.entrada).split(":").map(Number);
  let t = Math.floor(Date.parse(v.entrada) / 60000) * 60000 + ((h - h0) * 60 + m - m0) * 60000;
  if (tras && t <= Date.parse(tras)) t += 864e5; // salió pasada la medianoche
  return new Date(t).toISOString();
}

export function CorregirVisita({ v, cerrar }: { v: Visita; cerrar: () => void }) {
  const guardar = useGuardarVisita();
  const [error, setError] = useState("");
  return (
    <Ventana titulo={v.salida ? "Corregir horario" : "¿A qué hora saliste?"} cerrar={cerrar}>
      <form className="space-y-4" onSubmit={(ev) => {
        ev.preventDefault();
        const f = new FormData(ev.currentTarget), entrada = aIso(v, String(f.get("entrada"))), salida = aIso(v, String(f.get("salida")), entrada);
        if (Date.parse(salida) > Date.now() + 60_000) return setError("La salida no puede ser futura.");
        if (Date.parse(salida) - Date.parse(entrada) > 12 * 36e5) return setError("Revisa las horas: son más de 12 horas.");
        guardar.mutate({ ...v, entrada, salida, estimada: false });
        cerrar();
      }}>
        <div className="grid grid-cols-2 gap-4"><Entrada etiqueta="Ingreso" name="entrada" type="time" required defaultValue={horaChile(v.entrada)} /><Entrada etiqueta="Salida" name="salida" type="time" required defaultValue={v.salida ? horaChile(v.salida) : ""} /></div>
        {error && <p role="alert" className="text-sm font-semibold text-peligro">{error}</p>}
        <Boton type="submit" className="w-full">Guardar</Boton>
      </form>
    </Ventana>
  );
}

/** Ingreso y salida del gimnasio. */
export default function TarjetaVisita({ socioId }: { socioId: string }) {
  const visitas = useVisitas(socioId).data;
  const guardar = useGuardarVisita();
  const router = useRouter();
  const [ahora, setAhora] = useState(() => Date.now());
  const [corregir, setCorregir] = useState<Visita | null>(null);
  const abierta = visitas?.find((v) => !v.salida);
  useEffect(() => {
    if (!abierta) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [abierta]);
  if (!visitas) return null;

  const deHoy = visitas.filter((v) => v.salida && fechaChile(v.entrada) === hoy());
  const olvidada = abierta && ahora - Date.parse(abierta.entrada) > 5 * 36e5;
  return (
    <section aria-label="Tiempo en el gimnasio" className={`border p-5 ${abierta ? "border-lime bg-lime text-carbon" : "border-white/10 bg-panel"}`}>
      {abierta && !olvidada ? (
        <div className="flex items-center justify-between gap-4">
          <div><p className="text-sm font-semibold">En el gym desde las {horaChile(abierta.entrada)}</p><p role="timer" className="display mt-1 text-4xl tabular-nums">{reloj(abierta.entrada, ahora)}</p></div>
          <Boton chico className="shrink-0 !bg-carbon !text-white hover:!bg-graphite" onClick={() => {
            guardar.mutate({ ...abierta, salida: new Date(Math.max(Date.now(), Date.parse(abierta.entrada) + 1000)).toISOString() });
            router.push(`/resultado/?fecha=${fechaChile(abierta.entrada)}`);
          }}>Marcar salida</Boton>
        </div>
      ) : olvidada ? (
        <div className="flex flex-wrap items-center justify-between gap-4"><p className="font-semibold">Entraste a las {horaChile(abierta.entrada)} y no marcaste tu salida.</p><Boton className="!bg-carbon !text-white" onClick={() => setCorregir(abierta)}>Indicar salida</Boton></div>
      ) : (
        <div className="flex items-center justify-between gap-4">
          <div>{deHoy.length ? <><p className="text-sm text-white/65">Hoy entrenaste</p><p className="display mt-1 text-3xl">{duracion(deHoy.reduce((s, v) => s + minutosDe(v), 0))}</p><Link href="/resultado/" className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-lime underline underline-offset-4">Ver y compartir</Link></> : <><p className="display text-2xl">¿Llegaste al gym?</p><p className="mt-1 text-sm text-white/65">Marca tu ingreso para medir tu tiempo.</p></>}</div>
          <Boton chico estilo={deHoy.length ? "borde" : "principal"} className="shrink-0" onClick={() => { setAhora(Date.now()); guardar.mutate({ id: crypto.randomUUID(), socio_id: socioId, entrada: new Date().toISOString(), salida: null, estimada: false }); }}>{deHoy.length ? "Nuevo ingreso" : "Marcar ingreso"}</Boton>
        </div>
      )}
      {corregir && <div className="text-white"><CorregirVisita v={corregir} cerrar={() => setCorregir(null)} /></div>}
    </section>
  );
}
