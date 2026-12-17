export type Rol = "admin" | "socio";
export type EstadoPlan = "borrador" | "publicado" | "archivado";
export type EstadoMembresia = "activa" | "por_vencer" | "vencida" | "suspendida" | "programada" | "anulada" | "sin_plan";
export type MedioPago = "efectivo" | "transferencia" | "debito" | "credito" | "webpay" | "otro";
export type TipoPublicacion = "noticia" | "promocion" | "actividad" | "comunicado" | "cambio_horario" | "cierre";

export type Perfil = {
  id: string; rol: Rol; nombre: string; email: string; telefono: string | null; fecha_nacimiento: string | null;
  contacto_emergencia: string | null; objetivo: string | null; foto_path: string | null; activo: boolean; creado_en: string;
};
export type Consentimiento = { id: number; tipo: "datos_personales" | "datos_salud"; otorgado: boolean; version: string; creado_en: string };
export type Plan = {
  id: string; nombre: string; publico: "general" | "estudiante"; precio: number; duracion: number; duracion_unidad: "dia" | "mes";
  servicios: string[]; incluye_entrenamiento: boolean; incluye_nutricion: boolean; activo: boolean; orden: number;
};
export type Membresia = {
  id: string; socio_id: string; plan_id: string | null; plan_nombre: string; precio: number; servicios: string[];
  incluye_entrenamiento: boolean; incluye_nutricion: boolean; contratada_el: string; inicia_el: string; vence_el: string;
  renovacion_de: string | null; suspendida_el: string | null; observaciones: string | null; creado_en: string;
  estado: EstadoMembresia; dias_restantes: number; pagado: number; estado_pago: "pagado" | "parcial" | "pendiente"; medio_pago: MedioPago | null;
};
/** Una fila por socio con su membresía actual. */
export type Resumen = {
  id: string; nombre: string; email: string; telefono: string | null; foto_path: string | null; activo: boolean; creado_en: string;
  membresia_id: string | null; plan_id: string | null; plan_nombre: string | null; precio: number | null; servicios: string[] | null;
  incluye_entrenamiento: boolean | null; incluye_nutricion: boolean | null; inicia_el: string | null; vence_el: string | null;
  dias_restantes: number | null; estado_pago: Membresia["estado_pago"] | null; estado: EstadoMembresia;
};
export type Pago = { id: string; socio_id: string; membresia_id: string | null; monto: number; medio: MedioPago; estado: "pagado" | "pendiente" | "anulado"; fecha: string; nota: string | null };

export type TipoComida = "desayuno" | "colacion_manana" | "almuerzo" | "colacion_tarde" | "cena";
export type Alimento = { alimento: string; cantidad: string };
export type Comida = { id?: string; tipo: TipoComida; hora: string | null; alimentos: Alimento[]; nota: string | null };
type PlanBase = {
  id: string; socio_id: string; nombre: string; objetivo: string | null; inicia_el: string; termina_el: string | null;
  origen: "formulario" | "pdf"; pdf_path: string | null; observaciones: string | null; estado: EstadoPlan;
  publicado_en: string | null; version: number; actualizado_en: string;
};
export type PlanNutricion = PlanBase & { hidratacion: string | null; comidas: Comida[] };
export type Nivel = "inicial" | "intermedio" | "avanzado";
export type Ejercicio = {
  id: string; dia: number; orden: number; grupo_muscular: string | null; nombre: string; series: number; repeticiones: string;
  peso_recomendado: string | null; descanso_seg: number | null; media_url: string | null; nota: string | null; activo: boolean;
  tipo: "fuerza" | "cardio"; esfuerzo: "normal" | "exigente" | "maximo";
};
export type Rutina = PlanBase & { nivel: Nivel; ejercicios: Ejercicio[] };
export type Registro = {
  id: string; socio_id: string; rutina_id: string; ejercicio_id: string; ejercicio_nombre: string; fecha: string;
  completado: boolean; peso_kg: number | null; repeticiones: string | null; series: Serie[]; kcal: number;
};
/** Fuerza: kg y reps. Cardio: min. */
export type Serie = { kg?: number | null; reps?: number | null; min?: number | null };
export type Marca = {
  registro_id: string; ejercicio_nombre: string; tipo: "peso" | "repeticiones"; kg: number; reps: number; anterior_kg: number; anterior_reps: number; fecha: string;
};
export type Visita = { id: string; socio_id: string; entrada: string; salida: string | null; estimada: boolean };
export type Cumplimiento = { semana_programados: number; semana_hechos: number; total_programados: number; total_hechos: number };

export type Medicion = {
  id: string; fecha: string; peso_kg: number | null; estatura_cm: number | null; cintura_cm: number | null; cadera_cm: number | null;
  pecho_cm: number | null; brazo_cm: number | null; muslo_cm: number | null; grasa_pct: number | null; evaluacion: string | null;
};
export type Objetivo = { id: string; titulo: string; fecha_meta: string | null; logrado_el: string | null };
export type FotoProgreso = { id: string; path: string; fecha: string };

export type Ajustes = {
  nombre: string; direccion: string | null; referencia: string | null; ciudad: string | null; mapa_url: string | null; telefono: string | null;
  whatsapp: string | null; email: string | null; instagram: string | null; facebook: string | null; tiktok: string | null;
  horarios: { dias: string; hora: string }[]; galeria: string[]; dias_recordatorio: number[]; dias_por_vencer: number;
  hora_recordatorio: number; version_privacidad: string;
};
export type Entrenador = { id: string; nombre: string; especialidad: string | null; descripcion: string | null; foto_path: string | null; activo: boolean; orden: number };
export type Publicacion = {
  id: string; tipo: TipoPublicacion; titulo: string; texto: string | null; imagen_path: string | null; destacada: boolean;
  visible_desde: string; visible_hasta: string | null; publicada_en: string | null; creado_en: string;
};
export type Notificacion = { id: string; tipo: string; titulo: string; cuerpo: string; url: string; leida_en: string | null; push_estado: string; creado_en: string };
export type Indicadores = {
  socios: number; activos: number; por_vencer: number; vencidos: number; suspendidos: number; renovaciones_mes: number; inscripciones_mes: number;
  ingresos_mes: number; por_cobrar: number; nutricion: number; rutinas: number;
  ingresos: { mes: string; valor: number }[]; inscripciones: { mes: string; valor: number }[]; por_plan: { plan: string; valor: number }[];
};
