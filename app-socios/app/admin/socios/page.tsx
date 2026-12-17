"use client";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import EnlaceAcceso, { ContrasenaSocio } from "@/components/admin/EnlaceAcceso";
import { Boton, Datos, Enlace, Entrada, EstadoSocio, Etiqueta, Foto, Selector, Tabla, Titulo, Vacio, Ventana } from "@/components/ui";
import { useGuardar, useSocios } from "@/lib/consultas";
import { ESTADOS, fecha } from "@/lib/formato";
import { llamarFuncion } from "@/lib/supabase";

const sinTildes = (t: string) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

function Socios() {
  const q = useSearchParams(), router = useRouter();
  const socios = useSocios();
  const [texto, setTexto] = useState("");
  const [plan, setPlan] = useState("");
  const [nuevo, setNuevo] = useState(q.get("nuevo") === "1");
  const [creado, setCreado] = useState<{ id: string; enlace?: string; nombre: string; email: string; telefono: string } | null>(null);
  const [clave, setClave] = useState<{ id: string; nombre: string; email: string; telefono: string | null } | null>(null);
  const estado = q.get("estado") ?? "";
  const crear = useGuardar((d: { nombre: string; email: string; telefono: string }) => llamarFuncion<{ id: string; enlace?: string }>("admin-socios", { accion: "crear", ...d }),
    { listo: (r, d) => { setNuevo(false); setCreado({ ...r, nombre: d.nombre, email: d.email, telefono: d.telefono }); } });
  return (
    <>
      <Titulo nivel={1} accion={<Boton icono="mas" onClick={() => setNuevo(true)}>Nuevo socio</Boton>}>Socios</Titulo>
      <Datos de={socios}>{(l) => {
        const b = sinTildes(texto.trim());
        const planes = [...new Set(l.map((s) => s.plan_nombre).filter(Boolean))].sort() as string[];
        const filas = l.filter((s) => (!b || sinTildes(`${s.nombre} ${s.email} ${s.telefono ?? ""}`).includes(b)) && (!plan || s.plan_nombre === plan)
          && (!estado || (estado === "inactiva" ? !s.activo : estado === "vigente" ? ["activa", "por_vencer"].includes(s.estado) : s.estado === estado)));
        if (!l.length) return <Vacio titulo="Aún no hay socios">Crea el primero: le llegará un correo para entrar a la app.</Vacio>;
        return (
          <>
            <div className="mb-5 grid gap-3 sm:grid-cols-[2fr_1fr_1fr]">
              <Entrada etiqueta="Buscar" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nombre, correo o teléfono" />
              <Selector etiqueta="Estado" value={estado} onChange={(e) => router.replace(e.target.value ? `/admin/socios/?estado=${e.target.value}` : "/admin/socios/")}
                opciones={[["", "Todos"], ["vigente", "Vigentes"], ...(["por_vencer", "vencida", "suspendida", "programada", "sin_plan"] as const).map((e): [string, string] => [e, ESTADOS[e]]), ["inactiva", "Cuenta desactivada"]]} />
              <Selector etiqueta="Plan" value={plan} onChange={(e) => setPlan(e.target.value)} opciones={[["", "Todos"], ...planes.map((p): [string, string] => [p, p])]} />
            </div>
            <p className="mb-2 text-sm text-white/60" aria-live="polite">{filas.length} de {l.length}</p>
            {filas.length ? <Tabla filas={filas} ir={(s) => `/admin/ficha/?id=${s.id}`} columnas={[
              { titulo: "Socio", orden: (s) => s.nombre, celda: (s) => <span className="flex items-center gap-3"><Foto path={s.foto_path} nombre={s.nombre} /><span>{s.nombre}<span className="block text-sm font-normal text-white/55">{s.email}</span></span></span> },
              { titulo: "Plan", orden: (s) => s.plan_nombre ?? "", celda: (s) => s.plan_nombre ?? "—" },
              { titulo: "Estado", orden: (s) => s.estado, celda: (s) => (s.activo ? <EstadoSocio estado={s.estado} /> : <Etiqueta tono="borde">Desactivada</Etiqueta>) },
              { titulo: "Vence", orden: (s) => s.vence_el ?? "", celda: (s) => <span className="tabular-nums">{fecha(s.vence_el)}</span> },
              { titulo: "Días", derecha: true, orden: (s) => s.dias_restantes ?? -1, celda: (s) => <span className="tabular-nums">{s.dias_restantes ?? "—"}</span> },
              { titulo: "Pago", orden: (s) => s.estado_pago ?? "", celda: (s) => (s.estado_pago && s.estado_pago !== "pagado" ? <Etiqueta tono="ambar">{s.estado_pago}</Etiqueta> : s.estado_pago ? "Al día" : "—") },
              { titulo: "Acceso", celda: (s) => <Boton chico estilo="borde" className="relative z-10" disabled={!s.activo} aria-label={`Contraseña de ${s.nombre}`} onClick={() => setClave(s)}>Contraseña</Boton> },
            ]} /> : <Vacio titulo="Nadie coincide con la búsqueda" />}
          </>);
      }}</Datos>
      {nuevo && (
        <Ventana titulo="Nuevo socio" cerrar={() => setNuevo(false)}>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k)).trim(); crear.mutate({ nombre: v("nombre"), email: v("email"), telefono: v("telefono") }); }}>
            <Entrada etiqueta="Nombre completo" name="nombre" required minLength={2} maxLength={120} autoComplete="off" />
            <Entrada etiqueta="Correo" ayuda="Aquí le llegará el enlace para crear su contraseña." name="email" type="email" required autoComplete="off" autoCapitalize="none" />
            <Entrada etiqueta="WhatsApp" name="telefono" type="tel" maxLength={30} placeholder="+56 9 1234 5678" autoComplete="off" />
            <Boton type="submit" className="w-full" cargando={crear.isPending}>Crear y enviar correo</Boton>
          </form>
        </Ventana>)}
      {clave && <ContrasenaSocio socio={clave} cerrar={() => setClave(null)} />}
      {creado && <EnlaceAcceso {...creado} cerrar={() => setCreado(null)} seguir={<Enlace href={`/admin/ficha/?id=${creado.id}&ver=membresia`} estilo="borde">Asignar plan</Enlace>} />}
    </>
  );
}
export default function Pagina() { return <Suspense><Socios /></Suspense>; }
