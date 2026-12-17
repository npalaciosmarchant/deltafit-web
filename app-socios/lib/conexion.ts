// Datos de conexión. Los valores no están en el código: vienen de .env.local en tu computador y de los "secrets" del repositorio al publicar.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "";
export const VAPID_PUBLICA = process.env.NEXT_PUBLIC_VAPID_PUBLICA ?? "";

/** Carpeta de la app dentro de www.deltafit.cl. Igual a basePath en next.config.mjs. Next la agrega solo en los enlaces internos. */
export const BASE = "/app";
export const CLAVE_SESION = "deltafit-sesion";
