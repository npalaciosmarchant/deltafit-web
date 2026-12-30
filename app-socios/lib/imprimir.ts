import { COMIDAS, DIAS, fecha, NIVELES } from "./formato";
import type { PlanNutricion, Rutina } from "./tipos";

const x = (t: unknown) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Descarga de planes creados en la plataforma: abre la impresión del teléfono, que permite guardar como PDF. */
function imprimir(titulo: string, cuerpo: string) {
  const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>${x(titulo)}</title><style>
    body{font:14px/1.5 system-ui,sans-serif;color:#111;margin:32px}header{display:flex;justify-content:space-between;border-bottom:6px solid #bdbdbd;padding-bottom:10px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    h1{font-size:26px;margin:18px 0 4px}h2{font-size:17px;margin:20px 0 6px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:6px 8px;border-bottom:1px solid #ccc;vertical-align:top}section{break-inside:avoid}p{margin:4px 0;white-space:pre-line}</style>
    <header><b>DELTA FIT</b><span>${x(titulo)}</span></header>${cuerpo}</html>`;
  // La app de iPhone no imprime desde la web: lo hace ella (ios/…/WebViewController.swift).
  const ios = (window as unknown as { webkit?: { messageHandlers?: { imprimir?: { postMessage(m: unknown): void } } } }).webkit?.messageHandlers?.imprimir;
  if (ios) return ios.postMessage({ titulo, html });
  const marco = document.createElement("iframe");
  marco.style.cssText = "position:fixed;width:0;height:0;border:0";
  marco.srcdoc = html;
  marco.onload = () => { marco.contentWindow!.onafterprint = () => marco.remove(); marco.contentWindow!.print(); };
  document.body.append(marco);
}
const cabeza = (p: PlanNutricion | Rutina, extra = "") =>
  `<h1>${x(p.nombre)}</h1><p>${fecha(p.inicia_el)}${p.termina_el ? ` al ${fecha(p.termina_el)}` : ""}${extra}</p>${p.objetivo ? `<p><b>Objetivo:</b> ${x(p.objetivo)}</p>` : ""}`;

export function imprimirNutricion(p: PlanNutricion) {
  imprimir("Plan nutricional", cabeza(p) + p.comidas.map((c) => `<section><h2>${COMIDAS[c.tipo]}${c.hora ? ` · ${c.hora.slice(0, 5)}` : ""}</h2><table>${c.alimentos.map((a) => `<tr><td>${x(a.alimento)}</td><td>${x(a.cantidad)}</td></tr>`).join("")}</table><p>${x(c.nota)}</p></section>`).join("")
    + (p.hidratacion ? `<h2>Hidratación</h2><p>${x(p.hidratacion)}</p>` : "") + (p.observaciones ? `<h2>Observaciones</h2><p>${x(p.observaciones)}</p>` : ""));
}
export function imprimirRutina(r: Rutina) {
  imprimir("Rutina de entrenamiento", cabeza(r, ` · Nivel ${NIVELES[r.nivel].toLowerCase()}`) + DIAS.map((d, i) => {
    const l = r.ejercicios.filter((e) => e.dia === i + 1);
    return l.length ? `<section><h2>${d}</h2><table><tr><th>Ejercicio</th><th>Series</th><th>Rep.</th><th>Peso</th><th>Descanso</th></tr>${l.map((e) => `<tr><td>${x(e.nombre)}${e.nota ? `<br><small>${x(e.nota)}</small>` : ""}</td><td>${e.series}</td><td>${x(e.repeticiones)}${e.tipo === "cardio" ? " min" : ""}</td><td>${x(e.peso_recomendado)}</td><td>${e.descanso_seg ? `${e.descanso_seg} s` : ""}</td></tr>`).join("")}</table></section>` : "";
  }).join("") + (r.observaciones ? `<h2>Observaciones</h2><p>${x(r.observaciones)}</p>` : ""));
}
