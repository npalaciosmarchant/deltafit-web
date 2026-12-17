"use client";
import { useState } from "react";
import { useSocios } from "@/lib/consultas";
import { Datos, Entrada, EstadoSocio } from "../ui";

export default function ElegirSocios({ elegidos, cambiar, uno }: { elegidos: string[]; cambiar: (ids: string[]) => void; uno?: boolean }) {
  const [texto, setTexto] = useState("");
  return (
    <fieldset>
      <Entrada etiqueta={uno ? "Socio" : `Socios (${elegidos.length} elegidos)`} type="search" placeholder="Buscar por nombre" value={texto} onChange={(e) => setTexto(e.target.value)} />
      <Datos de={useSocios()}>{(l) => (
        <ul className="mt-2 max-h-56 overflow-y-auto border border-white/15">{l.filter((s) => s.activo && s.nombre.toLowerCase().includes(texto.toLowerCase())).map((s) => (
          <li key={s.id}><label className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-1.5 hover:bg-white/5">
            <input type={uno ? "radio" : "checkbox"} name="socios" className="h-5 w-5 accent-[#d4ff00]" checked={elegidos.includes(s.id)} onChange={(e) => cambiar(uno ? [s.id] : e.target.checked ? [...elegidos, s.id] : elegidos.filter((x) => x !== s.id))} />
            <span className="flex-1">{s.nombre}</span><EstadoSocio estado={s.estado} /></label></li>))}
        </ul>)}</Datos>
    </fieldset>
  );
}
