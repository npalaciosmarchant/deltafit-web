"use client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useSocios } from "@/lib/consultas";
import { pedir, supabase } from "@/lib/supabase";
import type { EstadoPlan, PlanNutricion, Rutina } from "@/lib/tipos";
import { Boton, Datos, Entrada, Selector, Titulo } from "../ui";
import EditorNutricion from "./EditorNutricion";
import EditorRutina from "./EditorRutina";
import ListaPlanes from "./ListaPlanes";

export default function PaginaPlanes({ tipo }: { tipo: "nutricion" | "rutina" }) {
  const nutricion = tipo === "nutricion", tabla = nutricion ? "planes_nutricion" : "rutinas";
  const socios = useSocios();
  const [estado, setEstado] = useState<EstadoPlan | "">("publicado");
  const [texto, setTexto] = useState("");
  const [nuevo, setNuevo] = useState(false);
  const planes = useQuery({ queryKey: [tabla, "todos", estado], queryFn: async () => {
    let q = supabase.from(tabla).select(nutricion ? "*,comidas(*)" : "*,ejercicios(*)").order("actualizado_en", { ascending: false }).limit(300);
    if (estado) q = q.eq("estado", estado);
    const l = await pedir<(PlanNutricion | Rutina)[]>(q);
    return l.map((x) => ("ejercicios" in x ? { ...x, ejercicios: x.ejercicios.filter((e) => e.activo).sort((a, b) => a.dia - b.dia || a.orden - b.orden) } : x));
  } });
  const nombres = new Map(socios.data?.map((s) => [s.id, s.nombre]));
  return (
    <>
      <Titulo nivel={1} accion={<Boton icono="mas" onClick={() => setNuevo(true)}>{nutricion ? "Nuevo plan" : "Nueva rutina"}</Boton>}>{nutricion ? "Nutrición" : "Entrenamiento"}</Titulo>
      <div className="mb-5 grid gap-3 sm:grid-cols-[2fr_1fr]"><Entrada etiqueta="Buscar" type="search" placeholder="Socio o nombre del plan" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <Selector etiqueta="Estado" value={estado} onChange={(e) => setEstado(e.target.value as EstadoPlan | "")} opciones={[["publicado", "Publicados"], ["borrador", "Borradores"], ["archivado", "Historial"], ["", "Todos"]]} /></div>
      <Datos de={planes}>{(l) => {
        const f = l.filter((x) => `${nombres.get(x.socio_id)} ${x.nombre}`.toLowerCase().includes(texto.toLowerCase()));
        return nutricion ? <ListaPlanes tipo="nutricion" planes={f as PlanNutricion[]} nombres={nombres} /> : <ListaPlanes tipo="rutina" planes={f as Rutina[]} nombres={nombres} />;
      }}</Datos>
      {nuevo && (nutricion ? <EditorNutricion cerrar={() => setNuevo(false)} /> : <EditorRutina cerrar={() => setNuevo(false)} />)}
    </>
  );
}
