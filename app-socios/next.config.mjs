import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Usa el mismo .env.local de la web. Sin los tres valores no se construye: así nunca se publica una app que no conecta.
const archivo = fileURLToPath(new URL("../.env.local", import.meta.url));
if (existsSync(archivo)) process.loadEnvFile(archivo);
const env = Object.fromEntries(["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_KEY", "NEXT_PUBLIC_VAPID_PUBLICA"].map((k) => {
  if (!process.env[k]) throw new Error(`Falta ${k}. Copia .env.example como .env.local y complétalo (README).`);
  return [k, process.env[k]];
}));

/** @type {import('next').NextConfig} */
// App de socios y administración: se publica dentro de la web, en www.deltafit.cl/app/
export default { basePath: "/app", output: "export", trailingSlash: true, images: { unoptimized: true }, env };
