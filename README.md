# Delta Fit — Página web y app de socios

Next.js 16 · React 19 · Tailwind CSS 4 · Framer Motion.

- **Página** (esta carpeta): www.deltafit.cl
- **App de socios y administración** (`app-socios/`): www.deltafit.cl/app/. Tiene su propio [README](app-socios/README.md).
- El botón **Acceso** abre el panel para entrar (`components/AccessPanel.tsx`). También se abre con www.deltafit.cl/#acceso.

## Correr en local
Copia `.env.example` como `.env.local` y completa los tres valores (ver el README de la app).
```bash
npm install
npm run dev      # página: http://localhost:3000 · app: http://localhost:3000/app/
npm run export   # versión para publicar, con la app incluida, en out/
```

## Editar contenido
Todo el contenido está en **`content/site.ts`** (busca los comentarios `EDITAR`):
- WhatsApp, Instagram, correo, dirección, enlace de Google Maps.
- Horarios.
- Precios de los planes (CLP) y `pricesAreReferential` (pon `false` cuando sean oficiales para ocultar el aviso).
- Testimonios: solo reales y autorizados; cambia `placeholder` a `false`.
- Fotos: hoy usan Unsplash. Para fotos propias, cópialas a `public/fotos/` y usa `"/fotos/archivo.jpg"`.
- Dominio final en `site.url` (SEO, sitemap y Open Graph).

Logo: `public/logo-white.png` / `public/logo-dark.png`. Favicon: `app/icon.png`.
Política de privacidad: `app/privacidad/page.tsx` (texto base, revisar con asesoría legal).

## Publicar (GitHub Pages)
Cada cambio que se sube a la rama `main` se publica solo (ver `.github/workflows/deploy.yml`).
Para cambiar precios, horarios o textos sin instalar nada: en GitHub abre `content/site.ts`, presiona el lápiz, edita y guarda ("Commit changes"). En 1–2 minutos el sitio se actualiza.

## Publicar en Cloudflare Pages (deltafit.cl)
1. `npm run export` → genera la carpeta `out/` con el sitio estático.
2. Comprime el **contenido** de `out/` en un .zip (index.html debe quedar en la raíz del zip).
3. Cloudflare → Workers & Pages → proyecto `deltafit` → Create deployment → arrastra el .zip.

## Desplegar en Vercel (alternativa)
Sube la carpeta a GitHub e impórtala en vercel.com (detecta Next.js automáticamente), o usa `npx vercel`.
