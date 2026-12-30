"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Photo from "./Photo";
import { DeltaSolid } from "./Delta";
import { AccessLink } from "./AccessPanel";
import Reveal, { MaskLines } from "./Reveal";
import { app, clp, plans, programs } from "@/content/site";

function AppleIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M16.37 12.73c-.02-2.33 1.9-3.45 1.99-3.5-1.08-1.59-2.77-1.8-3.37-1.83-1.43-.15-2.8.84-3.53.84-.73 0-1.85-.82-3.04-.8-1.56.02-3 .91-3.81 2.31-1.62 2.82-.41 6.99 1.17 9.28.77 1.12 1.69 2.38 2.89 2.33 1.16-.05 1.6-.75 3-.75s1.8.75 3.03.73c1.25-.02 2.04-1.14 2.8-2.26.88-1.3 1.25-2.55 1.27-2.62-.03-.01-2.43-.93-2.4-3.73M14.07 5.88c.64-.78 1.07-1.85.95-2.93-.92.04-2.04.61-2.7 1.39-.59.69-1.11 1.79-.97 2.85 1.03.08 2.07-.52 2.72-1.31" />
    </svg>
  );
}

function PlayIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden>
      <path d="M3.6 2.3 13.4 12l-9.8 9.7c-.35-.2-.6-.6-.6-1.1V3.4c0-.5.25-.9.6-1.1Z" fill="#00d7fe" />
      <path d="m16.7 8.7-3.3 3.3-9.8-9.7c.3-.2.8-.2 1.2 0l11.9 6.4Z" fill="#00f076" />
      <path d="M16.7 15.3 4.8 21.7c-.4.2-.9.2-1.2 0l9.8-9.7 3.3 3.3Z" fill="#ff3a44" />
      <path d="m20.3 13.3-3.6 2-3.3-3.3 3.3-3.3 3.6 2c1 .5 1 2.1 0 2.6Z" fill="#ffd400" />
    </svg>
  );
}

function StoreButton({ href, top, label, icon, onPending }: { href: string; top: string; label: string; icon: React.ReactNode; onPending: (store: string) => void }) {
  const className = "group inline-flex items-center gap-3 border border-white/25 bg-carbon px-5 py-3 text-white transition hover:border-lime hover:bg-lime hover:text-carbon";
  const content = (
    <>
      {icon}
      <span className="text-left leading-tight">
        <span className="block text-[11px] opacity-70">{top}</span>
        <span className="block font-condensed text-xl font-bold tracking-wide">{label}</span>
      </span>
    </>
  );
  return href
    ? <a href={href} target="_blank" rel="noopener noreferrer" className={className}>{content}</a>
    : <button type="button" onClick={() => onPending(label)} className={className}>{content}</button>;
}

/** Maqueta de la app (se reemplaza por app.screenshot si existe). */
function PhoneScreen() {
  const cards = [
    { tag: "Acceso libre", title: plans.libre.name, price: plans.libre.price.general, chips: ["Musculación", "Cardio"], img: programs[3].image },
    { tag: "3, 4 o 5 veces por semana", title: "Con Entrenador", price: plans.entrenador.options[0].price.general, chips: ["Entrenador", "Seguimiento"], img: programs[2].image, from: true },
  ];
  return (
    <div className="flex h-full flex-col bg-white">
      <div className="flex items-center justify-between bg-lime px-4 pb-2.5 pt-9">
        <span className="display text-[15px] text-carbon">Delta Fit</span>
        <span className="space-y-[3px]">
          <span className="block h-[2px] w-4 bg-carbon" />
          <span className="block h-[2px] w-4 bg-carbon" />
          <span className="block h-[2px] w-4 bg-carbon" />
        </span>
      </div>
      <div className="flex-1 space-y-2.5 overflow-hidden p-2.5">
        {cards.map((c) => (
          <div key={c.title} className="relative h-[46%] overflow-hidden rounded-[18px] bg-graphite">
            <Photo src={c.img} alt="" sizes="260px" />
            <div className="absolute inset-0 bg-carbon/45" />
            <div className="relative flex h-full flex-col justify-between p-2.5 text-white">
              <span className="self-start rounded-full border border-white/50 px-2 py-0.5 text-[8px]">{c.tag}</span>
              <div className="text-center">
                <p className="display text-[19px] leading-none">{c.title}</p>
                <p className="mx-auto mt-1.5 w-fit rounded-full border border-white/60 px-3 py-0.5 text-[13px] font-semibold">
                  {c.from ? "desde " : ""}{clp(c.price)}
                </p>
              </div>
              <div className="flex flex-wrap gap-1">
                {c.chips.map((ch) => (
                  <span key={ch} className="rounded-full bg-white/20 px-2 py-0.5 text-[8px] backdrop-blur">{ch}</span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Imagen de la mano (public/app-mano.png, 817 x 760) y posición de su pantalla en píxeles. */
const MOCKUP = { src: "/app-mano.png", w: 817, h: 760, screen: { x: 312, y: 140, w: 224, h: 486, r: 30 } };
const SCREEN_BASE = 280; // ancho de diseño de la maqueta de pantalla

// Degradado muestreado de los bordes de la imagen, para que se funda con la sección.
const bandGradient =
  "linear-gradient(180deg, rgb(238,238,238) 0%, rgb(231,231,231) 6%, rgb(224,224,224) 12%, rgb(219,219,219) 18%, rgb(210,210,210) 24%, rgb(178,178,178) 30%, rgb(147,147,147) 36%, rgb(114,114,114) 42%, rgb(83,83,83) 48%, rgb(56,56,56) 54%, rgb(35,35,35) 60%, rgb(18,18,18) 66%, rgb(7,7,7) 72%, rgb(1,1,1) 80%, rgb(0,0,0) 100%)";

function ScaledScreen() {
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setScale(e.contentRect.width / SCREEN_BASE));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const { screen } = MOCKUP;
  return (
    <div
      ref={ref}
      className="absolute overflow-hidden bg-white"
      style={{
        left: `${(screen.x / MOCKUP.w) * 100}%`,
        top: `${(screen.y / MOCKUP.h) * 100}%`,
        width: `${(screen.w / MOCKUP.w) * 100}%`,
        height: `${(screen.h / MOCKUP.h) * 100}%`,
        borderRadius: `${(screen.r / screen.w) * 100}% / ${(screen.r / screen.h) * 100}%`,
      }}
    >
      <div
        className="origin-top-left"
        style={{ width: SCREEN_BASE, height: (SCREEN_BASE * screen.h) / screen.w, transform: `scale(${scale})`, opacity: scale ? 1 : 0 }}
      >
        {app.screenshot ? (
          <div className="relative h-full w-full">
            <Image src={app.screenshot} alt="Captura de la app Delta Fit" fill sizes="300px" className="object-cover object-top" />
          </div>
        ) : (
          <PhoneScreen />
        )}
      </div>
      {/* Dynamic Island */}
      <span className="absolute left-1/2 top-[1.8%] h-[3.8%] w-[31%] -translate-x-1/2 rounded-full bg-carbon" aria-hidden />
    </div>
  );
}

export default function AppSection() {
  const [pending, setPending] = useState("");
  return (
    <section id="app" aria-label="App Delta Fit" className="relative overflow-hidden">
      <div className="bg-[linear-gradient(180deg,#f7f7f7_0%,rgb(238,238,238)_100%)] pt-24 md:pt-32">
      <div className="relative mx-auto max-w-[1440px] px-5 text-center text-carbon md:px-10">
        <Reveal>
          <p className="eyebrow mb-6 inline-flex items-center gap-3">
            <span className="grid h-6 w-6 place-items-center bg-carbon text-lime"><DeltaSolid className="h-3 w-3.5" /></span> App Delta Fit
          </p>
        </Reveal>
        <h2 className="display text-[clamp(3rem,8vw,8rem)]">
          <MaskLines lines={["Tu gimnasio,", "siempre a mano."]} />
        </h2>
        <Reveal delay={0.15}>
          <p className="mx-auto mt-6 max-w-md text-lg font-semibold">Tu rutina, tu nutrición y tu plan en un solo lugar. Entra desde aquí con tu cuenta de socio.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <AccessLink className="inline-flex min-h-14 items-center bg-carbon px-8 font-condensed text-lg font-bold uppercase tracking-[0.12em] text-white transition hover:bg-white hover:text-carbon">Entrar a mi cuenta</AccessLink>
            <StoreButton href={app.appStoreUrl} top="Descárgala en" label="App Store" icon={<AppleIcon className="h-7 w-7" />} onPending={setPending} />
            <StoreButton href={app.playStoreUrl} top="Disponible en" label="Google Play" icon={<PlayIcon className="h-6 w-6" />} onPending={setPending} />
          </div>
          <div role="status">
            {pending && (
              <p className="mx-auto mt-5 max-w-md border-2 border-carbon bg-white px-5 py-4 text-base">
                <strong className="block font-condensed text-xl font-bold uppercase tracking-wide">En desarrollo</strong>
                La versión para {pending} aún no está disponible. Mientras tanto, usa la app desde la web con “Entrar a mi cuenta”.
              </p>
            )}
          </div>
        </Reveal>
      </div>

      </div>

      {/* Banda con la imagen de la mano */}
      <div className="relative" style={{ backgroundImage: bandGradient }}>
        <Reveal y={60} className="relative mx-auto w-full max-w-[817px]">
          <div className="relative [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]" style={{ aspectRatio: `${MOCKUP.w} / ${MOCKUP.h}` }}>
            <Image src={MOCKUP.src} alt="Mano sosteniendo un celular con la app de Delta Fit" fill sizes="(min-width: 817px) 817px, 100vw" className="object-contain" />
            <ScaledScreen />
          </div>
        </Reveal>
      </div>
      <div className="h-16 bg-[linear-gradient(180deg,#000,#111)]" aria-hidden />
    </section>
  );
}
