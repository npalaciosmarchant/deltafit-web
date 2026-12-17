"use client";
import { DeltaSolido } from "@/components/marca";
import TarjetaMembresia from "@/components/socio/TarjetaMembresia";
import { useYo } from "@/components/Sesion";
import { Datos, Enlace, EstadoSocio, Etiqueta, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useAjustes, useMembresias, usePagos, useResumen } from "@/lib/consultas";
import { clp, fecha, MEDIOS } from "@/lib/formato";

export default function MiPlan() {
  const yo = useYo();
  const resumen = useResumen(yo.id), historial = useMembresias(yo.id), pagos = usePagos(yo.id), ajustes = useAjustes().data;
  const r = resumen.data;
  const mensaje = encodeURIComponent(r?.plan_nombre ? `Hola Delta Fit, quiero renovar mi ${r.plan_nombre}.` : "Hola Delta Fit, quiero contratar un plan.");
  return (
    <div className="space-y-6">
      <Titulo nivel={1}>Mi plan</Titulo>
      <Datos de={resumen}>{(x) => x && (
        <>
          <TarjetaMembresia r={x} />
          {x.membresia_id && (
            <Tarjeta>
              <Titulo accion={x.estado_pago !== "pagado" && <Etiqueta tono="ambar">{x.estado_pago === "parcial" ? "Pago parcial" : "Pago pendiente"}</Etiqueta>}>Tu plan incluye</Titulo>
              <ul className="space-y-3">{[...(x.servicios ?? []), x.incluye_nutricion && "Asesoría nutricional"].filter(Boolean).map((s) => <li key={String(s)} className="flex items-center gap-3"><DeltaSolido className="h-3 w-3 shrink-0 text-lime" />{s}</li>)}</ul>
            </Tarjeta>)}
        </>)}</Datos>
      {ajustes?.whatsapp && r && <Enlace href={`https://wa.me/${ajustes.whatsapp}?text=${mensaje}`} estilo={["por_vencer", "vencida", "sin_plan"].includes(r.estado) ? "principal" : "borde"} className="w-full">{r.membresia_id ? "Renovar por WhatsApp" : "Consultar planes"}</Enlace>}
      <section><Titulo>Contrataciones</Titulo>
        <Datos de={historial}>{(l) => l.length ? <ul className="divide-y divide-white/10 border-y border-white/10">{l.map((m) => (
          <li key={m.id} className="py-3"><div className="flex items-center justify-between gap-3"><p className="font-semibold">{m.plan_nombre}</p><EstadoSocio estado={m.estado} /></div>
            <p className="mt-1 text-sm text-white/60">{fecha(m.inicia_el)} al {fecha(m.vence_el)} · {clp(m.precio)}</p></li>))}</ul> : <Vacio titulo="Sin contrataciones" />}</Datos>
      </section>
      <section><Titulo>Pagos</Titulo>
        <Datos de={pagos}>{(l) => l.length ? <ul className="divide-y divide-white/10 border-y border-white/10">{l.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 py-3"><div><p className="font-semibold">{clp(p.monto)}</p><p className="text-sm text-white/60">{fecha(p.fecha)} · {MEDIOS[p.medio]}</p></div>{p.estado !== "pagado" && <Etiqueta tono={p.estado === "pendiente" ? "ambar" : "borde"}>{p.estado}</Etiqueta>}</li>))}</ul> : <Vacio titulo="Sin pagos registrados" />}</Datos>
      </section>
    </div>
  );
}
