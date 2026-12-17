"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Datos, Enlace, Etiqueta, Vacio } from "@/components/ui";
import { urlContenido } from "@/lib/archivos";
import { usePublicaciones } from "@/lib/consultas";
import { fecha, PUBLICACIONES } from "@/lib/formato";

function Detalle() {
  const id = useSearchParams().get("id");
  return (
    <Datos de={usePublicaciones()}>{(lista) => {
      const p = lista.find((x) => x.id === id);
      if (!p) return <Vacio titulo="Esta novedad ya no está disponible"><Enlace href="/inicio/" chico estilo="borde" className="mt-3">Ir al inicio</Enlace></Vacio>;
      return (
        <article>
          {p.imagen_path && <img src={urlContenido(p.imagen_path)} alt="" className="-mx-5 mb-5 w-[calc(100%+2.5rem)] max-w-none" />}
          <Etiqueta tono="lima">{PUBLICACIONES[p.tipo]}</Etiqueta>
          <h1 className="display mt-3 text-4xl">{p.titulo}</h1>
          <p className="mt-2 text-sm text-white/55">{fecha(p.publicada_en)}{p.visible_hasta && ` · Hasta el ${fecha(p.visible_hasta)}`}</p>
          <p className="mt-5 whitespace-pre-line leading-relaxed text-white/85">{p.texto}</p>
        </article>
      );
    }}</Datos>
  );
}
export default function Novedad() { return <Suspense><Detalle /></Suspense>; }
