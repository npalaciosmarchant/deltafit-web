// Envía las notificaciones pendientes. La llama la base de datos (ver migración 4), nunca la app.
import webpush from "npm:web-push@3.6.7";
import { responder, servidor } from "../_shared/comun.ts";

webpush.setVapidDetails(Deno.env.get("VAPID_CONTACTO")!, Deno.env.get("VAPID_PUBLICA")!, Deno.env.get("VAPID_PRIVADA")!);

type Aviso = { id: string; socio_id: string; titulo: string; cuerpo: string; url: string };
type Dispositivo = { id: string; usuario_id: string; endpoint: string; p256dh: string; auth: string };

async function enviar(d: Dispositivo, a: Aviso): Promise<"ok" | "vencida" | "error"> {
  try {
    const r = webpush.generateRequestDetails(
      { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
      JSON.stringify({ id: a.id, titulo: a.titulo, cuerpo: a.cuerpo.slice(0, 300), url: a.url }),
      { TTL: 86400, urgency: "high", contentEncoding: "aes128gcm" });
    const res = await fetch(r.endpoint, { method: "POST", headers: r.headers as Record<string, string>, body: r.body as BodyInit, signal: AbortSignal.timeout(10000) });
    await res.body?.cancel();
    if (res.ok) return "ok";
    if (res.status === 404 || res.status === 410) return "vencida"; // desinstaló la app o quitó el permiso
    console.error("push", res.status, new URL(d.endpoint).host);
  } catch (e) { console.error("push", String(e)); }
  return "error";
}

async function procesar(a: Aviso, dispositivos: Dispositivo[]) {
  const r = await Promise.all(dispositivos.map((d) => enviar(d, a)));
  const de = (x: string) => dispositivos.filter((_, i) => r[i] === x).map((d) => d.id);
  if (de("vencida").length) await servidor.from("suscripciones_push").delete().in("id", de("vencida"));
  if (de("ok").length) await servidor.from("suscripciones_push").update({ ultimo_envio: new Date().toISOString() }).in("id", de("ok"));
  // Si llegó a algún dispositivo no se reintenta: mejor uno menos que uno repetido.
  const push_estado = de("ok").length ? "enviada" : de("error").length ? "pendiente" : "sin_dispositivo";
  await servidor.from("notificaciones").update({ push_estado }).eq("id", a.id);
  return push_estado === "enviada";
}

Deno.serve(async (req) => {
  const clave = Deno.env.get("PUSH_CLAVE");
  if (!clave || req.headers.get("x-clave") !== clave) return responder({ error: "No autorizado" }, 401);
  let enviadas = 0;
  const fin = Date.now() + 50_000;
  while (Date.now() < fin) {
    const { data, error } = await servidor.rpc("tomar_push", { p_limite: 50 });
    if (error) { console.error(error); return responder({ error: "No se pudo leer la cola" }, 500); }
    const avisos = (data ?? []) as Aviso[];
    if (!avisos.length) break;
    const { data: dispositivos, error: e2 } = await servidor.from("suscripciones_push").select("id,usuario_id,endpoint,p256dh,auth")
      .in("usuario_id", [...new Set(avisos.map((a) => a.socio_id))]);
    if (e2) { console.error(e2); return responder({ error: "No se pudieron leer los dispositivos" }, 500); }
    const r = await Promise.all(avisos.map((a) => procesar(a, ((dispositivos ?? []) as Dispositivo[]).filter((d) => d.usuario_id === a.socio_id))));
    const ok = r.filter(Boolean).length;
    enviadas += ok;
    if (!ok && avisos.length < 50) break; // lo que falló espera al próximo reintento
  }
  return responder({ enviadas });
});
