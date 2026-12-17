"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";

type Mensaje = { id: number; texto: string; tipo: "ok" | "error" };
let agregar: ((m: Mensaje) => void) | null = null;

export function avisar(texto: string, tipo: Mensaje["tipo"] = "ok") {
  agregar?.({ id: Date.now() + Math.random(), texto, tipo });
}

export default function Avisos() {
  const [lista, setLista] = useState<Mensaje[]>([]);
  useEffect(() => {
    agregar = (m) => {
      setLista((l) => [...l.slice(-2), m]);
      setTimeout(() => setLista((l) => l.filter((x) => x.id !== m.id)), m.tipo === "error" ? 6000 : 3500);
    };
    return () => { agregar = null; };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[100] flex flex-col items-center gap-2 px-4 lg:bottom-8" aria-live="polite">
      <AnimatePresence>
        {lista.map((m) => (
          <motion.p key={m.id} role={m.tipo === "error" ? "alert" : undefined} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`max-w-md px-5 py-3 text-sm font-bold shadow-xl ${m.tipo === "error" ? "bg-peligro text-carbon" : "bg-lime text-carbon"}`}>
            {m.texto}
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}
