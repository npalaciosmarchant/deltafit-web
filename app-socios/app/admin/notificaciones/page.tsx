"use client";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import ElegirSocios from "@/components/admin/ElegirSocios";
import { nombrePlan } from "@/components/admin/Membresia";
import { Area, Boton, Confirmar, Datos, Entrada, Selector, Tabla, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useGuardar, usePlanes } from "@/lib/consultas";
import { fechaHora, plural } from "@/lib/formato";
import { pedir, supabase } from "@/lib/supabase";

type Envio = { id: string; titulo: string; cuerpo: string; audiencia: { tipo: string }; destinatarios: number; creado_en: string };
const GRUPOS: [string, string][] = [["todos", "Todos los socios"], ["socios", "Socios que elija"], ["plan", "Socios con un plan"], ["por_vencer", "Próximos a vencer"], ["vencidos", "Con membresía vencida"]];
const DESTINOS: [string, string][] = [["/notificaciones/", "Solo el mensaje"], ["/inicio/", "Inicio"], ["/mi-plan/", "Mi plan"], ["/entrenamiento/", "Entrenamiento"], ["/nutricion/", "Nutrición"]];

export default function Notificaciones() {
  const planes = usePlanes().data ?? [];
  const vacio = { titulo: "", cuerpo: "", tipo: "todos", url: "/notificaciones/", plan: "", socios: [] as string[] };
  const [id, setId] = useState(() => crypto.randomUUID()); // cambia solo tras un envío exitoso: un reintento no duplica
  const [d, setD] = useState(vacio);
  const [confirmar, setConfirmar] = useState(false);
  const audiencia = { tipo: d.tipo, ...(d.tipo === "socios" ? { socios: d.socios } : {}), ...(d.tipo === "plan" ? { plan_id: d.plan } : {}) };
  const listo = (d.tipo !== "plan" || d.plan) && (d.tipo !== "socios" || d.socios.length > 0);
  const cuantos = useQuery({ queryKey: ["membresias", "destinatarios", audiencia], enabled: Boolean(listo), queryFn: () => pedir<number>(supabase.rpc("contar_destinatarios", { p_audiencia: audiencia })) }).data;
  const envios = useQuery({ queryKey: ["envios"], queryFn: () => pedir<Envio[]>(supabase.from("envios").select("*").order("creado_en", { ascending: false }).limit(100)) });
  const enviar = useGuardar(() => pedir(supabase.rpc("enviar_notificacion", { p_id: id, p_titulo: d.titulo, p_cuerpo: d.cuerpo, p_audiencia: audiencia, p_url: d.url })), { exito: "Notificación enviada", listo: () => { setId(crypto.randomUUID()); setD(vacio); setConfirmar(false); } });
  return (
    <>
      <Titulo nivel={1}>Notificaciones</Titulo>
      <Tarjeta>
        <form className="grid gap-5 lg:grid-cols-2" onSubmit={(e) => { e.preventDefault(); setConfirmar(true); }}>
          <div className="space-y-4">
            <Entrada etiqueta="Título" required minLength={2} maxLength={80} value={d.titulo} onChange={(e) => setD({ ...d, titulo: e.target.value })} />
            <Area etiqueta="Mensaje" ayuda={`${d.cuerpo.length} de 500`} required minLength={2} maxLength={500} rows={4} value={d.cuerpo} onChange={(e) => setD({ ...d, cuerpo: e.target.value })} />
            <Selector etiqueta="Al tocarla abre" value={d.url} onChange={(e) => setD({ ...d, url: e.target.value })} opciones={DESTINOS} />
          </div>
          <div className="space-y-4">
            <Selector etiqueta="Enviar a" value={d.tipo} onChange={(e) => setD({ ...d, tipo: e.target.value })} opciones={GRUPOS} />
            {d.tipo === "plan" && <Selector etiqueta="Plan" value={d.plan} onChange={(e) => setD({ ...d, plan: e.target.value })} opciones={[["", "Elige un plan"], ...planes.map((p): [string, string] => [p.id, nombrePlan(p)])]} />}
            {d.tipo === "socios" && <ElegirSocios elegidos={d.socios} cambiar={(socios) => setD({ ...d, socios })} />}
            <p className="text-white/75" aria-live="polite">{listo && cuantos !== undefined ? <>Llegará a <b className="text-lime">{plural(cuantos, "socio")}</b>.</> : "Elige a quién enviar."}</p>
            <Boton type="submit" icono="enviar" disabled={!listo || !cuantos}>Enviar</Boton>
          </div>
        </form>
      </Tarjeta>
      <section className="mt-8"><Titulo>Enviadas</Titulo><Datos de={envios}>{(l) => l.length ? <Tabla filas={l} columnas={[{ titulo: "Mensaje", celda: (e) => <span><b>{e.titulo}</b><span className="block text-white/60">{e.cuerpo}</span></span> }, { titulo: "Para", celda: (e) => GRUPOS.find(([g]) => g === e.audiencia.tipo)?.[1] ?? "" }, { titulo: "Socios", derecha: true, orden: (e) => e.destinatarios, celda: (e) => e.destinatarios }, { titulo: "Fecha", orden: (e) => e.creado_en, celda: (e) => fechaHora(e.creado_en) }]} /> : <Vacio titulo="Aún no envías mensajes" />}</Datos></section>
      {confirmar && <Confirmar titulo="¿Enviar ahora?" texto={`“${d.titulo}” llegará a ${plural(cuantos ?? 0, "socio")}. No se puede deshacer.`} accion="Enviar" cargando={enviar.isPending} cerrar={() => setConfirmar(false)} confirmar={() => enviar.mutate()} />}
    </>
  );
}
