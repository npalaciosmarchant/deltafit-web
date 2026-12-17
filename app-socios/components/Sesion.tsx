"use client";
import type { User } from "@supabase/supabase-js";
import "@/lib/android"; // al abrir: recuerda si viene de la app de Android
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { onlineManager, QueryClient } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { MotionConfig } from "framer-motion";
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useEnVivo, usePerfil } from "@/lib/consultas";
import { desactivarPush, registrarSW, sincronizarPush } from "@/lib/push";
import { esDeCola, prepararCola, retomarCola } from "@/lib/registrar";
import { supabase, usuarioGuardado } from "@/lib/supabase";
import type { Perfil, Rol } from "@/lib/tipos";
import Avisos from "./Avisos";
import { Boton, Cargando, Vacio } from "./ui";

type Sesion = { usuario: User | null | undefined; salir: () => Promise<void> };
const Contexto = createContext<Sesion>({ usuario: undefined, salir: async () => {} });
export const useSesion = () => useContext(Contexto);

const UN_DIA = 864e5;
const COMUNES = ["ajustes", "publicaciones", "entrenadores"];
/** Copia en el teléfono para ver la rutina sin señal. Solo lo propio, nunca medidas, fotos ni datos de otros socios. Se borra al salir. */
const copia = typeof window === "undefined" ? undefined : createSyncStoragePersister({ storage: window.localStorage, key: "deltafit-datos", throttleTime: 150 });
const seGuarda = (clave: readonly unknown[], yo?: string) =>
  COMUNES.includes(String(clave[0])) || (Boolean(yo) && clave.includes(yo) && !["progreso", "firmada"].includes(String(clave[0])));

const SIN_COPIA = { persistClient: () => {}, restoreClient: () => undefined, removeClient: () => {} };

export default function Proveedores({ children }: { children: ReactNode }) {
  const [qc] = useState(() => { const c = new QueryClient({ defaultOptions: { queries: { gcTime: 7 * UN_DIA, staleTime: 15_000, retry: 1, refetchOnMount: "always", refetchOnWindowFocus: "always" }, mutations: { gcTime: 7 * UN_DIA } } }); prepararCola(c); return c; });
  const [usuario, setUsuario] = useState<User | null>(); // undefined: aún no se sabe

  useEffect(() => {
    onlineManager.setOnline(navigator.onLine); // por si la app se abre ya sin señal
    if (!navigator.onLine) setUsuario(usuarioGuardado() ?? undefined); // no espera los reintentos de renovación
    registrarSW().catch(console.error);
    const { data } = supabase.auth.onAuthStateChange((evento, s) => {
      // Sin datos de la persona anterior al cambiar de cuenta.
      if (evento === "SIGNED_OUT") { qc.clear(); copia?.removeClient(); }
      const actual = s?.user ?? (evento !== "SIGNED_OUT" && !navigator.onLine ? usuarioGuardado() : null);
      setUsuario((u) => (u && u.id === actual?.id ? u : actual));
    });
    return () => data.subscription.unsubscribe();
  }, [qc]);

  const salir = async () => {
    await desactivarPush().catch(() => {});
    await supabase.auth.signOut({ scope: "local" });
  };

  return (
    <PersistQueryClientProvider client={qc} persistOptions={{ persister: copia ?? SIN_COPIA, maxAge: 7 * UN_DIA, buster: "2",
      dehydrateOptions: { shouldDehydrateMutation: (m) => m.state.isPaused && esDeCola(m.options.mutationKey), shouldDehydrateQuery: (q) => q.state.status === "success" && seGuarda(q.queryKey, usuario?.id) } }} onSuccess={() => { retomarCola(qc); }}>
      <MotionConfig reducedMotion="user">
        <Contexto value={{ usuario, salir }}>{children}</Contexto>
        <Avisos />
      </MotionConfig>
    </PersistQueryClientProvider>
  );
}

export function SinSenal() {
  const enLinea = useSyncExternalStore((f) => onlineManager.subscribe(f), () => onlineManager.isOnline(), () => true);
  return enLinea ? null : <p role="status" className="bg-alerta px-5 py-2 text-center text-sm font-bold text-carbon">Sin conexión. Ves lo último guardado; lo que anotes se enviará al volver la señal.</p>;
}

const ContextoPerfil = createContext<Perfil | null>(null);
export const useYo = () => useContext(ContextoPerfil)!;

/** Puerta de cada zona. Solo ordena la navegación: quien protege los datos es la base de datos. */
export function Zona({ rol, children }: { rol: Rol; children: ReactNode }) {
  const { usuario, salir } = useSesion();
  const router = useRouter();
  const perfil = usePerfil(usuario?.id);
  const p = perfil.data;
  useEnVivo(Boolean(p?.activo));

  useEffect(() => {
    if (usuario === null) router.replace("/entrar/");
    else if (p && p.activo && p.rol !== rol) router.replace(p.rol === "admin" ? "/admin/" : "/inicio/");
  }, [usuario, p, rol, router]);
  useEffect(() => { if (p?.activo) sincronizarPush().catch(() => {}); }, [p?.id, p?.activo]);

  if (perfil.error && !p) return <div className="mx-auto max-w-md p-6 pt-24"><Vacio titulo="No se pudo cargar tu cuenta"><Boton className="mt-4" onClick={() => perfil.refetch()}>Reintentar</Boton></Vacio></div>;
  if (p === null || p?.activo === false) return (
    <div className="mx-auto max-w-md p-6 pt-24"><Vacio titulo="Cuenta desactivada">Habla con el gimnasio para volver a activarla.<br /><Boton estilo="borde" className="mt-4" onClick={salir}>Salir</Boton></Vacio></div>
  );
  if (perfil.fetchStatus === "paused" && !p) return <div className="mx-auto max-w-md p-6 pt-24"><Vacio titulo="Sin conexión">Conéctate a internet para ver tu información.</Vacio></div>;
  if (!p || p.rol !== rol) return <Cargando className="min-h-dvh" />;
  return <ContextoPerfil value={p}>{children}</ContextoPerfil>;
}
