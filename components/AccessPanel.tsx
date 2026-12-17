"use client";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { CLAVE_SESION } from "@/app-socios/lib/conexion";

const APP = "/app/";
const ABRIR = "abrir-acceso";

/** Abre el panel de acceso. Si ya hay una sesión iniciada, o no hay JavaScript, va directo a la app. */
export function AccessLink({ className, children, onOpen }: { className?: string; children: ReactNode; onOpen?: () => void }) {
  return (
    <a
      href={APP}
      className={className}
      onClick={(e) => {
        let conSesion = false;
        try { conSesion = Boolean(localStorage.getItem(CLAVE_SESION)); } catch { /* navegación privada */ }
        if (conSesion || e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        onOpen?.();
        window.dispatchEvent(new Event(ABRIR));
      }}
    >
      {children}
    </a>
  );
}

const campo = "mt-1.5 min-h-12 w-full border border-white/20 bg-carbon px-4 text-base text-white focus:border-lime focus:outline-none";

/** Panel de acceso de socios y administradores. También se abre con www.deltafit.cl/#acceso */
export default function AccessPanel() {
  const panel = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [cargando, setCargando] = useState(false);

  useEffect(() => {
    const abrir = () => { if (!panel.current?.open) panel.current?.showModal(); };
    const porEnlace = () => { if (location.hash === "#acceso") abrir(); };
    porEnlace();
    window.addEventListener(ABRIR, abrir);
    window.addEventListener("hashchange", porEnlace);
    return () => { window.removeEventListener(ABRIR, abrir); window.removeEventListener("hashchange", porEnlace); };
  }, []);

  async function entrar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const datos = new FormData(e.currentTarget);
    setCargando(true); setError("");
    try {
      // Se descarga solo al entrar, para no hacer más pesada la página.
      const { iniciarSesion } = await import("@/app-socios/lib/supabase");
      const problema = await iniciarSesion(datos);
      if (!problema) return location.assign(APP); // la app lleva a cada persona a su zona
      setError(problema);
    } catch { setError("No se pudo conectar. Revisa tu internet e intenta de nuevo."); }
    setCargando(false);
  }

  return (
    <dialog
      ref={panel}
      aria-labelledby="acceso-titulo"
      onClick={(e) => e.target === e.currentTarget && panel.current?.close()}
      onClose={() => { setError(""); if (location.hash === "#acceso") history.replaceState(null, "", location.pathname); }}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] border border-white/15 bg-graphite p-0 text-white backdrop:bg-black/75 backdrop:backdrop-blur-sm"
    >
      <div className="p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="acceso-titulo" className="display text-4xl !leading-[1.08] sm:text-5xl">Entra a<br />tu cuenta<span className="text-lime">.</span></h2>
          <button type="button" onClick={() => panel.current?.close()} aria-label="Cerrar" className="-mr-2 -mt-2 grid h-11 w-11 shrink-0 place-items-center text-white/70 hover:text-lime">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M5 5l14 14M19 5L5 19" /></svg>
          </button>
        </div>
        <form onSubmit={entrar} className="mt-7 space-y-4">
          <label className="block text-sm font-semibold text-white/80">Correo
            <input name="email" type="email" autoComplete="email" inputMode="email" autoCapitalize="none" required className={campo} />
          </label>
          <label className="block text-sm font-semibold text-white/80">Contraseña
            <input name="clave" type="password" autoComplete="current-password" required className={campo} />
          </label>
          {error && <p role="alert" className="text-sm font-semibold text-[#ff8a8a]">{error}</p>}
          <button type="submit" disabled={cargando} className="min-h-14 w-full bg-lime font-condensed text-lg font-bold uppercase tracking-[0.12em] text-carbon transition hover:bg-white disabled:opacity-60">
            {cargando ? "Entrando…" : "Entrar"}
          </button>
        </form>
        <a href={`${APP}recuperar/`} className="mt-5 inline-block text-sm text-lime underline underline-offset-4 hover:text-white">Olvidé mi contraseña</a>
        <p className="mt-3 text-sm text-white/65">¿Aún no tienes cuenta? El gimnasio te envía tu acceso al inscribirte.</p>
      </div>
    </dialog>
  );
}
