"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import Photo from "./Photo";
import Reveal, { MaskLines } from "./Reveal";
import { DeltaSolid } from "./Delta";
import { photos } from "@/content/site";

const benefits = [
  { title: "Equipamiento deportivo", text: "Máquinas, peso libre y zonas pensadas para entrenar con seguridad y eficiencia." },
  { title: "Entrenamiento personalizado", text: "Planes adaptados a tu nivel, tus tiempos y tus objetivos." },
  { title: "Comunidad fitness", text: "Personas que empujan en la misma dirección. Aquí nadie entrena solo." },
  { title: "Acompañamiento profesional", text: "Coaches que corrigen, orientan y te ayudan a progresar con cabeza." },
];

export default function About() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], ["8%", "-8%"]);
  const y2 = useTransform(scrollYProgress, [0, 1], ["30%", "-30%"]);

  return (
    <section ref={ref} id="nosotros" className="relative overflow-hidden bg-white py-24 text-carbon md:py-36">
      <div aria-hidden className="pointer-events-none absolute inset-0 tex-diagonal-dark" />
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_60%_at_85%_30%,#e9ebee,transparent_70%)]" />
      <div aria-hidden className="display pointer-events-none absolute -right-8 top-10 select-none text-[22vw] text-carbon/[0.04]">
        Delta
      </div>

      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10 xl:px-20">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          {/* Texto */}
          <div className="lg:col-span-6 lg:pt-10">
            <Reveal>
              <p className="eyebrow mb-6 flex items-center gap-3">
                <span className="grid h-6 w-6 place-items-center bg-carbon text-[10px] tracking-normal text-lime">01</span> Nosotros
              </p>
            </Reveal>
            <h2 className="display text-[clamp(2.8rem,6.4vw,6rem)]">
              <MaskLines lines={["Más que un gimnasio.", <span key="b">Una forma de <span className="mark-lime">evolucionar.</span></span>]} />
            </h2>
            <Reveal delay={0.2}>
              <p className="mt-8 max-w-xl text-lg leading-relaxed text-carbon/70">
                En Delta Fit creemos que el verdadero cambio comienza con una decisión. Somos un espacio diseñado para desafiar tus límites, fortalecer tu cuerpo y desarrollar hábitos que transformen tu vida.
              </p>
            </Reveal>
          </div>

          {/* Fotos */}
          <div className="relative lg:col-span-6">
            <motion.div style={{ y: y1 }} className="relative ml-auto aspect-[4/3] w-[92%] overflow-hidden">
              <Photo src={photos.about1} alt="Sala de entrenamiento de Delta Fit" sizes="(min-width: 1024px) 40vw, 85vw" className="cine transition-transform duration-[1.2s] ease-out hover:scale-105" />
            </motion.div>
            <motion.div style={{ y: y2 }} className="absolute -left-2 bottom-[-6%] aspect-square w-[45%] overflow-hidden border-[10px] border-white shadow-2xl shadow-carbon/30 md:-left-6">
              <Photo src={photos.about2} alt="Socio entrenando en Delta Fit" sizes="(min-width: 1024px) 20vw, 45vw" className="cine transition-transform duration-[1.2s] ease-out hover:scale-105" />
            </motion.div>
            <DeltaSolid className="absolute -top-6 left-[8%] w-20 text-carbon md:w-28 drop-shadow-[0_12px_20px_rgba(0,0,0,0.25)]" />
          </div>
        </div>

        {/* Beneficios */}
        <ul className="mt-28 grid border-t border-carbon/15 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((b, i) => (
            <Reveal as="li" key={b.title} delay={i * 0.08} className="group relative border-b border-carbon/15 py-8 sm:px-6 lg:border-b-0 lg:border-r last:border-r-0">
              <span className="absolute inset-x-0 top-0 h-0 bg-[linear-gradient(160deg,#1d1e20,#0b0b0c)] transition-all duration-500 group-hover:h-full" aria-hidden />
              <div className="relative transition-colors duration-500 group-hover:text-white">
                <span className="font-condensed text-sm font-bold text-carbon/40 transition-colors group-hover:text-lime">0{i + 1}</span>
                <h3 className="display mt-4 text-3xl">{b.title}</h3>
                <p className="mt-3 text-sm leading-relaxed opacity-70">{b.text}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
