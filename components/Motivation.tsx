"use client";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import Photo from "./Photo";
import { MaskLines } from "./Reveal";
import Marquee from "./Marquee";
import { photos } from "@/content/site";

export default function Motivation() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], ["-15%", "15%"]);
  const x = useTransform(scrollYProgress, [0, 1], ["6%", "-6%"]);

  return (
    <section ref={ref} aria-label="Mensaje Delta Fit" className="relative overflow-hidden">
      <div className="relative flex min-h-[90svh] items-center">
        <motion.div style={{ y }} className="absolute inset-[-15%_0]">
          <Photo src={photos.motivation} alt="" sizes="100vw" className="cine" />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-r from-carbon/85 via-carbon/55 to-carbon/25" />
        <div className="absolute inset-0 bg-[radial-gradient(40%_50%_at_80%_40%,rgba(255,255,255,0.14),transparent)]" />
        <div className="grain absolute inset-0" />

        <div className="relative mx-auto w-full max-w-[1440px] px-5 py-32 md:px-10 xl:px-20">
          <motion.h2 style={{ x }} className="display text-[clamp(3rem,10vw,10.5rem)]">
            <MaskLines
              lines={[
                <>No compitas</>,
                <>con <span className="text-outline-white">nadie.</span></>,
                <span key="c" className="text-metal">Supera tu</span>,
                <span key="d" className="text-metal">propia versión.</span>,
              ]}
            />
          </motion.h2>
        </div>
      </div>

      <div className="relative -mt-10 pb-6">
        <Marquee variant="dark" reverse className="relative z-0 -rotate-2 scale-105 border-y border-white/10" />
        <Marquee variant="lime" className="relative z-10 -mt-12 rotate-1 scale-105" />
      </div>
    </section>
  );
}
