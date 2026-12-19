/** Trazado del logo Delta Fit (dos piezas). */
export const LOGO_PATH = "M326.0 5.2L233.0 5.5L215.2 37.5L270.0 38.8L239.2 92.2L236.5 94.8L181.8 94.8L173.8 107.0L163.5 127.2L217.2 127.2L218.0 129.0L147.5 250.8L165.5 283.0ZM5.8 5.2L109.0 185.0L184.8 54.5L148.0 54.2L108.8 119.8L62.0 38.2L194.8 37.5L213.2 6.2Z";

/** Logo Delta Fit en contorno (reemplaza al antiguo triángulo). */
export function DeltaOutline({ className = "", stroke = 2 }: { className?: string; stroke?: number }) {
  return (
    <svg viewBox="2 2 328 285" className={className} aria-hidden fill="none">
      <path d={LOGO_PATH} stroke="currentColor" strokeWidth={stroke} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Logo Delta Fit relleno (reemplaza al antiguo triángulo sólido). */
export function DeltaSolid({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="5 5 321.5 278.5" className={className} aria-hidden>
      <path d={LOGO_PATH} fill="currentColor" />
    </svg>
  );
}

export function WhatsAppIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="currentColor">
      <path d="M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.4-1.48-.88-.79-1.48-1.76-1.66-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.44-.52.15-.18.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.6-.92-2.2-.24-.58-.49-.5-.67-.5h-.57c-.2 0-.52.07-.8.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.21 3.07.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.7.63.71.22 1.36.19 1.87.12.57-.09 1.76-.72 2-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35M12.05 21.5h-.01a9.43 9.43 0 0 1-4.8-1.31l-.35-.2-3.57.93.96-3.48-.23-.36a9.4 9.4 0 0 1-1.44-5.02c0-5.2 4.24-9.44 9.45-9.44 2.52 0 4.89.99 6.67 2.77a9.37 9.37 0 0 1 2.76 6.68c0 5.21-4.24 9.44-9.44 9.44m8.04-17.48A11.3 11.3 0 0 0 12.05.7C5.78.7.68 5.8.68 12.06c0 2 .52 3.96 1.52 5.68L.58 23.7l6.1-1.6a11.33 11.33 0 0 0 5.37 1.37h.01c6.26 0 11.36-5.1 11.36-11.36 0-3.03-1.18-5.89-3.33-8.03" />
    </svg>
  );
}

export function InstagramIcon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M5 19 19 5M8 5h11v11" />
    </svg>
  );
}

/** Logo Delta Fit solo en contorno (centro transparente). */
export function LogoOutline({ className = "", stroke = 1.5 }: { className?: string; stroke?: number }) {
  return (
    <svg viewBox="0 0 332 288" className={className} aria-hidden fill="none">
      <path d={LOGO_PATH} stroke="currentColor" strokeWidth={stroke} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
