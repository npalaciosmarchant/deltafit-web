// Alta de socios y control de acceso. Requiere sesión de administrador.
import { comoUsuario, preflight, responder, servidor } from "../_shared/comun.ts";

class Aviso extends Error {}
const yaExiste = (m: string) => /already|registered|exists/i.test(m);
const APP_URL = (Deno.env.get("APP_URL") ?? "").replace(/\/$/, "");
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

async function enlace(email: string, tipo: "invite" | "recovery", datos?: Record<string, unknown>) {
  if (!APP_URL) throw new Aviso("Falta configurar APP_URL en las funciones");
  const { data, error } = await servidor.auth.admin.generateLink(
    tipo === "invite" ? { type: "invite", email, options: { data: datos } } : { type: "recovery", email });
  if (error) throw new Aviso(yaExiste(error.message) ? "Ya existe una cuenta con ese correo" : `No se pudo crear el acceso: ${error.message}`);
  return { id: data.user!.id, enlace: `${APP_URL}/activar/?token=${data.properties!.hashed_token}&tipo=${tipo}` };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();
  try {
    const autorizacion = req.headers.get("Authorization") ?? "";
    const cliente = comoUsuario(autorizacion);
    const { data: { user } } = await cliente.auth.getUser(autorizacion.replace(/^Bearer /i, ""));
    const { data: esAdmin } = user ? await cliente.rpc("es_admin") : { data: false };
    if (!user || esAdmin !== true) return responder({ error: "Solo un administrador puede hacer esto" }, 403);

    const p = await req.json();
    const registrar = (accion: string, id: string) =>
      servidor.from("auditoria").insert({ actor_id: user.id, actor_nombre: user.user_metadata?.nombre ?? user.email, accion, tabla: "cuentas", registro_id: id, socio_id: id });

    if (p.accion === "crear") {
      const email = String(p.email ?? "").trim().toLowerCase();
      const nombre = String(p.nombre ?? "").trim().slice(0, 120);
      const telefono = String(p.telefono ?? "").trim().slice(0, 30) || null;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Aviso("Revisa el correo");
      if (nombre.length < 2) throw new Aviso("Escribe el nombre del socio");
      // Supabase envía la invitación por Brevo (plantilla supabase/templates/invitacion.html).
      const { data, error } = await servidor.auth.admin.inviteUserByEmail(email, { data: { nombre, telefono } });
      if (error && yaExiste(error.message)) throw new Aviso("Ya existe una cuenta con ese correo");
      if (error) console.error("correo de invitación", error.message);
      // Si el correo falla, la cuenta se crea igual y la pantalla muestra el enlace para WhatsApp.
      const r = error ? await enlace(email, "invite", { nombre, telefono }) : { id: data.user.id };
      await registrar("crear_cuenta", r.id);
      return responder(r);
    }

    if (!uuid.test(p.id ?? "")) throw new Aviso("Socio no válido");
    const { data: perfil } = await servidor.from("perfiles").select("id,email,rol").eq("id", p.id).maybeSingle();
    if (!perfil) throw new Aviso("El socio no existe");
    if (perfil.rol === "admin") throw new Aviso("Las cuentas de administrador no se gestionan desde aquí");

    if (p.accion === "correo") {
      const { error } = await servidor.auth.resetPasswordForEmail(perfil.email, { redirectTo: `${APP_URL}/activar/` });
      if (error) throw new Aviso(error.status === 429 ? "Ya se envió un correo hace poco. Espera un minuto." : "El correo no salió. Usa el enlace por WhatsApp y revisa Brevo.");
      await registrar("enviar_correo", p.id);
      return responder({ ok: true });
    }
    if (p.accion === "enlace") {
      const r = await enlace(perfil.email, "recovery");
      await registrar("generar_enlace", p.id);
      return responder(r);
    }
    if (p.accion === "clave") {
      const clave = String(p.clave ?? "");
      if (clave.length < 8 || clave.length > 72) throw new Aviso("La contraseña debe tener entre 8 y 72 caracteres");
      // Confirma el correo: si el socio nunca abrió su invitación, igual puede entrar con esta contraseña.
      const { error } = await servidor.auth.admin.updateUserById(p.id, { password: clave, email_confirm: true });
      if (error) throw error.code === "weak_password" ? new Aviso("Esa contraseña es muy fácil de adivinar. Elige otra.") : error;
      await registrar("cambiar_clave", p.id);
      return responder({ ok: true });
    }
    if (p.accion === "activar" || p.accion === "desactivar") {
      const activo = p.accion === "activar";
      const { error } = await servidor.auth.admin.updateUserById(p.id, { ban_duration: activo ? "none" : "876000h" });
      if (error) throw error;
      const { error: e2 } = await servidor.from("perfiles").update({ activo }).eq("id", p.id);
      if (e2) throw e2;
      await registrar(`${p.accion}_cuenta`, p.id);
      return responder({ ok: true });
    }
    throw new Aviso("Acción no válida");
  } catch (e) {
    if (e instanceof Aviso) return responder({ error: e.message }, 400);
    console.error(e);
    return responder({ error: "No se pudo completar. Intenta de nuevo." }, 500);
  }
});
