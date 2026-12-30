"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import Reveal, { MaskLines } from "./Reveal";
import { faqs, waLink } from "@/content/site";

export default function FAQ() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <section id="faq" className="bg-carbon py-24 md:py-36">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-5 md:px-10 lg:grid-cols-12 xl:px-20">
        <div className="lg:col-span-5">
          <Reveal>
            <p className="eyebrow mb-6 flex items-center gap-3 text-white/60">
              <span className="grid h-6 w-6 place-items-center bg-lime text-[10px] tracking-normal text-carbon">06</span> Preguntas frecuentes
            </p>
          </Reveal>
          <h2 className="display text-[clamp(2.8rem,6vw,6rem)]">
            <MaskLines lines={["Resolvemos", <span key="b" className="text-metal">tus dudas.</span>]} />
          </h2>
          <Reveal delay={0.15}>
            <p className="mt-6 max-w-sm text-white/60">¿No encuentras lo que buscas? Escríbenos y te respondemos a la brevedad.</p>
            <a href={waLink("Hola Delta Fit, tengo una consulta.")} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block border-b-2 border-lime pb-1 font-condensed font-bold uppercase tracking-[0.14em] text-lime hover:text-white">
              Hablar por WhatsApp
            </a>
          </Reveal>
        </div>

        <ul className="border-t border-white/15 lg:col-span-7">
          {faqs.map((f, i) => {
            const isOpen = open === i;
            return (
              <li key={f.q} className="border-b border-white/15">
                <h3>
                  <button
                    id={`faq-btn-${i}`}
                    aria-expanded={isOpen}
                    aria-controls={`faq-panel-${i}`}
                    onClick={() => setOpen(isOpen ? null : i)}
                    className="group flex w-full items-center justify-between gap-6 py-6 text-left md:py-7"
                  >
                    <span className="flex items-baseline gap-5">
                      <span className="font-condensed text-sm font-bold text-lime">0{i + 1}</span>
                      <span className={`font-condensed text-xl font-semibold uppercase tracking-wide transition-colors md:text-2xl ${isOpen ? "text-lime" : "group-hover:text-lime"}`}>{f.q}</span>
                    </span>
                    <span className={`relative grid h-10 w-10 shrink-0 place-items-center border transition-colors duration-300 ${isOpen ? "border-lime bg-lime text-carbon" : "border-white/25"}`} aria-hidden>
                      <span className={`relative grid h-4 w-4 place-items-center transition-transform duration-300 ${isOpen ? "rotate-45" : ""}`}>
                        <span className="absolute h-[2px] w-4 bg-current" />
                        <span className="absolute h-4 w-[2px] bg-current" />
                      </span>
                    </span>
                  </button>
                </h3>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`faq-panel-${i}`}
                      role="region"
                      aria-labelledby={`faq-btn-${i}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-xl pb-7 pl-10 leading-relaxed text-white/65">{f.a}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
