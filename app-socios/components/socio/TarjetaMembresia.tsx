import { fecha, plural } from "@/lib/formato";
import type { Resumen } from "@/lib/tipos";
import { DeltaDias } from "../marca";
import { EstadoSocio } from "../ui";

const color = { por_vencer: "var(--color-alerta)", vencida: "var(--color-peligro)", suspendida: "#8a8a8a" } as Record<string, string>;

export default function TarjetaMembresia({ r }: { r: Resumen }) {
  if (!r.membresia_id) return (
    <section className="border border-white/10 bg-panel p-5"><h2 className="display text-2xl">Aún no tienes un plan</h2><p className="mt-2 text-sm text-white/70">Cuando el gimnasio registre tu plan, aquí verás su vigencia.</p></section>
  );
  const dias = r.dias_restantes ?? 0;
  const total = Math.max(1, Math.round((Date.parse(r.vence_el!) - Date.parse(r.inicia_el!)) / 864e5) + 1);
  return (
    <section aria-label="Tu membresía" className="grid grid-cols-[1fr_44%] items-center gap-4 border border-white/10 bg-panel p-5">
      <div>
        <EstadoSocio estado={r.estado} />
        <h2 className="display mt-3 text-[1.7rem]">{r.plan_nombre}</h2>
        <dl className="mt-3 text-sm">
          <dt className="text-white/55">{r.estado === "programada" ? "Comienza" : r.estado === "vencida" ? "Venció" : "Vence"}</dt>
          <dd className="text-base font-bold">{fecha(r.estado === "programada" ? r.inicia_el : r.vence_el)}</dd>
        </dl>
      </div>
      <div className="text-center">
        <DeltaDias dias={dias} total={total} color={color[r.estado]} />
        <p className="-mt-1 font-condensed text-sm font-semibold uppercase tracking-widest text-white/70">{r.estado === "vencida" ? "Renueva tu plan" : dias === 0 ? "Último día" : `${plural(dias, "día").split(" ")[1]} ${dias === 1 ? "restante" : "restantes"}`}</p>
      </div>
    </section>
  );
}
