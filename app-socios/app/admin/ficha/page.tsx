"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import EditorNutricion from "@/components/admin/EditorNutricion";
import EditorRutina from "@/components/admin/EditorRutina";
import EnlaceAcceso from "@/components/admin/EnlaceAcceso";
import ListaPlanes from "@/components/admin/ListaPlanes";
import Membresia, { Pagos, Renovaciones } from "@/components/admin/Membresia";
import FormPerfil from "@/components/FormPerfil";
import HistorialRegistros from "@/components/HistorialRegistros";
import Progreso from "@/components/Progreso";
import { Area, Barra, Boton, Confirmar, Datos, EstadoSocio, Etiqueta, Foto, Pestanas, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useConsentimientos, useCumplimiento, useGuardar, useNotificaciones, useNutricion, usePerfil, useRegistros, useResumen, useRutinas, useVisitas, vigente } from "@/lib/consultas";
import { duracion, fechaChile, horaChile, minutosDe } from "@/lib/entrenar";
import { fecha, fechaHora, plural, porcentaje } from "@/lib/formato";
import { llamarFuncion, pedir, supabase } from "@/lib/supabase";
import type { Perfil } from "@/lib/tipos";

const PESTANAS = [["personal", "Información"], ["membresia", "Membresía"], ["nutricion", "Nutrición"], ["entrenamiento", "Entrenamiento"], ["progreso", "Progreso"], ["pagos", "Pagos"], ["renovaciones", "Renovaciones"], ["avisos", "Notificaciones"], ["notas", "Observaciones"]] as [string, string][];

function Cuenta({ p }: { p: Perfil }) {
  const [acceso, setAcceso] = useState(false);
  const [confirmar, setConfirmar] = useState(false);
  const consentimientos = useConsentimientos(p.id).data;
  const correo = useGuardar(() => llamarFuncion("admin-socios", { accion: "correo", id: p.id }), { listo: () => setAcceso(true) });
  const cambiar = useGuardar(() => llamarFuncion("admin-socios", { accion: p.activo ? "desactivar" : "activar", id: p.id }), { exito: p.activo ? "Cuenta desactivada" : "Cuenta activada", listo: () => setConfirmar(false) });
  return (
    <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
      <Tarjeta><FormPerfil key={p.id} p={p} /></Tarjeta>
      <div className="space-y-5">
        <Tarjeta><Titulo>Acceso a la app</Titulo><p className="text-sm text-white/70">Envíale un correo para que cree o recupere su contraseña.</p>
          <div className="mt-4 flex flex-wrap gap-3"><Boton chico disabled={!p.activo} cargando={correo.isPending} onClick={() => correo.mutate()}>Enviar correo</Boton><Boton chico estilo="borde" disabled={!p.activo} onClick={() => setAcceso(true)}>WhatsApp</Boton><Boton chico estilo={p.activo ? "texto" : "borde"} onClick={() => setConfirmar(true)}>{p.activo ? "Desactivar cuenta" : "Activar cuenta"}</Boton></div></Tarjeta>
        <Tarjeta><Titulo>Autorizaciones</Titulo><ul className="space-y-2 text-sm">{([["datos_personales", "Datos personales"], ["datos_salud", "Progreso físico"]] as const).map(([t, n]) => { const c = vigente(consentimientos, t); return <li key={t} className="flex justify-between gap-3"><span>{n}</span><span className="text-white/65">{c ? `${c.otorgado ? "Autorizado" : "No autorizado"} · ${fecha(c.creado_en)}` : "Pendiente"}</span></li>; })}</ul></Tarjeta>
      </div>
      {acceso && <EnlaceAcceso id={p.id} nombre={p.nombre} email={p.email} telefono={p.telefono} enviado={correo.isSuccess} cerrar={() => { setAcceso(false); correo.reset(); }} />}
      {confirmar && <Confirmar titulo={p.activo ? "¿Desactivar cuenta?" : "¿Activar cuenta?"} texto={p.activo ? `${p.nombre} no podrá entrar a la app ni recibirá avisos. Su historial se conserva.` : `${p.nombre} podrá volver a entrar con su contraseña.`} accion={p.activo ? "Desactivar" : "Activar"} cargando={cambiar.isPending} cerrar={() => setConfirmar(false)} confirmar={() => cambiar.mutate()} />}
    </div>
  );
}

function Nutricion({ id }: { id: string }) {
  const [nuevo, setNuevo] = useState(false);
  return <><Titulo accion={<Boton chico icono="mas" onClick={() => setNuevo(true)}>Nuevo plan</Boton>}>Planes nutricionales</Titulo><Datos de={useNutricion(id)}>{(l) => <ListaPlanes tipo="nutricion" planes={l} />}</Datos>{nuevo && <EditorNutricion socioId={id} cerrar={() => setNuevo(false)} />}</>;
}
function Entrenamiento({ id }: { id: string }) {
  const [nuevo, setNuevo] = useState(false);
  const rutinas = useRutinas(id), registros = useRegistros(id).data;
  const avance = useCumplimiento(rutinas.data?.find((r) => r.estado === "publicado" && r.origen === "formulario")?.id).data;
  const visitas = useVisitas(id).data, cerradas = visitas?.filter((v) => v.salida) ?? [];
  return (
    <>
      {avance && <Tarjeta className="mb-6 grid gap-5 sm:grid-cols-2">{([["Esta semana", avance.semana_hechos, avance.semana_programados], ["Desde el inicio", avance.total_hechos, avance.total_programados]] as const).map(([t, a, b]) => <div key={t}><p className="mb-2 flex items-baseline justify-between text-sm text-white/65">{t}: {a} de {b} ejercicios<b className="display text-2xl text-white">{porcentaje(a, b)}%</b></p><Barra valor={porcentaje(a, b)} etiqueta={t} /></div>)}</Tarjeta>}
      <Titulo accion={<Boton chico icono="mas" onClick={() => setNuevo(true)}>Nueva rutina</Boton>}>Rutinas</Titulo>
      <Datos de={rutinas}>{(l) => <ListaPlanes tipo="rutina" planes={l} />}</Datos>
      {!!registros?.length && <section className="mt-8"><Titulo>Lo que ha registrado</Titulo><HistorialRegistros registros={registros} /></section>}
      {!!visitas?.length && <section className="mt-8"><Titulo>Asistencia</Titulo>
        {cerradas.length > 0 && <p className="mb-3 text-white/70">{plural(cerradas.length, "visita")}, {duracion(Math.round(cerradas.reduce((s, v) => s + minutosDe(v), 0) / cerradas.length))} en promedio.</p>}
        <ul className="divide-y divide-white/10 border-y border-white/10">{visitas.slice(0, 15).map((v) => <li key={v.id} className="flex justify-between gap-3 py-2.5 text-sm"><span>{fecha(fechaChile(v.entrada))}</span><span className="text-white/70">{horaChile(v.entrada)} a {v.salida ? `${horaChile(v.salida)} · ${duracion(minutosDe(v))}${v.estimada ? " (estimado)" : ""}` : "ahora"}</span></li>)}</ul></section>}
      {nuevo && <EditorRutina socioId={id} cerrar={() => setNuevo(false)} />}
    </>);
}
const PUSH: Record<string, string> = { enviada: "Push enviado", pendiente: "Push en cola", enviando: "Push en cola", sin_dispositivo: "Solo en la app", error: "Push falló" };
function Avisos({ id }: { id: string }) {
  return <Datos de={useNotificaciones(id)}>{(l) => l.length ? <ul className="divide-y divide-white/10 border-y border-white/10">{l.map((n) => <li key={n.id} className="flex flex-wrap items-start justify-between gap-2 py-3"><div><p className="font-semibold">{n.titulo}</p><p className="text-sm text-white/65">{n.cuerpo}</p></div><p className="text-sm text-white/55">{fechaHora(n.creado_en)} · {n.leida_en ? "Leída" : "No leída"} · {PUSH[n.push_estado]}</p></li>)}</ul> : <Vacio titulo="Sin notificaciones" />}</Datos>;
}
function Notas({ id }: { id: string }) {
  const notas = useQuery({ queryKey: ["observaciones", id], queryFn: () => pedir<{ id: string; texto: string; creado_en: string }[]>(supabase.from("observaciones_internas").select("id,texto,creado_en").eq("socio_id", id).order("creado_en", { ascending: false })) });
  const agregar = useGuardar((texto: string) => pedir(supabase.from("observaciones_internas").insert({ socio_id: id, texto })), { exito: "Observación guardada" });
  const borrar = useGuardar((n: string) => pedir(supabase.from("observaciones_internas").delete().eq("id", n)), { exito: "Observación borrada" });
  return (
    <>
      <form className="mb-6 space-y-3" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget; agregar.mutate(String(new FormData(f).get("texto")).trim(), { onSuccess: () => f.reset() }); }}><Area etiqueta="Nueva observación" ayuda="Solo la ve la administración." name="texto" required maxLength={2000} /><Boton type="submit" chico cargando={agregar.isPending}>Agregar</Boton></form>
      <Datos de={notas}>{(l) => l.length ? <ul className="divide-y divide-white/10 border-y border-white/10">{l.map((n) => <li key={n.id} className="flex items-start justify-between gap-3 py-3"><div><p className="whitespace-pre-line">{n.texto}</p><p className="mt-1 text-sm text-white/55">{fechaHora(n.creado_en)}</p></div><Boton chico estilo="texto" icono="borrar" aria-label="Borrar observación" onClick={() => borrar.mutate(n.id)} /></li>)}</ul> : <Vacio titulo="Sin observaciones" />}</Datos>
    </>);
}

function Ficha() {
  const q = useSearchParams(), router = useRouter();
  const id = q.get("id") ?? "", ver = q.get("ver") ?? "personal";
  const r = useResumen(id).data;
  return (
    <>
      <Link href="/admin/socios/" className="font-condensed font-bold uppercase tracking-wider text-white/60 hover:text-lime">← Socios</Link>
      <Datos de={usePerfil(id || undefined)}>{(p) => !p ? <Vacio titulo="Este socio no existe" /> : (
        <>
          <div className="my-6 flex items-center gap-5"><Foto path={p.foto_path} nombre={p.nombre} className="h-20 w-20 text-2xl" />
            <div><h1 className="display text-3xl sm:text-4xl">{p.nombre}</h1><p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-white/65">{!p.activo && <Etiqueta tono="rojo">Cuenta desactivada</Etiqueta>}{r && <EstadoSocio estado={r.estado} />}{r?.plan_nombre}{r?.dias_restantes != null && ["activa", "por_vencer"].includes(r.estado) && ` · ${plural(r.dias_restantes, "día")}`}</p></div></div>
          <Pestanas etiqueta="Ficha del socio" opciones={PESTANAS} valor={ver} cambiar={(v) => router.replace(`/admin/ficha/?id=${id}&ver=${v}`, { scroll: false })} />
          {ver === "personal" && <Cuenta p={p} />}
          {ver === "membresia" && <Membresia socioId={id} />}
          {ver === "nutricion" && <Nutricion id={id} />}
          {ver === "entrenamiento" && <Entrenamiento id={id} />}
          {ver === "progreso" && <Progreso socioId={id} admin />}
          {ver === "pagos" && <Pagos socioId={id} />}
          {ver === "renovaciones" && <Renovaciones socioId={id} />}
          {ver === "avisos" && <Avisos id={id} />}
          {ver === "notas" && <Notas id={id} />}
        </>)}</Datos>
    </>);
}
export default function Pagina() { return <Suspense><Ficha /></Suspense>; }
