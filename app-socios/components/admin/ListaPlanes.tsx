"use client";
import Link from "next/link";
import { useState } from "react";
import { useGuardar } from "@/lib/consultas";
import { fecha } from "@/lib/formato";
import { pedir, supabase } from "@/lib/supabase";
import type { PlanNutricion, Rutina } from "@/lib/tipos";
import { Boton, Confirmar, EstadoDePlan, Vacio } from "../ui";
import EditorNutricion from "./EditorNutricion";
import EditorRutina from "./EditorRutina";

type Props = { tipo: "nutricion"; planes: PlanNutricion[] } | { tipo: "rutina"; planes: Rutina[] };
/** Planes de un socio o de todos (con nombres), con sus acciones. */
export default function ListaPlanes({ nombres, ...p }: Props & { nombres?: Map<string, string> }) {
  const [abierto, setAbierto] = useState<{ plan: PlanNutricion | Rutina; copiar: boolean } | null>(null);
  const [quitar, setQuitar] = useState<PlanNutricion | Rutina | null>(null);
  const borrador = quitar?.estado === "borrador";
  const accion = useGuardar((x: PlanNutricion | Rutina) => pedir(x.estado === "borrador" ? supabase.from(p.tipo === "nutricion" ? "planes_nutricion" : "rutinas").delete().eq("id", x.id) : supabase.rpc("archivar_plan", { p_tipo: p.tipo, p_id: x.id })), { exito: "Listo", listo: () => setQuitar(null) });
  if (!p.planes.length) return <Vacio titulo={p.tipo === "nutricion" ? "Sin planes nutricionales" : "Sin rutinas"} />;
  return (
    <>
      <ul className="divide-y divide-white/10 border-y border-white/10">{p.planes.map((x) => (
        <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <div className="min-w-0">
            {nombres && <Link href={`/admin/ficha/?id=${x.socio_id}&ver=${p.tipo === "nutricion" ? "nutricion" : "entrenamiento"}`} className="font-condensed text-sm font-semibold uppercase tracking-wider text-lime hover:underline">{nombres.get(x.socio_id) ?? "Socio"}</Link>}
            <p className="font-semibold">{x.nombre}</p>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-white/60"><EstadoDePlan estado={x.estado} />{fecha(x.inicia_el)}{x.termina_el && ` al ${fecha(x.termina_el)}`}{x.origen === "pdf" && " · PDF"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {x.estado !== "archivado" && <Boton chico estilo="borde" onClick={() => setAbierto({ plan: x, copiar: false })}>Editar</Boton>}
            {x.origen === "formulario" && <Boton chico estilo="texto" onClick={() => setAbierto({ plan: x, copiar: true })}>Duplicar</Boton>}
            {(x.estado === "publicado" || (x.estado === "borrador" && x.version === 0)) && <Boton chico estilo="texto" onClick={() => setQuitar(x)}>{x.estado === "borrador" ? "Borrar" : "Archivar"}</Boton>}
          </div>
        </li>))}</ul>
      {abierto && (p.tipo === "nutricion"
        ? <EditorNutricion plan={abierto.plan as PlanNutricion} copiar={abierto.copiar} socioId={abierto.copiar ? undefined : abierto.plan.socio_id} cerrar={() => setAbierto(null)} />
        : <EditorRutina rutina={abierto.plan as Rutina} copiar={abierto.copiar} socioId={abierto.copiar ? undefined : abierto.plan.socio_id} cerrar={() => setAbierto(null)} />)}
      {quitar && <Confirmar titulo={borrador ? "¿Borrar borrador?" : "¿Archivar plan?"} texto={borrador ? "No se puede recuperar." : "El socio lo verá en su historial, pero dejará de ser su plan actual."} accion={borrador ? "Borrar" : "Archivar"} cargando={accion.isPending} cerrar={() => setQuitar(null)} confirmar={() => accion.mutate(quitar)} />}
    </>
  );
}
