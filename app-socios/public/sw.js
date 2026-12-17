// Service worker de DeltaFit: abre sin conexión y recibe notificaciones.
// Nunca guarda respuestas de Supabase: los datos personales no quedan en la caché.
const CACHE = "deltafit-v3";
const RAIZ = new URL("./", self.location).pathname.slice(0, -1); // "/app"
const PANTALLAS = ["/inicio/", "/entrenamiento/", "/nutricion/", "/mi-plan/", "/perfil/", "/notificaciones/", "/resultado/"];
const BASE = ["/sin-conexion/", "/logo-white.png", "/iconos/icono-192.png", ...PANTALLAS.flatMap((p) => [p, p + "index.txt"])].map((p) => RAIZ + p);

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(BASE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || !url.pathname.startsWith(RAIZ + "/")) return;
  const ruta = url.pathname.slice(RAIZ.length);
  if (ruta.startsWith("/_next/static/") || ruta.startsWith("/iconos/") || ruta === "/logo-white.png") {
    // Archivos que no cambian: la copia guardada siempre sirve.
    e.respondWith(caches.match(e.request).then((g) => g || fetch(e.request).then((r) => {
      if (r.ok) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copia)); }
      return r;
    })));
  } else if (e.request.mode === "navigate" || url.pathname.endsWith(".txt")) {
    // Páginas (y su versión .txt, que usa Next al cambiar de pantalla): primero la red. Se guardan sin parámetros (el enlace de activación lleva una clave).
    const limpia = url.origin + url.pathname;
    e.respondWith(fetch(e.request).then((r) => {
      if (r.ok && !ruta.startsWith("/activar")) { const copia = r.clone(); caches.open(CACHE).then((c) => c.put(limpia, copia)); }
      return r;
    }).catch(async () => (await caches.match(limpia)) || (e.request.mode === "navigate" ? caches.match(RAIZ + "/sin-conexion/") : Response.error())));
  }
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* aviso sin contenido */ }
  e.waitUntil(self.registration.showNotification(d.titulo || "Delta Fit", {
    body: d.cuerpo || "Tienes una novedad.",
    icon: RAIZ + "/iconos/icono-192.png",
    badge: RAIZ + "/iconos/insignia.png",
    tag: d.id, // el mismo aviso reemplaza al anterior, no se repite
    data: { id: d.id, url: d.url || "/notificaciones/" },
    lang: "es-CL",
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const { id, url } = e.notification.data;
  const destino = new URL(RAIZ + url, location.origin); // los avisos guardan la ruta interna: "/mi-plan/"
  if (destino.origin !== location.origin || !url.startsWith("/")) return;
  if (id) destino.searchParams.set("aviso", id); // la app lo marca como leído
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (ventanas) => {
    const v = ventanas.find((x) => x.url.startsWith(location.origin + RAIZ + "/"));
    if (v) { await v.focus(); if ("navigate" in v) return v.navigate(destino.href); }
    return self.clients.openWindow(destino.href);
  }));
});
