/** Ejercicios que ofrece el editor de rutinas para cada grupo. Para agregar o quitar, edita estas listas. */
export const EJERCICIOS: Record<string, string[]> = {
  Pecho: ["Press banca", "Press banca inclinado", "Press banca declinado", "Press de pecho con mancuernas", "Press inclinado con mancuernas", "Press de pecho en máquina", "Aperturas con mancuernas", "Aperturas en máquina (pec deck)", "Cruce de poleas", "Flexiones de brazos", "Fondos para pecho"],
  Espalda: ["Dominadas", "Dominadas asistidas", "Jalón al pecho", "Jalón con agarre cerrado", "Remo con barra", "Remo con mancuerna", "Remo en polea baja", "Remo en máquina", "Remo en barra T", "Pullover en polea", "Peso muerto", "Extensión lumbar"],
  Piernas: ["Sentadilla", "Sentadilla frontal", "Sentadilla goblet", "Sentadilla búlgara", "Hack squat", "Prensa", "Zancadas", "Extensión de cuádriceps", "Curl femoral acostado", "Curl femoral sentado", "Peso muerto rumano", "Aductores en máquina", "Elevación de talones de pie", "Elevación de talones sentado"],
  Glúteos: ["Hip thrust", "Puente de glúteos", "Patada de glúteo en polea", "Patada de glúteo en máquina", "Abductores en máquina", "Abducción de cadera en polea", "Peso muerto sumo", "Subida al cajón"],
  Hombros: ["Press militar", "Press de hombros con mancuernas", "Press Arnold", "Press de hombros en máquina", "Elevaciones laterales", "Elevaciones laterales en polea", "Elevaciones frontales", "Pájaros (deltoide posterior)", "Face pull", "Remo al mentón", "Encogimientos de hombros"],
  Bíceps: ["Curl de bíceps con barra", "Curl de bíceps con mancuernas", "Curl alternado", "Curl martillo", "Curl predicador", "Curl concentrado", "Curl en polea", "Curl inclinado con mancuernas"],
  Tríceps: ["Extensión de tríceps en polea", "Extensión de tríceps con cuerda", "Press francés", "Extensión de tríceps sobre la cabeza", "Patada de tríceps", "Fondos en banco", "Fondos en paralelas", "Press banca agarre cerrado"],
  Core: ["Plancha", "Plancha lateral", "Abdominales", "Abdominales en polea", "Elevación de piernas", "Giros rusos", "Bicicleta abdominal", "Dead bug", "Rueda abdominal", "Press Pallof"],
  Cardio: ["Trotadora", "Caminata inclinada", "Bicicleta estática", "Bicicleta de spinning", "Elíptica", "Escaladora", "Remo ergómetro", "Cuerda para saltar", "Intervalos (HIIT)"],
  "Cuerpo completo": ["Burpees", "Thruster", "Kettlebell swing", "Clean con barra", "Caminata del granjero", "Escaladores (mountain climbers)", "Wall ball", "Battle ropes", "Saltos al cajón"],
};
export const GRUPOS = Object.keys(EJERCICIOS);
