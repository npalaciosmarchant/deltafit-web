import type { ReactNode } from "react";
import { BASE } from "@/lib/conexion";
import { Logo } from "./marca";

export default function Acceso({ titulo, children }: { titulo: ReactNode; children: ReactNode }) {
  return (
    <main className="relative grid min-h-dvh items-end lg:grid-cols-2">
      <div className="absolute inset-x-0 top-0 h-[52dvh] lg:relative lg:inset-auto lg:h-full">
        <img src={`${BASE}/gym.jpg`} alt="" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-carbon via-carbon/50 to-carbon/40 lg:bg-gradient-to-l" />
      </div>
      <div className="relative mx-auto w-full max-w-md px-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] pt-40 lg:self-center lg:py-12">
        <Logo />
        <h1 className="display mb-8 mt-6 text-5xl">{titulo}</h1>
        {children}
      </div>
    </main>
  );
}
