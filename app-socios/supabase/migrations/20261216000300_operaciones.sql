-- DeltaFit · 3/4 · Operaciones del servidor: cada una valida permisos y se ejecuta completa o no se ejecuta
create function public.exigir_admin() returns void
language plpgsql stable set search_path = '' as $$
begin
  if not public.es_admin() then
    raise exception 'Solo un administrador puede hacer esto' using errcode = '42501';
  end if;
end $$;

-- ───────────── Estado de membresías ─────────────
-- Último día cubierto contando renovaciones seguidas.
create function public.cobertura_hasta(p_socio uuid, p_desde date) returns date
language plpgsql stable set search_path = '' as $$
declare v_fin date := p_desde; v_sig date;
begin
  loop
    select max(vence_el) into v_sig from public.membresias
      where socio_id = p_socio and anulada_en is null and suspendida_el is null
        and inicia_el <= v_fin + 1 and vence_el > v_fin;
    exit when v_sig is null;
    v_fin := v_sig;
  end loop;
  return v_fin;
end $$;

create view public.membresias_detalle with (security_invoker = true) as
select m.*, c.cubierta_hasta,
  case
    when m.anulada_en is not null then 'anulada'
    when m.suspendida_el is not null then 'suspendida'
    when m.inicia_el > public.hoy() then 'programada'
    when m.vence_el < public.hoy() then 'vencida'
    when c.cubierta_hasta - public.hoy() <= (select dias_por_vencer from public.ajustes where id = 1) then 'por_vencer'
    else 'activa'
  end as estado,
  -- suspendida: los días quedan congelados. El día de vencimiento cuenta como 0 restantes.
  greatest(0, case when m.suspendida_el is not null then m.vence_el - m.suspendida_el
    else c.cubierta_hasta - public.hoy() end) as dias_restantes,
  coalesce(p.pagado, 0)::integer as pagado,
  case when m.precio = 0 or coalesce(p.pagado, 0) >= m.precio then 'pagado'
    when coalesce(p.pagado, 0) > 0 then 'parcial' else 'pendiente' end as estado_pago,
  p.medio as medio_pago
from public.membresias m
cross join lateral (select public.cobertura_hasta(m.socio_id, m.vence_el) as cubierta_hasta) c
left join lateral (
  select sum(monto) filter (where estado = 'pagado') as pagado, (array_agg(medio order by fecha desc, creado_en desc))[1] as medio
  from public.pagos where membresia_id = m.id and estado <> 'anulado') p on true;

-- Una fila por socio con la membresía que importa hoy: vigente > próxima > última vencida.
create view public.resumen_socios with (security_invoker = true) as
select p.id, p.nombre, p.email, p.telefono, p.foto_path, p.activo, p.creado_en,
  m.id as membresia_id, m.plan_id, m.plan_nombre, m.precio, m.servicios, m.incluye_entrenamiento, m.incluye_nutricion,
  m.inicia_el, m.cubierta_hasta as vence_el, m.dias_restantes, m.estado_pago, coalesce(m.estado, 'sin_plan') as estado
from public.perfiles p
left join lateral (
  select * from public.membresias_detalle d where d.socio_id = p.id and d.anulada_en is null
  order by (case when d.estado = 'vencida' then 2 when d.estado = 'programada' then 1 else 0 end),
    (case when d.estado = 'vencida' then null else d.inicia_el end), d.vence_el desc
  limit 1) m on true
where p.rol = 'socio';

-- ───────────── Avisos ─────────────
create function public.notificar(p_socio uuid, p_tipo text, p_titulo text, p_cuerpo text, p_url text, p_clave text, p_envio uuid default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.notificaciones (socio_id, tipo, titulo, cuerpo, url, clave, envio_id)
  values (p_socio, p_tipo, p_titulo, p_cuerpo, p_url, p_clave, p_envio)
  on conflict (socio_id, clave) do nothing
$$;

-- ───────────── Contratar y renovar ─────────────
create function public.contratar_plan(
  p_socio uuid, p_plan uuid, p_inicia date default null, p_vence date default null, p_precio integer default null,
  p_contratada date default null, p_observaciones text default null,
  p_pago_monto integer default null, p_pago_medio public.medio_pago default null, p_pago_estado public.estado_pago default 'pagado'
) returns uuid language plpgsql security definer set search_path = '' as $$
declare v_plan public.planes; v_previa public.membresias; v_inicia date; v_vence date; v_id uuid;
begin
  perform public.exigir_admin();
  -- Bloquea al socio: dos clics seguidos no crean dos contratos encima.
  perform 1 from public.perfiles where id = p_socio and rol = 'socio' for update;
  if not found then raise exception 'El socio no existe' using errcode = 'P0002'; end if;
  select * into v_plan from public.planes where id = p_plan;
  if not found then raise exception 'El plan no existe' using errcode = 'P0002'; end if;

  select * into v_previa from public.membresias where socio_id = p_socio and anulada_en is null order by vence_el desc limit 1;
  if v_previa.suspendida_el is not null then
    raise exception 'La membresía está suspendida. Reactívala antes de renovar.' using errcode = '22023';
  end if;
  v_inicia := coalesce(p_inicia, greatest(public.hoy(), v_previa.vence_el + 1), public.hoy());
  v_vence := coalesce(p_vence, (v_inicia + make_interval(
    months => case when v_plan.duracion_unidad = 'mes' then v_plan.duracion else 0 end,
    days => case when v_plan.duracion_unidad = 'dia' then v_plan.duracion else 0 end))::date - 1);
  if v_vence < v_inicia then raise exception 'El vencimiento no puede ser anterior al inicio' using errcode = '22023'; end if;
  if exists (select 1 from public.membresias where socio_id = p_socio and anulada_en is null
      and inicia_el <= v_vence and vence_el >= v_inicia) then
    raise exception 'Las fechas se cruzan con otra membresía del socio' using errcode = '22023';
  end if;

  insert into public.membresias (socio_id, plan_id, plan_nombre, precio, servicios, incluye_entrenamiento, incluye_nutricion,
    contratada_el, inicia_el, vence_el, renovacion_de, observaciones)
  values (p_socio, v_plan.id, v_plan.nombre || case when v_plan.publico = 'estudiante' then ' · Estudiante' else '' end,
    coalesce(p_precio, v_plan.precio), v_plan.servicios, v_plan.incluye_entrenamiento, v_plan.incluye_nutricion,
    coalesce(p_contratada, public.hoy()), v_inicia, v_vence, v_previa.id, nullif(trim(p_observaciones), ''))
  returning id into v_id;

  if p_pago_monto is not null then
    if p_pago_medio is null then raise exception 'Falta el medio de pago' using errcode = '22023'; end if;
    insert into public.pagos (socio_id, membresia_id, monto, medio, estado) values (p_socio, v_id, p_pago_monto, p_pago_medio, p_pago_estado);
  end if;

  if v_previa.id is not null then
    perform public.notificar(p_socio, 'renovacion', 'Renovación exitosa',
      'Tu ' || v_plan.nombre || ' está vigente hasta el ' || to_char(v_vence, 'DD/MM/YYYY') || '.', '/mi-plan/', 'renovacion:' || v_id);
  else
    perform public.notificar(p_socio, 'membresia', 'Te damos la bienvenida a Delta Fit',
      'Tu ' || v_plan.nombre || ' está vigente hasta el ' || to_char(v_vence, 'DD/MM/YYYY') || '.', '/mi-plan/', 'alta:' || v_id);
  end if;
  return v_id;
end $$;

create function public.suspender_membresia(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_admin();
  update public.membresias set suspendida_el = public.hoy()
    where id = p_id and suspendida_el is null and anulada_en is null and public.hoy() between inicia_el and vence_el;
  if not found then raise exception 'Solo se puede suspender una membresía vigente' using errcode = '22023'; end if;
end $$;

-- Al reactivar se devuelven los días que estuvo detenida (y se corren las renovaciones ya pagadas).
create function public.reactivar_membresia(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v public.membresias; v_dias integer;
begin
  perform public.exigir_admin();
  select * into v from public.membresias where id = p_id and suspendida_el is not null and anulada_en is null for update;
  if not found then raise exception 'La membresía no está suspendida' using errcode = '22023'; end if;
  v_dias := public.hoy() - v.suspendida_el;
  update public.membresias set suspendida_el = null, vence_el = vence_el + v_dias where id = p_id;
  update public.membresias set inicia_el = inicia_el + v_dias, vence_el = vence_el + v_dias
    where socio_id = v.socio_id and anulada_en is null and inicia_el > v.vence_el;
end $$;

create function public.anular_membresia(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_admin();
  update public.membresias set anulada_en = now() where id = p_id and anulada_en is null;
  if not found then raise exception 'La membresía ya estaba anulada' using errcode = '22023'; end if;
end $$;

-- ───────────── Nutrición ─────────────
create function public.guardar_nutricion(p jsonb, p_publicar boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid := (p ->> 'id')::uuid; v_socio uuid := (p ->> 'socio_id')::uuid; v public.planes_nutricion; c jsonb;
begin
  perform public.exigir_admin();
  if v_id is not null then
    select * into v from public.planes_nutricion where id = v_id for update;
    if not found then raise exception 'El plan no existe' using errcode = 'P0002'; end if;
    v_socio := v.socio_id;
    if v.estado = 'archivado' then raise exception 'Un plan del historial no se edita. Duplícalo.' using errcode = '22023'; end if;
    if v.estado = 'publicado' and not p_publicar then
      raise exception 'Este plan ya está publicado: guarda publicando los cambios' using errcode = '22023';
    end if;
  else
    if not exists (select 1 from public.perfiles where id = v_socio and rol = 'socio') then
      raise exception 'El socio no existe' using errcode = 'P0002';
    end if;
    insert into public.planes_nutricion (socio_id, nombre, inicia_el) values (v_socio, p ->> 'nombre', (p ->> 'inicia_el')::date)
      returning id into v_id;
  end if;
  if p ->> 'pdf_path' is not null and split_part(p ->> 'pdf_path', '/', 1) <> v_socio::text then
    raise exception 'El documento no corresponde a este socio' using errcode = '42501';
  end if;
  if p_publicar and p ->> 'origen' = 'pdf' and p ->> 'pdf_path' is null then
    raise exception 'Falta cargar el PDF' using errcode = '22023';
  end if;
  if p_publicar and p ->> 'origen' = 'formulario' and not exists (
      select 1 from jsonb_array_elements(coalesce(p -> 'comidas', '[]')) x where jsonb_array_length(x -> 'alimentos') > 0) then
    raise exception 'Agrega al menos un alimento antes de publicar' using errcode = '22023';
  end if;

  update public.planes_nutricion set
    nombre = p ->> 'nombre', objetivo = nullif(p ->> 'objetivo', ''), inicia_el = (p ->> 'inicia_el')::date,
    termina_el = nullif(p ->> 'termina_el', '')::date, origen = (p ->> 'origen')::public.origen_plan, pdf_path = p ->> 'pdf_path',
    hidratacion = nullif(p ->> 'hidratacion', ''), observaciones = nullif(p ->> 'observaciones', ''),
    estado = case when p_publicar then 'publicado' else 'borrador' end::public.estado_plan,
    publicado_en = case when p_publicar then now() end,
    version = version + p_publicar::int, actualizado_en = now()
  where id = v_id returning * into v;

  delete from public.comidas where plan_id = v_id;
  for c in select * from jsonb_array_elements(coalesce(p -> 'comidas', '[]')) loop
    insert into public.comidas (plan_id, tipo, hora, alimentos, nota)
    values (v_id, c ->> 'tipo', nullif(c ->> 'hora', '')::time, coalesce(c -> 'alimentos', '[]'), nullif(c ->> 'nota', ''));
  end loop;

  if p_publicar then
    update public.planes_nutricion set estado = 'archivado', actualizado_en = now()
      where socio_id = v_socio and estado = 'publicado' and id <> v_id;
    perform public.notificar(v_socio, 'nutricion',
      case when v.version = 1 then 'Tienes un nuevo plan nutricional' else 'Tu plan nutricional fue actualizado' end,
      v.nombre, '/nutricion/', 'nutricion:' || v_id || ':' || v.version);
  end if;
  return v_id;
end $$;

-- ───────────── Entrenamiento ─────────────
-- p_socios: crea una copia independiente para cada uno. Con p.id se edita esa rutina y p_socios se ignora.
create function public.guardar_rutina(p jsonb, p_socios uuid[], p_publicar boolean) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare v_ids uuid[] := '{}'; v_id uuid; v_socio uuid; v public.rutinas; e jsonb; v_ej uuid; v_vistos uuid[]; v_pdf text;
  v_edita boolean := p ->> 'id' is not null;
begin
  perform public.exigir_admin();
  if v_edita then
    select * into v from public.rutinas where id = (p ->> 'id')::uuid for update;
    if not found then raise exception 'La rutina no existe' using errcode = 'P0002'; end if;
    if v.estado = 'archivado' then raise exception 'Una rutina del historial no se edita. Duplícala.' using errcode = '22023'; end if;
    if v.estado = 'publicado' and not p_publicar then
      raise exception 'Esta rutina ya está publicada: guarda publicando los cambios' using errcode = '22023';
    end if;
    p_socios := array[v.socio_id];
  end if;
  if coalesce(array_length(p_socios, 1), 0) = 0 then raise exception 'Elige al menos un socio' using errcode = '22023'; end if;
  if p_publicar and p ->> 'origen' = 'formulario' and jsonb_array_length(coalesce(p -> 'ejercicios', '[]')) = 0 then
    raise exception 'Agrega al menos un ejercicio antes de publicar' using errcode = '22023';
  end if;

  foreach v_socio in array (select array_agg(distinct s) from unnest(p_socios) s) loop
    if v_edita then v_id := v.id;
    else
      if not exists (select 1 from public.perfiles where id = v_socio and rol = 'socio') then
        raise exception 'El socio no existe' using errcode = 'P0002';
      end if;
      insert into public.rutinas (socio_id, nombre, inicia_el) values (v_socio, p ->> 'nombre', (p ->> 'inicia_el')::date) returning id into v_id;
    end if;
    v_pdf := p -> 'pdf_paths' ->> v_socio::text;
    if v_pdf is not null and split_part(v_pdf, '/', 1) <> v_socio::text then
      raise exception 'El documento no corresponde a este socio' using errcode = '42501';
    end if;
    if p_publicar and p ->> 'origen' = 'pdf' and v_pdf is null then raise exception 'Falta cargar el PDF' using errcode = '22023'; end if;

    update public.rutinas set
      nombre = p ->> 'nombre', objetivo = nullif(p ->> 'objetivo', ''), nivel = (p ->> 'nivel')::public.nivel_dificultad,
      inicia_el = (p ->> 'inicia_el')::date, termina_el = nullif(p ->> 'termina_el', '')::date,
      origen = (p ->> 'origen')::public.origen_plan, pdf_path = v_pdf, observaciones = nullif(p ->> 'observaciones', ''),
      estado = case when p_publicar then 'publicado' else 'borrador' end::public.estado_plan,
      publicado_en = case when p_publicar then coalesce(publicado_en, now()) end,
      version = version + p_publicar::int, actualizado_en = now()
    where id = v_id returning * into v;

    v_vistos := '{}';
    for e in select * from jsonb_array_elements(coalesce(p -> 'ejercicios', '[]')) loop
      v_ej := case when v_edita then (e ->> 'id')::uuid end;
      if v_ej is not null then
        update public.ejercicios set dia = (e ->> 'dia')::smallint, orden = (e ->> 'orden')::smallint, grupo_muscular = nullif(e ->> 'grupo_muscular', ''),
          nombre = e ->> 'nombre', series = (e ->> 'series')::smallint, repeticiones = e ->> 'repeticiones',
          peso_recomendado = nullif(e ->> 'peso_recomendado', ''), descanso_seg = (e ->> 'descanso_seg')::smallint,
          media_url = nullif(e ->> 'media_url', ''), nota = nullif(e ->> 'nota', ''), activo = true
        where id = v_ej and rutina_id = v_id;
        if not found then raise exception 'El ejercicio no pertenece a esta rutina' using errcode = '42501'; end if;
      else
        insert into public.ejercicios (rutina_id, dia, orden, grupo_muscular, nombre, series, repeticiones, peso_recomendado, descanso_seg, media_url, nota)
        values (v_id, (e ->> 'dia')::smallint, (e ->> 'orden')::smallint, nullif(e ->> 'grupo_muscular', ''), e ->> 'nombre',
          (e ->> 'series')::smallint, e ->> 'repeticiones', nullif(e ->> 'peso_recomendado', ''), (e ->> 'descanso_seg')::smallint,
          nullif(e ->> 'media_url', ''), nullif(e ->> 'nota', '')) returning id into v_ej;
      end if;
      v_vistos := v_vistos || v_ej;
    end loop;
    -- Lo que se quitó: se borra si nadie lo usó; si tiene registros, se oculta para conservar el historial.
    delete from public.ejercicios x where x.rutina_id = v_id and x.id <> all (v_vistos)
      and not exists (select 1 from public.registros_entrenamiento r where r.ejercicio_id = x.id);
    update public.ejercicios set activo = false where rutina_id = v_id and id <> all (v_vistos);

    if p_publicar then
      update public.rutinas set estado = 'archivado', actualizado_en = now()
        where socio_id = v_socio and estado = 'publicado' and id <> v_id;
      perform public.notificar(v_socio, 'entrenamiento',
        case when v.version = 1 then 'Tienes una nueva rutina' else 'Tu rutina fue actualizada' end,
        v.nombre, '/entrenamiento/', 'rutina:' || v_id || ':' || v.version);
    end if;
    v_ids := v_ids || v_id;
  end loop;
  return v_ids;
end $$;

create function public.archivar_plan(p_tipo text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.exigir_admin();
  if p_tipo = 'nutricion' then
    update public.planes_nutricion set estado = 'archivado', actualizado_en = now() where id = p_id and estado = 'publicado';
  elsif p_tipo = 'rutina' then
    update public.rutinas set estado = 'archivado', actualizado_en = now() where id = p_id and estado = 'publicado';
  else raise exception 'Tipo no válido' using errcode = '22023'; end if;
  if not found then raise exception 'Solo se archiva un plan publicado' using errcode = '22023'; end if;
end $$;

-- Cumplimiento: ejercicios completados sobre programados (esta semana y desde el inicio de la rutina).
create function public.cumplimiento(p_rutina uuid) returns jsonb
language sql stable set search_path = '' as $$
  with r as (
    select id, greatest(inicia_el, (publicado_en at time zone 'America/Santiago')::date) as desde,
      least(public.hoy(), coalesce(termina_el, public.hoy())) as hasta,
      date_trunc('week', public.hoy()::timestamp)::date as lunes
    from public.rutinas where id = p_rutina),
  prog as (
    select count(*) as total from r, generate_series(r.desde::timestamp, r.hasta::timestamp, '1 day') g
      join public.ejercicios e on e.rutina_id = p_rutina and e.activo and e.dia = extract(isodow from g)),
  hechos as (
    select count(*) as total, count(*) filter (where x.fecha >= r.lunes) as semana
    from public.registros_entrenamiento x, r where x.rutina_id = p_rutina and x.completado)
  select jsonb_build_object(
    'semana_programados', (select count(*) from public.ejercicios where rutina_id = p_rutina and activo),
    'semana_hechos', (select semana from hechos),
    'total_programados', (select total from prog), 'total_hechos', (select total from hechos))
$$;

-- ───────────── Contenido y envíos ─────────────
create function public.publicar(p_id uuid, p_notificar boolean) returns integer
language plpgsql security definer set search_path = '' as $$
declare v public.publicaciones; v_n integer := 0;
begin
  perform public.exigir_admin();
  update public.publicaciones set publicada_en = coalesce(publicada_en, now()) where id = p_id returning * into v;
  if not found then raise exception 'La publicación no existe' using errcode = 'P0002'; end if;
  if p_notificar then
    insert into public.notificaciones (socio_id, tipo, titulo, cuerpo, url, clave)
      select id, v.tipo::text, v.titulo, coalesce(nullif(left(v.texto, 160), ''), 'Revisa el detalle en la app.'), '/novedad/?id=' || v.id, 'pub:' || v.id
      from public.perfiles where rol = 'socio' and activo
    on conflict (socio_id, clave) do nothing;
    get diagnostics v_n = row_count;
  end if;
  return v_n;
end $$;

create function public.destinatarios(p_audiencia jsonb) returns setof uuid
language plpgsql stable security definer set search_path = '' as $$
begin
  perform public.exigir_admin();
  return query select s.id from public.resumen_socios s where s.activo and case p_audiencia ->> 'tipo'
    when 'todos' then true
    when 'socios' then s.id::text in (select jsonb_array_elements_text(p_audiencia -> 'socios'))
    when 'plan' then s.plan_id = (p_audiencia ->> 'plan_id')::uuid and s.estado in ('activa', 'por_vencer', 'suspendida')
    when 'por_vencer' then s.estado = 'por_vencer'
    when 'vencidos' then s.estado = 'vencida'
    else false end;
end $$;

create function public.contar_destinatarios(p_audiencia jsonb) returns integer
language sql stable set search_path = '' as $$ select count(*)::integer from public.destinatarios(p_audiencia) $$;

-- p_id lo genera la pantalla una vez por formulario: reenviar el mismo no duplica avisos.
create function public.enviar_notificacion(p_id uuid, p_titulo text, p_cuerpo text, p_audiencia jsonb, p_url text default '/notificaciones/')
returns integer language plpgsql security definer set search_path = '' as $$
declare v_n integer;
begin
  perform public.exigir_admin();
  if length(trim(p_titulo)) not between 2 and 80 or length(trim(p_cuerpo)) not between 2 and 500 then
    raise exception 'Revisa el largo del título (80) y del mensaje (500)' using errcode = '22023';
  end if;
  insert into public.envios (id, titulo, cuerpo, audiencia) values (p_id, trim(p_titulo), trim(p_cuerpo), p_audiencia) on conflict (id) do nothing;
  if not found then return (select destinatarios from public.envios where id = p_id); end if;
  insert into public.notificaciones (socio_id, tipo, titulo, cuerpo, url, clave, envio_id)
    select d, 'mensaje', trim(p_titulo), trim(p_cuerpo), p_url, 'envio:' || p_id, p_id from public.destinatarios(p_audiencia) d;
  get diagnostics v_n = row_count;
  if v_n = 0 then raise exception 'Ese grupo no tiene socios activos' using errcode = '22023'; end if;
  update public.envios set destinatarios = v_n where id = p_id;
  return v_n;
end $$;

-- ───────────── Recordatorios de vencimiento ─────────────
-- Se ejecuta cada hora; la clave única hace que cada aviso salga una sola vez.
create function public.generar_recordatorios(p_forzar boolean default false) returns integer
language plpgsql security definer set search_path = '' as $$
declare a public.ajustes; s record; v_antes bigint; v_hoy date := public.hoy();
begin
  select * into a from public.ajustes where id = 1;
  if not p_forzar and extract(hour from now() at time zone 'America/Santiago') not between a.hora_recordatorio and 21 then return 0; end if;
  select count(*) into v_antes from public.notificaciones;
  for s in select * from public.resumen_socios where activo loop
    if s.estado in ('activa', 'por_vencer') and s.dias_restantes = any (a.dias_recordatorio) then
      perform public.notificar(s.id, 'vencimiento',
        'Tu plan vence en ' || s.dias_restantes || case when s.dias_restantes = 1 then ' día' else ' días' end,
        'Tu ' || s.plan_nombre || ' vence el ' || to_char(s.vence_el, 'DD/MM/YYYY') || '. Renueva para seguir entrenando.',
        '/mi-plan/', 'vence:' || s.membresia_id || ':' || s.vence_el || ':' || s.dias_restantes);
    elsif s.estado = 'vencida' and v_hoy - s.vence_el between 1 and 5 then
      perform public.notificar(s.id, 'vencida', 'Tu membresía venció',
        'Tu ' || s.plan_nombre || ' venció el ' || to_char(s.vence_el, 'DD/MM/YYYY') || '. Renuévala cuando quieras.',
        '/mi-plan/', 'vencida:' || s.membresia_id || ':' || s.vence_el);
    end if;
  end loop;
  return (select count(*) from public.notificaciones) - v_antes;
end $$;

-- ───────────── Dispositivos push ─────────────
-- Un mismo teléfono pertenece a la última cuenta que activó avisos en él.
create function public.guardar_suscripcion(p_endpoint text, p_p256dh text, p_auth text, p_dispositivo text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_activo() then raise exception 'Inicia sesión' using errcode = '42501'; end if;
  insert into public.suscripciones_push (usuario_id, endpoint, p256dh, auth, dispositivo)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_dispositivo, 300))
  on conflict (endpoint) do update set usuario_id = excluded.usuario_id, p256dh = excluded.p256dh, auth = excluded.auth, dispositivo = excluded.dispositivo;
end $$;

-- Entrega un lote al emisor y lo marca: dos ejecuciones simultáneas nunca toman el mismo aviso.
create function public.tomar_push(p_limite integer default 100)
returns table (id uuid, socio_id uuid, titulo text, cuerpo text, url text)
language plpgsql security definer set search_path = '' as $$
begin
  update public.notificaciones n set push_estado = 'error'
    where n.push_estado in ('pendiente', 'enviando') and (n.push_intentos >= 3 or n.creado_en < now() - interval '1 day')
      and (n.push_tomada_en is null or n.push_tomada_en < now() - interval '5 minutes');
  return query update public.notificaciones n
    set push_estado = 'enviando', push_intentos = n.push_intentos + 1, push_tomada_en = now()
    where n.id in (select x.id from public.notificaciones x
      where x.push_intentos < 3 and ((x.push_estado = 'pendiente' and (x.push_tomada_en is null or x.push_tomada_en < now() - interval '1 minute'))
        or (x.push_estado = 'enviando' and x.push_tomada_en < now() - interval '5 minutes'))
      order by x.creado_en limit p_limite for update skip locked)
    returning n.id, n.socio_id, n.titulo, n.cuerpo, n.url;
end $$;

-- ───────────── Indicadores ─────────────
create function public.indicadores() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_mes date := date_trunc('month', public.hoy()::timestamp)::date;
begin
  perform public.exigir_admin();
  return (with s as materialized (select * from public.resumen_socios),
    meses as (select generate_series(v_mes - interval '11 months', v_mes, '1 month')::date as mes)
  select jsonb_build_object(
    'socios', (select count(*) from s),
    'activos', (select count(*) from s where estado in ('activa', 'por_vencer')),
    'por_vencer', (select count(*) from s where estado = 'por_vencer'),
    'vencidos', (select count(*) from s where estado = 'vencida'),
    'suspendidos', (select count(*) from s where estado = 'suspendida'),
    'renovaciones_mes', (select count(*) from public.membresias where renovacion_de is not null and anulada_en is null and contratada_el >= v_mes),
    'inscripciones_mes', (select count(*) from public.membresias where renovacion_de is null and anulada_en is null and contratada_el >= v_mes),
    'ingresos_mes', (select coalesce(sum(monto), 0) from public.pagos where estado = 'pagado' and fecha >= v_mes),
    'por_cobrar', (select coalesce(sum(precio - pagado), 0) from public.membresias_detalle where anulada_en is null and pagado < precio),
    'nutricion', (select count(*) from public.planes_nutricion where estado = 'publicado'),
    'rutinas', (select count(*) from public.rutinas where estado = 'publicado'),
    'ingresos', (select jsonb_agg(jsonb_build_object('mes', mes, 'valor',
        (select coalesce(sum(monto), 0) from public.pagos where estado = 'pagado' and fecha >= mes and fecha < mes + interval '1 month')) order by mes) from meses),
    'inscripciones', (select jsonb_agg(jsonb_build_object('mes', mes, 'valor',
        (select count(*) from public.membresias where renovacion_de is null and anulada_en is null and contratada_el >= mes and contratada_el < mes + interval '1 month')) order by mes) from meses),
    'por_plan', (select coalesce(jsonb_agg(jsonb_build_object('plan', plan_nombre, 'valor', n) order by n desc), '[]')
      from (select plan_nombre, count(*) n from s where estado in ('activa', 'por_vencer') group by 1) t)));
end $$;

-- ───────────── Datos públicos (para que la web lea precios y horarios desde aquí) ─────────────
create function public.info_publica() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'gimnasio', (select to_jsonb(a) - '{id,dias_recordatorio,dias_por_vencer,hora_recordatorio}'::text[] from public.ajustes a where id = 1),
    'planes', (select coalesce(jsonb_agg(jsonb_build_object('nombre', nombre, 'publico', publico, 'precio', precio, 'duracion', duracion,
      'duracion_unidad', duracion_unidad, 'servicios', servicios) order by orden), '[]') from public.planes where activo))
$$;

-- ───────────── Quién puede ejecutar qué ─────────────
do $$ declare f record; begin
  for f in select p.oid::regprocedure as firma from pg_proc p where p.pronamespace = 'public'::regnamespace loop
    execute format('revoke execute on function %s from public, anon, authenticated', f.firma);
    execute format('grant execute on function %s to service_role', f.firma);
  end loop;
end $$;
grant execute on function public.hoy(), public.es_admin(), public.es_activo(), public.tiene_consentimiento(uuid, public.tipo_consentimiento),
  public.exigir_admin(), public.cobertura_hasta(uuid, date), public.cumplimiento(uuid), public.indicadores(),
  public.contratar_plan(uuid, uuid, date, date, integer, date, text, integer, public.medio_pago, public.estado_pago),
  public.suspender_membresia(uuid), public.reactivar_membresia(uuid), public.anular_membresia(uuid),
  public.guardar_nutricion(jsonb, boolean), public.guardar_rutina(jsonb, uuid[], boolean), public.archivar_plan(text, uuid),
  public.publicar(uuid, boolean), public.destinatarios(jsonb), public.contar_destinatarios(jsonb),
  public.enviar_notificacion(uuid, text, text, jsonb, text), public.guardar_suscripcion(text, text, text, text),
  public.info_publica() to authenticated;
grant execute on function public.info_publica() to anon;
grant select on public.membresias_detalle, public.resumen_socios to authenticated, service_role;
revoke all on public.membresias_detalle, public.resumen_socios from anon;
revoke insert, update, delete on public.membresias_detalle, public.resumen_socios from authenticated;

-- Nada nuevo queda abierto por defecto.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke execute on functions from public, anon;

-- ───────────── Datos iniciales (tomados de content/site.ts de la web) ─────────────
insert into public.ajustes (id, nombre, direccion, referencia, ciudad, mapa_url, telefono, whatsapp, email, instagram, horarios) values
  (1, 'Delta Fit', 'Av. 18 de Septiembre N°3731', 'Detrás del Centro de Salud Integral Chépica', 'Chépica, Chile',
   'https://www.google.com/maps/search/?api=1&query=Av.+18+de+Septiembre+3731,+Ch%C3%A9pica,+Chile',
   '+56 9 5939 4187', '56959394187', 'contacto@deltafit.cl', 'deltafitcl',
   '[{"dias":"Lunes a viernes","hora":"07:00 a 22:00"},{"dias":"Sábado","hora":"10:00 a 16:00"},{"dias":"Domingo","hora":"Cerrado"}]');

insert into public.planes (nombre, publico, precio, servicios, incluye_entrenamiento, orden) values
  ('Plan Libre', 'general',    30000, '{"Acceso libre al gimnasio","Área de musculación","Zona cardio"}', false, 1),
  ('Plan Libre', 'estudiante', 25000, '{"Acceso libre al gimnasio","Área de musculación","Zona cardio"}', false, 2),
  ('Plan con Entrenador 3x', 'general',    45000, '{"Acceso libre al gimnasio","Entrenamiento con entrenador","3 veces por semana"}', true, 3),
  ('Plan con Entrenador 3x', 'estudiante', 40000, '{"Acceso libre al gimnasio","Entrenamiento con entrenador","3 veces por semana"}', true, 4),
  ('Plan con Entrenador 4x', 'general',    50000, '{"Acceso libre al gimnasio","Entrenamiento con entrenador","4 veces por semana"}', true, 5),
  ('Plan con Entrenador 4x', 'estudiante', 45000, '{"Acceso libre al gimnasio","Entrenamiento con entrenador","4 veces por semana"}', true, 6),
  ('Plan con Entrenador 5x', 'general',    60000, '{"Acceso libre al gimnasio","Entrenamiento con entrenador","5 veces por semana"}', true, 7),
  ('Plan con Entrenador 5x', 'estudiante', 50000, '{"Acceso libre al gimnasio","Entrenamiento con entrenador","5 veces por semana"}', true, 8);
