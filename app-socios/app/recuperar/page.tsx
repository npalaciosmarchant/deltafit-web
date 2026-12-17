"use client";
import Link from "next/link";
import { useState } from "react";
import Acceso from "@/components/Acceso";
import { Boton, Entrada } from "@/components/ui";
import { BASE } from "@/lib/conexion";
import { mensajeError, supabase } from "@/lib/supabase";

export default function Recuperar() {
  const [listo, setListo] = useState(false);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  async function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCargando(true); setError("");
    const { error } = await supabase.auth.resetPasswordForEmail(String(new FormData(e.currentTarget).get("email")).trim().toLowerCase(), { redirectTo: `${location.origin}${BASE}/activar/` });
    setCargando(false);
    if (error) setError(error.status === 429 ? "Ya se envió un correo hace poco. Espera un minuto." : mensajeError(error));
    else setListo(true);
  }
  return (
    <Acceso titulo={<>Recupera<br />tu acceso<span className="text-lime">.</span></>}>
      {listo ? <p className="text-white/80">Si ese correo tiene una cuenta, te llegará un enlace para crear una contraseña nueva. Revisa también el correo no deseado.</p> : (
        <form onSubmit={enviar} className="space-y-4">
          <Entrada etiqueta="Correo" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" required />
          {error && <p role="alert" className="text-sm font-semibold text-peligro">{error}</p>}
          <Boton type="submit" cargando={cargando} className="w-full">Enviar enlace</Boton>
          <p className="text-sm text-white/60">¿No te llega? Pídele al gimnasio un enlace por WhatsApp.</p>
        </form>
      )}
      <p className="mt-6 text-sm"><Link href="/entrar/" className="text-lime underline underline-offset-4">Volver a entrar</Link></p>
    </Acceso>
  );
}
