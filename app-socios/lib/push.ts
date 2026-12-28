import { BASE, VAPID_PUBLICA } from "./conexion";
import { Aviso, pedir, supabase } from "./supabase";

export type EstadoPush = "activo" | "inactivo" | "bloqueado" | "instalar" | "no_disponible" | "app_ios";

const esIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
export const instalada = () =>
  window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
export const necesitaInstalarIOS = () => esIOS() && !instalada();

const aBytes = (b64: string) => Uint8Array.from(atob(b64.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function registrarSW() {
  if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") await navigator.serviceWorker.register(`${BASE}/sw.js`);
}

async function suscripcion() {
  const reg = await navigator.serviceWorker.getRegistration();
  return (await reg?.pushManager?.getSubscription()) ?? null;
}

export async function estadoPush(): Promise<EstadoPush> {
  if ((window as { webkit?: { messageHandlers?: { historia?: unknown } } }).webkit?.messageHandlers?.historia) return "app_ios"; // app de iPhone: los avisos llegarán por Apple (APNs)
  if (necesitaInstalarIOS()) return "instalar"; // en iPhone, push solo funciona con la app instalada
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) return "no_disponible";
  if (Notification.permission === "denied") return "bloqueado";
  return Notification.permission === "granted" && (await suscripcion()) ? "activo" : "inactivo";
}

async function guardar(s: PushSubscription) {
  const { endpoint, keys } = s.toJSON();
  await pedir(supabase.rpc("guardar_suscripcion", { p_endpoint: endpoint, p_p256dh: keys!.p256dh, p_auth: keys!.auth, p_dispositivo: navigator.userAgent }));
}

/** Debe llamarse desde un toque del usuario: es su consentimiento explícito. */
export async function activarPush() {
  const permiso = await Notification.requestPermission();
  if (permiso !== "granted") throw new Aviso("No diste permiso para las notificaciones. Puedes activarlo en los ajustes del teléfono.");
  const reg = await navigator.serviceWorker.ready;
  const s = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: aBytes(VAPID_PUBLICA) }));
  await guardar(s);
}

/** Al abrir la app: el navegador puede haber renovado la suscripción por su cuenta. */
export async function sincronizarPush() {
  if (!("serviceWorker" in navigator) || !("Notification" in window) || Notification.permission !== "granted") return;
  const s = await suscripcion();
  if (s) await guardar(s);
}

/** También al cerrar sesión, para que el teléfono no reciba avisos de otra persona. */
export async function desactivarPush() {
  if (!("serviceWorker" in navigator)) return;
  const s = await suscripcion();
  if (!s) return;
  await supabase.from("suscripciones_push").delete().eq("endpoint", s.endpoint);
  await s.unsubscribe();
}
