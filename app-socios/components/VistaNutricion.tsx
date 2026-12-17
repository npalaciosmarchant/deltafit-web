import { COMIDAS } from "@/lib/formato";
import type { PlanNutricion } from "@/lib/tipos";
import Documento from "./Documento";
import { Tarjeta } from "./ui";

export default function VistaNutricion({ p }: { p: PlanNutricion }) {
  return (
    <div className="space-y-4">
      {p.pdf_path && <Documento path={p.pdf_path} nombre={p.nombre} />}
      {p.comidas.filter((c) => c.alimentos.length || c.nota).map((c) => (
        <Tarjeta key={c.tipo}>
          <div className="flex items-baseline justify-between gap-3"><h3 className="display text-2xl">{COMIDAS[c.tipo]}</h3>{c.hora && <span className="font-condensed text-lg font-bold text-lime">{c.hora.slice(0, 5)}</span>}</div>
          <ul className="mt-3 divide-y divide-white/10">{c.alimentos.map((a, i) => <li key={i} className="flex justify-between gap-4 py-2"><span>{a.alimento}</span><span className="shrink-0 text-white/65">{a.cantidad}</span></li>)}</ul>
          {c.nota && <p className="mt-2 whitespace-pre-line text-sm text-white/65">{c.nota}</p>}
        </Tarjeta>
      ))}
      {p.hidratacion && <Tarjeta><h3 className="font-condensed text-lg font-bold uppercase tracking-wide">Hidratación</h3><p className="mt-1 whitespace-pre-line text-white/80">{p.hidratacion}</p></Tarjeta>}
      {p.observaciones && <Tarjeta><h3 className="font-condensed text-lg font-bold uppercase tracking-wide">Observaciones</h3><p className="mt-1 whitespace-pre-line text-white/80">{p.observaciones}</p></Tarjeta>}
    </div>
  );
}
