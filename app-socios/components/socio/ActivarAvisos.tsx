"use client";
import { useEffect, useState } from "react";
import { avisar } from "@/components/Avisos";
import { Boton, Tarjeta } from "@/components/ui";
import { activarPush, desactivarPush, estadoPush, instalada, type EstadoPush } from "@/lib/push";
import { mensajeError } from "@/lib/supabase";

type EventoInstalar = Event & { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: string }> };
let pendiente: EventoInstalar | null = null;
if (typeof window !== "undefined") window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); pendiente = e as EventoInstalar; window.dispatchEvent(new Event("se-puede-instalar")); });

/** breve: en Inicio aparece solo si falta activar algo y se puede ocultar. */
export default function ActivarAvisos({ breve }: { breve?: boolean }) {
  const [estado, setEstado] = useState<EstadoPush>();
  const [cargando, setCargando] = useState(false);
  const [puedeInstalar, setPuedeInstalar] = useState(false);
  const [oculto, setOculto] = useState(false);
  useEffect(() => {
    estadoPush().then(setEstado).catch(() => setEstado("no_disponible"));
    const ver = () => setPuedeInstalar(Boolean(pendiente) && !instalada());
    ver();
    window.addEventListener("se-puede-instalar", ver);
    try { setOculto(localStorage.getItem("ocultar-avisos") === "1"); } catch { /* sin almacenamiento */ }
    return () => window.removeEventListener("se-puede-instalar", ver);
  }, []);

  async function cambiar(activar: boolean) {
    setCargando(true);
    try {
      await (activar ? activarPush() : desactivarPush());
      avisar(activar ? "Notificaciones activadas" : "Notificaciones desactivadas");
    } catch (e) { avisar(mensajeError(e), "error"); }
    setEstado(await estadoPush());
    setCargando(false);
  }
  async function instalar() {
    await pendiente?.prompt();
    if ((await pendiente?.userChoice)?.outcome === "accepted") { pendiente = null; setPuedeInstalar(false); }
  }
  if (!estado || (breve && (oculto || (estado !== "inactivo" && estado !== "instalar")))) return null;

  const texto: Record<EstadoPush, string> = {
    activo: "Este dispositivo recibe avisos de tus planes, tu membresía y el gimnasio.",
    inactivo: "Entérate cuando haya un plan nuevo, un cambio de horario o tu membresía esté por vencer.",
    bloqueado: "Las notificaciones están bloqueadas. Actívalas para Delta Fit en los ajustes del teléfono o del navegador.",
    instalar: "En iPhone, abre esta página en Safari, toca Compartir y elige “Agregar a inicio”. Luego abre Delta Fit desde ese ícono y activa las notificaciones.",
    app_ios: "Pronto podrás recibir notificaciones en esta app. Mientras tanto, tus avisos llegan a la campana.",
    no_disponible: "Este navegador no admite notificaciones. Tus avisos siguen llegando a la campana de la app.",
  };
  return (
    <Tarjeta className={breve ? "border-lime/40" : ""}>
      <h2 className="font-condensed text-lg font-bold uppercase tracking-wide">{estado === "instalar" ? "Instala la app" : "Notificaciones"}</h2>
      <p className="mt-1 text-sm text-white/70">{texto[estado]}</p>
      <div className="mt-4 flex flex-wrap gap-3 empty:hidden">
        {estado === "inactivo" && <Boton chico icono="campana" cargando={cargando} onClick={() => cambiar(true)}>Activar</Boton>}
        {estado === "activo" && !breve && <Boton chico estilo="borde" cargando={cargando} onClick={() => cambiar(false)}>Desactivar</Boton>}
        {puedeInstalar && <Boton chico estilo="borde" icono="descargar" onClick={instalar}>Instalar app</Boton>}
        {breve && <Boton chico estilo="texto" onClick={() => { setOculto(true); try { localStorage.setItem("ocultar-avisos", "1"); } catch { /* sin almacenamiento */ } }}>Ahora no</Boton>}
      </div>
    </Tarjeta>
  );
}
