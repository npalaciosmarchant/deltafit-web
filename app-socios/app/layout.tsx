import type { Metadata, Viewport } from "next";
import "@fontsource/anton";
import "@fontsource-variable/manrope";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
import Proveedores from "@/components/Sesion";

export const metadata: Metadata = {
  title: "Delta Fit",
  description: "Tu plan, tu rutina y tu nutrición en Delta Fit.",
  applicationName: "Delta Fit",
  appleWebApp: { capable: true, title: "Delta Fit", statusBarStyle: "black-translucent" },
  formatDetection: { telephone: false },
  robots: { index: false, follow: false },
  referrer: "no-referrer", // los enlaces de activación llevan una clave: no debe salir de la app
};
export const viewport: Viewport = { themeColor: "#111111", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Raiz({ children }: { children: React.ReactNode }) {
  return <html lang="es-CL"><body><Proveedores>{children}</Proveedores></body></html>;
}
