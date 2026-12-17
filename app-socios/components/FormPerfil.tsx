"use client";
import { useRef } from "react";
import { prepararFoto, subirPrivado } from "@/lib/archivos";
import { useGuardar } from "@/lib/consultas";
import { hoy } from "@/lib/formato";
import { pedir, supabase } from "@/lib/supabase";
import type { Perfil } from "@/lib/tipos";
import { Area, Boton, Entrada, Foto } from "./ui";

/** Lo usan el socio (sus datos) y el administrador (ficha). */
export default function FormPerfil({ p }: { p: Perfil }) {
  const archivo = useRef<HTMLInputElement>(null);
  const guardar = useGuardar((cambios: Partial<Perfil>) => pedir(supabase.from("perfiles").update(cambios).eq("id", p.id)), { exito: "Datos guardados" });
  const foto = useGuardar(async (f: File) => {
    const path = await subirPrivado("avatares", p.id, await prepararFoto(f, 512), "jpg");
    await pedir(supabase.from("perfiles").update({ foto_path: path }).eq("id", p.id));
    if (p.foto_path) await supabase.storage.from("avatares").remove([p.foto_path]);
  }, { exito: "Foto actualizada" });
  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k) ?? "").trim() || null;
    guardar.mutate({ nombre: v("nombre")!, telefono: v("telefono"), fecha_nacimiento: v("nacimiento"), contacto_emergencia: v("emergencia"), objetivo: v("objetivo") });
  }
  return (
    <form onSubmit={enviar} className="space-y-4">
      <div className="flex items-center gap-4">
        <Foto path={p.foto_path} nombre={p.nombre} className="h-20 w-20 text-2xl" />
        <div><input ref={archivo} type="file" accept="image/*" className="hidden" aria-label="Elegir foto de perfil" onChange={(e) => { const f = e.target.files?.[0]; if (f) foto.mutate(f); e.target.value = ""; }} />
          <Boton chico estilo="borde" cargando={foto.isPending} onClick={() => archivo.current?.click()}>Cambiar foto</Boton></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Entrada etiqueta="Nombre" name="nombre" defaultValue={p.nombre} required minLength={2} maxLength={120} autoComplete="name" />
        <Entrada etiqueta="Correo" value={p.email} disabled readOnly />
        <Entrada etiqueta="Teléfono" name="telefono" type="tel" defaultValue={p.telefono ?? ""} maxLength={30} autoComplete="tel" />
        <Entrada etiqueta="Fecha de nacimiento" name="nacimiento" type="date" defaultValue={p.fecha_nacimiento ?? ""} min="1920-01-01" max={hoy()} />
        <Entrada caja="sm:col-span-2" etiqueta="Contacto de emergencia" name="emergencia" defaultValue={p.contacto_emergencia ?? ""} maxLength={160} placeholder="Nombre y teléfono" />
        <Area caja="sm:col-span-2" etiqueta="Objetivo" name="objetivo" defaultValue={p.objetivo ?? ""} maxLength={500} placeholder="Qué quieres lograr entrenando" />
      </div>
      <Boton type="submit" cargando={guardar.isPending}>Guardar</Boton>
    </form>
  );
}
