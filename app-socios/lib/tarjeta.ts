import { BASE } from "./conexion";
import { duracion, type ResumenDia } from "./entrenar";
import { numero } from "./formato";

export type Formato = "historia" | "publicacion";
export const MEDIDAS: Record<Formato, [number, number]> = { historia: [1080, 1920], publicacion: [1080, 1350] };
export type Ajuste = { zoom: number; x: number; y: number }; // x, y: de -1 a 1
export type Opciones = { titulo: string; fecha: string; volumen: boolean; marca: boolean };

let logo: Promise<HTMLImageElement> | null = null;
const cargarLogo = () => (logo ??= new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = `${BASE}/logo-white.png`; }));

/** Dibuja la imagen en el teléfono: la foto no se sube a ninguna parte. */
export async function dibujarTarjeta(lienzo: HTMLCanvasElement, formato: Formato, r: ResumenDia, foto: ImageBitmap | null, ajuste: Ajuste, o: Opciones) {
  const [marca] = await Promise.all([cargarLogo(), document.fonts.load("100px Anton"), document.fonts.load("700 40px 'Barlow Condensed'"), document.fonts.load("600 40px 'Barlow Condensed'")]);
  const [W, H] = MEDIDAS[formato];
  lienzo.width = W; lienzo.height = H;
  const c = lienzo.getContext("2d")!;
  // Instagram tapa los bordes superior e inferior de las historias con sus botones.
  const arriba = formato === "historia" ? 250 : 70, piso = formato === "historia" ? H - 330 : H - 75, M = 80;

  c.fillStyle = "#111111"; c.fillRect(0, 0, W, H);
  if (foto) {
    const e = Math.max(W / foto.width, H / foto.height) * ajuste.zoom, w = foto.width * e, h = foto.height * e;
    c.drawImage(foto, (W - w) / 2 + (ajuste.x * (w - W)) / 2, (H - h) / 2 + (ajuste.y * (h - H)) / 2, w, h);
  } else {
    c.strokeStyle = "#d4ff00"; c.lineWidth = 6; c.globalAlpha = 0.9;
    const d = formato === "historia" ? 480 : 300, y = arriba + 190; c.beginPath(); c.moveTo(W / 2 - d / 2, y); c.lineTo(W / 2 + d / 2, y); c.lineTo(W / 2, y + d * 0.88); c.closePath(); c.stroke();
    c.globalAlpha = 0.08; c.fillStyle = "#d4ff00"; c.fill(); c.globalAlpha = 1;
  }
  const sombra = (y0: number, y1: number, a: number) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "rgba(17,17,17,0)"); g.addColorStop(1, `rgba(17,17,17,${a})`); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
  sombra(arriba + 260, 0, foto ? 0.75 : 0);
  sombra(H * (formato === "historia" ? 0.4 : 0.3), H, 0.97);

  const texto = (t: string, x: number, y: number, fuente: string, color = "#fff", lado: CanvasTextAlign = "left", espacio = "0px") => { c.font = fuente; c.fillStyle = color; c.textAlign = lado; c.letterSpacing = espacio; c.fillText(t, x, y); const w = c.measureText(t).width; c.letterSpacing = "0px"; return w; };
  const ANTON = (n: number) => `${n}px Anton`, COND = (n: number) => `700 ${n}px 'Barlow Condensed'`;

  // Marca
  const lh = 92, lw = (marca.width / marca.height) * lh;
  c.drawImage(marca, M, arriba, lw, lh);
  const w1 = texto("DELTA", M + lw + 26, arriba + 72, ANTON(62));
  texto("FIT", M + lw + 26 + w1, arriba + 72, ANTON(62), "#d4ff00");
  texto(o.fecha.toUpperCase(), W - M, arriba + 62, COND(36), "#fff", "right", "2px");

  // De abajo hacia arriba
  let y = piso;
  texto("deltafit.cl", M, y, COND(38), "#fff", "left", "1px");
  texto("@deltafitcl", W - M, y, COND(38), "#fff", "right", "1px");
  y -= 62; c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(M, y, W - M * 2, 2);

  const max = o.marca ? r.marcas[0] : undefined;
  if (max) {
    const t = `${max.ejercicio_nombre} · ${max.kg > 0 ? `${numero(max.kg, 2)} kg × ${max.reps}` : `${max.reps} repeticiones`}`.toUpperCase();
    y -= 130; c.fillStyle = "#d4ff00"; c.fillRect(M, y, W - M * 2, 96);
    texto("NUEVO MÁXIMO", M + 28, y + 64, ANTON(40), "#111");
    c.font = ANTON(40); const x = M + 28 + c.measureText("NUEVO MÁXIMO").width + 30;
    let n = 42; c.font = COND(n); while (c.measureText(t).width > W - M - 24 - x && n > 22) c.font = COND(--n);
    texto(t, W - M - 24, y + 62, COND(n), "#111", "right");
    y -= 24;
  }
  const menores: [string, string][] = [
    ...(o.volumen && r.volumen ? [[`${numero(r.volumen, 0)} kg`, "Peso total"] as [string, string]] : []),
    ...(r.series ? [[String(r.series), r.series === 1 ? "Serie" : "Series"] as [string, string]] : []),
    ...(r.registros.length ? [[String(r.registros.length), r.registros.length === 1 ? "Ejercicio" : "Ejercicios"] as [string, string]] : []),
  ];
  const columna = (datos: [string, string][], base: number, num: number, et: number, paso = (W - M * 2) / Math.max(datos.length, 2)) => { datos.forEach(([v, t], i) => {
    let n = num; c.font = ANTON(n); while (c.measureText(v).width > paso - 24 && n > 30) c.font = ANTON(--n);
    texto(v, M + paso * i, base, ANTON(n)); texto(t.toUpperCase(), M + paso * i, base - num * 1.12, COND(et), "rgba(255,255,255,.8)", "left", "3px"); }); };
  if (menores.length) { y -= 40; columna(menores, y, 64, 30); y -= 64 + 70; }
  const mayores: [string, string][] = [...(r.minutos ? [[duracion(r.minutos), "Tiempo en el gym"] as [string, string]] : []), ...(r.kcal ? [[numero(r.kcal, 0), "Kcal aprox."] as [string, string]] : [])];
  if (mayores.length) { y -= 24; columna(mayores, y, 118, 34, (W - M * 2) * 0.64); y -= 118 + 90; } else y -= 20;

  let n = 92; c.font = ANTON(n); const tt = o.titulo.toUpperCase(); while (c.measureText(tt).width > W - M * 2 && n > 44) c.font = ANTON(--n);
  texto(tt, M, y, ANTON(n), "#d4ff00");
}
