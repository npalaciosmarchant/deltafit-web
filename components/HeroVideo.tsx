"use client";
import { useEffect, useRef, useState } from "react";
import { heroVideos } from "@/content/site";

/** Videos del hero en secuencia, con fundido entre uno y otro y difuminado. */
export default function HeroVideo({ className = "" }: { className?: string }) {
  const { sources, poster, blur } = heroVideos;
  const refs = useRef<(HTMLVideoElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (reduced) return;
    const v = refs.current[active];
    if (!v) return;
    v.currentTime = 0;
    v.play().catch(() => {});
  }, [active, reduced]);

  const next = () => setActive((i) => (i + 1) % sources.length);

  const style = { filter: `blur(${blur}px) brightness(1.12) contrast(1.12) saturate(0.9)`, transform: `scale(${blur ? 1.04 : 1})` };

  if (reduced) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={poster} alt="" className={`absolute inset-0 h-full w-full object-cover ${className}`} style={style} />;
  }

  return (
    <div className={`absolute inset-0 ${className}`} aria-hidden>
      {sources.map((src, i) => (
        <video
          key={src}
          ref={(el) => {
            refs.current[i] = el;
          }}
          src={src}
          poster={i === 0 ? poster : undefined}
          muted
          playsInline
          autoPlay={i === 0}
          preload={i === 0 ? "auto" : "metadata"}
          loop={sources.length === 1}
          onEnded={next}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${i === active ? "opacity-100" : "opacity-0"}`}
          style={style}
        />
      ))}
    </div>
  );
}
