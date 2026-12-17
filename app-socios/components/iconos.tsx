const trazos = {
  inicio: "M3 11 12 4l9 7v9h-6v-6H9v6H3Z",
  pesa: "M6 7v10M3 9.5v5M18 7v10M21 9.5v5M6 12h12",
  nutricion: "M12 8c-2-3-8-2-8 4 0 5 3.500 9 6 9 1 0 1-.5 2-.5s1 .5 2 .5c2.500 0 6-4 6-9 0-6-6-7-8-4ZM12 8c0-3 1.500-5 4-5",
  tarjeta: "M3 6h18v12H3ZM3 10h18M7 15h4",
  persona: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c0-4 3.500-6 8-6s8 2 8 6",
  campana: "M6 17V11a6 6 0 1 1 12 0v6l2 2H4ZM10 21h4",
  atras: "M15 5l-7 7 7 7",
  adelante: "M9 5l7 7-7 7",
  cerrar: "M5 5l14 14M19 5 5 19",
  mas: "M12 5v14M5 12h14",
  listo: "M4 12.500 9.500 18 20 6.500",
  panel: "M4 4h7v9H4ZM13 4h7v5h-7ZM13 12h7v8h-7ZM4 16h7v4H4Z",
  grupo: "M9 11a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 20c0-3.500 3-5.500 6.500-5.500s6.500 2 6.500 5.500M16 4.500a3.500 3.500 0 0 1 0 6.300M18 15c2 .7 3.500 2.300 3.500 5",
  enviar: "M3 11.500 21 4l-6 17-3.500-7.500Z",
  editar: "M4 20h4L20 8l-4-4L4 16ZM13.500 6.500l4 4",
  ajustes: "M4 7h10M18 7h2M4 17h2M10 17h10M16 4.500v5M8 14.500v5",
  descargar: "M12 4v11M7 11l5 5 5-5M4 20h16",
  buscar: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM16 16l5 5",
  menu: "M4 7h16M4 12h16M4 17h10",
  salir: "M10 4H4v16h6M15 8l4 4-4 4M19 12H9",
  copiar: "M9 9h11v11H9ZM5 15H4V4h11v1",
  borrar: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  progreso: "M4 19h16M5 15l4-5 4 3 6-8",
  reloj: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3.500 2",
  ubicacion: "M12 21s7-6.500 7-11.500a7 7 0 1 0-14 0C5 14.500 12 21 12 21ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z",
  subir: "M7 14l5-5 5 5",
  bajar: "M7 10l5 5 5-5",
} as const;
export type NombreIcono = keyof typeof trazos;

export default function Icono({ n, className = "h-5 w-5" }: { n: NombreIcono; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="square" aria-hidden>
      <path d={trazos[n]} />
    </svg>
  );
}
