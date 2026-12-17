import { useQuery } from "@tanstack/react-query";
import { Aviso, pedir, supabase } from "./supabase";

type Privado = "documentos" | "avatares" | "progreso";

/** Reduce la foto y elimina sus metadatos (incluida la ubicación GPS) antes de subirla. */
export async function prepararFoto(archivo: File, lado = 1600): Promise<Blob> {
  const img = await createImageBitmap(archivo).catch(() => { throw new Aviso("No se pudo leer la imagen. Usa una foto JPG o PNG."); });
  const escala = Math.min(1, lado / Math.max(img.width, img.height));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(img.width * escala);
  lienzo.height = Math.round(img.height * escala);
  lienzo.getContext("2d")!.drawImage(img, 0, 0, lienzo.width, lienzo.height);
  return new Promise((ok, mal) => lienzo.toBlob((b) => (b ? ok(b) : mal(new Aviso("No se pudo procesar la imagen."))), "image/jpeg", 0.85));
}

export async function subirPrivado(cubo: Privado, socioId: string, archivo: Blob, ext: string) {
  const path = `${socioId}/${crypto.randomUUID()}.${ext}`;
  await pedir(supabase.storage.from(cubo).upload(path, archivo, { contentType: archivo.type }));
  return path;
}

export async function subirPdf(socioId: string, archivo: File) {
  if (archivo.type !== "application/pdf") throw new Aviso("El archivo debe ser un PDF.");
  if (archivo.size > 15 * 1024 * 1024) throw new Aviso("El PDF supera los 15 MB.");
  return subirPrivado("documentos", socioId, archivo, "pdf");
}

/** Contenido del gimnasio visible para todos (noticias, entrenadores, demostraciones). */
export async function subirContenido(archivo: File) {
  const video = archivo.type === "video/mp4";
  if (video && archivo.size > 50 * 1024 * 1024) throw new Aviso("El video supera los 50 MB.");
  const datos = video ? archivo : await prepararFoto(archivo);
  const path = `${crypto.randomUUID()}.${video ? "mp4" : "jpg"}`;
  await pedir(supabase.storage.from("contenido").upload(path, datos, { contentType: datos.type }));
  return path;
}
export const urlContenido = (path: string) => supabase.storage.from("contenido").getPublicUrl(path).data.publicUrl;

/** Enlace temporal a un archivo privado: caduca en una hora. */
export function useFirmada(cubo: Privado, path: string | null | undefined) {
  return useQuery({
    queryKey: ["firmada", cubo, path],
    enabled: Boolean(path),
    staleTime: 50 * 60_000, refetchOnMount: true, refetchOnWindowFocus: true, // no pide otro enlace mientras el actual sirva
    queryFn: async () => (await pedir<{ signedUrl: string }>(supabase.storage.from(cubo).createSignedUrl(path!, 3600))).signedUrl,
  }).data;
}

export async function descargarPdf(path: string, nombre: string) {
  // La pestaña se abre antes de esperar: si no, el iPhone la bloquea.
  const pestana = window.open("", "_blank");
  try {
    const { signedUrl } = await pedir<{ signedUrl: string }>(supabase.storage.from("documentos").createSignedUrl(path, 300));
    if (pestana) pestana.location.href = signedUrl;
    else {
      const a = Object.assign(document.createElement("a"), { href: signedUrl, download: `${nombre}.pdf` });
      a.click();
    }
  } catch (e) {
    pestana?.close();
    throw e;
  }
}
