import type { MetadataRoute } from "next";
import { BASE } from "@/lib/conexion";

export const dynamic = "force-static";
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: `${BASE}/`, name: "Delta Fit", short_name: "Delta Fit", description: "Tu plan, tu rutina y tu nutrición en Delta Fit.",
    start_url: `${BASE}/`, scope: `${BASE}/`, display: "standalone", orientation: "portrait", lang: "es-CL", background_color: "#111111", theme_color: "#111111",
    icons: [
      { src: `${BASE}/iconos/icono-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${BASE}/iconos/icono-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${BASE}/iconos/icono-maskable.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [{ name: "Mi rutina", url: `${BASE}/entrenamiento/` }, { name: "Mi nutrición", url: `${BASE}/nutricion/` }],
  };
}
