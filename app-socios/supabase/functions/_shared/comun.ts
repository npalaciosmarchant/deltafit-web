import { createClient } from "npm:@supabase/supabase-js@2";

// Llaves nuevas (sb_secret_…) con respaldo en las antiguas.
const llave = (nuevas: string, antigua: string) => {
  const json = Deno.env.get(nuevas);
  return json ? (JSON.parse(json).default as string) : Deno.env.get(antigua)!;
};
const url = Deno.env.get("SUPABASE_URL")!;
const sinSesion = { auth: { persistSession: false, autoRefreshToken: false } };

/** Salta RLS: solo se usa después de verificar quién llama. */
export const servidor = createClient(url, llave("SUPABASE_SECRET_KEYS", "SUPABASE_SERVICE_ROLE_KEY"), sinSesion);

/** Cliente con los permisos de la persona que llama. */
export const comoUsuario = (authorization: string) =>
  createClient(url, llave("SUPABASE_PUBLISHABLE_KEYS", "SUPABASE_ANON_KEY"), { ...sinSesion, global: { headers: { Authorization: authorization } } });

const appUrl = Deno.env.get("APP_URL"); // incluye la carpeta: https://www.deltafit.cl/app
const cors = {
  "Access-Control-Allow-Origin": appUrl ? new URL(appUrl).origin : "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-region, x-supabase-api-version",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
export const responder = (datos: unknown, status = 200) =>
  new Response(JSON.stringify(datos), { status, headers: { ...cors, "Content-Type": "application/json" } });
export const preflight = () => new Response("ok", { headers: cors });
