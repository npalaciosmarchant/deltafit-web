"use client";
import Link from "next/link";
import FormPerfil from "@/components/FormPerfil";
import Icono from "@/components/iconos";
import ActivarAvisos from "@/components/socio/ActivarAvisos";
import { useSesion, useYo } from "@/components/Sesion";
import { Boton, Casilla, Enlace, Tarjeta, Titulo } from "@/components/ui";
import { useAjustes, useConsentimientos, useGuardar, vigente } from "@/lib/consultas";
import { pedir, supabase } from "@/lib/supabase";

export default function PaginaPerfil() {
  const yo = useYo();
  const { salir } = useSesion();
  const version = useAjustes().data?.version_privacidad;
  const salud = vigente(useConsentimientos(yo.id).data, "datos_salud")?.otorgado ?? false;
  const cambiar = useGuardar((otorgado: boolean) => pedir(supabase.from("consentimientos").insert({ socio_id: yo.id, tipo: "datos_salud", otorgado, version })), { exito: "Autorización actualizada" });
  return (
    <div className="space-y-6">
      <Titulo nivel={1}>Perfil</Titulo>
      <Link href="/progreso/" className="flex items-center gap-4 border border-lime/40 bg-panel p-5 transition hover:border-lime"><Icono n="progreso" className="h-8 w-8 text-lime" /><span className="flex-1"><span className="display block text-xl">Mi progreso</span><span className="text-sm text-white/65">Medidas, objetivos, fotos y fuerza</span></span><Icono n="adelante" /></Link>
      <Tarjeta><Titulo>Mis datos</Titulo><FormPerfil key={yo.id} p={yo} /></Tarjeta>
      <ActivarAvisos />
      <Tarjeta><Titulo>Privacidad</Titulo>
        <Casilla checked={cambiar.isPending ? cambiar.variables : salud} disabled={!version} onChange={(e) => cambiar.mutate(e.target.checked)}>Guardar mis medidas, objetivos y fotos de progreso, y permitir que la administración del gimnasio las vea.</Casilla>
        <p className="text-sm text-white/60">Si la quitas, la administración deja de verlas de inmediato. Lo que ya registraste sigue siendo tuyo y puedes borrarlo.</p>
        <p className="mt-3 text-sm"><Link href="/privacidad/" className="text-lime underline underline-offset-4">Política de privacidad</Link> · <a href="/terminos" className="text-lime underline underline-offset-4">Términos de uso</a></p>
      </Tarjeta>
      <div className="flex flex-wrap gap-3"><Enlace href="/activar/" estilo="borde">Cambiar contraseña</Enlace><Boton estilo="borde" icono="salir" onClick={salir}>Cerrar sesión</Boton></div>
    </div>
  );
}
