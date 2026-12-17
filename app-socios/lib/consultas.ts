"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { avisar } from "@/components/Avisos";
import { mensajeError, pedir, supabase } from "./supabase";
import type {
  Ajustes, Consentimiento, Cumplimiento, Entrenador, FotoProgreso, Indicadores, Marca, Medicion, Membresia, Notificacion, Objetivo, Pago, Perfil, Plan,
  PlanNutricion, Publicacion, Registro, Resumen, Rutina, Visita,
} from "./tipos";

const ordenada = (r: Rutina) => ({ ...r, ejercicios: r.ejercicios.filter((e) => e.activo).sort((a, b) => a.dia - b.dia || a.orden - b.orden) });
const COMIDA = ["desayuno", "colacion_manana", "almuerzo", "colacion_tarde", "cena"];

export const usePerfil = (id?: string) => useQuery({
  queryKey: ["perfiles", id], enabled: !!id, queryFn: () => pedir<Perfil | null>(supabase.from("perfiles").select("*").eq("id", id!).maybeSingle()) });
export const useConsentimientos = (id?: string) => useQuery({
  queryKey: ["consentimientos", id], enabled: !!id,
  queryFn: () => pedir<Consentimiento[]>(supabase.from("consentimientos").select("*").eq("socio_id", id!).order("id", { ascending: false })) });
/** Vale la última decisión; si nunca decidió, undefined. */
export const vigente = (c: Consentimiento[] | undefined, tipo: Consentimiento["tipo"]) => c?.find((x) => x.tipo === tipo);

export const useAjustes = () => useQuery({
  queryKey: ["ajustes"], queryFn: () => pedir<Ajustes>(supabase.from("ajustes").select("*").eq("id", 1).single()) });
export const useEntrenadores = () => useQuery({
  queryKey: ["entrenadores"], queryFn: () => pedir<Entrenador[]>(supabase.from("entrenadores").select("*").order("orden")) });
export const usePublicaciones = () => useQuery({
  queryKey: ["publicaciones"], queryFn: () => pedir<Publicacion[]>(supabase.from("publicaciones").select("*").order("destacada", { ascending: false }).order("creado_en", { ascending: false }).limit(100)) });
export const usePlanes = () => useQuery({
  queryKey: ["planes"], queryFn: () => pedir<Plan[]>(supabase.from("planes").select("*").order("orden")) });

export const useResumen = (id?: string) => useQuery({
  queryKey: ["membresias", "resumen", id], enabled: !!id,
  queryFn: () => pedir<Resumen | null>(supabase.from("resumen_socios").select("*").eq("id", id!).maybeSingle()) });
export const useSocios = () => useQuery({
  queryKey: ["membresias", "socios"], queryFn: () => pedir<Resumen[]>(supabase.from("resumen_socios").select("*").order("nombre").limit(1000)) });
export const useMembresias = (id?: string) => useQuery({
  queryKey: ["membresias", "historial", id], enabled: !!id,
  queryFn: () => pedir<Membresia[]>(supabase.from("membresias_detalle").select("*").eq("socio_id", id!).order("inicia_el", { ascending: false })) });
export const usePagos = (id?: string) => useQuery({
  queryKey: ["pagos", id], enabled: !!id,
  queryFn: () => pedir<Pago[]>(supabase.from("pagos").select("*").eq("socio_id", id!).order("fecha", { ascending: false })) });

export const useNutricion = (id?: string) => useQuery({
  queryKey: ["planes_nutricion", id], enabled: !!id,
  queryFn: async () => (await pedir<PlanNutricion[]>(supabase.from("planes_nutricion").select("*,comidas(*)").eq("socio_id", id!).order("creado_en", { ascending: false })))
    .map((p) => ({ ...p, comidas: p.comidas.sort((a, b) => COMIDA.indexOf(a.tipo) - COMIDA.indexOf(b.tipo)) })) });
export const useRutinas = (id?: string) => useQuery({
  queryKey: ["rutinas", id], enabled: !!id,
  queryFn: async () => (await pedir<Rutina[]>(supabase.from("rutinas").select("*,ejercicios(*)").eq("socio_id", id!).order("creado_en", { ascending: false }))).map(ordenada) });
export const useRegistros = (id?: string) => useQuery({
  queryKey: ["registros", id], enabled: !!id,
  queryFn: () => pedir<Registro[]>(supabase.from("registros_entrenamiento").select("*").eq("socio_id", id!).order("fecha", { ascending: false }).limit(1000)) });
export const useMarcas = (id?: string) => useQuery({
  queryKey: ["registros", "marcas", id], enabled: !!id,
  queryFn: () => pedir<Marca[]>(supabase.from("marcas").select("*").eq("socio_id", id!).order("fecha", { ascending: false }).limit(300)) });
export const useVisitas = (id?: string) => useQuery({
  queryKey: ["visitas", id], enabled: !!id,
  queryFn: () => pedir<Visita[]>(supabase.from("visitas").select("*").eq("socio_id", id!).order("entrada", { ascending: false }).limit(200)) });
export const useCumplimiento = (rutina?: string) => useQuery({
  queryKey: ["registros", "cumplimiento", rutina], enabled: !!rutina,
  queryFn: () => pedir<Cumplimiento>(supabase.rpc("cumplimiento", { p_rutina: rutina })) });

export const useMediciones = (id?: string) => useQuery({
  queryKey: ["progreso", "mediciones", id], enabled: !!id,
  queryFn: () => pedir<Medicion[]>(supabase.from("mediciones").select("*").eq("socio_id", id!).order("fecha").order("creado_en")) });
export const useObjetivos = (id?: string) => useQuery({
  queryKey: ["progreso", "objetivos", id], enabled: !!id,
  queryFn: () => pedir<Objetivo[]>(supabase.from("objetivos").select("*").eq("socio_id", id!).order("creado_en")) });
export const useFotos = (id?: string) => useQuery({
  queryKey: ["progreso", "fotos", id], enabled: !!id,
  queryFn: () => pedir<FotoProgreso[]>(supabase.from("fotos_progreso").select("*").eq("socio_id", id!).order("fecha", { ascending: false })) });

export const useNotificaciones = (id?: string) => useQuery({
  queryKey: ["notificaciones", id], enabled: !!id, refetchInterval: 120_000,
  queryFn: () => pedir<Notificacion[]>(supabase.from("notificaciones").select("id,tipo,titulo,cuerpo,url,leida_en,push_estado,creado_en").eq("socio_id", id!).order("creado_en", { ascending: false }).limit(100)) });
export const useIndicadores = () => useQuery({ queryKey: ["indicadores"], queryFn: () => pedir<Indicadores>(supabase.rpc("indicadores")) });

/** Ejecuta un cambio, refresca lo que está en pantalla y avisa el resultado. */
export function useGuardar<V = void, R = unknown>(fn: (v: V) => Promise<R>, opciones: { exito?: string; listo?: (r: R, v: V) => void } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: async (r, v) => {
      await qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "firmada" });
      if (opciones.exito) avisar(opciones.exito);
      opciones.listo?.(r, v);
    },
    onError: (e) => avisar(mensajeError(e), "error"),
  });
}

/** Cambios en vivo. Al volver a la app, React Query refresca igual aunque se haya cortado el canal. */
export function useEnVivo(activo: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!activo) return;
    const canal = supabase.channel("cambios");
    for (const table of ["notificaciones", "membresias", "planes_nutricion", "rutinas", "publicaciones", "ajustes", "perfiles", "pagos", "visitas"])
      canal.on("postgres_changes", { event: "*", schema: "public", table }, () => {
        qc.invalidateQueries({ queryKey: [table] });
        if (table === "pagos") qc.invalidateQueries({ queryKey: ["membresias"] });
      });
    canal.subscribe();
    return () => { supabase.removeChannel(canal); };
  }, [activo, qc]);
}
