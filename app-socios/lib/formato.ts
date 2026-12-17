import type { EstadoMembresia, MedioPago, Nivel, TipoComida, TipoPublicacion } from "./tipos";

export const clp = (n: number) => new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);
export const numero = (n: number, dec = 1) => new Intl.NumberFormat("es-CL", { maximumFractionDigits: dec }).format(n);

/** Hoy en Chile como AAAA-MM-DD, sin importar la zona horaria del teléfono. */
export const hoy = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
// Las fechas sin hora se tratan en UTC: nunca se corren un día.
const aFecha = (f: string) => new Date(`${f.slice(0, 10)}T00:00:00Z`);
export const sumarDias = (f: string, n: number) => new Date(aFecha(f).getTime() + n * 864e5).toISOString().slice(0, 10);
export const diaSemana = (f: string) => aFecha(f).getUTCDay() || 7; // 1 = lunes
export const lunesDe = (f: string) => sumarDias(f, 1 - diaSemana(f));
/** Igual que el servidor: mismo día del mes siguiente (o el último) menos uno. */
export function finPeriodo(inicio: string, cantidad: number, unidad: "dia" | "mes") {
  if (unidad === "dia") return sumarDias(inicio, cantidad - 1);
  const d = aFecha(inicio);
  const destino = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + cantidad + 1, 0));
  destino.setUTCDate(Math.min(d.getUTCDate(), destino.getUTCDate()));
  return sumarDias(destino.toISOString(), -1);
}

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", ...o });
export const fecha = (f: string | null | undefined) => (f ? fmt({ day: "numeric", month: "short", year: "numeric" }).format(aFecha(f)) : "—");
export const fechaCorta = (f: string) => fmt({ day: "numeric", month: "short" }).format(aFecha(f));
export const fechaLarga = (f: string) => fmt({ weekday: "long", day: "numeric", month: "long" }).format(aFecha(f));
export const mesCorto = (f: string) => fmt({ month: "short" }).format(aFecha(f)).slice(0, 3);
export const fechaHora = (f: string) =>
  new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(f));

export const plural = (n: number, uno: string, varios = `${uno}s`) => `${numero(n)} ${n === 1 ? uno : varios}`;
export const porcentaje = (a: number, b: number) => (b > 0 ? Math.min(100, Math.round((a / b) * 100)) : 0);
export const iniciales = (n: string) => n.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

export const DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const ESTADOS: Record<EstadoMembresia, string> = {
  activa: "Activa", por_vencer: "Próxima a vencer", vencida: "Vencida", suspendida: "Suspendida", programada: "Programada", anulada: "Anulada", sin_plan: "Sin plan",
};
export const COMIDAS: Record<TipoComida, string> = {
  desayuno: "Desayuno", colacion_manana: "Colación de mañana", almuerzo: "Almuerzo", colacion_tarde: "Colación de tarde", cena: "Cena",
};
export const NIVELES: Record<Nivel, string> = { inicial: "Inicial", intermedio: "Intermedio", avanzado: "Avanzado" };
export const MEDIOS: Record<MedioPago, string> = {
  efectivo: "Efectivo", transferencia: "Transferencia", debito: "Débito", credito: "Crédito", webpay: "Webpay", otro: "Otro",
};
export const PUBLICACIONES: Record<TipoPublicacion, string> = {
  noticia: "Noticia", promocion: "Promoción", actividad: "Actividad", comunicado: "Comunicado", cambio_horario: "Cambio de horario", cierre: "Cierre",
};
