"use client";
import { motion } from "framer-motion";

type Props = {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  as?: "div" | "li" | "article";
};

export default function Reveal({ children, className, delay = 0, y = 28, as = "div" }: Props) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.55, delay: Math.min(delay, 0.2), ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </Comp>
  );
}

/** Texto que sube desde una máscara, línea por línea. */
export function MaskLines({ lines, className, lineClassName, delay = 0, animateOnMount = false }: {
  lines: React.ReactNode[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  animateOnMount?: boolean;
}) {
  // El observador va en el contenedor visible (no en la línea enmascarada) para que el scroll la detecte.
  return (
    <motion.span
      className={`block ${className ?? ""}`}
      initial="hidden"
      {...(animateOnMount ? { animate: "show" } : { whileInView: "show", viewport: { once: true, amount: 0.1 } })}
    >
      {lines.map((line, i) => (
        <span key={i} className="-mt-[0.14em] block overflow-hidden pt-[0.14em] pb-[0.04em]">
          <motion.span
            className={`block ${lineClassName ?? ""}`}
            variants={{
              hidden: { y: "110%" },
              show: { y: 0, transition: { duration: 0.65, delay: delay + i * 0.08, ease: [0.22, 1, 0.36, 1] } },
            }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </motion.span>
  );
}
