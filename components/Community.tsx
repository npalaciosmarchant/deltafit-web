"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useCallback, useEffect, useState } from "react";
import Photo from "./Photo";
import Reveal, { MaskLines } from "./Reveal";
import { InstagramIcon } from "./Delta";
import { communityPhotos, igLink, site, testimonials } from "@/content/site";

export default function Community() {
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState(1);
  const [paused, setPaused] = useState(false);
  // Solo se muestran testimonios reales (placeholder: false). Si no hay, se oculta el carrusel.
  const real = testimonials.filter((x) => !x.placeholder);
  const showTestimonials = real.length > 0;
  const total = Math.max(real.length, 1);

  const go = useCallback(
    (d: number) => {
      setDir(d);
      setIndex((i) => (i + d + total) % total);
    },
    [total]
  );

  useEffect(() => {
    if (paused || !showTestimonials) return;
    const t = setInterval(() => go(1), 6000);
    return () => clearInterval(t);
  }, [go, paused, showTestimonials]);

  const t = real[index] ?? real[0];

  return (
    <section id="comunidad" className="relative overflow-hidden bg-mist py-24 text-carbon md:py-36">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 xl:px-20">
        <Reveal>
          <p className="eyebrow mb-6 flex items-center gap-3">
            <span className="grid h-6 w-6 place-items-center bg-carbon text-[10px] tracking-normal text-lime">05</span> Comunidad Delta Fit
          </p>
        </Reveal>
        <h2 className="display text-[clamp(2.6rem,6.5vw,6.5rem)]">
          <MaskLines lines={["El cambio se entrena.", <span key="b">Los logros se <span className="mark-dark text-lime">comparten.</span></span>]} />
        </h2>

        <div className="mt-16 grid gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Carrusel de testimonios */}
          {showTestimonials && t && (
          <div
            className="lg:col-span-7"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocusCapture={() => setPaused(true)}
            onBlurCapture={() => setPaused(false)}
          >
            <div
              className="relative min-h-[340px] overflow-hidden bg-carbon p-8 text-white md:min-h-[380px] md:p-12"
              role="region"
              aria-roledescription="carrusel"
              aria-label="Testimonios de socios"
            >
              <span aria-hidden className="display absolute -top-6 right-6 text-[10rem] leading-none text-lime/90">”</span>
              <AnimatePresence mode="wait" custom={dir}>
                <motion.figure
                  key={index}
                  custom={dir}
                  initial={{ opacity: 0, x: dir * 60 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: dir * -60 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.3}
                  onDragEnd={(_, info) => {
                    if (info.offset.x < -60) go(1);
                    else if (info.offset.x > 60) go(-1);
                  }}
                  className="relative cursor-grab active:cursor-grabbing"
                  aria-live="polite"
                >
                  {t.placeholder && (
                    <span className="mb-6 inline-block border border-dashed border-lime/60 px-3 py-1 font-condensed text-xs font-bold uppercase tracking-[0.16em] text-lime">
                      Espacio editable · testimonio real pendiente
                    </span>
                  )}
                  <blockquote className="max-w-2xl text-2xl font-medium leading-snug md:text-3xl">{t.text}</blockquote>
                  <figcaption className="mt-10 flex items-center gap-4">
                    <span className="grid h-12 w-12 place-items-center bg-lime font-display text-xl text-carbon">{t.name.charAt(0)}</span>
                    <span>
                      <span className="display block text-xl">{t.name}</span>
                      <span className="text-sm text-white/50">{t.detail}</span>
                    </span>
                  </figcaption>
                </motion.figure>
              </AnimatePresence>
            </div>

            <div className="mt-5 flex items-center justify-between">
              <div className="flex gap-2" role="tablist" aria-label="Seleccionar testimonio">
                {real.map((_, i) => (
                  <button
                    key={i}
                    role="tab"
                    aria-selected={i === index}
                    aria-label={`Testimonio ${i + 1}`}
                    onClick={() => {
                      setDir(i > index ? 1 : -1);
                      setIndex(i);
                    }}
                    className={`h-[3px] transition-all duration-500 ${i === index ? "w-12 bg-carbon" : "w-6 bg-carbon/20 hover:bg-carbon/40"}`}
                  />
                ))}
              </div>
              <div className="flex gap-2">
                {[-1, 1].map((d) => (
                  <button
                    key={d}
                    onClick={() => go(d)}
                    aria-label={d < 0 ? "Testimonio anterior" : "Testimonio siguiente"}
                    className="grid h-12 w-12 place-items-center border border-carbon/20 transition hover:border-carbon hover:bg-carbon hover:text-lime"
                  >
                    <svg viewBox="0 0 24 24" className={`h-5 w-5 ${d < 0 ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                ))}
              </div>
            </div>
          </div>

          )}

          {/* Instagram */}
          <div className={showTestimonials ? "lg:col-span-5" : "lg:col-span-12"}>
            <div className="mb-5 flex items-center justify-between">
              <a href={igLink()} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-3">
                <InstagramIcon className="h-6 w-6" />
                <span className="display text-2xl group-hover:underline">@{site.contact.instagram}</span>
              </a>
              <a href={igLink()} target="_blank" rel="noopener noreferrer" className="font-condensed text-sm font-bold uppercase tracking-[0.16em] hover:text-carbon/60">
                Síguenos →
              </a>
            </div>
            {/*
              INSTAGRAM: reemplaza esta grilla por un widget (Behold, Elfsight, SnapWidget)
              o por publicaciones embebidas oficiales. Mientras tanto, cada foto enlaza al perfil.
            */}
            <ul className={`grid grid-cols-3 gap-2 ${showTestimonials ? "" : "md:grid-cols-6"}`}>
              {communityPhotos.map((src, i) => (
                <li key={src}>
                  <a href={igLink()} target="_blank" rel="noopener noreferrer" aria-label={`Ver publicación ${i + 1} en Instagram`} className="group relative block aspect-square overflow-hidden bg-graphite">
                    <Photo src={src} alt="" sizes={showTestimonials ? "(min-width: 1024px) 14vw, 33vw" : "(min-width: 768px) 16vw, 33vw"} className="transition-transform duration-700 group-hover:scale-110" />
                    <span className="absolute inset-0 grid place-items-center bg-carbon/60 text-lime opacity-0 transition-opacity group-hover:opacity-100">
                      <InstagramIcon className="h-7 w-7" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-sm text-carbon/50">Comparte tu progreso con #DeltaFit y aparece en nuestra comunidad.</p>
          </div>
        </div>
      </div>
    </section>
  );
}
