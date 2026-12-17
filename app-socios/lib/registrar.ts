import { useMutation, type QueryClient } from "@tanstack/react-query";
import { avisar } from "@/components/Avisos";
import { mensajeError, pedir, supabase } from "./supabase";
import type { Registro, Visita } from "./tipos";

export type NuevoRegistro = Omit<Registro, "id">;
const REGISTRO = ["cola", "registro"], VISITA = ["cola", "visita"];
/** Lo que se guarda en el teléfono si no hay señal. */
export const esDeCola = (clave?: readonly unknown[]) => clave?.[0] === "cola";

function aplicarRegistro(qc: QueryClient, r: NuevoRegistro) {
  qc.setQueryData<Registro[]>(["registros", r.socio_id], (l = []) => {
    const previo = l.find((x) => x.ejercicio_id === r.ejercicio_id && x.fecha === r.fecha);
    return previo ? l.map((x) => (x === previo ? { ...x, ...r } : x)) : [{ id: `${r.ejercicio_id}${r.fecha}`, ...r }, ...l];
  });
}
function aplicarVisita(qc: QueryClient, v: Visita) {
  qc.setQueryData<Visita[]>(["visitas", v.socio_id], (l = []) => (l.some((x) => x.id === v.id) ? l.map((x) => (x.id === v.id ? v : x)) : [v, ...l]));
}
/** Al abrir la app: muestra lo que quedó en cola y lo envía si hay señal. */
export function retomarCola(qc: QueryClient) {
  for (const m of qc.getMutationCache().findAll({ mutationKey: REGISTRO })) aplicarRegistro(qc, m.state.variables as NuevoRegistro);
  for (const m of qc.getMutationCache().findAll({ mutationKey: VISITA })) aplicarVisita(qc, m.state.variables as Visita);
  return qc.resumePausedMutations();
}

/**
 * Lo que el socio anota se ve al instante y, sin señal, queda en cola en el teléfono.
 * Se define por clave (y no en el componente) para que la cola sobreviva al cierre de la app.
 */
export function prepararCola(qc: QueryClient) {
  const comun = (consulta: string) => ({
    scope: { id: "cola" }, // en orden: la última anotación es la que queda
    onError: (e: unknown) => avisar(mensajeError(e), "error"),
    onSettled: () => { if (qc.isMutating({ mutationKey: ["cola"] }) <= 1) return qc.invalidateQueries({ predicate: (q) => [consulta, "registros", "notificaciones"].includes(String(q.queryKey[0])) }); }, // refresca al terminar la última
  });
  qc.setMutationDefaults(REGISTRO, {
    ...comun("registros"),
    mutationFn: ({ socio_id, ejercicio_id, fecha, completado, series }: NuevoRegistro) => // lo demás lo calcula el servidor
      pedir(supabase.from("registros_entrenamiento").upsert({ socio_id, ejercicio_id, fecha, completado, series }, { onConflict: "socio_id,ejercicio_id,fecha" })),
    onMutate: async (r: NuevoRegistro) => { await qc.cancelQueries({ queryKey: ["registros", r.socio_id] }); aplicarRegistro(qc, r); },
  });
  qc.setMutationDefaults(VISITA, {
    ...comun("visitas"),
    mutationFn: (v: Visita) => pedir(supabase.from("visitas").upsert(v, { onConflict: "id" })),
    onMutate: async (v: Visita) => { await qc.cancelQueries({ queryKey: ["visitas", v.socio_id] }); aplicarVisita(qc, v); },
  });
}
export const useRegistrar = () => useMutation<unknown, Error, NuevoRegistro>({ mutationKey: REGISTRO });
export const useGuardarVisita = () => useMutation<unknown, Error, Visita>({ mutationKey: VISITA });
