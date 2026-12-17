"use client";
import Link from "next/link";
import ActivarAvisos from "@/components/socio/ActivarAvisos";
import TarjetaVisita from "@/components/socio/TarjetaVisita";
import TarjetaMembresia from "@/components/socio/TarjetaMembresia";
import Icono, { type NombreIcono } from "@/components/iconos";
import { FichaNovedad } from "@/components/Novedades";
import { useYo } from "@/components/Sesion";
import { Barra, Datos, Enlace, Foto, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { urlContenido } from "@/lib/archivos";
import { useAjustes, useCumplimiento, useEntrenadores, useNutricion, usePublicaciones, useResumen, useRutinas } from "@/lib/consultas";
import { COMIDAS, diaSemana, hoy, plural, porcentaje } from "@/lib/formato";

function Acceso({ href, icono, titulo, detalle, children }: { href: string; icono: NombreIcono; titulo: string; detalle: string; children?: React.ReactNode }) {
  return (
    <Link href={href} className="group flex flex-col border border-white/10 bg-panel p-4 transition hover:border-lime">
      <Icono n={icono} className="h-7 w-7 text-lime" />
      <h2 className="display mt-4 text-xl">{titulo}</h2>
      <p className="mt-1 line-clamp-3 text-sm text-white/70">{detalle}</p>
      <div className="mt-auto pt-3">{children}</div>
    </Link>
  );
}

export default function Inicio() {
  const yo = useYo();
  const resumen = useResumen(yo.id), ajustes = useAjustes(), novedades = usePublicaciones(), entrenadores = useEntrenadores();
  const rutina = useRutinas(yo.id).data?.find((r) => r.estado === "publicado");
  const nutricion = useNutricion(yo.id).data?.find((p) => p.estado === "publicado");
  const avance = useCumplimiento(rutina?.id).data;
  const deHoy = rutina?.ejercicios.filter((e) => e.dia === diaSemana(hoy())) ?? [];
  const grupos = [...new Set(deHoy.map((e) => e.grupo_muscular).filter(Boolean))].join(", ");
  const hora = new Intl.DateTimeFormat("en-GB", { timeZone: "America/Santiago", hour: "2-digit", minute: "2-digit" }).format(new Date());
  const proxima = nutricion?.comidas.find((c) => c.hora && c.hora.slice(0, 5) >= hora);
  const importantes = novedades.data?.filter((p) => ["comunicado", "cambio_horario", "cierre"].includes(p.tipo)) ?? [];
  const resto = novedades.data?.filter((p) => !importantes.includes(p)) ?? [];
  const a = ajustes.data;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div><p className="text-white/65">Hola,</p><h1 className="display text-4xl">{yo.nombre.split(" ")[0]}</h1></div>
        <Link href="/perfil/" aria-label="Ver mi perfil"><Foto path={yo.foto_path} nombre={yo.nombre} className="h-16 w-16 text-xl" /></Link>
      </div>
      <TarjetaVisita socioId={yo.id} />
      <Datos de={resumen}>{(r) => r && <TarjetaMembresia r={r} />}</Datos>
      {importantes.length > 0 && <section aria-label="Comunicados" className="space-y-3">{importantes.slice(0, 3).map((p) => <FichaNovedad key={p.id} p={p} />)}</section>}
      <div className="grid grid-cols-2 gap-3">
        <Acceso href="/entrenamiento/" icono="pesa" titulo="Entrenar"
          detalle={!rutina ? "Aún no tienes una rutina asignada." : rutina.origen === "pdf" ? rutina.nombre : deHoy.length ? `Hoy: ${grupos || rutina.nombre}. ${plural(deHoy.length, "ejercicio")}.` : "Hoy toca descanso."}>
          {avance && avance.semana_programados > 0 && <><p className="mb-1 text-xs text-white/60">{porcentaje(avance.semana_hechos, avance.semana_programados)}% de la semana</p><Barra valor={porcentaje(avance.semana_hechos, avance.semana_programados)} etiqueta="Avance de la semana" /></>}
        </Acceso>
        <Acceso href="/nutricion/" icono="nutricion" titulo="Nutrición"
          detalle={!nutricion ? "Aún no tienes un plan nutricional." : proxima ? `${COMIDAS[proxima.tipo]} a las ${proxima.hora!.slice(0, 5)}: ${proxima.alimentos.map((x) => x.alimento).join(", ")}.` : nutricion.nombre} />
      </div>
      <ActivarAvisos breve />
      <section>
        <Titulo>Novedades</Titulo>
        <Datos de={novedades}>{() => (resto.length ? <div className="space-y-3">{resto.slice(0, 8).map((p) => <FichaNovedad key={p.id} p={p} />)}</div> : <Vacio titulo="Sin novedades por ahora" />)}</Datos>
      </section>
      {a && (
        <Tarjeta>
          <Titulo>Horarios</Titulo>
          <dl className="divide-y divide-white/10">{a.horarios.map((h) => <div key={h.dias} className="flex justify-between gap-4 py-2.5"><dt className="text-white/70">{h.dias}</dt><dd className="font-bold">{h.hora}</dd></div>)}</dl>
          <div className="mt-5 flex items-start gap-3 text-sm text-white/75"><Icono n="ubicacion" className="mt-0.5 h-5 w-5 text-lime" /><p>{a.direccion}{a.referencia && <><br />{a.referencia}</>}<br />{a.ciudad}</p></div>
          <div className="mt-4 flex flex-wrap gap-2">
            {a.whatsapp && <Enlace chico href={`https://wa.me/${a.whatsapp}`}>WhatsApp</Enlace>}
            {a.mapa_url && <Enlace chico estilo="borde" href={a.mapa_url}>Cómo llegar</Enlace>}
            {a.instagram && <Enlace chico estilo="borde" href={`https://www.instagram.com/${a.instagram}/`}>Instagram</Enlace>}
            {a.facebook && <Enlace chico estilo="borde" href={`https://www.facebook.com/${a.facebook}`}>Facebook</Enlace>}
            {a.tiktok && <Enlace chico estilo="borde" href={`https://www.tiktok.com/@${a.tiktok}`}>TikTok</Enlace>}
          </div>
        </Tarjeta>
      )}
      {!!entrenadores.data?.length && (
        <section><Titulo>Entrenadores</Titulo>
          <ul className="space-y-3">{entrenadores.data.map((e) => (
            <li key={e.id} className="flex gap-4 border border-white/10 bg-panel p-4">
              {e.foto_path && <img src={urlContenido(e.foto_path)} alt="" loading="lazy" className="h-20 w-20 shrink-0 object-cover" />}
              <div><h3 className="font-bold">{e.nombre}</h3><p className="text-sm text-lime">{e.especialidad}</p><p className="mt-1 text-sm text-white/65">{e.descripcion}</p></div>
            </li>))}
          </ul>
        </section>
      )}
      {!!a?.galeria.length && <section><Titulo>Instalaciones</Titulo><div className="sin-barra -mx-5 flex snap-x gap-3 overflow-x-auto px-5">{a.galeria.map((g) => <img key={g} src={urlContenido(g)} alt="Instalaciones de Delta Fit" loading="lazy" className="h-48 w-64 shrink-0 snap-center object-cover" />)}</div></section>}
    </div>
  );
}
