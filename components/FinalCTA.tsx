"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { MaskLines } from "./Reveal";
import Reveal from "./Reveal";
import { DeltaOutline, DeltaSolid, Arrow } from "./Delta";
import { waLink } from "@/content/site";

export default function FinalCTA() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const r1 = useTransform(scrollYProgress, [0, 1], [-20, 25]);
  const r2 = useTransform(scrollYProgress, [0, 1], [15, -30]);

  return (
    <section ref={ref} aria-label="Únete a Delta Fit" className="relative overflow-hidden bg-[image:var(--steel-brushed)] py-28 text-carbon md:py-40">
      <div aria-hidden className="pointer-events-none absolute inset-0 tex-diagonal-dark" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_70%_at_30%_30%,rgba(255,255,255,0.9),transparent_70%)]" />
      <motion.div style={{ rotate: r1 }} className="pointer-events-none absolute -right-24 -top-24 w-[420px] text-carbon md:w-[620px]">
        <DeltaSolid />
      </motion.div>
      <motion.div style={{ rotate: r2 }} className="pointer-events-none absolute -bottom-24 left-[2%] w-40 text-carbon/25 md:w-64">
        <DeltaOutline stroke={2} />
      </motion.div>

      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10 xl:px-20">
        <h2 className="display text-[clamp(3.5rem,13vw,13rem)]">
          <MaskLines lines={["El cambio", "empieza", <span key="c" className="text-outline-dark">contigo.</span>]} />
        </h2>
        <div className="mt-10 flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <p className="max-w-md text-lg font-medium leading-relaxed md:text-xl">
              Da el primer paso hacia tu mejor versión. Forma parte de la comunidad Delta Fit.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <a
              href={waLink("Hola Delta Fit, quiero ser parte de la comunidad.")}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-dark group relative inline-flex items-center gap-4 overflow-hidden px-8 py-5 font-condensed text-lg font-bold uppercase tracking-[0.12em] text-white md:text-xl"
            >
              <span className="absolute inset-0 -translate-x-full bg-white transition-transform duration-500 group-hover:translate-x-0" aria-hidden />
              <span className="relative transition-colors group-hover:text-carbon">Quiero ser parte de Delta Fit</span>
              <Arrow className="relative h-5 w-5 text-silver transition-all group-hover:rotate-45 group-hover:text-carbon" />
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
