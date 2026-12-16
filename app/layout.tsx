import type { Metadata, Viewport } from "next";
import "@fontsource/anton";
import "@fontsource-variable/manrope";
import "@fontsource/barlow-condensed/500.css";
import "@fontsource/barlow-condensed/600.css";
import "@fontsource/barlow-condensed/700.css";
import "./globals.css";
import { site } from "@/content/site";
import Providers from "@/components/Providers";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: "Delta Fit | Tu cambio comienza aquí",
    template: "%s | Delta Fit",
  },
  description: site.description,
  keywords: ["gimnasio", "gym", "musculación", "entrenamiento de fuerza", "personal trainer", "Chépica", "Delta Fit", "Chile"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_CL",
    url: site.url,
    siteName: site.name,
    title: "Delta Fit | Tu cambio comienza aquí",
    description: site.description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Delta Fit" }],
  },
  twitter: { card: "summary_large_image", title: "Delta Fit", description: site.description, images: ["/og.png"] },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = { themeColor: "#111111" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ExerciseGym",
    name: site.name,
    url: site.url,
    image: `${site.url}/og.png`,
    email: site.contact.email,
    telephone: `+${site.contact.whatsapp}`,
    address: { "@type": "PostalAddress", streetAddress: `${site.contact.address}, ${site.contact.reference}`, addressLocality: site.contact.city, addressCountry: "CL" },
    openingHoursSpecification: [
      { "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], opens: "07:00", closes: "22:00" },
      { "@type": "OpeningHoursSpecification", dayOfWeek: "Saturday", opens: "10:00", closes: "16:00" },
    ],
    sameAs: [`https://www.instagram.com/${site.contact.instagram}/`],
  };
  return (
    <html lang="es-CL">
      <body>
        <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:bg-lime focus:px-4 focus:py-2 focus:text-carbon">
          Saltar al contenido
        </a>
        <Providers>{children}</Providers>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </body>
    </html>
  );
}
