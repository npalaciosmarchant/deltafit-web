"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { Columnas, Reparto } from "@/components/graficos";
import { Datos, Enlace, EstadoSocio, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useIndicadores, useSocios } from "@/lib/consultas";
import { pedir, supabase } from "@/lib/supabase";
import { clp, fecha, mesCorto, numero, plural } from "@/lib/formato";

const Dato = ({ t, v, href, nota }: { t: string; v: string | number; href?: string; nota?: string }) => {
  const c = <><p className="text-sm text-white/65">{t}</p><p className="display mt-2 text-4xl">{v}</p>{nota && <p className="mt-1 text-sm text-white/55">{nota}</p>}</>;
  return href ? <Link href={href} className="block border border-white/10 bg-panel p-4 transition hover:border-lime">{c}</Link> : <div className="border border-white/10 bg-panel p-4">{c}</div>;
};

export default function Resumen() {
  const socios = useSocios();
  const dentro = useQuery({ queryKey: ["visitas", "dentro"], refetchInterval: 60_000, queryFn: async () => (await pedir<{ id: string }[]>(supabase.from("visitas").select("id").is("salida", null))).length }).data;
  const porVencer = socios.data?.filter((s) => s.activo && s.estado === "por_vencer").sort((a, b) => a.dias_restantes! - b.dias_restantes!) ?? [];
  return (
    <>
      <Titulo nivel={1} accion={<Enlace href="/admin/socios/?nuevo=1" icono="mas">Nuevo socio</Enlace>}>Resumen</Titulo>
      <Datos de={useIndicadores()}>{(i) => (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Dato t="Socios registrados" v={numero(i.socios)} href="/admin/socios/" nota={dentro ? `${plural(dentro, "entrenando", "entrenando")} ahora` : undefined} />
            <Dato t="Con membresía vigente" v={numero(i.activos)} href="/admin/socios/?estado=vigente" />
            <Dato t="Próximos a vencer" v={numero(i.por_vencer)} href="/admin/socios/?estado=por_vencer" />
            <Dato t="Vencidos" v={numero(i.vencidos)} href="/admin/socios/?estado=vencida" />
            <Dato t="Ingresos del mes" v={clp(i.ingresos_mes)} nota={i.por_cobrar ? `${clp(i.por_cobrar)} por cobrar` : undefined} />
            <Dato t="Renovaciones del mes" v={numero(i.renovaciones_mes)} />
            <Dato t="Inscripciones del mes" v={numero(i.inscripciones_mes)} />
            <Dato t="Planes publicados" v={numero(i.rutinas + i.nutricion)} nota={`${plural(i.rutinas, "rutina")}, ${numero(i.nutricion)} de nutrición`} />
          </div>
          <div className="grid gap-5 lg:grid-cols-2">
            <Tarjeta><Columnas titulo="Ingresos por mes" datos={i.ingresos.map((m) => ({ etiqueta: mesCorto(m.mes), valor: m.valor }))} formato={clp} /></Tarjeta>
            <Tarjeta><Columnas titulo="Inscripciones por mes" datos={i.inscripciones.map((m) => ({ etiqueta: mesCorto(m.mes), valor: m.valor }))} formato={(n) => numero(n)} /></Tarjeta>
            <Tarjeta>{i.por_plan.length ? <Reparto titulo="Socios vigentes por plan" datos={i.por_plan.map((p) => ({ etiqueta: p.plan, valor: p.valor }))} /> : <Vacio titulo="Sin membresías vigentes" />}</Tarjeta>
            <Tarjeta><Titulo>Vencen pronto</Titulo>{porVencer.length ? <ul className="divide-y divide-white/10">{porVencer.slice(0, 7).map((s) => <li key={s.id}><Link href={`/admin/ficha/?id=${s.id}&ver=membresia`} className="flex items-center justify-between gap-3 py-3 hover:text-lime"><span><b className="block">{s.nombre}</b><span className="text-sm text-white/60">{s.plan_nombre} · {fecha(s.vence_el)}</span></span><span className="display text-2xl">{s.dias_restantes} d</span></Link></li>)}</ul> : <Vacio titulo="Nadie vence pronto" />}</Tarjeta>
          </div>
        </div>)}</Datos>
    </>
  );
}
