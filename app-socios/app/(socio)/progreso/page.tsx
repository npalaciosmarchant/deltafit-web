"use client";
import Progreso from "@/components/Progreso";
import { useYo } from "@/components/Sesion";
import { Titulo } from "@/components/ui";

export default function PaginaProgreso() {
  return <><Titulo nivel={1}>Mi progreso</Titulo><Progreso socioId={useYo().id} /></>;
}
