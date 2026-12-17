import { createClient, type User } from "@supabase/supabase-js";
import { CLAVE_SESION, SUPABASE_KEY, SUPABASE_URL } from "./conexion";

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { storageKey: CLAVE_SESION } });

/** Sin señal no se puede renovar la sesión vencida: se usa la guardada para mostrar la copia local. */
export function usuarioGuardado(): User | null {
  try { return JSON.parse(localStorage.getItem(CLAVE_SESION) ?? "null")?.user ?? null; } catch { return null; }
}

/** Mensaje entendible para la persona. Los textos propios del servidor ya vienen en español. */
export function mensajeError(e: unknown): string {
  const { message = "", code = "" } = (e ?? {}) as { message?: string; code?: string };
  if (/fetch|network|load failed/i.test(message)) return "Sin conexión. Revisa tu internet e intenta de nuevo.";
  if (/row-level security|permission denied/i.test(message)) return "No tienes permiso para hacer esto.";
  if (["42501", "22023", "P0002"].includes(code)) return message;
  if (code === "23514") return "Hay un dato fuera de rango. Revisa los valores ingresados.";
  if (/mime type/i.test(message)) return "Ese tipo de archivo no está permitido.";
  if (/maximum allowed size|too large/i.test(message)) return "El archivo es demasiado grande.";
  if (e instanceof Error && e.name === "Aviso") return message;
  console.error(e);
  return "No se pudo completar. Intenta de nuevo.";
}

export class Aviso extends Error {
  name = "Aviso";
}

/** Devuelve los datos o lanza el error, para usarlo con React Query. */
export async function pedir<T>(consulta: PromiseLike<{ data: unknown; error: unknown }>): Promise<T> {
  const { data, error } = await consulta;
  if (error) throw error;
  return data as T;
}

/** Llama a una función de servidor y conserva su mensaje de error. */
export async function llamarFuncion<T>(nombre: string, cuerpo: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke(nombre, { body: cuerpo });
  if (error) {
    const r = (error as { context?: Response }).context;
    const texto = r instanceof Response ? (await r.json().catch(() => null))?.error : null;
    throw texto ? new Aviso(texto) : error;
  }
  return data as T;
}

/** Entra con correo y contraseña. Devuelve el mensaje para la persona si no se pudo. Lo usan la app y el panel de la web. */
export async function iniciarSesion(f: FormData): Promise<string | null> {
  const { error } = await supabase.auth.signInWithPassword({ email: String(f.get("email")).trim().toLowerCase(), password: String(f.get("clave")) });
  if (!error) return null;
  return error.code === "invalid_credentials" ? "El correo o la contraseña no coinciden." : error.code === "user_banned" ? "Tu cuenta está desactivada. Habla con el gimnasio."
    : error.code === "over_request_rate_limit" ? "Demasiados intentos. Espera unos minutos." : mensajeError(error);
}
