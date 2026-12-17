"use client";
import { useQuery } from "@tanstack/react-query";
import { Boton, Datos, Entrada, Selector, Tabla, Tarjeta, Titulo, Vacio } from "@/components/ui";
import { useAjustes, useGuardar, useSocios } from "@/lib/consultas";
import { fechaHora } from "@/lib/formato";
import { Aviso, pedir, supabase } from "@/lib/supabase";

type Registro = { id: number; actor_nombre: string; accion: string; tabla: string; socio_id: string | null; campos: string[] | null; creado_en: string };
const ACCION: Record<string, string> = { insert: "Creó", update: "Modificó", delete: "Borró", crear_cuenta: "Creó", generar_enlace: "Generó enlace de", cambiar_clave: "Modificó la contraseña de", enviar_correo: "Envió correo de acceso a", activar_cuenta: "Activó", desactivar_cuenta: "Desactivó" };
const TABLA: Record<string, string> = { perfiles: "perfil", observaciones_internas: "observación", planes: "plan comercial", membresias: "membresía", pagos: "pago", planes_nutricion: "plan nutricional", rutinas: "rutina", mediciones: "medición", objetivos: "objetivo", fotos_progreso: "foto de progreso", ajustes: "ajustes", entrenadores: "entrenador", publicaciones: "publicación", envios: "envío", cuentas: "cuenta" };

export default function PaginaAjustes() {
  const nombres = new Map(useSocios().data?.map((s) => [s.id, s.nombre]));
  const registro = useQuery({ queryKey: ["auditoria"], queryFn: () => pedir<Registro[]>(supabase.from("auditoria").select("id,actor_nombre,accion,tabla,socio_id,campos,creado_en").order("id", { ascending: false }).limit(300)) });
  const guardar = useGuardar((f: FormData) => {
    const dias = [...new Set(String(f.get("dias")).split(/[,\s]+/).filter(Boolean).map(Number))].sort((a, b) => b - a);
    if (!dias.length || dias.length > 10 || dias.some((n) => !Number.isInteger(n) || n < 1 || n > 90)) throw new Aviso("Escribe los días separados por coma, entre 1 y 90.");
    return pedir(supabase.from("ajustes").update({ dias_recordatorio: dias, dias_por_vencer: Number(f.get("umbral")), hora_recordatorio: Number(f.get("hora")), version_privacidad: String(f.get("version")).trim() }).eq("id", 1));
  }, { exito: "Ajustes guardados" });
  return (
    <>
      <Titulo nivel={1}>Ajustes</Titulo>
      <Datos de={useAjustes()}>{(a) => (
        <Tarjeta><Titulo>Vencimientos y privacidad</Titulo>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); guardar.mutate(new FormData(e.currentTarget)); }}>
            <Entrada etiqueta="Recordar días antes" ayuda="Separados por coma. Cada aviso sale una sola vez." name="dias" required defaultValue={a.dias_recordatorio.join(", ")} />
            <Selector etiqueta="Hora de los recordatorios" name="hora" defaultValue={a.hora_recordatorio} opciones={Array.from({ length: 14 }, (_, i): [string, string] => [String(i + 7), `${i + 7}:00`])} />
            <Entrada etiqueta="“Próxima a vencer” desde" ayuda="Días que faltan para el vencimiento." name="umbral" type="number" min={1} max={60} required defaultValue={a.dias_por_vencer} />
            <Entrada etiqueta="Versión de la política de privacidad" ayuda="Si la cambias, todos deberán aceptarla de nuevo." name="version" required maxLength={20} defaultValue={a.version_privacidad} />
            <div><Boton type="submit" cargando={guardar.isPending}>Guardar</Boton></div>
          </form></Tarjeta>)}</Datos>
      <section className="mt-8"><Titulo>Registro de cambios</Titulo>
        <Datos de={registro}>{(l) => l.length ? <Tabla filas={l} porPagina={20} columnas={[{ titulo: "Cambio", celda: (r) => <b>{ACCION[r.accion] ?? r.accion} {TABLA[r.tabla] ?? r.tabla}</b> }, { titulo: "Socio", celda: (r) => (r.socio_id ? nombres.get(r.socio_id) ?? "—" : "—") }, { titulo: "Campos", celda: (r) => <span className="text-white/60">{r.campos?.join(", ").replaceAll("_", " ") ?? "—"}</span> }, { titulo: "Quién", celda: (r) => r.actor_nombre }, { titulo: "Cuándo", celda: (r) => <span className="whitespace-nowrap tabular-nums">{fechaHora(r.creado_en)}</span> }]} /> : <Vacio titulo="Sin cambios registrados" />}</Datos></section>
    </>
  );
}
