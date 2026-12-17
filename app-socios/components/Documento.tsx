"use client";
import { useState } from "react";
import { descargarPdf } from "@/lib/archivos";
import { mensajeError } from "@/lib/supabase";
import { avisar } from "./Avisos";
import { Boton } from "./ui";

export default function Documento({ path, nombre, estilo = "principal", chico }: { path: string; nombre: string; estilo?: "principal" | "borde"; chico?: boolean }) {
  const [cargando, setCargando] = useState(false);
  return <Boton estilo={estilo} chico={chico} icono="descargar" cargando={cargando} onClick={async () => {
    setCargando(true);
    await descargarPdf(path, nombre).catch((e) => avisar(mensajeError(e), "error"));
    setCargando(false);
  }}>Abrir PDF</Boton>;
}
