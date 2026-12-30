import Photo from "./Photo";
import Reveal, { MaskLines } from "./Reveal";
import { facilities } from "@/content/site";

// Distribución bento (desktop): 4 columnas x 2 filas
const layout = ["md:col-span-2 md:row-span-2", "md:col-span-2", "", ""];

export default function Facilities() {
  return (
    <section id="instalaciones" className="relative overflow-hidden bg-[linear-gradient(180deg,#1d1e20,#0b0b0c)] py-24 md:py-36">
      <div aria-hidden className="pointer-events-none absolute inset-0 tex-diagonal" />
      <div aria-hidden className="pointer-events-none absolute inset-0 glow-left" />
      <div className="relative mx-auto max-w-[1440px] px-5 md:px-10 xl:px-20">
        <div className="mb-14 grid gap-8 md:mb-20 md:grid-cols-2 md:items-end">
          <div>
            <Reveal>
              <p className="eyebrow mb-6 flex items-center gap-3 text-white/60">
                <span className="grid h-6 w-6 place-items-center bg-white text-[10px] tracking-normal text-carbon">04</span> Instalaciones
              </p>
            </Reveal>
            <h2 className="display text-[clamp(2.8rem,7vw,7rem)]">
              <MaskLines lines={["Tu espacio", <span key="b">para <span className="text-metal">crecer.</span></span>]} />
            </h2>
          </div>
          <Reveal delay={0.15}>
            <p className="max-w-md text-white/60 md:ml-auto">
              Zonas diseñadas para cada tipo de entrenamiento: fuerza, cardio y peso libre, en un ambiente que te empuja a dar más.
            </p>
          </Reveal>
        </div>

        <div className="grid auto-rows-[240px] gap-4 md:auto-rows-[260px] md:grid-cols-4">
          {facilities.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.08} className={`${layout[i] ?? ""} h-full`}>
              <figure className="group relative h-full overflow-hidden bg-carbon">
                <Photo src={f.image} alt={f.title} sizes="(min-width: 768px) 50vw, 100vw" className="cine transition-transform duration-[1.2s] ease-out group-hover:scale-110" />
                <div className="absolute inset-0 bg-gradient-to-t from-carbon/85 via-transparent to-transparent" />
                <figcaption className="absolute inset-x-0 bottom-0 flex items-end justify-between p-5 md:p-6">
                  <span className="display text-2xl md:text-3xl">{f.title}</span>
                  <span className="font-condensed text-sm font-bold text-lime">0{i + 1}</span>
                </figcaption>
                <span className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10 transition group-hover:ring-white/40" aria-hidden />
                <span className="absolute left-0 top-0 h-[3px] w-0 bg-[linear-gradient(90deg,#fff,#9ca1a8)] transition-all duration-700 group-hover:w-full" aria-hidden />
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
