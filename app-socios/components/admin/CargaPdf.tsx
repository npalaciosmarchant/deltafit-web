"use client";
import Documento from "../Documento";
import { Campo } from "../ui";

export default function CargaPdf({ archivo, cambiar, actual, nombre }: { archivo: File | null; cambiar: (f: File | null) => void; actual?: string | null; nombre: string }) {
  return (
    <div className="space-y-3 border border-dashed border-white/25 p-5">
      <Campo etiqueta={actual ? "Reemplazar PDF" : "Archivo PDF"} ayuda="Máximo 15 MB. Queda privado: solo lo abre el socio.">{(id) => <input id={id} type="file" accept="application/pdf" onChange={(e) => cambiar(e.target.files?.[0] ?? null)} className="w-full text-sm file:mr-4 file:min-h-11 file:border-0 file:bg-white/15 file:px-4 file:font-bold file:text-white" />}</Campo>
      {actual && !archivo && <Documento path={actual} nombre={nombre} estilo="borde" chico />}
    </div>
  );
}
export const Origen = ({ valor, cambiar }: { valor: "formulario" | "pdf"; cambiar: (v: "formulario" | "pdf") => void }) => (
  <div role="radiogroup" aria-label="Cómo cargar el plan" className="grid grid-cols-2 border border-white/15 p-1">{([["formulario", "Crear aquí"], ["pdf", "Subir PDF"]] as const).map(([v, t]) => (
    <button key={v} type="button" role="radio" aria-checked={valor === v} onClick={() => cambiar(v)} className={`min-h-11 font-condensed text-base font-bold uppercase tracking-wider transition ${valor === v ? "bg-lime text-carbon" : "text-white/65 hover:text-white"}`}>{t}</button>))}</div>
);
