"use client";
import { useState } from "react";
import { Area, Boton, Casilla, Datos, Entrada, Etiqueta, Selector, Tabla, Titulo, Ventana } from "@/components/ui";
import { useGuardar, usePlanes } from "@/lib/consultas";
import { clp, plural } from "@/lib/formato";
import { pedir, supabase } from "@/lib/supabase";
import type { Plan } from "@/lib/tipos";

export default function Planes() {
  const planes = usePlanes();
  const [editar, setEditar] = useState<Partial<Plan> | null>(null);
  const guardar = useGuardar((f: FormData) => {
    const v = (k: string) => String(f.get(k) ?? "").trim();
    const d = { nombre: v("nombre"), publico: v("publico"), precio: Number(v("precio")), duracion: Number(v("duracion")), duracion_unidad: v("unidad"), servicios: v("servicios").split("\n").map((s) => s.trim()).filter(Boolean), incluye_entrenamiento: f.has("entrenamiento"), incluye_nutricion: f.has("nutricion"), activo: f.has("activo"), orden: Number(v("orden")) };
    return pedir(editar?.id ? supabase.from("planes").update(d).eq("id", editar.id) : supabase.from("planes").insert(d));
  }, { exito: "Plan guardado", listo: () => setEditar(null) });
  return (
    <>
      <Titulo nivel={1} accion={<Boton icono="mas" onClick={() => setEditar({})}>Nuevo plan</Boton>}>Planes comerciales</Titulo>
      <p className="mb-5 max-w-2xl text-white/65">Los cambios de precio valen para contrataciones nuevas. Las membresías ya contratadas mantienen sus condiciones.</p>
      <Datos de={planes}>{(l) => <Tabla filas={l} columnas={[
        { titulo: "Plan", orden: (p) => p.nombre, celda: (p) => <b>{p.nombre}</b> }, { titulo: "Público", orden: (p) => p.publico, celda: (p) => (p.publico === "general" ? "General" : "Estudiante") }, { titulo: "Precio", derecha: true, orden: (p) => p.precio, celda: (p) => <span className="tabular-nums">{clp(p.precio)}</span> },
        { titulo: "Duración", celda: (p) => (p.duracion_unidad === "mes" ? plural(p.duracion, "mes", "meses") : plural(p.duracion, "día")) }, { titulo: "Incluye", celda: (p) => [p.incluye_entrenamiento && "Entrenamiento", p.incluye_nutricion && "Nutrición"].filter(Boolean).join(", ") || "—" },
        { titulo: "Estado", celda: (p) => <Etiqueta tono={p.activo ? "lima" : "borde"}>{p.activo ? "Disponible" : "Oculto"}</Etiqueta> }, { titulo: "", derecha: true, celda: (p) => <Boton chico estilo="borde" aria-label={`Editar ${p.nombre}, ${p.publico}`} onClick={() => setEditar(p)}>Editar</Boton> },
      ]} />}</Datos>
      {editar && <Ventana titulo={editar.id ? "Editar plan" : "Nuevo plan"} cerrar={() => setEditar(null)}><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); guardar.mutate(new FormData(e.currentTarget)); }}>
        <Entrada etiqueta="Nombre" name="nombre" defaultValue={editar.nombre} required minLength={2} maxLength={80} />
        <div className="grid grid-cols-2 gap-4"><Selector etiqueta="Público" name="publico" defaultValue={editar.publico} opciones={[["general", "General"], ["estudiante", "Estudiante"]]} /><Entrada etiqueta="Precio (CLP)" name="precio" type="number" min={0} inputMode="numeric" defaultValue={editar.precio} required />
          <Entrada etiqueta="Duración" name="duracion" type="number" min={1} max={365} defaultValue={editar.duracion ?? 1} required /><Selector etiqueta="Unidad" name="unidad" defaultValue={editar.duracion_unidad ?? "mes"} opciones={[["mes", "Meses"], ["dia", "Días"]]} /></div>
        <Area etiqueta="Servicios incluidos" ayuda="Uno por línea." name="servicios" rows={4} defaultValue={editar.servicios?.join("\n")} />
        <div><Casilla name="entrenamiento" defaultChecked={editar.incluye_entrenamiento}>Incluye entrenamiento personalizado</Casilla><Casilla name="nutricion" defaultChecked={editar.incluye_nutricion}>Incluye asesoría nutricional</Casilla><Casilla name="activo" defaultChecked={editar.activo ?? true}>Disponible para contratar</Casilla></div>
        <Entrada caja="w-28" etiqueta="Orden" name="orden" type="number" defaultValue={editar.orden ?? (planes.data?.length ?? 0) + 1} /><Boton type="submit" className="w-full" cargando={guardar.isPending}>Guardar</Boton></form></Ventana>}
    </>
  );
}
