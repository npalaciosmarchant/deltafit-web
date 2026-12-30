"use client";
import { useEffect, useRef, useState } from "react";
import { enAndroid, enIOS, enlaceHistoria, historiaIOS } from "@/lib/android";
import { duracion, type ResumenDia } from "@/lib/entrenar";
import { fechaCorta } from "@/lib/formato";
import { dibujarSticker, dibujarTarjeta, MEDIDAS, type Ajuste, type Formato } from "@/lib/tarjeta";
import { mensajeError } from "@/lib/supabase";
import { avisar } from "../Avisos";
import { Boton, Casilla, Entrada } from "../ui";

const CENTRO: Ajuste = { zoom: 1, x: 0, y: 0 };
/** Cuadros grises: muestran que el fondo es transparente. */
const CUADROS = { background: "repeating-conic-gradient(#3a3a3a 0 25%, #2a2a2a 0 50%) 0 0 / 28px 28px" };
const esTelefono = () => /iPhone|iPad|iPod|Android/.test(navigator.userAgent);
const limitar = (n: number) => Math.max(-1, Math.min(1, n));

export default function Compartir({ r, fecha, tituloInicial }: { r: ResumenDia; fecha: string; tituloInicial: string }) {
  const lienzo = useRef<HTMLCanvasElement>(null), elegir = useRef<HTMLInputElement>(null);
  const toque = useRef<{ x: number; y: number; a: Ajuste } | null>(null);
  const [foto, setFoto] = useState<ImageBitmap | null>(null);
  const [formato, setFormato] = useState<Formato>("sticker");
  const [ajuste, setAjuste] = useState(CENTRO);
  const [titulo, setTitulo] = useState(tituloInicial);
  const [volumen, setVolumen] = useState(true);
  const [marca, setMarca] = useState(true);
  const [archivo, setArchivo] = useState<File | null>(null); // listo de antemano: el iPhone exige compartir en el mismo toque
  const [enlace, setEnlace] = useState<string | null>(); // en la app de Android: sticker directo a historias

  const sticker = formato === "sticker";
  const directo = sticker && (enAndroid() || enIOS()); // app nativa: el sticker va directo a historias

  useEffect(() => {
    let vigente = true;
    setArchivo(null); setEnlace(undefined);
    const opciones = { titulo: titulo.trim() || "Entrenamiento", fecha: fechaCorta(fecha), volumen, marca };
    const tipo = formato === "sticker" ? "image/png" : "image/jpeg"; // solo PNG conserva la transparencia
    const nuevo = document.createElement("canvas");
    (formato === "sticker" ? dibujarSticker(nuevo, r, opciones) : dibujarTarjeta(nuevo, formato, r, foto, ajuste, opciones)).then(() => {
      const l = lienzo.current;
      if (!vigente || !l) return;
      l.width = nuevo.width; l.height = nuevo.height;
      l.getContext("2d")!.drawImage(nuevo, 0, 0);
    }).catch((e) => avisar(mensajeError(e), "error"));
    const t = setTimeout(() => {
      const l = lienzo.current;
      if (l && formato === "sticker" && enAndroid()) enlaceHistoria(l).then((e) => { if (vigente) setEnlace(e); }, () => { if (vigente) setEnlace(null); });
      l?.toBlob((b) => { if (vigente && b) setArchivo(new File([b], `delta-fit-${fecha}.${tipo === "image/png" ? "png" : "jpg"}`, { type: tipo })); }, tipo, 0.92);
    }, 450);
    return () => { vigente = false; clearTimeout(t); };
  }, [r, foto, formato, ajuste, titulo, volumen, marca, fecha]);

  async function cargar(f?: File) {
    if (!f) return;
    try { setFoto(await createImageBitmap(f)); setAjuste(CENTRO); } catch { avisar("No se pudo leer la foto. Prueba con otra.", "error"); }
  }
  function descargar() {
    const url = URL.createObjectURL(archivo!);
    Object.assign(document.createElement("a"), { href: url, download: archivo!.name }).click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  async function compartir() {
    if (!navigator.canShare?.({ files: [archivo!] })) { descargar(); return avisar("Imagen guardada. Agrégala desde Instagram."); }
    try { await navigator.share({ files: [archivo!] }); } catch (e) { if ((e as Error).name !== "AbortError") { descargar(); avisar("Imagen guardada. Agrégala desde Instagram."); } }
  }
  /** Copia el sticker y abre la cámara de historias. Una web no puede entregarlo directo a Instagram: se pega ahí. */
  async function aHistorias() {
    try { await navigator.clipboard.write([new ClipboardItem({ "image/png": archivo! })]); }
    catch { return compartir(); }
    avisar(esTelefono() ? "Sticker copiado. Pégalo en tu historia." : "Sticker copiado");
    if (esTelefono()) location.href = "instagram://story-camera";
  }
  function mover(e: React.PointerEvent<HTMLCanvasElement>) {
    const t = toque.current;
    if (!t || !foto || formato === "sticker") return;
    const c = e.currentTarget.getBoundingClientRect(), [W, H] = MEDIDAS[formato];
    const k = Math.max(W / foto.width, H / foto.height) * t.a.zoom, sobraX = (foto.width * k - W) / 2, sobraY = (foto.height * k - H) / 2;
    setAjuste({ ...t.a, x: sobraX > 1 ? limitar(t.a.x + (((e.clientX - t.x) / c.width) * W) / sobraX) : 0, y: sobraY > 1 ? limitar(t.a.y + (((e.clientY - t.y) / c.height) * H) / sobraY) : 0 });
  }
  const conFoto = foto && !sticker;
  return (
    <div className="space-y-4">
      <canvas ref={lienzo} width={900} height={1150} style={sticker ? CUADROS : undefined} role="img" aria-label={`Imagen para compartir: ${titulo}${r.minutos ? `, ${duracion(r.minutos)}` : ""}${r.kcal ? `, ${r.kcal} kilocalorías aproximadas` : ""}`}
        className={`mx-auto w-full max-w-[20rem] border border-white/15 ${conFoto ? "touch-none cursor-grab" : ""}`}
        onPointerDown={(e) => { if (conFoto) { e.currentTarget.setPointerCapture(e.pointerId); toque.current = { x: e.clientX, y: e.clientY, a: ajuste }; } }} onPointerMove={mover} onPointerUp={() => { toque.current = null; }} onPointerCancel={() => { toque.current = null; }} />
      <input ref={elegir} type="file" accept="image/*" className="hidden" aria-label="Elegir foto para compartir" onChange={(e) => { cargar(e.target.files?.[0]); e.target.value = ""; }} />
      {conFoto && <label className="mx-auto block max-w-[20rem] text-sm text-white/65">Arrastra la foto para acomodarla. Acercar:<input type="range" min={1} max={3} step={0.02} value={ajuste.zoom} onChange={(e) => setAjuste({ ...ajuste, zoom: Number(e.target.value) })} className="mt-1 min-h-11 w-full accent-[#bdbdbd]" /></label>}
      {directo ? <>
        <Boton className="w-full" icono="enviar" disabled={!archivo || (enAndroid() && enlace === undefined)} onClick={() => { if (enIOS()) historiaIOS(archivo!); else if (enlace) location.href = enlace; else aHistorias(); }}>Compartir en historias</Boton>
        <p className="text-sm text-white/75">Saca una foto o elige una, y tu sticker queda puesto en la historia de Instagram.</p>
      </> : sticker ? <>
        <Boton className="w-full" icono="copiar" disabled={!archivo} onClick={aHistorias}>Copiar y abrir Instagram</Boton>
        <ol className="list-decimal space-y-1 pl-5 text-sm text-white/75 marker:font-bold marker:text-lime">
          <li>Saca la foto en tu historia, o elige una.</li>
          <li>Toca el texto <b>Aa</b>, mantén presionado y elige <b>Pegar</b>. En Android también está en el portapapeles del teclado.</li>
          <li>Mueve el sticker y publica.</li>
        </ol>
      </> : <div className="grid grid-cols-2 gap-3">
        <Boton chico estilo="borde" icono="mas" onClick={() => elegir.current?.click()}>{foto ? "Cambiar foto" : "Agregar foto"}</Boton>
        <Boton chico icono="enviar" disabled={!archivo} onClick={compartir}>Compartir</Boton>
      </div>}
      <div role="radiogroup" aria-label="Formato" className="grid grid-cols-3 border border-white/15 p-1">{([["sticker", "Sticker"], ["historia", "Historia"], ["publicacion", "Publicación"]] as const).map(([v, t]) => <button key={v} type="button" role="radio" aria-checked={formato === v} onClick={() => setFormato(v)} className={`min-h-11 text-sm font-bold ${formato === v ? "bg-white text-carbon" : "text-white/65"}`}>{t}</button>)}</div>
      <Entrada etiqueta="Título" value={titulo} maxLength={60} onChange={(e) => setTitulo(e.target.value)} />
      <div>{r.marcas.length > 0 && <Casilla checked={marca} onChange={(e) => setMarca(e.target.checked)}>Mostrar mi nuevo máximo</Casilla>}{r.volumen > 0 && <Casilla checked={volumen} onChange={(e) => setVolumen(e.target.checked)}>Mostrar el peso total levantado</Casilla>}</div>
      <p className="text-sm text-white/55">{directo ? "También puedes guardar la imagen." : sticker ? "¿No aparece Pegar? Guarda la imagen y agrégala en la historia como sticker de foto." : "La foto se queda en tu teléfono: Delta Fit no la guarda."} {archivo && <button type="button" onClick={sticker ? compartir : descargar} className="font-semibold text-lime underline underline-offset-4">{sticker ? "Guardar imagen" : "Descargar imagen"}</button>}</p>
    </div>
  );
}
