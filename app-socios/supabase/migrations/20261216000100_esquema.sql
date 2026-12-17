-- DeltaFit · 1/4 · Tablas, tipos y reglas de integridad
create extension if not exists pgcrypto with schema extensions;

create type public.rol_usuario        as enum ('admin', 'socio');
create type public.estado_plan        as enum ('borrador', 'publicado', 'archivado');
create type public.origen_plan        as enum ('formulario', 'pdf');
create type public.medio_pago         as enum ('efectivo', 'transferencia', 'debito', 'credito', 'webpay', 'otro');
create type public.estado_pago        as enum ('pagado', 'pendiente', 'anulado');
create type public.nivel_dificultad   as enum ('inicial', 'intermedio', 'avanzado');
create type public.tipo_consentimiento as enum ('datos_personales', 'datos_salud');
create type public.tipo_publicacion   as enum ('noticia', 'promocion', 'actividad', 'comunicado', 'cambio_horario', 'cierre');

-- Fecha de hoy en Chile: todos los vencimientos se calculan con ella.
create function public.hoy() returns date
language sql stable set search_path = '' as
$$ select (now() at time zone 'America/Santiago')::date $$;

-- ───────────── Personas ─────────────
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol public.rol_usuario not null default 'socio',
  nombre text not null check (length(trim(nombre)) between 2 and 120),
  email text not null,
  telefono text check (length(telefono) <= 30),
  fecha_nacimiento date,
  contacto_emergencia text check (length(contacto_emergencia) <= 160),
  objetivo text check (length(objetivo) <= 500),
  foto_path text,
  activo boolean not null default true,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);
create index perfiles_nombre_idx on public.perfiles (lower(nombre));

-- Historial: cada aceptación o retiro agrega una fila, nunca se sobrescribe.
create table public.consentimientos (
  id bigint generated always as identity primary key,
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  tipo public.tipo_consentimiento not null,
  otorgado boolean not null,
  version text not null,
  creado_en timestamptz not null default now()
);
create index consentimientos_socio_idx on public.consentimientos (socio_id, tipo, id desc);

create table public.observaciones_internas (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  autor_id uuid default auth.uid() references public.perfiles (id) on delete set null,
  texto text not null check (length(trim(texto)) between 1 and 2000),
  creado_en timestamptz not null default now()
);
create index observaciones_socio_idx on public.observaciones_internas (socio_id, creado_en desc);

-- ───────────── Membresías y pagos ─────────────
create table public.planes (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) between 2 and 80),
  publico text not null default 'general' check (publico in ('general', 'estudiante')),
  precio integer not null check (precio >= 0),
  duracion integer not null default 1 check (duracion between 1 and 365),
  duracion_unidad text not null default 'mes' check (duracion_unidad in ('dia', 'mes')),
  servicios text[] not null default '{}',
  incluye_entrenamiento boolean not null default false,
  incluye_nutricion boolean not null default false,
  activo boolean not null default true,
  orden integer not null default 0,
  creado_en timestamptz not null default now()
);

-- Copia nombre, precio y servicios: cambiar un plan no altera contratos pasados.
create table public.membresias (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  plan_id uuid references public.planes (id) on delete set null,
  plan_nombre text not null,
  precio integer not null check (precio >= 0),
  servicios text[] not null default '{}',
  incluye_entrenamiento boolean not null default false,
  incluye_nutricion boolean not null default false,
  contratada_el date not null default public.hoy(),
  inicia_el date not null,
  vence_el date not null, -- último día válido (inclusive)
  renovacion_de uuid references public.membresias (id) on delete set null,
  suspendida_el date,
  anulada_en timestamptz,
  observaciones text check (length(observaciones) <= 1000),
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  check (vence_el >= inicia_el)
);
create index membresias_socio_idx on public.membresias (socio_id, vence_el desc);
create index membresias_vence_idx on public.membresias (vence_el) where anulada_en is null;

create table public.pagos (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  membresia_id uuid references public.membresias (id) on delete set null,
  monto integer not null check (monto > 0),
  medio public.medio_pago not null,
  estado public.estado_pago not null default 'pagado',
  fecha date not null default public.hoy(),
  nota text check (length(nota) <= 500),
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index pagos_socio_idx on public.pagos (socio_id, fecha desc);
create index pagos_fecha_idx on public.pagos (fecha);
create index pagos_membresia_idx on public.pagos (membresia_id);

-- ───────────── Nutrición ─────────────
create table public.planes_nutricion (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) between 2 and 120),
  objetivo text check (length(objetivo) <= 500),
  inicia_el date not null,
  termina_el date,
  origen public.origen_plan not null default 'formulario',
  pdf_path text,
  hidratacion text check (length(hidratacion) <= 1000),
  observaciones text check (length(observaciones) <= 3000),
  estado public.estado_plan not null default 'borrador',
  publicado_en timestamptz,
  version integer not null default 0, -- sube en cada publicación
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (termina_el is null or termina_el >= inicia_el),
  check (estado = 'borrador' or origen = 'formulario' or pdf_path is not null)
);
create index planes_nutricion_socio_idx on public.planes_nutricion (socio_id, estado, inicia_el desc);

create table public.comidas (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.planes_nutricion (id) on delete cascade,
  tipo text not null check (tipo in ('desayuno', 'colacion_manana', 'almuerzo', 'colacion_tarde', 'cena')),
  hora time,
  alimentos jsonb not null default '[]' check (jsonb_typeof(alimentos) = 'array'), -- [{alimento, cantidad}]
  nota text check (length(nota) <= 1000),
  unique (plan_id, tipo)
);

-- ───────────── Entrenamiento ─────────────
create table public.rutinas (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) between 2 and 120),
  objetivo text check (length(objetivo) <= 500),
  nivel public.nivel_dificultad not null default 'inicial',
  inicia_el date not null,
  termina_el date,
  origen public.origen_plan not null default 'formulario',
  pdf_path text,
  observaciones text check (length(observaciones) <= 3000),
  estado public.estado_plan not null default 'borrador',
  publicado_en timestamptz,
  version integer not null default 0,
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  check (termina_el is null or termina_el >= inicia_el),
  check (estado = 'borrador' or origen = 'formulario' or pdf_path is not null)
);
create index rutinas_socio_idx on public.rutinas (socio_id, estado, inicia_el desc);

create table public.ejercicios (
  id uuid primary key default gen_random_uuid(),
  rutina_id uuid not null references public.rutinas (id) on delete cascade,
  dia smallint not null check (dia between 1 and 7), -- 1 = lunes
  orden smallint not null default 0,
  grupo_muscular text check (length(grupo_muscular) <= 80),
  nombre text not null check (length(trim(nombre)) between 2 and 120),
  series smallint not null default 3 check (series between 1 and 20),
  repeticiones text not null default '12' check (length(repeticiones) <= 30),
  peso_recomendado text check (length(peso_recomendado) <= 40),
  descanso_seg smallint check (descanso_seg between 0 and 900),
  media_url text check (media_url is null or media_url ~ '^https://'),
  nota text check (length(nota) <= 1000),
  activo boolean not null default true -- false: se quitó de la rutina, pero conserva registros
);
create index ejercicios_rutina_idx on public.ejercicios (rutina_id, dia, orden);

create table public.registros_entrenamiento (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  rutina_id uuid not null references public.rutinas (id) on delete cascade,
  ejercicio_id uuid not null references public.ejercicios (id) on delete cascade,
  ejercicio_nombre text not null default '',
  fecha date not null default public.hoy(),
  completado boolean not null default false,
  peso_kg numeric(6,2) check (peso_kg between 0 and 999),
  repeticiones text check (length(repeticiones) <= 60),
  actualizado_en timestamptz not null default now(),
  unique (socio_id, ejercicio_id, fecha)
);
create index registros_socio_idx on public.registros_entrenamiento (socio_id, fecha desc);
create index registros_rutina_idx on public.registros_entrenamiento (rutina_id, fecha);

-- ───────────── Progreso físico ─────────────
create table public.mediciones (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  fecha date not null default public.hoy(),
  peso_kg numeric(5,2) check (peso_kg between 20 and 400),
  estatura_cm numeric(5,1) check (estatura_cm between 80 and 250),
  cintura_cm numeric(5,1) check (cintura_cm between 20 and 300),
  cadera_cm numeric(5,1) check (cadera_cm between 20 and 300),
  pecho_cm numeric(5,1) check (pecho_cm between 20 and 300),
  brazo_cm numeric(5,1) check (brazo_cm between 10 and 100),
  muslo_cm numeric(5,1) check (muslo_cm between 10 and 150),
  grasa_pct numeric(4,1) check (grasa_pct between 1 and 75),
  evaluacion text check (length(evaluacion) <= 3000),
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now()
);
create index mediciones_socio_idx on public.mediciones (socio_id, fecha);

create table public.objetivos (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  titulo text not null check (length(trim(titulo)) between 2 and 200),
  fecha_meta date,
  logrado_el date,
  creado_en timestamptz not null default now()
);
create index objetivos_socio_idx on public.objetivos (socio_id);

create table public.fotos_progreso (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  path text not null unique,
  fecha date not null default public.hoy(),
  creado_en timestamptz not null default now()
);
create index fotos_progreso_socio_idx on public.fotos_progreso (socio_id, fecha desc);

-- ───────────── Contenido del gimnasio ─────────────
create table public.ajustes (
  id smallint primary key default 1 check (id = 1),
  nombre text not null,
  direccion text, referencia text, ciudad text, mapa_url text,
  telefono text, whatsapp text check (whatsapp ~ '^[0-9]{8,15}$'), email text,
  instagram text, facebook text, tiktok text,
  horarios jsonb not null default '[]' check (jsonb_typeof(horarios) = 'array'), -- [{dias, hora}]
  galeria text[] not null default '{}',
  dias_recordatorio integer[] not null default '{7,3,1}'
    check (array_length(dias_recordatorio, 1) <= 10 and 0 < all (dias_recordatorio) and 90 >= all (dias_recordatorio)),
  dias_por_vencer integer not null default 7 check (dias_por_vencer between 1 and 60),
  hora_recordatorio smallint not null default 10 check (hora_recordatorio between 0 and 23),
  version_privacidad text not null default '2026-12'
);

create table public.entrenadores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) between 2 and 120),
  especialidad text check (length(especialidad) <= 160),
  descripcion text check (length(descripcion) <= 1000),
  foto_path text,
  activo boolean not null default true,
  orden integer not null default 0
);

create table public.publicaciones (
  id uuid primary key default gen_random_uuid(),
  tipo public.tipo_publicacion not null,
  titulo text not null check (length(trim(titulo)) between 2 and 120),
  texto text check (length(texto) <= 4000),
  imagen_path text,
  destacada boolean not null default false,
  visible_desde date not null default public.hoy(),
  visible_hasta date,
  publicada_en timestamptz, -- null = borrador
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now(),
  check (visible_hasta is null or visible_hasta >= visible_desde)
);
create index publicaciones_idx on public.publicaciones (publicada_en desc);

-- ───────────── Notificaciones ─────────────
create table public.envios (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  cuerpo text not null,
  audiencia jsonb not null,
  destinatarios integer not null default 0,
  creado_por uuid default auth.uid() references public.perfiles (id) on delete set null,
  creado_en timestamptz not null default now()
);

create table public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  tipo text not null,
  titulo text not null,
  cuerpo text not null,
  url text not null default '/notificaciones/' check (url ~ '^/[^/]' or url = '/'),
  clave text not null, -- evita duplicados: el mismo evento no puede generar dos avisos
  envio_id uuid references public.envios (id) on delete set null,
  leida_en timestamptz,
  push_estado text not null default 'pendiente' check (push_estado in ('pendiente', 'enviando', 'enviada', 'sin_dispositivo', 'error')),
  push_intentos smallint not null default 0,
  push_tomada_en timestamptz,
  creado_en timestamptz not null default now(),
  unique (socio_id, clave)
);
create index notificaciones_socio_idx on public.notificaciones (socio_id, creado_en desc);
create index notificaciones_push_idx on public.notificaciones (creado_en) where push_estado in ('pendiente', 'enviando');

create table public.suscripciones_push (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  endpoint text not null unique check (endpoint ~ '^https://'),
  p256dh text not null,
  auth text not null,
  dispositivo text check (length(dispositivo) <= 300),
  creado_en timestamptz not null default now(),
  ultimo_envio timestamptz
);
create index suscripciones_usuario_idx on public.suscripciones_push (usuario_id);

-- ───────────── Auditoría ─────────────
create table public.auditoria (
  id bigint generated always as identity primary key,
  actor_id uuid, -- sin FK: el registro sobrevive a la cuenta
  actor_nombre text,
  accion text not null,
  tabla text not null,
  registro_id text,
  socio_id uuid,
  campos text[],
  detalle jsonb,
  creado_en timestamptz not null default now()
);
create index auditoria_fecha_idx on public.auditoria (creado_en desc);
