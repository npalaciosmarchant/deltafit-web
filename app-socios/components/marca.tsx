import { BASE } from "@/lib/conexion";

/* Delta invertido de la marca, tomado de la web (components/Delta.tsx). */
export function DeltaSolido({ className = "" }: { className?: string }) {
  return <svg viewBox="0 0 100 88" className={className} aria-hidden><path d="M0 0H100L50 88Z" fill="currentColor" /></svg>;
}

export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`flex items-center gap-2.5 ${className}`}>
      <img src={`${BASE}/logo-white.png`} alt="" width={332} height={288} className="h-7 w-auto" />
      <span className="display text-lg tracking-wide">Delta<span className="text-lime">Fit</span></span>
    </span>
  );
}

/** Días restantes dentro del delta: el nivel baja a medida que se acerca el vencimiento. */
export function DeltaDias({ dias, total, color = "var(--color-lime)" }: { dias: number; total: number; color?: string }) {
  const parte = total > 0 ? Math.max(0, Math.min(1, dias / total)) : 0;
  // El triángulo es más angosto abajo: la altura sigue el área, no una línea recta.
  const alto = 84 * Math.sqrt(parte);
  return (
    <svg viewBox="0 0 100 92" className="w-full" role="img" aria-label={`${dias} días restantes`}>
      <clipPath id="delta-dias"><path d="M3 3H97L50 87Z" /></clipPath>
      <clipPath id="delta-nivel"><rect y={87 - alto} width="100" height={alto} /></clipPath>
      <g clipPath="url(#delta-dias)">
        <rect width="100" height="92" fill="rgb(255 255 255 / .06)" />
        <rect y={87 - alto} width="100" height={alto} fill={color} opacity=".95" className="transition-all duration-700" />
      </g>
      <path d="M3 3H97L50 87Z" fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="miter" />
      {/* Blanco sobre el fondo, carbón sobre el relleno */}
      {(["#fff", "var(--color-carbon)"] as const).map((c, i) => (
        <text key={c} x="50" y="41" textAnchor="middle" fontSize={dias > 99 ? 27 : 33} fill={c} clipPath={i ? "url(#delta-nivel)" : undefined} style={{ fontFamily: "var(--font-display)" }}>{dias}</text>
      ))}
    </svg>
  );
}
