"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import Reveal, { MaskLines } from "./Reveal";
import { DeltaSolid, WhatsAppIcon } from "./Delta";
import { plans, pricesAreReferential, clp, waLink, type Audience } from "@/content/site";

function Price({ value, dark }: { value: number; dark?: boolean }) {
  return (
    <div className="mt-8 flex items-end gap-2">
      <span className="relative block h-[1em] overflow-hidden text-6xl md:text-7xl">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "-100%", opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="display block leading-none"
          >
            {clp(value)}
          </motion.span>
        </AnimatePresence>
      </span>
      <span className={`pb-1 font-condensed text-sm font-semibold uppercase tracking-widest ${dark ? "text-white/50" : "text-carbon/50"}`}>/ mes</span>
    </div>
  );
}

function Features({ items, dark }: { items: string[]; dark?: boolean }) {
  return (
    <ul className={`mt-8 flex-1 space-y-4 border-t pt-8 ${dark ? "border-white/15" : "border-carbon/10"}`}>
      {items.map((f) => (
        <li key={f} className="flex items-center gap-3">
          <svg viewBox="0 0 100 88" className={`h-3 w-3 shrink-0 ${dark ? "text-lime" : "text-carbon"}`} aria-hidden>
            <path d="M0 0H100L50 88Z" fill="currentColor" />
          </svg>
          {f}
        </li>
      ))}
    </ul>
  );
}

const audienceLabel: Record<Audience, string> = { general: "General", estudiante: "Estudiante" };

export default function Plans() {
  const [audience, setAudience] = useState<Audience>("general");
  const [optIndex, setOptIndex] = useState(0);
  const { libre, entrenador } = plans;
  const opt = entrenador.options[optIndex];

  return (
    <section id="planes" className="relative overflow-hidden bg-white py-24 text-carbon md:py-36">
      <DeltaSolid className="pointer-events-none absolute -left-20 top-24 w-64 text-mist md:w-96" />

      <div className="relative mx-auto max-w-[1200px] px-5 md:px-10">
        <div className="mb-12 text-center md:mb-16">
          <Reveal>
            <p className="eyebrow mb-6 inline-flex items-center gap-3">
              <span className="grid h-6 w-6 place-items-center bg-carbon text-[10px] tracking-normal text-lime">03</span> Planes y membresías
            </p>
          </Reveal>
          <h2 className="display text-[clamp(2.8rem,7vw,7rem)]">
            <MaskLines lines={["Elige tu plan.", <span key="b" className="text-outline-dark">Empieza hoy.</span>]} />
          </h2>

          {/* General / Estudiante */}
          <Reveal delay={0.1}>
            <div role="radiogroup" aria-label="Tipo de plan" className="mt-10 inline-flex border border-carbon/15 bg-mist p-1">
              {(Object.keys(audienceLabel) as Audience[]).map((a) => (
                <button
                  key={a}
                  role="radio"
                  aria-checked={audience === a}
                  onClick={() => setAudience(a)}
                  className="relative px-6 py-3 font-condensed text-base font-bold uppercase tracking-[0.14em] md:px-10"
                >
                  {audience === a && (
                    <motion.span layoutId="audience-pill" className="absolute inset-0 bg-carbon" transition={{ type: "spring", stiffness: 400, damping: 34 }} />
                  )}
                  <span className={`relative transition-colors ${audience === a ? "text-lime" : "text-carbon/60"}`}>{audienceLabel[a]}</span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <div className="grid items-stretch gap-5 lg:grid-cols-2">
          {/* Libre */}
          <Reveal className="flex">
            <article className="flex w-full flex-col border border-carbon/10 bg-mist p-8 transition-transform duration-500 hover:-translate-y-2 md:p-12">
              <p className="eyebrow text-carbon/50">{audienceLabel[audience]}</p>
              <h3 className="display mt-3 text-5xl">{libre.name}</h3>
              <p className="mt-4 max-w-sm text-carbon/65">{libre.description}</p>
              <Price value={libre.price[audience]} />
              <Features items={libre.features} />
              <a
                href={waLink(`Hola Delta Fit, quiero inscribirme en el ${libre.name} (${audienceLabel[audience]}).`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-10 inline-flex items-center justify-center gap-3 bg-carbon py-4 font-condensed text-lg font-bold uppercase tracking-[0.12em] text-white transition hover:bg-lime hover:text-carbon"
              >
                <WhatsAppIcon className="h-5 w-5" /> Inscribirme
              </a>
            </article>
          </Reveal>

          {/* Con entrenador */}
          <Reveal delay={0.1} className="flex">
            <article className="flex w-full flex-col bg-carbon p-8 text-white shadow-2xl shadow-carbon/30 transition-transform duration-500 hover:-translate-y-2 md:p-12">
              <div className="flex items-start justify-between gap-4">
                <p className="eyebrow text-white/50">{audienceLabel[audience]}</p>
                <span className="bg-lime px-3 py-1 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-carbon">Recomendado</span>
              </div>
              <h3 className="display mt-3 text-5xl">
                Plan con <span className="text-lime">Entrenador</span>
              </h3>
              <p className="mt-4 max-w-sm text-white/65">{entrenador.description}</p>

              <fieldset className="mt-8">
                <legend className="mb-3 font-condensed text-sm font-semibold uppercase tracking-[0.16em] text-white/50">Veces por semana</legend>
                <div className="grid grid-cols-3 gap-2">
                  {entrenador.options.map((o, i) => (
                    <button
                      key={o.days}
                      onClick={() => setOptIndex(i)}
                      aria-pressed={optIndex === i}
                      className={`border py-3 font-display text-2xl transition ${
                        optIndex === i ? "border-lime bg-lime text-carbon" : "border-white/20 text-white hover:border-lime hover:text-lime"
                      }`}
                    >
                      {o.days}x
                    </button>
                  ))}
                </div>
              </fieldset>

              <Price value={opt.price[audience]} dark />
              <Features items={entrenador.features} dark />
              <a
                href={waLink(`Hola Delta Fit, quiero inscribirme en el Plan con Entrenador ${opt.days} veces por semana (${audienceLabel[audience]}).`)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-10 inline-flex items-center justify-center gap-3 bg-lime py-4 font-condensed text-lg font-bold uppercase tracking-[0.12em] text-carbon transition hover:bg-white"
              >
                <WhatsAppIcon className="h-5 w-5" /> Inscribirme
              </a>
            </article>
          </Reveal>
        </div>

        <div className="mt-10 space-y-1 text-center text-sm text-carbon/50">
          {audience === "estudiante" && <p>{plans.studentNote}</p>}
          {pricesAreReferential && <p>Valores referenciales. Consulta precios vigentes y promociones por WhatsApp.</p>}
        </div>
      </div>
    </section>
  );
}
