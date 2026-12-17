import { BASE } from "./conexion";
import { duracion, type ResumenDia } from "./entrenar";
import { numero } from "./formato";

export type Formato = "sticker" | "historia" | "publicacion";
export const MEDIDAS: Record<Exclude<Formato, "sticker">, [number, number]> = { historia: [1080, 1920], publicacion: [1080, 1350] };
export type Ajuste = { zoom: number; x: number; y: number }; // x, y: de -1 a 1
export type Opciones = { titulo: string; fecha: string; volumen: boolean; marca: boolean };

const GRIS = "#9b9b9b", GRIS_CLARO = "#bdbdbd"; // el claro, para el sticker: va sobre fotos
const ANTON = (n: number) => `${n}px Anton`, COND = (n: number) => `700 ${n}px 'Barlow Condensed'`;
const letras = () => Promise.all([document.fonts.load("100px Anton"), document.fonts.load("700 40px 'Barlow Condensed'")]);

/** Logo en contorno, el mismo de la portada de la web (components/Delta.tsx, LogoOutline). */
const CONTORNO = "M326.0 5.2L233.0 5.5L215.2 37.5L270.0 38.8L239.2 92.2L236.5 94.8L181.8 94.8L173.8 107.0L163.5 127.2L217.2 127.2L218.0 129.0L147.5 250.8L165.5 283.0ZM5.8 5.2L109.0 185.0L184.8 54.5L148.0 54.2L108.8 119.8L62.0 38.2L194.8 37.5L213.2 6.2Z";
function contorno(c: CanvasRenderingContext2D, x: number, y: number, ancho: number, trazo: number, color = GRIS) {
  const e = ancho / 332;
  c.save(); c.translate(x, y); c.scale(e, e);
  c.strokeStyle = color; c.lineWidth = trazo / e; c.lineJoin = "round"; c.stroke(new Path2D(CONTORNO));
  c.restore();
}

/** Sticker sin fondo para pegar sobre una foto en las historias de Instagram. El alto se ajusta al contenido. */
export async function dibujarSticker(lienzo: HTMLCanvasElement, r: ResumenDia, o: Opciones) {
  await letras();
  const W = 900, max = o.marca ? r.marcas[0] : undefined;
  const datos = [r.minutos ? ["Tiempo en el gym", duracion(r.minutos)] : null, r.kcal ? ["Kcal aprox.", numero(r.kcal, 0)] : null, o.volumen && r.volumen ? ["Peso total", `${numero(r.volumen, 0)} kg`] : null].filter((d) => d !== null);
  const [, antes, grupo] = o.titulo.match(/^(entrenamiento de) (.+)$/i) ?? [, "", o.titulo], alto = antes ? 84 : 0; // en dos líneas: el grupo queda grande
  lienzo.width = W; lienzo.height = 130 + alto + datos.length * 206 + (max ? 206 : 0) + 430;
  const c = lienzo.getContext("2d")!;
  c.textAlign = "center";
  // Sombra suave: se lee sobre fotos claras y oscuras.
  c.shadowColor = "rgba(0,0,0,.6)"; c.shadowBlur = 18; c.shadowOffsetY = 3;
  const texto = (t: string, y: number, fuente: (n: number) => string, n: number, color = "#fff") => { c.font = fuente(n); while (c.measureText(t).width > W - 60 && n > 30) c.font = fuente(--n); c.fillStyle = color; c.fillText(t, W / 2, y); };
  if (antes) texto(antes.toUpperCase(), 76, ANTON, 62, GRIS_CLARO);
  texto(grupo.toUpperCase(), 104 + alto, ANTON, 88, GRIS_CLARO);
  let y = 130 + alto;
  const dato = (t: string, v: string, n = 124) => { texto(t, y + 56, COND, 44); texto(v, y + 182, ANTON, n); y += 206; };
  for (const [t, v] of datos) dato(t, v);
  if (max) dato(`Nuevo máximo · ${max.ejercicio_nombre}`, max.kg > 0 ? `${numero(max.kg, 2)} kg × ${max.reps}` : `${max.reps} repeticiones`, 92);
  contorno(c, (W - 320) / 2, y + 36, 320, 9, GRIS_CLARO);
  c.font = ANTON(66); const a = c.measureText("DELTA").width, b = c.measureText("FIT").width, x = (W - a - b) / 2;
  c.textAlign = "left"; c.fillStyle = "#fff"; c.fillText("DELTA", x, y + 396); c.fillStyle = GRIS_CLARO; c.fillText("FIT", x + a, y + 396);
}

let logo: Promise<HTMLImageElement> | null = null;
const cargarLogo = () => (logo ??= new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = `${BASE}/logo-white.png`; }));

/** Dibuja la imagen en el teléfono: la foto no se sube a ninguna parte. */
export async function dibujarTarjeta(lienzo: HTMLCanvasElement, formato: Exclude<Formato, "sticker">, r: ResumenDia, foto: ImageBitmap | null, ajuste: Ajuste, o: Opciones) {
  const [marca] = await Promise.all([cargarLogo(), letras()]);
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
    const d = formato === "historia" ? 480 : 300;
    contorno(c, (W - d) / 2, arriba + 190, d, 6);
  }
  const sombra = (y0: number, y1: number, a: number) => { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "rgba(17,17,17,0)"); g.addColorStop(1, `rgba(17,17,17,${a})`); c.fillStyle = g; c.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0)); };
  sombra(arriba + 260, 0, foto ? 0.75 : 0);
  sombra(H * (formato === "historia" ? 0.4 : 0.3), H, 0.97);

  const texto = (t: string, x: number, y: number, fuente: string, color = "#fff", lado: CanvasTextAlign = "left", espacio = "0px") => { c.font = fuente; c.fillStyle = color; c.textAlign = lado; c.letterSpacing = espacio; c.fillText(t, x, y); const w = c.measureText(t).width; c.letterSpacing = "0px"; return w; };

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
