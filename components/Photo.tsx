"use client";
import Image from "next/image";
import { useState } from "react";

/** Imagen con respaldo: si la foto no carga, se muestra un bloque con el símbolo Δ. */
export default function Photo({ src, alt, sizes = "100vw", priority, className = "" }: {
  src: string;
  alt: string;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <div role="img" aria-label={alt} className="absolute inset-0 grid place-items-center bg-graphite">
        <span className="display text-7xl text-white/10">Δ</span>
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
}
