"use client";
import { useState } from "react";
import { fecha, fechaCorta, numero } from "@/lib/formato";

const EJE = "fill-white/55 text-[12px]";
/** Escala con números redondos. */
function marcas(min: number, max: number, n = 4) {
  if (min === max) { min -= 1; max += 1; }
  const bruto = (max - min) / n, pot = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((k) => k * pot).find((k) => k >= bruto)!;
  const r: number[] = [];
  for (let v = Math.floor(min / paso) * paso; v < max + paso; v += paso) r.push(Number(v.toFixed(6)));
  return r;
}

function Globo({ x, children }: { x: number; children: React.ReactNode }) {
  return <div role="status" className="pointer-events-none absolute top-0 z-10 whitespace-nowrap border border-white/20 bg-carbon px-2.5 py-1.5 text-xs shadow-lg" style={{ left: `${x}%`, transform: `translateX(${x > 70 ? "-100%" : x < 30 ? "0" : "-50%"})` }}>{children}</div>;
}
const TablaDatos = ({ titulo, filas }: { titulo: string; filas: [string, string][] }) => (
  <details className="mt-2 text-xs text-white/60">
    <summary className="inline-block py-1 hover:text-lime">Ver datos</summary>
    <table className="mt-1 w-full max-w-xs"><caption className="sr-only">{titulo}</caption><tbody>{filas.map(([a, b], i) => <tr key={i} className="border-b border-white/10"><th scope="row" className="py-1 text-left font-normal">{a}</th><td className="text-right tabular-nums">{b}</td></tr>)}</tbody></table>
  </details>
);

/** Evolución en el tiempo: la separación horizontal respeta los días reales. */
export function Linea({ titulo, puntos, unidad }: { titulo: string; puntos: { fecha: string; valor: number }[]; unidad: string }) {
  const [sel, setSel] = useState<number | null>(null);
  const W = 360, H = 170, izq = 38, der = 12, arr = 12, aba = 24;
  const t = puntos.map((p) => Date.parse(p.fecha)), v = puntos.map((p) => p.valor);
  const esc = marcas(Math.min(...v), Math.max(...v)), [lo, hi] = [esc[0], esc[esc.length - 1]];
  const ancho = t[t.length - 1] - t[0] || 1;
  const x = (i: number) => (puntos.length === 1 ? (izq + W - der) / 2 : izq + ((t[i] - t[0]) / ancho) * (W - izq - der));
  const y = (n: number) => arr + (1 - (n - lo) / (hi - lo)) * (H - arr - aba);
  const texto = (n: number) => `${numero(n)} ${unidad}`;
  const mover = (e: React.PointerEvent<SVGSVGElement>) => {
    const c = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - c.left) / c.width) * W;
    setSel(puntos.reduce((m, _, i) => (Math.abs(x(i) - px) < Math.abs(x(m) - px) ? i : m), 0));
  };
  return (
    <figure className="max-w-xl">
      <figcaption className="mb-2 flex items-baseline justify-between gap-3 text-sm"><span className="font-semibold">{titulo}</span><span className="tabular-nums text-white/70">{texto(v[v.length - 1])}</span></figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-label={`${titulo}: de ${texto(v[0])} a ${texto(v[v.length - 1])}`} onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setSel(null)}>
          {esc.map((m) => <g key={m}><line x1={izq} x2={W - der} y1={y(m)} y2={y(m)} stroke="rgb(255 255 255 / .1)" /><text x={izq - 8} y={y(m) + 4} textAnchor="end" className={EJE}>{numero(m)}</text></g>)}
          <text x={puntos.length === 1 ? x(0) : izq} y={H - 6} textAnchor={puntos.length === 1 ? "middle" : "start"} className={EJE}>{fechaCorta(puntos[0].fecha)}</text>
          {puntos.length > 1 && <text x={W - der} y={H - 6} textAnchor="end" className={EJE}>{fechaCorta(puntos[puntos.length - 1].fecha)}</text>}
          {sel !== null && <line x1={x(sel)} x2={x(sel)} y1={arr} y2={H - aba} stroke="rgb(255 255 255 / .35)" />}
          <polyline points={puntos.map((p, i) => `${x(i)},${y(p.valor)}`).join(" ")} fill="none" stroke="var(--color-lime)" strokeWidth="2" strokeLinejoin="round" />
          {puntos.map((p, i) => (puntos.length < 25 || i === sel) && <circle key={i} cx={x(i)} cy={y(p.valor)} r={i === sel ? 6 : 4} fill="var(--color-lime)" stroke="var(--color-panel)" strokeWidth="2" />)}
        </svg>
        {sel !== null && <Globo x={(x(sel) / W) * 100}><b>{texto(v[sel])}</b> · {fecha(puntos[sel].fecha)}</Globo>}
      </div>
      <TablaDatos titulo={titulo} filas={puntos.map((p) => [fecha(p.fecha), texto(p.valor)])} />
    </figure>
  );
}

/** Comparación por mes. Parte siempre de cero. */
export function Columnas({ titulo, datos, formato }: { titulo: string; datos: { etiqueta: string; valor: number }[]; formato: (n: number) => string }) {
  const [sel, setSel] = useState<number | null>(null);
  const W = 440, H = 190, izq = 6, arr = 12, aba = 24;
  const esc = marcas(0, Math.max(1, ...datos.map((d) => d.valor)), 3), hi = esc[esc.length - 1];
  const paso = (W - izq * 2) / datos.length, y = (n: number) => arr + (1 - n / hi) * (H - arr - aba), piso = y(0);
  return (
    <figure>
      <figcaption className="mb-2 text-sm font-semibold">{titulo}</figcaption>
      <div className="relative">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${titulo}. Último mes: ${formato(datos[datos.length - 1].valor)}`} onPointerLeave={() => setSel(null)}>
          {esc.slice(1).map((m) => <line key={m} x1={izq} x2={W - izq} y1={y(m)} y2={y(m)} stroke="rgb(255 255 255 / .1)" />)}
          <line x1={izq} x2={W - izq} y1={piso} y2={piso} stroke="rgb(255 255 255 / .3)" />
          {datos.map((d, i) => {
            const a = Math.min(28, paso - 8), x = izq + paso * i + (paso - a) / 2, h = piso - y(d.valor), r = Math.min(4, h);
            return (
              <g key={i} onPointerEnter={() => setSel(i)} onPointerDown={() => setSel(i)}>
                <rect x={izq + paso * i} y={0} width={paso} height={H} fill="transparent" />
                {d.valor > 0 && <path d={`M${x} ${piso}v${-(h - r)}q0 ${-r} ${r} ${-r}h${a - 2 * r}q${r} 0 ${r} ${r}v${h - r}Z`} fill="var(--color-lime)" opacity={sel === null || sel === i ? 1 : 0.45} />}
                <text x={x + a / 2} y={H - 6} textAnchor="middle" className={EJE}>{d.etiqueta}</text>
              </g>);
          })}
        </svg>
        {sel !== null && <Globo x={((izq + paso * (sel + 0.5)) / W) * 100}>{datos[sel].etiqueta}: <b>{formato(datos[sel].valor)}</b></Globo>}
      </div>
      <TablaDatos titulo={titulo} filas={datos.map((d) => [d.etiqueta, formato(d.valor)])} />
    </figure>
  );
}

export function Reparto({ titulo, datos }: { titulo: string; datos: { etiqueta: string; valor: number }[] }) {
  const max = Math.max(1, ...datos.map((d) => d.valor)), total = datos.reduce((s, d) => s + d.valor, 0);
  return (
    <figure>
      <figcaption className="mb-4 text-sm font-semibold">{titulo}</figcaption>
      <ul className="space-y-3">{datos.map((d) => (
        <li key={d.etiqueta}>
          <div className="mb-1 flex justify-between gap-3 text-sm"><span>{d.etiqueta}</span><span className="tabular-nums text-white/70">{d.valor} · {Math.round((d.valor / total) * 100)}%</span></div>
          <div className="h-2.5 rounded-r bg-lime" style={{ width: `${(d.valor / max) * 100}%` }} />
        </li>))}
      </ul>
    </figure>
  );
}
