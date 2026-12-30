"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import HeroVideo from "./HeroVideo";
import { MaskLines } from "./Reveal";
import { DeltaOutline, DeltaSolid, LogoOutline, Arrow } from "./Delta";

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const textY = useTransform(scrollYProgress, [0, 1], ["0%", "-25%"]);
  const logoY = useTransform(scrollYProgress, [0, 1], ["0%", "40%"]);

  return (
    <section ref={ref} id="inicio" className="grain relative isolate flex min-h-[100svh] items-end overflow-hidden bg-carbon pb-16 pt-28 md:pb-20">
      {/* Videos */}
      <motion.div
        style={{ y: imgY }}
        initial={{ clipPath: "inset(100% 0 0 0)" }}
        animate={{ clipPath: "inset(0% 0 0 0)" }}
        transition={{ duration: 1, ease: [0.76, 0, 0.24, 1], delay: 0.05 }}
        className="absolute inset-y-0 right-0 w-full md:w-[58%] lg:w-[52%]"
      >
        <div className="absolute inset-0 overflow-hidden">
          <HeroVideo />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-carbon via-carbon/15 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-carbon via-transparent to-transparent" />
        {/* Luz plateada lateral */}
        <div className="absolute inset-0 bg-[radial-gradient(55%_60%_at_75%_35%,rgba(255,255,255,0.18),transparent_70%)] mix-blend-screen" />
      </motion.div>

      {/* Profundidad: halo y líneas diagonales */}
      <div aria-hidden className="pointer-events-none absolute inset-0 tex-diagonal opacity-60" />
      <div aria-hidden className="pointer-events-none absolute -left-[10%] top-[10%] h-[70vh] w-[60vw] bg-[radial-gradient(closest-side,rgba(255,255,255,0.09),transparent)]" />

      {/* Deltas decorativos */}
      <motion.div style={{ y: logoY }} className="pointer-events-none absolute right-[7%] top-[14%] hidden w-[26vw] max-w-[400px] text-white md:block">
        <motion.div initial={{ opacity: 0, scale: 0.85 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.6, duration: 0.9 }}>
          <LogoOutline stroke={2.5} className="drop-shadow-[0_0_28px_rgba(255,255,255,0.55)]" />
        </motion.div>
      </motion.div>
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.8, duration: 0.7 }}
        className="pointer-events-none absolute bottom-[26%] right-[30%] hidden w-16 text-white/30 md:block"
      >
        <DeltaOutline />
      </motion.div>

      {/* Texto vertical */}
      <div className="absolute left-5 top-1/2 hidden -translate-y-1/2 md:left-10 xl:block">
        <p className="vertical-text eyebrow text-white/40">Fuerza · Disciplina · Evolución</p>
      </div>
      <div className="absolute right-5 top-1/2 hidden -translate-y-1/2 md:right-10 xl:block">
        <p className="vertical-text eyebrow flex items-center gap-2 text-lime">Est. <DeltaSolid className="h-3 w-3.5 rotate-180" /> Delta Fit</p>
      </div>

      <motion.div style={{ y: textY }} className="relative z-10 mx-auto w-full max-w-[1440px] px-5 md:px-10 xl:px-20">
        <motion.p
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="eyebrow mb-6 flex items-center gap-3 text-lime"
        >
          <span className="h-px w-10 bg-lime" /> Gimnasio · Entrenamiento · Comunidad
        </motion.p>

        <h1 className="display text-[clamp(3.6rem,12.5vw,12.5rem)]">
          <MaskLines
            animateOnMount
            delay={0.2}
            lines={[
              <span className="text-metal">Tu cambio</span>,
              <>
                <span className="text-outline-white">Comienza</span> aquí<span className="text-metal">.</span>
              </>,
            ]}
          />
        </h1>

        <div className="mt-8 grid gap-8 md:mt-10 md:grid-cols-[minmax(0,460px)_auto] md:items-end md:justify-between">
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.6 }}
            className="max-w-md text-base leading-relaxed text-white/80 md:text-lg"
          >
            Entrena con propósito, supera tus límites y construye tu mejor versión. En Delta Fit, cada entrenamiento es una oportunidad para evolucionar.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6, duration: 0.6 }}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <a href="#planes" className="btn-primary group inline-flex items-center justify-center gap-3 px-7 py-4 font-condensed text-lg font-bold uppercase tracking-[0.12em]">
              Comienza hoy
              <Arrow className="h-4 w-4 transition-transform group-hover:rotate-45" />
            </a>
            <a href="#planes" className="btn-ghost inline-flex items-center justify-center px-7 py-4 font-condensed text-lg font-bold uppercase tracking-[0.12em]">
              Conoce nuestros planes
            </a>
          </motion.div>
        </div>
      </motion.div>

      {/* Indicador de scroll */}
      <a href="#nosotros" aria-label="Ir a la sección Nosotros" className="absolute bottom-6 left-1/2 z-10 hidden -translate-x-1/2 flex-col items-center gap-2 md:flex">
        <span className="eyebrow text-[10px] text-white/50">Scroll</span>
        <span className="relative h-12 w-px overflow-hidden bg-white/15">
          <motion.span
            className="absolute left-0 top-0 h-1/2 w-px bg-lime"
            animate={{ y: ["-100%", "200%"] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          />
        </span>
      </a>
    </section>
  );
}
