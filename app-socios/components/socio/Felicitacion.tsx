"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import type { Maximo } from "@/lib/entrenar";
import { numero } from "@/lib/formato";
import { DeltaSolido } from "../marca";

type Logro = Maximo & { ejercicio: string };
let mostrar: ((l: Logro) => void) | null = null;
export const felicitar = (l: Logro) => mostrar?.(l);

const marca = (kg: number, reps: number) => (kg > 0 ? `${numero(kg, 2)} kg × ${reps}` : `${reps} repeticiones`);

/** Aparece apenas se guarda la serie. Se cierra con un toque o sola. */
export default function Felicitacion() {
  const [logro, setLogro] = useState<Logro | null>(null);
  useEffect(() => { mostrar = setLogro; return () => { mostrar = null; }; }, []);
  useEffect(() => {
    if (!logro) return;
    navigator.vibrate?.([60, 40, 120]);
    const t = setTimeout(() => setLogro(null), 7000);
    return () => clearTimeout(t);
  }, [logro]);
  return (
    <AnimatePresence>
      {logro && (
        <motion.button type="button" role="alert" onClick={() => setLogro(null)} key={`${logro.ejercicio}${logro.kg}${logro.reps}`}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[90] grid place-items-center bg-carbon/85 px-6 backdrop-blur-sm">
          <motion.span initial={{ scale: 0.7, y: 40 }} animate={{ scale: 1, y: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="relative block w-full max-w-sm overflow-hidden bg-lime px-6 pb-8 pt-7 text-left text-carbon">
            <DeltaSolido className="pointer-events-none absolute -right-10 -top-6 w-48 text-carbon/10" />
            <span className="relative block">
              <span className="display block text-[2.6rem] leading-[0.95]">¡Felicidades!</span>
              <span className="mt-1 block text-lg font-extrabold">Superaste tu máximo</span>
              <span className="mt-6 block font-condensed text-lg font-bold uppercase tracking-wider">{logro.ejercicio}</span>
              <span className="display block text-5xl">{marca(logro.kg, logro.reps)}</span>
              <span className="mt-2 block font-semibold">Antes: {marca(logro.anterior_kg, logro.anterior_reps)}</span>
              <span className="mt-6 block text-sm font-semibold opacity-70">Toca para seguir entrenando</span>
            </span>
          </motion.span>
        </motion.button>
      )}
    </AnimatePresence>
  );
}
