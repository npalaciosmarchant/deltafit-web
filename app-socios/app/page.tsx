"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useSesion } from "@/components/Sesion";
import { Cargando } from "@/components/ui";

export default function Puerta() {
  const { usuario } = useSesion();
  const router = useRouter();
  // La zona de socios envía a los administradores a su panel.
  useEffect(() => { if (usuario !== undefined) router.replace(usuario ? "/inicio/" : "/entrar/"); }, [usuario, router]);
  return <Cargando className="min-h-dvh" />;
}
