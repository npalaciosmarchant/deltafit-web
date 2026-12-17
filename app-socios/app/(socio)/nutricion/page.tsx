"use client";
import { useState } from "react";
import Documento from "@/components/Documento";
import { useYo } from "@/components/Sesion";
import { Boton, Datos, Titulo, Vacio, Ventana } from "@/components/ui";
import VistaNutricion from "@/components/VistaNutricion";
import { useNutricion } from "@/lib/consultas";
import { fecha } from "@/lib/formato";
import { imprimirNutricion } from "@/lib/imprimir";
import type { PlanNutricion } from "@/lib/tipos";

export default function Nutricion() {
  const planes = useNutricion(useYo().id);
  const [ver, setVer] = useState<PlanNutricion | null>(null);
  return (
    <Datos de={planes}>{(l) => {
      const p = l.find((x) => x.estado === "publicado"), antes = l.filter((x) => x.estado === "archivado");
      return (
        <>
          {p ? (
            <>
              <p className="eyebrow text-lime">Plan nutricional</p>
              <h1 className="display mt-2 text-4xl">{p.nombre}</h1>
              {p.objetivo && <p className="mt-3 text-white/80">{p.objetivo}</p>}
              <p className="mb-6 mt-2 text-sm text-white/55">Desde el {fecha(p.inicia_el)}{p.termina_el && ` hasta el ${fecha(p.termina_el)}`}</p>
              <VistaNutricion p={p} />
              {p.origen === "formulario" && <Boton estilo="borde" icono="descargar" className="mt-5 w-full" onClick={() => imprimirNutricion(p)}>Descargar plan</Boton>}
            </>
          ) : <><Titulo nivel={1}>Nutrición</Titulo><Vacio titulo="Aún no tienes un plan">Cuando el gimnasio publique tu plan nutricional te llegará un aviso.</Vacio></>}
          {antes.length > 0 && (
            <section className="mt-10"><Titulo>Planes anteriores</Titulo>
              <ul className="divide-y divide-white/10 border-y border-white/10">{antes.map((x) => (
                <li key={x.id} className="flex items-center justify-between gap-3 py-3">
                  <div><p className="font-semibold">{x.nombre}</p><p className="text-sm text-white/55">Desde el {fecha(x.inicia_el)}</p></div>
                  {x.pdf_path ? <Documento path={x.pdf_path} nombre={x.nombre} estilo="borde" chico /> : <Boton chico estilo="borde" onClick={() => setVer(x)}>Ver</Boton>}
                </li>))}
              </ul>
            </section>)}
          {ver && <Ventana titulo={ver.nombre} cerrar={() => setVer(null)}><VistaNutricion p={ver} /><Boton icono="descargar" className="mt-5 w-full" onClick={() => imprimirNutricion(ver)}>Descargar plan</Boton></Ventana>}
        </>
      );
    }}</Datos>
  );
}
