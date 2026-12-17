"use client";
import { useState } from "react";
import { useGuardar } from "@/lib/consultas";
import { llamarFuncion } from "@/lib/supabase";
import { avisar } from "../Avisos";
import { Boton, Casilla, Enlace, Entrada, Ventana } from "../ui";

type Persona = { id: string; nombre: string; email: string; telefono?: string | null };
const usePedirEnlace = (id: string, listo: (enlace: string) => void) => useGuardar(() => llamarFuncion<{ enlace: string }>("admin-socios", { accion: "enlace", id }), { listo: (r) => listo(r.enlace) });

/** El enlace personal, listo para WhatsApp o para copiar. */
function Compartir({ enlace, nombre, telefono, nota, seguir }: { enlace: string; nombre: string; telefono?: string | null; nota?: string; seguir?: React.ReactNode }) {
  const limpio = (telefono ?? "").replace(/\D/g, ""), numero = limpio.length === 9 ? `56${limpio}` : limpio;
  const texto = `Hola ${nombre.split(" ")[0]}, este es tu acceso a la app de Delta Fit. Entra y crea tu contraseña: ${enlace}\nEs personal y dura 24 horas.`;
  return (
    <>
      <p className="mt-4 select-all break-all border border-white/15 bg-carbon p-3 text-sm text-white/80">{enlace}</p>
      <p className="mt-2 text-sm text-white/60">Sirve una vez y dura 24 horas.{nota}</p>
      <div className="mt-5 flex flex-wrap gap-3">
        <Enlace href={`https://wa.me/${numero}?text=${encodeURIComponent(texto)}`}>Enviar por WhatsApp</Enlace>
        <Boton estilo="borde" icono="copiar" onClick={() => navigator.clipboard.writeText(texto).then(() => avisar("Mensaje copiado"), () => avisar("No se pudo copiar. Selecciona el enlace.", "error"))}>Copiar</Boton>
        {seguir}
      </div>
    </>
  );
}

/** Después de crear un socio: confirma el correo enviado y deja a mano el enlace para WhatsApp. Con `enlace`, el correo no salió. */
export default function EnlaceAcceso({ id, nombre, email, telefono, enlace: inicial, cerrar, seguir }: Persona & { enlace?: string; cerrar: () => void; seguir?: React.ReactNode }) {
  const [enlace, setEnlace] = useState(inicial ?? "");
  const pedirEnlace = usePedirEnlace(id, setEnlace);
  return (
    <Ventana titulo="Acceso a la app" cerrar={cerrar}>
      {inicial ? <p role="alert" className="border border-alerta/60 p-3 text-sm">La cuenta se creó, pero el correo no salió. Envíale este enlace y revisa la configuración de Brevo.</p>
        : !enlace && <p className="text-white/80">Le enviamos a <b className="text-white">{email}</b> un correo para crear su contraseña. El enlace dura 24 horas.</p>}
      {enlace ? <Compartir enlace={enlace} nombre={nombre} telefono={telefono} nota={inicial ? "" : " El del correo ya no funciona."} seguir={seguir} />
        : <div className="mt-5 flex flex-wrap gap-3"><Boton estilo="borde" cargando={pedirEnlace.isPending} onClick={() => pedirEnlace.mutate()}>Enviar por WhatsApp en vez del correo</Boton>{seguir}</div>}
    </Ventana>
  );
}

/** Contraseña de un socio: enviarle un enlace para que la cambie, o definirla aquí. */
export function ContrasenaSocio({ socio, cerrar }: { socio: Persona; cerrar: () => void }) {
  const [enlace, setEnlace] = useState("");
  const [ver, setVer] = useState(false);
  const correo = useGuardar(() => llamarFuncion("admin-socios", { accion: "correo", id: socio.id }));
  const pedirEnlace = usePedirEnlace(socio.id, setEnlace);
  const cambiar = useGuardar((clave: string) => llamarFuncion("admin-socios", { accion: "clave", id: socio.id, clave }), { exito: "Contraseña modificada", listo: cerrar });
  return (
    <Ventana titulo="Contraseña" cerrar={cerrar}>
      <p className="font-semibold">{socio.nombre}<span className="block break-all text-sm font-normal text-white/60">{socio.email}</span></p>
      <section className="mt-5 border-t border-white/10 pt-5">
        <h3 className="font-condensed text-lg font-bold uppercase tracking-wide">Enviar enlace de recuperación</h3>
        <p className="mt-1 text-sm text-white/70">El socio elige su propia contraseña. Cada enlace nuevo anula el anterior.</p>
        {correo.isSuccess && !enlace && <p role="status" className="mt-4 border border-lime/50 p-3 text-sm">Correo enviado a <b>{socio.email}</b>.</p>}
        {enlace ? <Compartir enlace={enlace} nombre={socio.nombre} telefono={socio.telefono} /> : (
          <div className="mt-4 flex flex-wrap gap-3">
            <Boton icono="enviar" cargando={correo.isPending} disabled={pedirEnlace.isPending} onClick={() => correo.mutate()}>Por correo</Boton>
            <Boton estilo="borde" cargando={pedirEnlace.isPending} disabled={correo.isPending} onClick={() => pedirEnlace.mutate()}>Por WhatsApp</Boton>
          </div>)}
      </section>
      <section className="mt-6 border-t border-white/10 pt-5">
        <h3 className="font-condensed text-lg font-bold uppercase tracking-wide">Modificar contraseña</h3>
        <form className="mt-3 space-y-3" onSubmit={(e) => { e.preventDefault(); cambiar.mutate(String(new FormData(e.currentTarget).get("clave"))); }}>
          <Entrada etiqueta="Contraseña nueva" ayuda="Mínimo 8 caracteres. Reemplaza la actual: tendrás que decírsela al socio." name="clave" type={ver ? "text" : "password"} autoComplete="new-password" autoCapitalize="none" spellCheck={false} minLength={8} maxLength={72} required />
          <Casilla checked={ver} onChange={(e) => setVer(e.target.checked)}>Mostrar contraseña</Casilla>
          <Boton type="submit" estilo="borde" cargando={cambiar.isPending}>Guardar contraseña</Boton>
        </form>
      </section>
    </Ventana>
  );
}
