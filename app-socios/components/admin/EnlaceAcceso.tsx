"use client";
import { useState } from "react";
import { useGuardar } from "@/lib/consultas";
import { llamarFuncion } from "@/lib/supabase";
import { avisar } from "../Avisos";
import { Boton, Enlace, Ventana } from "../ui";

type Props = { id: string; nombre: string; email: string; telefono?: string | null; enlace?: string; enviado?: boolean; cerrar: () => void; seguir?: React.ReactNode };
/** Confirma el correo enviado y deja a mano el enlace para WhatsApp. Con `enlace`, el correo no salió. */
export default function EnlaceAcceso({ id, nombre, email, telefono, enlace: inicial, enviado = true, cerrar, seguir }: Props) {
  const [enlace, setEnlace] = useState(inicial ?? "");
  const pedirEnlace = useGuardar(() => llamarFuncion<{ enlace: string }>("admin-socios", { accion: "enlace", id }), { listo: (r) => setEnlace(r.enlace) });
  const limpio = (telefono ?? "").replace(/\D/g, ""), numero = limpio.length === 9 ? `56${limpio}` : limpio;
  const texto = `Hola ${nombre.split(" ")[0]}, este es tu acceso a la app de Delta Fit. Entra y crea tu contraseña: ${enlace}\nEs personal y dura 24 horas.`;
  return (
    <Ventana titulo="Acceso a la app" cerrar={cerrar}>
      {inicial ? <p role="alert" className="border border-alerta/60 p-3 text-sm">La cuenta se creó, pero el correo no salió. Envíale este enlace y revisa la configuración de Brevo.</p>
        : !enlace && (enviado ? <p className="text-white/80">Le enviamos a <b className="text-white">{email}</b> un correo para crear su contraseña. El enlace dura 24 horas.</p> : <p className="text-white/80">Genera un enlace personal para que cree o recupere su contraseña. Si tenía uno por correo, dejará de funcionar.</p>)}
      {enlace && <><p className="mt-4 select-all break-all border border-white/15 bg-carbon p-3 text-sm text-white/80">{enlace}</p><p className="mt-2 text-sm text-white/60">Sirve una vez y dura 24 horas.{!inicial && " El del correo ya no funciona."}</p></>}
      <div className="mt-5 flex flex-wrap gap-3">
        {enlace ? <>
          <Enlace href={`https://wa.me/${numero}?text=${encodeURIComponent(texto)}`}>Enviar por WhatsApp</Enlace>
          <Boton estilo="borde" icono="copiar" onClick={() => navigator.clipboard.writeText(texto).then(() => avisar("Mensaje copiado"), () => avisar("No se pudo copiar. Selecciona el enlace.", "error"))}>Copiar</Boton>
        </> : <Boton estilo="borde" cargando={pedirEnlace.isPending} onClick={() => pedirEnlace.mutate()}>{enviado ? "Enviar por WhatsApp en vez del correo" : "Generar enlace"}</Boton>}
        {seguir}
      </div>
    </Ventana>
  );
}
