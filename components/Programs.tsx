import Photo from "./Photo";
import Reveal, { MaskLines } from "./Reveal";
import { Arrow } from "./Delta";
import { programs, waLink } from "@/content/site";

export default function Programs() {
  return (
    <section id="entrenamientos" className="relative bg-carbon py-24 md:py-36">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 xl:px-20">
        <div className="mb-14 flex flex-col justify-between gap-8 md:mb-20 md:flex-row md:items-end">
          <div>
            <Reveal>
              <p className="eyebrow mb-6 flex items-center gap-3 text-white/60">
                <span className="grid h-6 w-6 place-items-center bg-lime text-[10px] tracking-normal text-carbon">02</span> Entrenamientos
              </p>
            </Reveal>
            <h2 className="display text-[clamp(2.8rem,7vw,7rem)]">
              <MaskLines lines={["Elige cómo", <span key="b" className="text-lime">evolucionar.</span>]} />
            </h2>
          </div>
          <Reveal delay={0.15}>
            <p className="max-w-sm text-white/60">
              Programas para cada objetivo y nivel. Empieza donde estás y avanza con un plan claro.
            </p>
          </Reveal>
        </div>

        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {programs.map((p, i) => (
            <Reveal as="li" key={p.title} delay={(i % 4) * 0.1}>
              <article className="group relative flex aspect-[4/5] flex-col justify-end overflow-hidden bg-graphite p-6 md:p-8">
                {"video" in p && p.video ? (
                  <video
                    src={p.video}
                    poster={p.image}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    aria-hidden
                    className="absolute inset-0 h-full w-full object-cover grayscale-[40%] transition-all duration-[1.2s] ease-out group-hover:scale-110 group-hover:grayscale-0"
                  />
                ) : (
                  <Photo src={p.image} alt={p.title} sizes="(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw" className="transition-transform duration-[1.2s] ease-out group-hover:scale-110 grayscale-[40%] group-hover:grayscale-0" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-carbon via-carbon/50 to-carbon/5 transition-opacity duration-500" />
                <div className="absolute inset-0 bg-lime opacity-0 mix-blend-multiply transition-opacity duration-500 group-hover:opacity-20" />

                <span className="display absolute right-5 top-4 text-6xl text-outline-white opacity-40 transition-all duration-500 group-hover:text-lime group-hover:opacity-100 md:text-7xl" style={{ WebkitTextStroke: "1px #fff" }}>
                  0{i + 1}
                </span>

                <div className="relative">
                  <span className="mb-4 block h-[3px] w-10 bg-lime transition-all duration-500 group-hover:w-20" />
                  <h3 className="display text-4xl">{p.title}</h3>
                  <div className="grid grid-rows-[1fr] transition-all duration-500 lg:grid-rows-[0fr] lg:group-hover:grid-rows-[1fr] lg:group-focus-within:grid-rows-[1fr]">
                    <div className="overflow-hidden">
                      <p className="pt-3 text-sm leading-relaxed text-white/75">{p.text}</p>
                    </div>
                  </div>
                  <a
                    href={waLink(`Hola Delta Fit, quiero saber más sobre ${p.title}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex items-center gap-2 font-condensed text-sm font-bold uppercase tracking-[0.16em] text-lime after:absolute after:inset-0"
                    aria-label={`Conoce más sobre ${p.title}`}
                  >
                    Conoce más <Arrow className="h-3.5 w-3.5 transition-transform group-hover:rotate-45" />
                  </a>
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
