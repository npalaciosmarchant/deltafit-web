"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Acceso from "@/components/Acceso";
import { avisar } from "@/components/Avisos";
import { useSesion } from "@/components/Sesion";
import { Boton, Cargando, Entrada, Enlace } from "@/components/ui";
import { BASE } from "@/lib/conexion";
import { mensajeError, supabase } from "@/lib/supabase";

/** Destino de los enlaces de invitación y de recuperación. */
export default function Activar() {
  const { usuario } = useSesion();
  const router = useRouter();
  const [enlace, setEnlace] = useState<{ token: string; tipo: "invite" | "recovery" } | null>();
  const [paso, setPaso] = useState<"enlace" | "clave" | "vencido">("enlace");
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    const q = new URLSearchParams(location.search), token = q.get("token");
    setEnlace(token ? { token, tipo: q.get("tipo") === "invite" ? "invite" : "recovery" } : null);
    if (new URLSearchParams(location.hash.slice(1)).get("error")) setPaso("vencido");
    history.replaceState(null, "", `${BASE}/activar/`); // la clave no queda en el historial
  }, []);

  // El enlace es de un solo uso: se valida con un toque para que la vista previa de WhatsApp no lo gaste.
  async function continuar() {
    setCargando(true);
    const { error } = await supabase.auth.verifyOtp({ token_hash: enlace!.token, type: enlace!.tipo });
    setCargando(false);
    setPaso(error ? "vencido" : "clave");
  }
  async function guardar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget), clave = String(f.get("clave"));
    if (clave !== f.get("repetir")) return setError("Las contraseñas no coinciden.");
    setCargando(true); setError("");
    const { error } = await supabase.auth.updateUser({ password: clave });
    setCargando(false);
    if (error) return setError(error.code === "same_password" ? "Usa una contraseña distinta a la anterior." : error.code === "weak_password" ? "Elige una contraseña más segura." : mensajeError(error));
    avisar("Contraseña guardada");
    router.replace("/inicio/");
  }

  if (enlace === undefined || usuario === undefined) return <Cargando className="min-h-dvh" />;
  if (paso === "vencido" || (!enlace && !usuario)) return (
    <Acceso titulo="Este enlace ya no sirve"><p className="mb-6 text-white/80">Se usó antes o pasó su plazo de 24 horas. Pide uno nuevo al gimnasio o recupera tu acceso por correo.</p><Enlace href="/recuperar/" className="w-full">Pedir otro enlace</Enlace></Acceso>
  );
  if (enlace && paso === "enlace") return (
    <Acceso titulo={enlace.tipo === "invite" ? <>Tu cambio<br />comienza aquí<span className="text-lime">.</span></> : <>Crea tu<br />contraseña<span className="text-lime">.</span></>}>
      <p className="mb-6 text-white/80">{enlace.tipo === "invite" ? "Activa tu cuenta para ver tu rutina, tu nutrición y tu plan." : "Continúa para elegir una contraseña nueva."}</p>
      <Boton className="w-full" cargando={cargando} onClick={continuar}>Continuar</Boton>
    </Acceso>
  );
  return (
    <Acceso titulo={<>Elige tu<br />contraseña<span className="text-lime">.</span></>}>
      <form onSubmit={guardar} className="space-y-4">
        <input type="hidden" autoComplete="username" value={usuario?.email ?? ""} readOnly />
        <Entrada etiqueta="Contraseña nueva" ayuda="Mínimo 8 caracteres." name="clave" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
        <Entrada etiqueta="Repite la contraseña" name="repetir" type="password" autoComplete="new-password" minLength={8} maxLength={72} required />
        {error && <p role="alert" className="text-sm font-semibold text-peligro">{error}</p>}
        <Boton type="submit" cargando={cargando} className="w-full">Guardar y entrar</Boton>
      </form>
    </Acceso>
  );
}
