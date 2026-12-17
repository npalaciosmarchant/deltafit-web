/** @type {import('next').NextConfig} */
// "npm run export" genera la versión estática en la carpeta out/: la página y, en out/app, la app de socios.
const isExport = process.env.npm_lifecycle_event === "export";

const nextConfig = isExport
  ? { output: "export", images: { unoptimized: true } }
  : {
      // Al desarrollar, la app de socios corre aparte (scripts/dev.mjs) y se ve en la misma dirección, /app/.
      skipTrailingSlashRedirect: true,
      rewrites: async () => [
        { source: "/app", destination: "http://localhost:3001/app/" },
        { source: "/app/:ruta*/", destination: "http://localhost:3001/app/:ruta*/" },
        { source: "/app/:ruta*", destination: "http://localhost:3001/app/:ruta*" },
      ],
    };
export default nextConfig;
