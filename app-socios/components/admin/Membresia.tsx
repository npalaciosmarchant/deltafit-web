"use client";
import { useState } from "react";
import { useGuardar, useMembresias, usePagos, usePlanes } from "@/lib/consultas";
import { clp, fecha, finPeriodo, hoy, MEDIOS, plural, sumarDias } from "@/lib/formato";
import { Aviso, pedir, supabase } from "@/lib/supabase";
import type { Membresia as TMembresia, Plan } from "@/lib/tipos";
import { Area, Boton, Casilla, Confirmar, Datos, Entrada, EstadoSocio, Etiqueta, Selector, Tabla, Tarjeta, Titulo, Vacio, Ventana } from "../ui";

export const nombrePlan = (p: Plan) => p.nombre + (p.publico === "estudiante" ? " · Estudiante" : "");
const medios = Object.entries(MEDIOS) as [string, string][];
const etiquetaPago = { pagado: ["lima", "Pagado"], parcial: ["ambar", "Parcial"], pendiente: ["ambar", "Pendiente"] } as const;

function Contratar({ socioId, previa, cerrar }: { socioId: string; previa?: TMembresia; cerrar: () => void }) {
  const planes = usePlanes().data?.filter((p) => p.activo) ?? [];
  const inicial = previa && previa.vence_el >= hoy() ? sumarDias(previa.vence_el, 1) : hoy();
  const [planId, setPlanId] = useState(previa?.plan_id ?? "");
  const plan = planes.find((p) => p.id === planId);
  const [inicio, setInicio] = useState(inicial);
  const [vence, setVence] = useState<string | null>(null);
  const [precio, setPrecio] = useState<string | null>(null);
  const [paga, setPaga] = useState(true);
  const finAuto = plan && inicio ? finPeriodo(inicio, plan.duracion, plan.duracion_unidad) : "";
  const guardar = useGuardar((f: FormData) => {
    if (!plan) throw new Aviso("Elige un plan.");
    const valor = Number(precio ?? plan.precio), monto = Number(f.get("monto"));
    return pedir(supabase.rpc("contratar_plan", {
      p_socio: socioId, p_plan: plan.id, p_inicia: inicio, p_vence: vence || finAuto, p_precio: valor, p_contratada: String(f.get("contratada")), p_observaciones: String(f.get("obs") ?? ""),
      ...(paga && monto > 0 ? { p_pago_monto: monto, p_pago_medio: f.get("medio"), p_pago_estado: f.get("estado") } : {}),
    }));
  }, { exito: previa ? "Renovación registrada" : "Plan contratado", listo: cerrar });
  return (
    <Ventana titulo={previa ? "Renovar membresía" : "Contratar plan"} cerrar={cerrar}>
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); guardar.mutate(new FormData(e.currentTarget)); }}>
        <Selector etiqueta="Plan" required value={planId} onChange={(e) => { setPlanId(e.target.value); setPrecio(null); setVence(null); }} opciones={[["", "Elige un plan"], ...planes.map((p): [string, string] => [p.id, `${nombrePlan(p)} · ${clp(p.precio)}`])]} />
        <div className="grid grid-cols-2 gap-4">
          <Entrada etiqueta="Contratación" name="contratada" type="date" defaultValue={hoy()} max={hoy()} required />
          <Entrada etiqueta="Precio (CLP)" type="number" min={0} inputMode="numeric" value={precio ?? plan?.precio ?? ""} onChange={(e) => setPrecio(e.target.value)} required />
          <Entrada etiqueta="Inicio" type="date" value={inicio} onChange={(e) => { setInicio(e.target.value); setVence(null); }} required />
          <Entrada etiqueta="Vencimiento" type="date" value={vence ?? finAuto} min={inicio} onChange={(e) => setVence(e.target.value)} required />
        </div>
        {previa && inicial > hoy() && <p className="text-sm text-white/60">Parte al terminar la membresía actual: el socio no pierde días.</p>}
        <Casilla checked={paga} onChange={(e) => setPaga(e.target.checked)}>Registrar el pago ahora</Casilla>
        {paga && <div className="grid grid-cols-2 gap-4 border-l-2 border-lime pl-4">
          <Entrada key={precio ?? plan?.precio} caja="col-span-2" etiqueta="Monto (CLP)" name="monto" type="number" min={1} inputMode="numeric" defaultValue={precio ?? plan?.precio ?? ""} required />
          <Selector etiqueta="Medio de pago" name="medio" opciones={medios} /><Selector etiqueta="Estado" name="estado" opciones={[["pagado", "Pagado"], ["pendiente", "Pendiente"]]} /></div>}
        <Area etiqueta="Observaciones internas" name="obs" maxLength={1000} rows={2} />
        <Boton type="submit" className="w-full" cargando={guardar.isPending}>{previa ? "Registrar renovación" : "Contratar"}</Boton>
      </form>
    </Ventana>
  );
}

export default function Membresia({ socioId }: { socioId: string }) {
  const historial = useMembresias(socioId);
  const [contratar, setContratar] = useState(false);
  const [accion, setAccion] = useState<["suspender" | "reactivar" | "anular", TMembresia] | null>(null);
  const ejecutar = useGuardar(([a, m]: NonNullable<typeof accion>) => pedir(supabase.rpc(`${a}_membresia`, { p_id: m.id })), { exito: "Membresía actualizada", listo: () => setAccion(null) });
  const textos = { suspender: ["Suspender membresía", "Los días que quedan se congelan y se devuelven al reactivarla."], reactivar: ["Reactivar membresía", "El vencimiento se corre los días que estuvo suspendida."], anular: ["Anular membresía", "Deja de contar como vigente, pero queda en el historial. Los pagos no cambian: si corresponde, anúlalos en Pagos."] };
  return (
    <Datos de={historial}>{(l) => {
      const validas = l.filter((m) => m.estado !== "anulada");
      const actual = validas.find((m) => ["activa", "por_vencer", "suspendida"].includes(m.estado)) ?? validas.find((m) => m.estado === "programada") ?? validas[0];
      const ultima = [...validas].sort((a, b) => b.vence_el.localeCompare(a.vence_el))[0];
      return (
        <>
          {actual ? (
            <Tarjeta>
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div><EstadoSocio estado={actual.estado} /><h3 className="display mt-3 text-3xl">{actual.plan_nombre}</h3></div>
                {["activa", "por_vencer", "suspendida"].includes(actual.estado) && <p className="display text-4xl">{plural(actual.dias_restantes, "día")}</p>}
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">{([["Contratación", fecha(actual.contratada_el)], ["Inicio", fecha(actual.inicia_el)], ["Vencimiento", fecha(actual.vence_el)], ["Precio", clp(actual.precio)],
                ["Pago", <Etiqueta key="p" tono={etiquetaPago[actual.estado_pago][0]}>{etiquetaPago[actual.estado_pago][1]}</Etiqueta>], ["Medio", actual.medio_pago ? MEDIOS[actual.medio_pago] : "—"], ["Entrenamiento", actual.incluye_entrenamiento ? "Incluido" : "No incluido"], ["Nutrición", actual.incluye_nutricion ? "Incluida" : "No incluida"]] as const).map(([t, v]) => <div key={t}><dt className="text-white/55">{t}</dt><dd className="mt-0.5 font-semibold">{v}</dd></div>)}</dl>
              {actual.servicios.length > 0 && <p className="mt-4 text-sm text-white/70">{actual.servicios.join(" · ")}</p>}
              {actual.observaciones && <p className="mt-3 whitespace-pre-line text-sm text-white/70">{actual.observaciones}</p>}
              <div className="mt-6 flex flex-wrap gap-3">
                {actual.estado === "suspendida" ? <Boton onClick={() => setAccion(["reactivar", actual])}>Reactivar</Boton> : <Boton onClick={() => setContratar(true)}>Renovar</Boton>}
                {["activa", "por_vencer"].includes(actual.estado) && <Boton estilo="borde" onClick={() => setAccion(["suspender", actual])}>Suspender</Boton>}
                {actual.estado !== "vencida" && <Boton estilo="texto" onClick={() => setAccion(["anular", actual])}>Anular</Boton>}
              </div>
            </Tarjeta>
          ) : <Vacio titulo="Sin plan contratado"><Boton className="mt-3" onClick={() => setContratar(true)}>Contratar plan</Boton></Vacio>}
          {contratar && <Contratar socioId={socioId} previa={ultima} cerrar={() => setContratar(false)} />}
          {accion && <Confirmar titulo={textos[accion[0]][0]} texto={textos[accion[0]][1]} accion={accion[0]} cargando={ejecutar.isPending} cerrar={() => setAccion(null)} confirmar={() => ejecutar.mutate(accion)} />}
        </>);
    }}</Datos>
  );
}

export function Renovaciones({ socioId }: { socioId: string }) {
  return <Datos de={useMembresias(socioId)}>{(l) => l.length ? <Tabla filas={l} columnas={[
    { titulo: "Plan", celda: (m) => <b>{m.plan_nombre}</b> }, { titulo: "Tipo", celda: (m) => (m.renovacion_de ? "Renovación" : "Inscripción") }, { titulo: "Contratada", orden: (m) => m.contratada_el, celda: (m) => fecha(m.contratada_el) },
    { titulo: "Inicio", orden: (m) => m.inicia_el, celda: (m) => fecha(m.inicia_el) }, { titulo: "Vence", orden: (m) => m.vence_el, celda: (m) => fecha(m.vence_el) }, { titulo: "Precio", derecha: true, orden: (m) => m.precio, celda: (m) => clp(m.precio) }, { titulo: "Estado", celda: (m) => <EstadoSocio estado={m.estado} /> },
  ]} /> : <Vacio titulo="Sin contrataciones" />}</Datos>;
}

export function Pagos({ socioId }: { socioId: string }) {
  const pagos = usePagos(socioId), membresias = useMembresias(socioId).data?.filter((m) => m.estado !== "anulada") ?? [];
  const [nuevo, setNuevo] = useState(false);
  const agregar = useGuardar((f: FormData) => pedir(supabase.from("pagos").insert({ socio_id: socioId, membresia_id: f.get("membresia") || null, monto: Number(f.get("monto")), medio: f.get("medio"), estado: f.get("estado"), fecha: f.get("fecha"), nota: String(f.get("nota")).trim() || null })), { exito: "Pago registrado", listo: () => setNuevo(false) });
  const estado = useGuardar(({ id, estado }: { id: string; estado: string }) => pedir(supabase.from("pagos").update({ estado }).eq("id", id)), { exito: "Pago actualizado" });
  const debe = membresias.find((m) => m.estado_pago !== "pagado") ?? membresias[0];
  return (
    <>
      <Titulo accion={<Boton chico icono="mas" onClick={() => setNuevo(true)}>Registrar pago</Boton>}>Pagos</Titulo>
      <Datos de={pagos}>{(l) => l.length ? <Tabla filas={l} columnas={[
        { titulo: "Fecha", orden: (p) => p.fecha, celda: (p) => fecha(p.fecha) }, { titulo: "Monto", derecha: true, orden: (p) => p.monto, celda: (p) => <b className={p.estado === "anulado" ? "line-through opacity-50" : ""}>{clp(p.monto)}</b> }, { titulo: "Medio", celda: (p) => MEDIOS[p.medio] },
        { titulo: "Membresía", celda: (p) => membresias.find((m) => m.id === p.membresia_id)?.plan_nombre ?? "—" }, { titulo: "Nota", celda: (p) => p.nota ?? "—" },
        { titulo: "Estado", celda: (p) => <select aria-label={`Estado del pago del ${fecha(p.fecha)}`} value={p.estado} disabled={estado.isPending} onChange={(e) => estado.mutate({ id: p.id, estado: e.target.value })} className="min-h-11 border border-white/20 bg-carbon px-2"><option value="pagado">Pagado</option><option value="pendiente">Pendiente</option><option value="anulado">Anulado</option></select> },
      ]} /> : <Vacio titulo="Sin pagos registrados" />}</Datos>
      {nuevo && <Ventana titulo="Registrar pago" cerrar={() => setNuevo(false)}><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); agregar.mutate(new FormData(e.currentTarget)); }}>
        <Selector etiqueta="Membresía" name="membresia" defaultValue={debe?.id ?? ""} opciones={[...membresias.map((m): [string, string] => [m.id, `${m.plan_nombre} · desde ${fecha(m.inicia_el)}`]), ["", "Otro concepto"]]} />
        <div className="grid grid-cols-2 gap-4"><Entrada etiqueta="Monto (CLP)" name="monto" type="number" min={1} inputMode="numeric" required defaultValue={debe && debe.precio > debe.pagado ? debe.precio - debe.pagado : ""} /><Entrada etiqueta="Fecha" name="fecha" type="date" defaultValue={hoy()} max={hoy()} required /><Selector etiqueta="Medio de pago" name="medio" opciones={medios} /><Selector etiqueta="Estado" name="estado" opciones={[["pagado", "Pagado"], ["pendiente", "Pendiente"]]} /></div>
        <Entrada etiqueta="Nota" name="nota" maxLength={500} /><Boton type="submit" className="w-full" cargando={agregar.isPending}>Guardar pago</Boton></form></Ventana>}
    </>
  );
}
