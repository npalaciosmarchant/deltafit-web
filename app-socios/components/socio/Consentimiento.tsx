"use client";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useAjustes, useConsentimientos, useGuardar, vigente } from "@/lib/consultas";
import { pedir, supabase } from "@/lib/supabase";
import { Logo } from "../marca";
import { useSesion, useYo } from "../Sesion";
import { Boton, Cargando, Casilla, Vacio } from "../ui";

/** Primer ingreso (o nueva versión de la política): pide las autorizaciones antes de mostrar la app. */
export default function Consentimiento({ children }: { children: ReactNode }) {
  const yo = useYo();
  const { salir } = useSesion();
  const ajustes = useAjustes(), historial = useConsentimientos(yo.id);
  const [personales, setPersonales] = useState(false);
  const [salud, setSalud] = useState(false);
  const version = ajustes.data?.version_privacidad ?? "";
  const aceptar = useGuardar(() => pedir(supabase.from("consentimientos").insert([
    { socio_id: yo.id, tipo: "datos_personales", otorgado: true, version }, { socio_id: yo.id, tipo: "datos_salud", otorgado: salud, version },
  ])));

  if (!ajustes.data || !historial.data) return (
    <div className="p-5">{ajustes.error || historial.error ? <Vacio titulo="No se pudo cargar">Revisa tu conexión.<br /><Boton className="mt-4" onClick={() => { ajustes.refetch(); historial.refetch(); }}>Reintentar</Boton></Vacio> : <Cargando className="min-h-dvh" />}</div>
  );
  const c = vigente(historial.data, "datos_personales");
  if (c?.otorgado && c.version === version) return <>{children}</>;
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6 py-10">
      <Logo />
      <h1 className="display mt-8 text-5xl">Antes de empezar</h1>
      <p className="mt-4 text-white/75">Delta Fit necesita tu autorización para usar tus datos. Lee la <Link href="/privacidad/" className="text-lime underline underline-offset-4">política de privacidad</Link> y los <a href="/terminos" className="text-lime underline underline-offset-4">términos de uso</a>.</p>
      <div className="mt-6 space-y-2 border-y border-white/15 py-4">
        <Casilla checked={personales} onChange={(e) => setPersonales(e.target.checked)}>Autorizo el uso de mis datos para administrar mi membresía, mis rutinas y mi plan nutricional. <b>Necesario para usar la app.</b></Casilla>
        <Casilla checked={salud} onChange={(e) => setSalud(e.target.checked)}>Autorizo guardar mis medidas, objetivos y fotos de progreso, y que la administración del gimnasio las vea. <b>Opcional: puedes cambiarlo en Perfil.</b> Si tienes menos de 16 años, debe autorizarlo tu madre, padre o tutor.</Casilla>
      </div>
      <Boton className="mt-6" disabled={!personales} cargando={aceptar.isPending} onClick={() => aceptar.mutate()}>Continuar</Boton>
      <Boton estilo="texto" className="mt-2" onClick={salir}>Salir</Boton>
    </main>
  );
}
