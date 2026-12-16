/** @type {import('next').NextConfig} */
// "npm run export" genera la versión estática en la carpeta out/ (para Cloudflare Pages).
const isExport = process.env.npm_lifecycle_event === "export";

const nextConfig = {
  ...(isExport ? { output: "export", images: { unoptimized: true } } : {}),
  images: isExport ? { unoptimized: true } : {},
};
export default nextConfig;
