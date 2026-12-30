/**
 * ============================================================
 *  DELTA FIT — CONTENIDO EDITABLE
 *  Todo lo que dice "EDITAR" debe reemplazarse con datos oficiales.
 *  No es necesario tocar los componentes para actualizar textos,
 *  precios, horarios, contacto o fotos.
 * ============================================================
 */

export const site = {
  name: "Delta Fit",
  url: "https://www.deltafit.cl", // EDITAR: dominio final (se usa para SEO y sitemap)
  description:
    "Delta Fit: gimnasio con musculación, entrenamiento de fuerza, cardio y planes con entrenador. Entrena con propósito y construye tu mejor versión.",

  contact: {
    whatsapp: "56959394187",
    whatsappDisplay: "+56 9 5939 4187",
    whatsappMessage: "Hola Delta Fit, quiero información para inscribirme.",
    instagram: "deltafitcl",
    email: "franconavarro841@gmail.com", // EDITAR
    address: "Av. 18 de Septiembre N°3731",
    reference: "Detrás del Centro de Salud Integral Chépica",
    city: "Chépica, Chile", // EDITAR si la comuna es otra
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Av.+18+de+Septiembre+3731,+Ch%C3%A9pica,+Chile", // EDITAR: pega aquí el enlace "Compartir" del local en Google Maps
    mapImage: "/ubicacion-mapa.png",
  },

  hours: [
    { days: "Lunes a viernes", time: "07:00 a 22:00" },
    { days: "Sábado", time: "10:00 a 16:00" },
    { days: "Domingo", time: "Cerrado" },
  ],
};

export const navLinks = [
  { href: "#inicio", label: "Inicio" },
  { href: "#nosotros", label: "Nosotros" },
  { href: "#entrenamientos", label: "Entrenamientos" },
  { href: "#planes", label: "Planes" },
  { href: "#instalaciones", label: "Instalaciones" },
  { href: "#contacto", label: "Contacto" },
];

/** Fotografías. Reemplaza las URL por fotos propias (ponlas en /public/fotos y usa "/fotos/archivo.jpg"). */
const u = (id: string, w = 1600) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=80`;

export const photos = {
  about1: "/fotos/gym1.jpg",
  about2: "/fotos/hip-thrust.jpg",
  motivation: "/fotos/brazos.jpg",
};

/** Videos del hero (sin audio, en /public/videos). Se reproducen en secuencia y en bucle. */
export const heroVideos = {
  sources: ["/videos/hero-6.mp4", "/videos/hero-1.mp4", "/videos/hero-2.mp4", "/videos/hero-3.mp4", "/videos/hero-4.mp4", "/videos/hero-5.mp4"],
  poster: "/videos/hero-poster.jpg",
  blur: 2, // difuminado en px (0 = nítido)
};

export const programs = [
  {
    title: "Musculación",
    text: "Rutinas estructuradas para ganar masa muscular, tonificar y mejorar tu composición corporal.",
    image: "/videos/musculacion-poster.jpg",
    video: "/videos/musculacion-vertical.mp4", // opcional: video vertical de fondo en la tarjeta
  },
  {
    title: "Personal Trainer",
    text: "Un coach dedicado a tus objetivos, con planificación y corrección técnica en cada sesión.",
    image: "/videos/pt-poster.jpg",
    video: "/videos/hero-6.mp4",
  },
  {
    title: "Cardio",
    text: "Mejora tu capacidad cardiovascular y tu energía diaria.",
    image: "/videos/cardio-poster.jpg",
    video: "/videos/cardio-vertical.mp4",
  },
  {
    title: "Entrenamiento de fuerza",
    text: "Progresión en los básicos: sentadilla, peso muerto y press. Fuerza real, medible y sostenible.",
    image: "/videos/fuerza-poster.jpg",
    video: "/videos/hero-5.mp4",
  },
];

/** Precios en pesos chilenos (valores mensuales). */
export const pricesAreReferential = false; // cambia a true para mostrar el aviso de "valores referenciales"

export type Audience = "general" | "estudiante";

export const plans = {
  libre: {
    name: "Plan Libre",
    description: "Entrena a tu ritmo, cuando quieras, dentro del horario del gimnasio.",
    price: { general: 30000, estudiante: 25000 },
    features: ["Acceso libre al gimnasio", "Área de musculación", "Zona cardio"],
  },
  entrenador: {
    name: "Plan con Entrenador",
    description: "Entrena guiado por un entrenador que te acompaña y corrige en cada sesión.",
    // precio según veces por semana
    options: [
      { days: 3, price: { general: 45000, estudiante: 40000 } },
      { days: 4, price: { general: 50000, estudiante: 45000 } },
      { days: 5, price: { general: 60000, estudiante: 50000 } },
    ],
    features: ["Acceso libre al gimnasio", "Entrenamiento con entrenador", "Elige 3, 4 o 5 veces por semana"],
  },
  studentNote: "Plan estudiante: consulta por WhatsApp los requisitos para acceder.", // EDITAR si hay requisitos concretos
};

/** App Delta Fit. EDITAR: enlaces de descarga. Si un enlace queda vacío (""), su botón avisa que la app está en desarrollo. */
export const app = {
  appStoreUrl: "", // EDITAR: enlace de la app en App Store
  playStoreUrl: "", // EDITAR: enlace de la app en Google Play
  // Opcional: captura real de la app (ej: "/app-captura.png" en /public). Si se define, reemplaza la maqueta del teléfono.
  screenshot: "",
};

export const facilities = [
  { title: "Zona de musculación", image: "/fotos/espalda2.jpg" },
  { title: "Máquinas para pierna", image: "/fotos/pierna.jpg" },
  { title: "Peso libre", image: "/fotos/espalda.jpg" },
  { title: "Área cardiovascular", image: "/fotos/cardio.jpg" },
];

/**
 * Testimonios: SOLO reales y con autorización del socio.
 * Mientras placeholder sea true, la tarjeta se muestra como espacio editable.
 */
export const testimonials = [
  { name: "Nombre del socio", detail: "Socio desde 20XX", text: "Aquí irá el testimonio real de un socio de Delta Fit: su punto de partida, su proceso y lo que ha logrado.", placeholder: true },
  { name: "Nombre de la socia", detail: "Plan Delta Pro", text: "Espacio reservado para la experiencia de una socia. Reemplazar con texto real y autorizado.", placeholder: true },
  { name: "Nombre del socio", detail: "Personal Trainer", text: "Espacio reservado para un testimonio sobre entrenamiento personalizado.", placeholder: true },
  { name: "Nombre de la socia", detail: "Plan Libre", text: "Espacio reservado para un testimonio sobre la comunidad Delta Fit.", placeholder: true },
];

/** Fotos de la comunidad / Instagram. Reemplazar por publicaciones reales o un widget de Instagram. */
export const communityPhotos = [1, 2, 3, 4, 5, 6].map((n) => `/fotos/comunidad/${n}.jpg`);

export const faqs = [
  {
    q: "¿Cuál es el horario de atención?",
    a: "Lunes a viernes de 07:00 a 22:00 y sábados de 10:00 a 16:00. Los domingos estamos cerrados.",
  },
  {
    q: "¿Cómo me inscribo? ¿Hay matrícula?",
    a: "Elige tu plan y presiona “Inscribirme”: te atenderemos por WhatsApp para completar tu inscripción. Las condiciones de matrícula vigentes te las informamos en ese momento.", // EDITAR si hay matrícula fija
  },
  {
    q: "¿Qué planes tienen disponibles?",
    a: "Tenemos Plan Libre ($30.000 general / $25.000 estudiante) y Plan con Entrenador, que va desde $45.000 (general) o $40.000 (estudiante) según cuántas veces por semana entrenes. Revisa el detalle en la sección Planes.",
  },
  {
    q: "Nunca he entrenado, ¿puedo empezar igual?",
    a: "Sí. Delta Fit es para todos los niveles. Te orientamos desde el primer día para que entrenes con buena técnica y a tu ritmo.",
  },
  {
    q: "¿Qué medios de pago aceptan?",
    a: "Escríbenos para conocer los medios de pago disponibles.", // EDITAR: efectivo, débito, crédito, transferencia, etc.
  },
];

/* ---------- utilidades ---------- */
export const waLink = (message: string = site.contact.whatsappMessage) =>
  `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(message)}`;

export const igLink = () => `https://www.instagram.com/${site.contact.instagram}/`;

export const clp = (n: number) =>
  new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 }).format(n);
