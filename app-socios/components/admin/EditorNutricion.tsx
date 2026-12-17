"use client";
import { useState } from "react";
import { subirPdf } from "@/lib/archivos";
import { useGuardar } from "@/lib/consultas";
import { COMIDAS, hoy } from "@/lib/formato";
import { Aviso, pedir, supabase } from "@/lib/supabase";
import type { Alimento, PlanNutricion, TipoComida } from "@/lib/tipos";
import { Area, Boton, Entrada, Ventana } from "../ui";
import CargaPdf, { Origen } from "./CargaPdf";
import ElegirSocios from "./ElegirSocios";

const TIPOS = Object.keys(COMIDAS) as TipoComida[];
const SUGERIDA: Record<TipoComida, string> = { desayuno: "08:00", colacion_manana: "11:00", almuerzo: "13:30", colacion_tarde: "17:00", cena: "20:30" };

/** plan con copiar: parte de uno existente, pero crea otro nuevo. */
export default function EditorNutricion({ socioId, plan, copiar, cerrar }: { socioId?: string; plan?: PlanNutricion; copiar?: boolean; cerrar: () => void }) {
  const edita = plan && !copiar;
  const [socios, setSocios] = useState<string[]>(socioId ? [socioId] : []);
  const [d, setD] = useState({
    nombre: plan?.nombre ?? "", objetivo: plan?.objetivo ?? "", inicia_el: edita ? plan.inicia_el : hoy(), termina_el: edita ? plan.termina_el ?? "" : "",
    hidratacion: plan?.hidratacion ?? "", observaciones: plan?.observaciones ?? "", origen: plan?.origen ?? ("formulario" as const),
  });
  const [comidas, setComidas] = useState(() => TIPOS.map((tipo) => {
    const c = plan?.comidas.find((x) => x.tipo === tipo);
    return { tipo, hora: c?.hora?.slice(0, 5) ?? SUGERIDA[tipo], nota: c?.nota ?? "", alimentos: c?.alimentos.length ? c.alimentos : [{ alimento: "", cantidad: "" }] };
  }));
  const [pdf, setPdf] = useState<File | null>(null);
  const campo = (k: keyof typeof d) => ({ value: d[k], onChange: (e: { target: { value: string } }) => setD({ ...d, [k]: e.target.value }) });
  const comida = (i: number, c: Partial<(typeof comidas)[number]>) => setComidas(comidas.map((x, j) => (j === i ? { ...x, ...c } : x)));
  const alimento = (i: number, j: number, a: Partial<Alimento>) => comida(i, { alimentos: comidas[i].alimentos.map((x, k) => (k === j ? { ...x, ...a } : x)) });

  const guardar = useGuardar(async (publicar: boolean) => {
    const socio = socios[0];
    if (!socio) throw new Aviso("Elige un socio.");
    if (d.nombre.trim().length < 2) throw new Aviso("Escribe el nombre del plan.");
    if (!d.inicia_el) throw new Aviso("Elige la fecha de inicio.");
    if (d.termina_el && d.termina_el < d.inicia_el) throw new Aviso("El término no puede ser anterior al inicio.");
    const lista = comidas.map((c) => ({ ...c, alimentos: c.alimentos.filter((a) => a.alimento.trim()).map((a) => ({ alimento: a.alimento.trim(), cantidad: a.cantidad.trim() })) })).filter((c) => c.alimentos.length || c.nota.trim());
    const esPdf = d.origen === "pdf";
    const path = !esPdf ? null : pdf ? await subirPdf(socio, pdf) : edita ? plan.pdf_path : null;
    return pedir(supabase.rpc("guardar_nutricion", { p: { ...d, nombre: d.nombre.trim(), ...(edita ? { id: plan.id } : {}), socio_id: socio, pdf_path: path, comidas: esPdf ? [] : lista }, p_publicar: publicar }));
  }, { listo: cerrar, exito: "Plan guardado" });
  const publicado = edita && plan.estado === "publicado";
  return (
    <Ventana titulo={edita ? "Editar plan nutricional" : "Nuevo plan nutricional"} cerrar={cerrar} ancha>
      <div className="space-y-6">
        {!socioId && <ElegirSocios uno elegidos={socios} cambiar={setSocios} />}
        <div className="grid gap-4 sm:grid-cols-2">
          <Entrada etiqueta="Nombre del plan" maxLength={120} {...campo("nombre")} /><Entrada etiqueta="Objetivo nutricional" maxLength={500} {...campo("objetivo")} />
          <Entrada etiqueta="Inicio" type="date" {...campo("inicia_el")} /><Entrada etiqueta="Término (opcional)" type="date" min={d.inicia_el} {...campo("termina_el")} />
        </div>
        <Origen valor={d.origen} cambiar={(origen) => setD({ ...d, origen })} />
        {d.origen === "pdf" ? <CargaPdf archivo={pdf} cambiar={setPdf} actual={edita ? plan.pdf_path : null} nombre={d.nombre} /> : (
          <div className="space-y-5">{comidas.map((c, i) => (
            <fieldset key={c.tipo} className="border border-white/10 p-4">
              <legend className="px-2 font-condensed text-lg font-bold uppercase tracking-wide text-lime">{COMIDAS[c.tipo]}</legend>
              <Entrada caja="mb-3 w-36" etiqueta="Hora" type="time" value={c.hora} onChange={(e) => comida(i, { hora: e.target.value })} />
              <ul className="space-y-2">{c.alimentos.map((a, j) => (
                <li key={j} className="grid grid-cols-[1fr_38%_2.75rem] gap-2">
                  <input aria-label={`Alimento ${j + 1} de ${COMIDAS[c.tipo]}`} placeholder="Alimento" value={a.alimento} maxLength={120} onChange={(e) => alimento(i, j, { alimento: e.target.value })} className="min-h-11 min-w-0 border border-white/20 bg-carbon px-3" />
                  <input aria-label={`Cantidad ${j + 1} de ${COMIDAS[c.tipo]}`} placeholder="Cantidad" value={a.cantidad} maxLength={60} onChange={(e) => alimento(i, j, { cantidad: e.target.value })} className="min-h-11 min-w-0 border border-white/20 bg-carbon px-3" />
                  <Boton estilo="texto" icono="borrar" chico className="!px-0" aria-label={`Quitar alimento ${j + 1}`} onClick={() => comida(i, { alimentos: c.alimentos.length > 1 ? c.alimentos.filter((_, k) => k !== j) : [{ alimento: "", cantidad: "" }] })} />
                </li>))}</ul>
              <Boton estilo="texto" chico icono="mas" className="mt-1 !px-0" onClick={() => comida(i, { alimentos: [...c.alimentos, { alimento: "", cantidad: "" }] })}>Alimento</Boton>
              <Entrada caja="mt-2" etiqueta="Nota" value={c.nota} maxLength={1000} onChange={(e) => comida(i, { nota: e.target.value })} />
            </fieldset>))}
          </div>)}
        <div className="grid gap-4 sm:grid-cols-2"><Area etiqueta="Hidratación" maxLength={1000} {...campo("hidratacion")} /><Area etiqueta="Observaciones generales" maxLength={3000} {...campo("observaciones")} /></div>
        <div className="flex flex-wrap justify-end gap-3 border-t border-white/10 pt-5">
          {!publicado && <Boton estilo="borde" cargando={guardar.isPending} onClick={() => guardar.mutate(false)}>Guardar borrador</Boton>}
          <Boton cargando={guardar.isPending} onClick={() => guardar.mutate(true)}>{publicado ? "Publicar cambios" : "Publicar y avisar"}</Boton>
        </div>
      </div>
    </Ventana>
  );
}
