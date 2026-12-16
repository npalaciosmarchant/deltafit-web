const words = ["Fuerza", "Disciplina", "Constancia", "Evolución", "Delta Fit"];

export default function Marquee({ variant = "lime", reverse = false, className = "" }: {
  variant?: "lime" | "dark";
  reverse?: boolean;
  className?: string;
}) {
  const row = (hidden: boolean) => (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {[...words, ...words].map((w, i) => (
        <span key={i} className="flex items-center">
          <span className={`display px-6 text-4xl md:px-10 md:text-6xl ${w === "Delta Fit" && variant === "dark" ? "text-lime" : ""}`}>{w}</span>
          <svg viewBox="0 0 100 88" className="h-5 w-5 md:h-7 md:w-7" aria-hidden>
            <path d="M0 0H100L50 88Z" fill="currentColor" />
          </svg>
        </span>
      ))}
    </div>
  );
  return (
    <div className={`overflow-hidden py-5 md:py-6 ${variant === "lime" ? "bg-lime text-carbon" : "bg-carbon text-white"} ${className}`}>
      <div className={`flex w-max ${reverse ? "animate-marquee-rev" : "animate-marquee"}`}>
        {row(false)}
        {row(true)}
      </div>
      <span className="sr-only">Fuerza, disciplina, constancia, evolución, Delta Fit.</span>
    </div>
  );
}
