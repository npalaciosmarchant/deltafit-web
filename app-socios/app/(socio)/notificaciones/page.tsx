"use client";
import { useRouter } from "next/navigation";
import { DeltaSolido } from "@/components/marca";
import { useYo } from "@/components/Sesion";
import { Boton, Datos, Titulo, Vacio } from "@/components/ui";
import { useGuardar, useNotificaciones } from "@/lib/consultas";
import { fechaHora } from "@/lib/formato";
import { pedir, supabase } from "@/lib/supabase";

export default function Notificaciones() {
  const yo = useYo();
  const router = useRouter();
  const lista = useNotificaciones(yo.id);
  const leer = useGuardar((id?: string) => {
    const q = supabase.from("notificaciones").update({ leida_en: new Date().toISOString() }).eq("socio_id", yo.id).is("leida_en", null);
    return pedir(id ? q.eq("id", id) : q);
  });
  return (
    <>
      <Titulo nivel={1} accion={lista.data?.some((n) => !n.leida_en) && <Boton chico estilo="texto" cargando={leer.isPending} onClick={() => leer.mutate(undefined)}>Marcar todo leído</Boton>}>Avisos</Titulo>
      <Datos de={lista}>{(l) => (l.length ? (
        <ul className="divide-y divide-white/10 border-y border-white/10">{l.map((n) => (
          <li key={n.id}>
            <button type="button" onClick={() => { if (!n.leida_en) leer.mutate(n.id); if (n.url !== "/notificaciones/") router.push(n.url); }} className="flex w-full gap-3 py-4 text-left hover:bg-white/5">
              <DeltaSolido className={`mt-1.5 h-3 w-3 shrink-0 ${n.leida_en ? "text-white/15" : "text-lime"}`} />
              <span className="min-w-0 flex-1">
                <span className={`block ${n.leida_en ? "text-white/75" : "font-bold"}`}>{n.titulo}{!n.leida_en && <span className="sr-only"> (sin leer)</span>}</span>
                <span className="mt-0.5 block whitespace-pre-line text-sm text-white/65">{n.cuerpo}</span>
                <span className="mt-1 block text-xs text-white/50">{fechaHora(n.creado_en)}</span>
              </span>
            </button>
          </li>))}
        </ul>) : <Vacio titulo="No tienes avisos">Aquí verás tus planes nuevos, vencimientos y comunicados.</Vacio>)}</Datos>
    </>
  );
}
