"use client";
import { motion } from "framer-motion";
import { WhatsAppIcon } from "./Delta";
import { waLink } from "@/content/site";

export default function WhatsAppButton() {
  return (
    <motion.a
      href={waLink()}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Escríbenos por WhatsApp"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 1.8, type: "spring", stiffness: 260, damping: 18 }}
      whileHover={{ scale: 1.08 }}
      whileTap={{ scale: 0.95 }}
      className="group fixed bottom-5 right-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-[image:var(--metal)] text-carbon shadow-lg shadow-black/40 ring-1 ring-white/70 md:bottom-8 md:right-8 md:h-16 md:w-16"
    >
      <span className="absolute inset-0 animate-ping rounded-full bg-lime opacity-30 motion-reduce:hidden" aria-hidden />
      <WhatsAppIcon className="relative h-7 w-7 md:h-8 md:w-8" />
      <span className="pointer-events-none absolute right-full mr-3 hidden whitespace-nowrap bg-carbon px-3 py-2 font-condensed text-sm font-bold uppercase tracking-[0.12em] text-white opacity-0 transition-opacity group-hover:opacity-100 md:block">
        ¿Hablamos?
      </span>
    </motion.a>
  );
}
