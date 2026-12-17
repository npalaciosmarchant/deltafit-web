import Link from "next/link";
import { urlContenido } from "@/lib/archivos";
import { fechaCorta, PUBLICACIONES } from "@/lib/formato";
import type { Publicacion } from "@/lib/tipos";
import { Etiqueta } from "./ui";

export function FichaNovedad({ p }: { p: Publicacion }) {
  const importante = ["comunicado", "cambio_horario", "cierre"].includes(p.tipo);
  return (
    <Link href={`/novedad/?id=${p.id}`} className={`flex gap-4 border bg-panel transition hover:border-lime ${importante ? "border-alerta/60" : "border-white/10"}`}>
      {p.imagen_path && <img src={urlContenido(p.imagen_path)} alt="" loading="lazy" className="w-28 shrink-0 object-cover" />}
      <div className="min-w-0 flex-1 p-4">
        <p className="flex items-center gap-2 text-xs text-white/55"><Etiqueta tono={importante ? "ambar" : p.tipo === "promocion" ? "lima" : "gris"}>{PUBLICACIONES[p.tipo]}</Etiqueta>{p.publicada_en && fechaCorta(p.publicada_en)}</p>
        <h3 className="mt-2 font-bold leading-snug">{p.titulo}</h3>
        {p.texto && <p className="mt-1 line-clamp-2 text-sm text-white/65">{p.texto}</p>}
      </div>
    </Link>
  );
}
