"use client";
import { useRef, useState } from "react";
import { subirContenido, urlContenido } from "@/lib/archivos";
import { useAjustes, useEntrenadores, useGuardar, usePublicaciones } from "@/lib/consultas";
import { fecha, hoy, PUBLICACIONES } from "@/lib/formato";
import { pedir, supabase } from "@/lib/supabase";
import type { Ajustes, Entrenador, Publicacion } from "@/lib/tipos";
import { Area, Boton, Campo, Casilla, Confirmar, Datos, Entrada, Etiqueta, Pestanas, Selector, Tarjeta, Titulo, Vacio, Ventana } from "@/components/ui";

const Imagen = ({ actual }: { actual?: string | null }) => (
  <div className="flex items-end gap-4">{actual && <img src={urlContenido(actual)} alt="Imagen actual" className="h-20 w-20 object-cover" />}<Campo className="flex-1" etiqueta={actual ? "Cambiar imagen" : "Imagen"}>{(id) => <input id={id} name="imagen" type="file" accept="image/*" className="w-full text-sm file:mr-3 file:min-h-11 file:border-0 file:bg-white/15 file:px-4 file:font-bold file:text-white" />}</Campo></div>
);
const imagenDe = async (f: FormData, actual?: string | null) => { const a = f.get("imagen"); return a instanceof File && a.size ? subirContenido(a) : actual ?? null; };

function Noticias() {
  const [editar, setEditar] = useState<Partial<Publicacion> | null>(null);
  const [borrar, setBorrar] = useState<Publicacion | null>(null);
  const guardar = useGuardar(async ({ f, publicar }: { f: FormData; publicar: boolean }) => {
    const v = (k: string) => String(f.get(k) ?? "").trim() || null;
    const d = { tipo: v("tipo"), titulo: v("titulo"), texto: v("texto"), destacada: f.has("destacada"), visible_desde: v("desde"), visible_hasta: v("hasta"), imagen_path: await imagenDe(f, editar?.imagen_path) };
    const { id } = await pedir<{ id: string }>(editar?.id ? supabase.from("publicaciones").update(d).eq("id", editar.id).select("id").single() : supabase.from("publicaciones").insert(d).select("id").single());
    if (publicar) await pedir(supabase.rpc("publicar", { p_id: id, p_notificar: f.has("avisar") }));
  }, { exito: "Guardado", listo: () => setEditar(null) });
  const eliminar = useGuardar(async (p: Publicacion) => { await pedir(supabase.from("publicaciones").delete().eq("id", p.id)); if (p.imagen_path) await supabase.storage.from("contenido").remove([p.imagen_path]); }, { exito: "Publicación borrada", listo: () => setBorrar(null) });
  const enviar = (form: HTMLFormElement, publicar: boolean) => { if (form.reportValidity()) guardar.mutate({ f: new FormData(form), publicar }); };
  const form = useRef<HTMLFormElement>(null);
  return (
    <>
      <Titulo accion={<Boton chico icono="mas" onClick={() => setEditar({})}>Nueva</Boton>}>Noticias, promociones y avisos</Titulo>
      <Datos de={usePublicaciones()}>{(l) => l.length ? <ul className="divide-y divide-white/10 border-y border-white/10">{l.map((p) => {
        const estado = !p.publicada_en ? ["ambar", "Borrador"] as const : p.visible_hasta && p.visible_hasta < hoy() ? ["borde", "Terminada"] as const : p.visible_desde > hoy() ? ["borde", "Programada"] as const : ["lima", "Visible"] as const;
        return <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4"><div className="flex items-center gap-4">{p.imagen_path && <img src={urlContenido(p.imagen_path)} alt="" className="h-14 w-14 object-cover" />}<div><p className="font-semibold">{p.titulo}</p><p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-white/60"><Etiqueta tono={estado[0]}>{estado[1]}</Etiqueta>{PUBLICACIONES[p.tipo]} · {fecha(p.visible_desde)}{p.visible_hasta && ` al ${fecha(p.visible_hasta)}`}</p></div></div>
          <div className="flex gap-2"><Boton chico estilo="borde" onClick={() => setEditar(p)}>Editar</Boton><Boton chico estilo="texto" onClick={() => setBorrar(p)}>Borrar</Boton></div></li>; })}</ul> : <Vacio titulo="Sin publicaciones">Lo que publiques aparece en la pantalla de inicio de los socios.</Vacio>}</Datos>
      {editar && <Ventana titulo={editar.id ? "Editar publicación" : "Nueva publicación"} cerrar={() => setEditar(null)}><form ref={form} className="space-y-4" onSubmit={(e) => { e.preventDefault(); enviar(e.currentTarget, true); }}>
        <Selector etiqueta="Tipo" name="tipo" defaultValue={editar.tipo} opciones={Object.entries(PUBLICACIONES)} /><Entrada etiqueta="Título" name="titulo" defaultValue={editar.titulo} required minLength={2} maxLength={120} /><Area etiqueta="Texto" name="texto" rows={5} maxLength={4000} defaultValue={editar.texto ?? ""} /><Imagen actual={editar.imagen_path} />
        <div className="grid grid-cols-2 gap-4"><Entrada etiqueta="Visible desde" name="desde" type="date" required defaultValue={editar.visible_desde ?? hoy()} /><Entrada etiqueta="Hasta (opcional)" name="hasta" type="date" defaultValue={editar.visible_hasta ?? ""} /></div>
        <div><Casilla name="destacada" defaultChecked={editar.destacada}>Mostrar primero</Casilla><Casilla name="avisar" defaultChecked={!editar.publicada_en}>Enviar notificación a todos los socios (una sola vez por publicación)</Casilla></div>
        <div className="flex flex-wrap justify-end gap-3">{!editar.publicada_en && <Boton estilo="borde" cargando={guardar.isPending} onClick={() => enviar(form.current!, false)}>Guardar borrador</Boton>}<Boton type="submit" cargando={guardar.isPending}>{editar.publicada_en ? "Guardar cambios" : "Publicar"}</Boton></div></form></Ventana>}
      {borrar && <Confirmar titulo="¿Borrar publicación?" texto={`“${borrar.titulo}” dejará de verse en la app.`} accion="Borrar" cargando={eliminar.isPending} cerrar={() => setBorrar(null)} confirmar={() => eliminar.mutate(borrar)} />}
    </>
  );
}

function Entrenadores() {
  const [editar, setEditar] = useState<Partial<Entrenador> | null>(null);
  const guardar = useGuardar(async (f: FormData) => {
    const v = (k: string) => String(f.get(k) ?? "").trim() || null;
    const d = { nombre: v("nombre"), especialidad: v("especialidad"), descripcion: v("descripcion"), activo: f.has("activo"), orden: Number(v("orden") ?? 0), foto_path: await imagenDe(f, editar?.foto_path) };
    await pedir(editar?.id ? supabase.from("entrenadores").update(d).eq("id", editar.id) : supabase.from("entrenadores").insert(d));
  }, { exito: "Entrenador guardado", listo: () => setEditar(null) });
  return (
    <>
      <Titulo accion={<Boton chico icono="mas" onClick={() => setEditar({})}>Nuevo</Boton>}>Entrenadores</Titulo>
      <Datos de={useEntrenadores()}>{(l) => l.length ? <ul className="divide-y divide-white/10 border-y border-white/10">{l.map((e) => <li key={e.id} className="flex items-center justify-between gap-3 py-4"><div className="flex items-center gap-4">{e.foto_path && <img src={urlContenido(e.foto_path)} alt="" className="h-14 w-14 object-cover" />}<div><p className="font-semibold">{e.nombre}</p><p className="text-sm text-white/60">{e.especialidad}{!e.activo && " · Oculto"}</p></div></div><Boton chico estilo="borde" onClick={() => setEditar(e)}>Editar</Boton></li>)}</ul> : <Vacio titulo="Sin entrenadores" />}</Datos>
      {editar && <Ventana titulo={editar.id ? "Editar entrenador" : "Nuevo entrenador"} cerrar={() => setEditar(null)}><form className="space-y-4" onSubmit={(e) => { e.preventDefault(); guardar.mutate(new FormData(e.currentTarget)); }}><Entrada etiqueta="Nombre" name="nombre" required minLength={2} maxLength={120} defaultValue={editar.nombre} /><Entrada etiqueta="Especialidad" name="especialidad" maxLength={160} defaultValue={editar.especialidad ?? ""} /><Area etiqueta="Descripción" name="descripcion" maxLength={1000} defaultValue={editar.descripcion ?? ""} /><Imagen actual={editar.foto_path} /><Entrada caja="w-28" etiqueta="Orden" name="orden" type="number" defaultValue={editar.orden ?? 0} /><Casilla name="activo" defaultChecked={editar.activo ?? true}>Visible en la app</Casilla><Boton type="submit" className="w-full" cargando={guardar.isPending}>Guardar</Boton></form></Ventana>}
    </>
  );
}

function Gimnasio({ a }: { a: Ajustes }) {
  const [horarios, setHorarios] = useState(a.horarios);
  const archivo = useRef<HTMLInputElement>(null);
  const guardar = useGuardar((d: Partial<Ajustes>) => pedir(supabase.from("ajustes").update(d).eq("id", 1)), { exito: "Información guardada" });
  const foto = useGuardar(async (f: File) => pedir(supabase.from("ajustes").update({ galeria: [...a.galeria, await subirContenido(f)] }).eq("id", 1)), { exito: "Foto agregada" });
  const quitar = useGuardar(async (g: string) => { await pedir(supabase.from("ajustes").update({ galeria: a.galeria.filter((x) => x !== g) }).eq("id", 1)); await supabase.storage.from("contenido").remove([g]); }, { exito: "Foto quitada" });
  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), d: Record<string, unknown> = { horarios: horarios.filter((h) => h.dias.trim()) };
    for (const k of ["direccion", "referencia", "ciudad", "mapa_url", "telefono", "email", "instagram", "facebook", "tiktok"]) d[k] = String(f.get(k)).trim().replace(/^@/, "") || null;
    d.whatsapp = String(f.get("whatsapp")).replace(/\D/g, "") || null;
    guardar.mutate(d);
  }
  const campo = (k: keyof Ajustes) => ({ name: k, defaultValue: (a[k] as string | null) ?? "" });
  return (
    <div className="space-y-5">
      <form className="space-y-5" onSubmit={enviar}>
        <Tarjeta><Titulo accion={<Boton chico estilo="borde" icono="mas" onClick={() => setHorarios([...horarios, { dias: "", hora: "" }])}>Fila</Boton>}>Horarios</Titulo>
          <ul className="space-y-2">{horarios.map((h, i) => <li key={i} className="grid grid-cols-[1fr_1fr_2.75rem] gap-2">{(["dias", "hora"] as const).map((k) => <input key={k} aria-label={`${k === "dias" ? "Días" : "Horario"}, fila ${i + 1}`} placeholder={k === "dias" ? "Lunes a viernes" : "07:00 a 22:00"} maxLength={60} value={h[k]} onChange={(e) => setHorarios(horarios.map((x, j) => (j === i ? { ...x, [k]: e.target.value } : x)))} className="min-h-11 min-w-0 border border-white/20 bg-carbon px-3" />)}<Boton estilo="texto" icono="borrar" aria-label={`Quitar fila ${i + 1}`} className="!px-0" onClick={() => setHorarios(horarios.filter((_, j) => j !== i))} /></li>)}</ul>
          <p className="mt-3 text-sm text-white/60">¿Cambio puntual o cierre extraordinario? Publícalo en Noticias para avisar a los socios.</p></Tarjeta>
        <Tarjeta><Titulo>Ubicación y contacto</Titulo><div className="grid gap-4 sm:grid-cols-2"><Entrada etiqueta="Dirección" {...campo("direccion")} /><Entrada etiqueta="Referencia" {...campo("referencia")} /><Entrada etiqueta="Ciudad" {...campo("ciudad")} /><Entrada etiqueta="Enlace de Google Maps" type="url" {...campo("mapa_url")} /><Entrada etiqueta="Teléfono" {...campo("telefono")} /><Entrada etiqueta="WhatsApp" ayuda="Con código de país: 56912345678" {...campo("whatsapp")} /><Entrada etiqueta="Correo" type="email" {...campo("email")} /><Entrada etiqueta="Instagram" ayuda="Solo el usuario" {...campo("instagram")} /><Entrada etiqueta="Facebook" ayuda="Solo el usuario" {...campo("facebook")} /><Entrada etiqueta="TikTok" ayuda="Solo el usuario" {...campo("tiktok")} /></div></Tarjeta>
        <Boton type="submit" cargando={guardar.isPending}>Guardar información</Boton>
      </form>
      <Tarjeta><input ref={archivo} type="file" accept="image/*" className="hidden" aria-label="Elegir foto de instalaciones" onChange={(e) => { const f = e.target.files?.[0]; if (f) foto.mutate(f); e.target.value = ""; }} /><Titulo accion={<Boton chico icono="mas" cargando={foto.isPending} onClick={() => archivo.current?.click()}>Foto</Boton>}>Fotos de instalaciones</Titulo>
        {a.galeria.length ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{a.galeria.map((g, i) => <figure key={g}><img src={urlContenido(g)} alt={`Instalaciones ${i + 1}`} className="aspect-[4/3] w-full object-cover" /><Boton chico estilo="texto" icono="borrar" onClick={() => quitar.mutate(g)}>Quitar</Boton></figure>)}</div> : <Vacio titulo="Sin fotos" />}</Tarjeta>
    </div>
  );
}

export default function Contenido() {
  const [ver, setVer] = useState("noticias");
  return (
    <>
      <Titulo nivel={1}>Contenido</Titulo>
      <Pestanas etiqueta="Contenido" opciones={[["noticias", "Noticias"], ["gimnasio", "Gimnasio"], ["entrenadores", "Entrenadores"]]} valor={ver} cambiar={setVer} />
      {ver === "noticias" && <Noticias />}{ver === "entrenadores" && <Entrenadores />}{ver === "gimnasio" && <InfoGimnasio />}
    </>
  );
}
const InfoGimnasio = () => <Datos de={useAjustes()}>{(a) => <Gimnasio a={a} />}</Datos>;
