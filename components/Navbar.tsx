"use client";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { navLinks } from "@/content/site";
import { AccessLink } from "./AccessPanel";


export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("#inicio");

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Sección activa
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(`#${e.target.id}`)),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    navLinks.forEach(({ href }) => {
      const el = document.querySelector(href);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  // Bloquear scroll y cerrar con Escape en menú móvil
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled && !open ? "bg-carbon/85 py-3 backdrop-blur-xl border-b border-white/10 shadow-[0_10px_30px_-15px_rgba(0,0,0,0.8)]" : "py-5 bg-gradient-to-b from-carbon/70 to-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-[1440px] items-center justify-between px-5 md:px-10" aria-label="Principal">
        <a href="#inicio" className="relative z-10 flex items-center gap-3" onClick={() => setOpen(false)}>
          <Image src="/logo-white.png" alt="" width={40} height={35} priority className="h-8 w-auto" />
          <span className="display text-xl tracking-wide">
            Delta<span className="text-lime">Fit</span>
          </span>
        </a>

        <ul className="hidden items-center gap-8 lg:flex">
          {navLinks.map((l) => (
            <li key={l.href}>
              <a
                href={l.href}
                aria-current={active === l.href ? "true" : undefined}
                className={`group relative font-condensed text-[15px] font-semibold uppercase tracking-[0.14em] transition-colors ${
                  active === l.href ? "text-white" : "text-white/60 hover:text-white"
                }`}
              >
                {l.label}
                <span
                  className={`absolute -bottom-1.5 left-0 h-[2px] bg-lime transition-all duration-300 ${
                    active === l.href ? "w-full" : "w-0 group-hover:w-full"
                  }`}
                />
              </a>
            </li>
          ))}
        </ul>

        <div className="relative z-10 flex items-center gap-3">
          <a
            href="#planes"
            className="btn-primary hidden px-5 py-2.5 font-condensed text-[15px] font-bold uppercase tracking-[0.12em] sm:inline-block"
          >
            Únete ahora
          </a>
          <AccessLink className="btn-ghost inline-flex min-h-11 items-center px-4 font-condensed text-[15px] font-bold uppercase tracking-[0.12em] sm:px-5" onOpen={() => setOpen(false)}>
            Acceso
          </AccessLink>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="menu-movil"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            className="grid h-11 w-11 place-items-center border border-white/20 lg:hidden"
          >
            <span className="relative block h-3 w-5">
              <span className={`absolute left-0 h-[2px] w-5 bg-white transition-all duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`} />
              <span className={`absolute left-0 h-[2px] bg-lime transition-all duration-300 ${open ? "top-1.5 w-5 -rotate-45 bg-white" : "top-3 w-3"}`} />
            </span>
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            id="menu-movil"
            initial={{ clipPath: "polygon(0 0, 100% 0, 100% 0, 0 0)" }}
            animate={{ clipPath: "polygon(0 0, 100% 0, 100% 100%, 0 100%)" }}
            exit={{ clipPath: "polygon(0 0, 100% 0, 100% 0, 0 0)" }}
            transition={{ duration: 0.6, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 flex flex-col justify-between bg-carbon px-6 pb-10 pt-28 lg:hidden"
          >
            <ul className="space-y-1">
              {navLinks.map((l, i) => (
                <motion.li
                  key={l.href}
                  initial={{ opacity: 0, x: -30 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.25 + i * 0.06 }}
                >
                  <a href={l.href} onClick={() => setOpen(false)} className="display flex items-baseline gap-4 text-5xl text-white hover:text-lime">
                    <span className="font-condensed text-sm text-lime">0{i + 1}</span>
                    {l.label}
                  </a>
                </motion.li>
              ))}
            </ul>
            <a
              href="#planes"
              onClick={() => setOpen(false)}
              className="btn-primary block py-4 text-center font-condensed text-lg font-bold uppercase tracking-[0.14em] text-carbon"
            >
              Únete ahora
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
