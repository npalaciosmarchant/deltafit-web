import Image from "next/image";
import { AccessLink } from "./AccessPanel";
import { InstagramIcon, WhatsAppIcon } from "./Delta";
import { igLink, navLinks, site, waLink } from "@/content/site";

export default function Footer() {
  const c = site.contact;
  return (
    <footer id="contacto" className="relative overflow-hidden bg-carbon pt-24 text-white">
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 xl:px-20">
        {/* Cómo llegar */}
        <div className="mb-20 grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <p className="eyebrow mb-6 flex items-center gap-3 text-white/60">
              <span className="grid h-6 w-6 place-items-center bg-lime text-[10px] tracking-normal text-carbon">07</span> Cómo llegar
            </p>
            <h2 className="display text-[clamp(2.6rem,5.5vw,5.5rem)]">
              Te esperamos en <span className="text-lime">Delta Fit.</span>
            </h2>
            <address className="mt-8 not-italic">
              <span className="display block text-3xl">{c.address}</span>
              <span className="mt-2 block text-lg text-white/70">{c.reference}</span>
              <span className="block text-white/45">{c.city}</span>
            </address>
            <a
              href={c.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-8 inline-flex items-center gap-3 bg-lime px-7 py-4 font-condensed text-lg font-bold uppercase tracking-[0.12em] text-carbon transition hover:bg-white"
            >
              Abrir en Google Maps
            </a>
          </div>
          <a href={c.mapsUrl} target="_blank" rel="noopener noreferrer" aria-label="Ver la ubicación de Delta Fit en Google Maps" className="group relative block overflow-hidden">
            <Image
              src={c.mapImage}
              alt={`Mapa de referencia: ${c.address}, ${c.reference.toLowerCase()}`}
              width={1254}
              height={1254}
              sizes="(min-width: 1024px) 45vw, 100vw"
              className="aspect-square w-full object-cover sm:aspect-[4/3] transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 ring-1 ring-inset ring-white/10" aria-hidden />
            <span className="absolute bottom-0 left-0 bg-carbon px-4 py-2 font-condensed text-sm font-bold uppercase tracking-[0.14em] text-lime">
              Referencia: detrás del Centro de Salud Integral
            </span>
          </a>
        </div>

        <div className="grid gap-12 border-b border-white/10 pb-16 md:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Image src="/logo-white.png" alt="Delta Fit" width={96} height={83} className="h-20 w-auto" />
            <p className="mt-6 max-w-xs text-white/55">Entrena con propósito. Evoluciona cada día.</p>
            <div className="mt-8 flex gap-3">
              <a href={waLink()} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid h-12 w-12 place-items-center border border-white/20 transition hover:border-lime hover:bg-lime hover:text-carbon">
                <WhatsAppIcon className="h-5 w-5" />
              </a>
              <a href={igLink()} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid h-12 w-12 place-items-center border border-white/20 transition hover:border-lime hover:bg-lime hover:text-carbon">
                <InstagramIcon className="h-5 w-5" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-3">
            <h3 className="eyebrow mb-5 text-lime">Ubicación</h3>
            <address className="not-italic leading-relaxed text-white/75">
              {c.address}
              <br />
              {c.reference}
              <br />
              {c.city}
            </address>
            <a href={c.mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block border-b border-lime pb-0.5 font-condensed text-sm font-bold uppercase tracking-[0.14em] text-lime hover:text-white">
              Ver en Google Maps
            </a>
          </div>

          <div className="lg:col-span-3">
            <h3 className="eyebrow mb-5 text-lime">Horarios</h3>
            <dl className="space-y-3">
              {site.hours.map((h) => (
                <div key={h.days}>
                  <dt className="text-sm text-white/45">{h.days}</dt>
                  <dd className="font-condensed text-lg font-semibold uppercase tracking-wide">{h.time}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="lg:col-span-2">
            <h3 className="eyebrow mb-5 text-lime">Contacto</h3>
            <ul className="space-y-3 text-white/75">
              <li><a href={waLink()} target="_blank" rel="noopener noreferrer" className="hover:text-lime">{c.whatsappDisplay}</a></li>
              <li><a href={`mailto:${c.email}`} className="break-all hover:text-lime">{c.email}</a></li>
              <li><a href={igLink()} target="_blank" rel="noopener noreferrer" className="hover:text-lime">@{c.instagram}</a></li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col gap-6 py-8 text-sm text-white/45 md:flex-row md:items-center md:justify-between">
          <nav aria-label="Pie de página">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {navLinks.map((l) => (
                <li key={l.href}><a href={l.href} className="hover:text-white">{l.label}</a></li>
              ))}
            </ul>
          </nav>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <AccessLink className="hover:text-white">Acceso socios</AccessLink>
            <a href="/privacidad" className="hover:text-white">Políticas de privacidad</a>
            <a href="/terminos" className="hover:text-white">Términos de uso</a>
            <span>© {new Date().getFullYear()} Delta Fit</span>
          </div>
        </div>
      </div>

      <div className="relative">
        <div aria-hidden className="display pointer-events-none -mb-[2.5vw] select-none whitespace-nowrap text-center text-[21vw] leading-[0.8] text-white/[0.04]">
          Delta Fit
        </div>
        {/* Crédito del desarrollador */}
        <p className="relative px-5 pb-24 pt-4 text-center text-xs text-white/40 md:absolute md:inset-x-0 md:top-1/2 md:-translate-y-1/2 md:pb-0 md:pt-0">
          Creado por <span className="font-semibold text-white/60">PALMA TECH</span>
          <span className="mx-2 text-lime">·</span>
          <a href="mailto:n.palacios.marchant@gmail.com" className="hover:text-lime">n.palacios.marchant@gmail.com</a>
        </p>
      </div>
    </footer>
  );
}
