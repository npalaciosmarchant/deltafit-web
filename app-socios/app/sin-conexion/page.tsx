"use client";
import { Boton } from "@/components/ui";
import { Logo } from "@/components/marca";

export default function SinConexion() {
  return (
    <main className="grid min-h-dvh place-content-center gap-5 px-6 text-center">
      <Logo className="justify-center" />
      <h1 className="display text-4xl">Sin conexión</h1>
      <p className="max-w-xs text-white/70">Conéctate a internet para ver tu información.</p>
      <Boton onClick={() => location.reload()}>Reintentar</Boton>
    </main>
  );
}
