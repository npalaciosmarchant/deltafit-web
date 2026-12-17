"use client";
import Link from "next/link";
import { useState } from "react";
import { fechaLarga, numero } from "@/lib/formato";
import type { Registro } from "@/lib/tipos";
import { Boton } from "./ui";

export default function HistorialRegistros({ registros, propio }: { registros: Registro[]; propio?: boolean }) {
  const [n, setN] = useState(5);
  const dias = [...new Set(registros.map((r) => r.fecha))];
  return (
    <>
      <ul className="divide-y divide-white/10 border-y border-white/10">{dias.slice(0, n).map((d) => {
        const l = registros.filter((r) => r.fecha === d);
        return (
          <li key={d}><details><summary className="flex min-h-14 items-center justify-between gap-3"><span className="font-semibold first-letter:uppercase">{fechaLarga(d)}</span><span className="text-sm text-white/60">{l.filter((r) => r.completado).length} completados · ≈ {numero(l.reduce((s, r) => s + r.kcal, 0), 0)} kcal</span></summary>
            <ul className="space-y-1.5 pb-4 text-sm text-white/75">{l.map((r) => <li key={r.id} className="flex justify-between gap-3"><span>{r.ejercicio_nombre}</span><span className="shrink-0 tabular-nums">{(r.series.length ? r.series.map((x) => (x.min != null ? `${numero(x.min)} min` : x.kg ? `${numero(x.kg, 2)}×${x.reps}` : x.reps)).join("  ") : [r.peso_kg != null && `${numero(r.peso_kg, 2)} kg`, r.repeticiones].filter(Boolean).join(" · ")) || (r.completado ? "Completado" : "—")}</span></li>)}</ul>{propio && <Link href={`/resultado/?fecha=${d}`} className="mb-3 inline-flex min-h-11 items-center text-sm font-semibold text-lime underline underline-offset-4">Ver y compartir</Link>}</details></li>);
      })}</ul>
      {dias.length > n && <Boton chico estilo="texto" className="mt-2" onClick={() => setN(n + 15)}>Ver más días</Boton>}
    </>
  );
}
