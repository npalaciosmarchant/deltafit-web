/** La app de Android abre la web con ?origen=android. Se recuerda mientras la app esté abierta. */
const CLAVE = "deltafit-android";
let dentro = false;
if (typeof window !== "undefined") {
  dentro = new URLSearchParams(location.search).get("origen") === "android";
  try { if (dentro) sessionStorage.setItem(CLAVE, "1"); else dentro = sessionStorage.getItem(CLAVE) === "1"; } catch { /* sin almacenamiento: vale lo de la dirección */ }
}
export const enAndroid = () => dentro;

/** Android limita a cerca de 1 MB lo que se pasa entre apps, y cada letra ocupa 2 bytes. */
const MAXIMO = 150_000;
const base64 = (b: Blob) => new Promise<string>((bien, mal) => {
  const l = new FileReader();
  l.onload = () => bien(String(l.result).split(",")[1].replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""));
  l.onerror = () => mal(l.error);
  l.readAsDataURL(b);
});

/** La app de iPhone (ios/) expone window.webkit.messageHandlers.historia: recibe el sticker sin límite de tamaño. */
type Puente = { postMessage(m: unknown): void };
const puenteIOS = (): Puente | undefined => (typeof window === "undefined" ? undefined : (window as unknown as { webkit?: { messageHandlers?: { historia?: Puente } } }).webkit?.messageHandlers?.historia);
export const enIOS = () => !!puenteIOS();
export async function historiaIOS(archivo: Blob) {
  const img = await new Promise<string>((bien, mal) => {
    const l = new FileReader();
    l.onload = () => bien(String(l.result).split(",")[1]);
    l.onerror = () => mal(l.error);
    l.readAsDataURL(archivo);
  });
  puenteIOS()?.postMessage({ img });
}

/** Enlace que entrega el sticker a la pantalla nativa de historias (android/…/HistoriaActivity.java). */
export async function enlaceHistoria(lienzo: HTMLCanvasElement): Promise<string | null> {
  for (const ancho of [900, 720, 600, 480]) {
    const c = document.createElement("canvas");
    c.width = ancho; c.height = Math.round((lienzo.height * ancho) / lienzo.width);
    const x = c.getContext("2d")!;
    x.imageSmoothingQuality = "high";
    x.drawImage(lienzo, 0, 0, c.width, c.height);
    const b = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.92));
    if (b?.type !== "image/webp") return null;
    const img = await base64(b);
    if (img.length <= MAXIMO) return `intent://sticker#Intent;scheme=deltafit;package=cl.deltafit.app;S.img=${img};end`;
  }
  return null;
}
