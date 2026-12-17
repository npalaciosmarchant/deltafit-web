"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Acceso from "@/components/Acceso";
import { useSesion } from "@/components/Sesion";
import { Boton, Entrada } from "@/components/ui";
import { iniciarSesion } from "@/lib/supabase";

export default function Entrar() {
  const { usuario } = useSesion();
  const router = useRouter();
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);
  useEffect(() => { if (usuario) router.replace("/inicio/"); }, [usuario, router]);

  async function entrar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setCargando(true); setError("");
    const problema = await iniciarSesion(f);
    if (problema) { setError(problema); setCargando(false); }
  }
  return (
    <Acceso titulo={<>Entra a<br />tu gimnasio<span className="text-lime">.</span></>}>
      <form onSubmit={entrar} className="space-y-4">
        <Entrada etiqueta="Correo" name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" required />
        <Entrada etiqueta="Contraseña" name="clave" type="password" autoComplete="current-password" required />
        {error && <p role="alert" className="text-sm font-semibold text-peligro">{error}</p>}
        <Boton type="submit" cargando={cargando} className="w-full">Entrar</Boton>
      </form>
      <p className="mt-6 text-sm text-white/60"><Link href="/recuperar/" className="text-lime underline underline-offset-4">Olvidé mi contraseña</Link></p>
      <p className="mt-3 text-sm text-white/60">¿Aún no tienes cuenta? El gimnasio te envía tu acceso al inscribirte.</p>
    </Acceso>
  );
}
