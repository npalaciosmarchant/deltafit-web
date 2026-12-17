-- DeltaFit · 5 · Series, máximos personales, calorías aproximadas y tiempo en el gimnasio

-- ───────────── El coach define cómo se mide cada ejercicio ─────────────
alter table public.ejercicios
  add column tipo text not null default 'fuerza' check (tipo in ('fuerza', 'cardio')), -- fuerza: kg y repeticiones; cardio: minutos
  add column esfuerzo text not null default 'normal' check (esfuerzo in ('normal', 'exigente', 'maximo'));

-- ───────────── Series ─────────────
alter table public.registros_entrenamiento
  add column series jsonb not null default '[]' check (jsonb_typeof(series) = 'array' and jsonb_array_length(series) <= 30), -- [{kg, reps}] o [{min}]
  add column ejercicio_clave text not null default '',
  add column kcal numeric(6,1) not null default 0;
create index registros_clave_idx on public.registros_entrenamiento (socio_id, ejercicio_clave, fecha);

-- Mismo ejercicio aunque cambie la rutina: "Press Banca" = "press  banca".
create function public.clave_ejercicio(p text) returns text
language sql immutable set search_path = '' as
$$ select regexp_replace(translate(lower(trim(p)), 'áéíóúüñ', 'aeiouun'), '\s+', ' ', 'g') $$;
update public.registros_entrenamiento set ejercicio_clave = public.clave_ejercicio(ejercicio_nombre);

-- Calorías: MET × 3,5 × peso / 200 × minutos. MET del Compendium of Physical Activities 2024.
-- La app usa la misma fórmula (lib/entrenar.ts): si cambias una, cambia la otra.
create function public.estimar_kcal(p_tipo text, p_esfuerzo text, p_descanso integer, p_previstas integer, p_series jsonb, p_peso numeric) returns numeric
language sql immutable set search_path = '' as $$
  select round((case p_tipo when 'cardio' then case p_esfuerzo when 'maximo' then 9 when 'exigente' then 7 else 5 end
      else case p_esfuerzo when 'maximo' then 6 when 'exigente' then 5 else 3.5 end end)::numeric * 3.5 * p_peso / 200 *
    case when p_tipo = 'cardio' then (select coalesce(sum((s ->> 'min')::numeric), 0) from jsonb_array_elements(p_series) s)
      -- fuerza: 4 segundos por repetición más el descanso indicado. Sin detalle, se asumen 12 por serie.
      when jsonb_array_length(p_series) > 0 then (select sum(coalesce((s ->> 'reps')::numeric, 12) * 4 + coalesce(p_descanso, 60)) / 60 from jsonb_array_elements(p_series) s)
      else p_previstas * (48 + coalesce(p_descanso, 60)) / 60.0 end, 1)
$$;

create or replace function public.completar_registro() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record; s jsonb; v_peso numeric;
begin
  select e.*, r.socio_id, r.estado into v
    from public.ejercicios e join public.rutinas r on r.id = e.rutina_id where e.id = new.ejercicio_id;
  if v.socio_id is distinct from new.socio_id or v.estado = 'borrador' then
    raise exception 'El ejercicio no pertenece a tu rutina' using errcode = '42501';
  end if;
  if new.fecha > public.hoy() then
    raise exception 'No se puede registrar un día futuro' using errcode = '22023';
  end if;
  for s in select * from jsonb_array_elements(new.series) loop
    if coalesce((s ->> 'kg')::numeric, 0) not between 0 and 999 or coalesce((s ->> 'reps')::integer, 1) not between 1 and 500
      or coalesce((s ->> 'min')::numeric, 1) not between 0.1 and 600 or (s ->> 'reps' is null and s ->> 'min' is null) then
      raise exception 'Revisa los valores de las series' using errcode = '22023';
    end if;
  end loop;
  new.rutina_id := v.rutina_id;
  new.ejercicio_nombre := v.nombre;
  new.ejercicio_clave := public.clave_ejercicio(v.nombre);
  if jsonb_array_length(new.series) > 0 then
    select max((x ->> 'kg')::numeric), string_agg(coalesce(x ->> 'reps', (x ->> 'min') || ' min'), ', ' order by n) into new.peso_kg, new.repeticiones
      from jsonb_array_elements(new.series) with ordinality t (x, n);
  end if;
  -- Peso corporal: la última medición, solo si el socio autoriza su uso. Si no hay, 70 kg.
  if public.tiene_consentimiento(new.socio_id, 'datos_salud') then
    select peso_kg into v_peso from public.mediciones where socio_id = new.socio_id and peso_kg is not null order by fecha desc, creado_en desc limit 1;
  end if;
  new.kcal := case when new.completado or jsonb_array_length(new.series) > 0
    then public.estimar_kcal(v.tipo, v.esfuerzo, v.descanso_seg, v.series, new.series, coalesce(v_peso, 70)) else 0 end;
  new.actualizado_en := now();
  return new;
end $$;

-- ───────────── Máximos personales ─────────────
create table public.marcas (
  registro_id uuid primary key references public.registros_entrenamiento (id) on delete cascade,
  socio_id uuid not null references public.perfiles (id) on delete cascade,
  ejercicio_nombre text not null,
  tipo text not null check (tipo in ('peso', 'repeticiones')),
  kg numeric(6,2) not null,
  reps integer not null,
  anterior_kg numeric(6,2) not null,
  anterior_reps integer not null,
  fecha date not null
);
create index marcas_socio_idx on public.marcas (socio_id, fecha desc);

-- Compara con los días anteriores del mismo ejercicio. La primera vez es la referencia, no un máximo.
-- Se recalcula en cada cambio: si el socio corrige un error, el máximo falso desaparece.
create function public.calcular_marca() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v public.marcas; v_max numeric; v_txt text;
begin
  delete from public.marcas where registro_id = new.id;
  select max(coalesce((s ->> 'kg')::numeric, 0)) into v_max
    from public.registros_entrenamiento r, jsonb_array_elements(r.series) s
    where r.socio_id = new.socio_id and r.ejercicio_clave = new.ejercicio_clave and r.fecha < new.fecha and s ->> 'reps' is not null;
  if v_max is not null then
    -- 1) Más peso que nunca
    insert into public.marcas
      select new.id, new.socio_id, new.ejercicio_nombre, 'peso', (s ->> 'kg')::numeric, (s ->> 'reps')::integer, v_max,
        (select max((p ->> 'reps')::integer) from public.registros_entrenamiento r, jsonb_array_elements(r.series) p
          where r.socio_id = new.socio_id and r.ejercicio_clave = new.ejercicio_clave and r.fecha < new.fecha and coalesce((p ->> 'kg')::numeric, 0) = v_max), new.fecha
      from jsonb_array_elements(new.series) s
      where (s ->> 'kg')::numeric > v_max and s ->> 'reps' is not null
      order by (s ->> 'kg')::numeric desc, (s ->> 'reps')::integer desc limit 1
    returning * into v;
    if v.registro_id is null then
      -- 2) Más repeticiones con un peso que ya había levantado (y sin haberlas hecho con más peso)
      insert into public.marcas
        select new.id, new.socio_id, new.ejercicio_nombre, 'repeticiones', a.kg, a.reps, a.kg, p.reps, new.fecha
        from (select coalesce((s ->> 'kg')::numeric, 0) as kg, max((s ->> 'reps')::integer) as reps from jsonb_array_elements(new.series) s where s ->> 'reps' is not null group by 1) a
        cross join lateral (select max((s ->> 'reps')::integer) as reps, bool_or(coalesce((s ->> 'kg')::numeric, 0) = a.kg) as mismo
          from public.registros_entrenamiento r, jsonb_array_elements(r.series) s
          where r.socio_id = new.socio_id and r.ejercicio_clave = new.ejercicio_clave and r.fecha < new.fecha and coalesce((s ->> 'kg')::numeric, 0) >= a.kg) p
        where p.mismo and a.reps > p.reps
        order by a.kg desc limit 1
      returning * into v;
    end if;
  end if;

  if v.registro_id is null then
    delete from public.notificaciones where socio_id = new.socio_id and clave = 'marca:' || new.id;
  else
    v_txt := v.ejercicio_nombre || ': ' || case
      when v.tipo = 'peso' then replace(trim_scale(v.kg)::text, '.', ',') || ' kg × ' || v.reps || '. Antes, ' || replace(trim_scale(v.anterior_kg)::text, '.', ',') || ' kg × ' || v.anterior_reps || '.'
      else v.reps || ' repeticiones' || case when v.kg > 0 then ' con ' || replace(trim_scale(v.kg)::text, '.', ',') || ' kg' else '' end || '. Antes, ' || v.anterior_reps || '.' end;
    -- El socio ya está en la app y la felicitación sale en pantalla: queda en la campana, sin push.
    insert into public.notificaciones (socio_id, tipo, titulo, cuerpo, url, clave, push_estado)
    values (new.socio_id, 'marca', '¡Felicidades, superaste tu máximo!', v_txt, '/resultado/?fecha=' || new.fecha, 'marca:' || new.id, 'sin_dispositivo')
    on conflict (socio_id, clave) do update set cuerpo = excluded.cuerpo, leida_en = null where public.notificaciones.cuerpo <> excluded.cuerpo;
  end if;
  return null;
end $$;
create trigger calcular_marca after insert or update of series on public.registros_entrenamiento
  for each row execute function public.calcular_marca();

-- ───────────── Tiempo en el gimnasio ─────────────
create table public.visitas (
  id uuid primary key default gen_random_uuid(),
  socio_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  entrada timestamptz not null default now(),
  salida timestamptz,
  estimada boolean not null default false, -- olvidó marcar la salida y se calculó
  check (salida is null or (salida > entrada and salida <= entrada + interval '12 hours'))
);
create unique index visitas_abierta_idx on public.visitas (socio_id) where salida is null;
create index visitas_socio_idx on public.visitas (socio_id, entrada desc);

-- Salida estimada: lo último que registró, o una hora después de entrar.
create function public.cerrar_visita(p_id uuid) returns void
language sql security definer set search_path = '' as $$
  update public.visitas v set estimada = true, salida = coalesce(
    (select max(r.actualizado_en) from public.registros_entrenamiento r
      where r.socio_id = v.socio_id and r.actualizado_en > v.entrada and r.actualizado_en <= v.entrada + interval '5 hours'),
    v.entrada + interval '1 hour')
  where v.id = p_id and v.salida is null
$$;
create function public.cerrar_visitas_olvidadas() returns integer
language plpgsql security definer set search_path = '' as $$
declare v uuid; n integer := 0;
begin
  for v in select id from public.visitas where salida is null and entrada < now() - interval '5 hours' loop
    perform public.cerrar_visita(v); n := n + 1;
  end loop;
  return n;
end $$;
create function public.validar_visita() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if new.entrada > now() + interval '5 minutes' or new.salida > now() + interval '5 minutes' then
    raise exception 'La hora no puede ser futura' using errcode = '22023';
  end if;
  if tg_op = 'INSERT' then
    -- Puede llegar tarde si se marcó sin señal, pero no inventarse.
    if new.entrada < now() - interval '7 days' then raise exception 'Solo puedes registrar los últimos 7 días' using errcode = '22023'; end if;
    for v in select id from public.visitas where socio_id = new.socio_id and salida is null and id <> new.id loop perform public.cerrar_visita(v); end loop;
  elsif (new.id, new.socio_id) is distinct from (old.id, old.socio_id) then
    raise exception 'Ese dato no se puede modificar' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger validar_visita before insert or update on public.visitas for each row execute function public.validar_visita();

-- ───────────── Permisos ─────────────
alter table public.marcas enable row level security;
alter table public.visitas enable row level security;
revoke all on public.marcas, public.visitas from anon, authenticated;
grant select on public.marcas to authenticated;
grant select, insert, update, delete on public.visitas to authenticated;
grant all on public.marcas, public.visitas to service_role;
create policy "ver marcas" on public.marcas for select to authenticated
  using ((socio_id = (select auth.uid()) and (select public.es_activo())) or (select public.es_admin()));
create policy "ver visitas" on public.visitas for select to authenticated
  using ((socio_id = (select auth.uid()) and (select public.es_activo())) or (select public.es_admin()));
create policy "marcar visitas propias" on public.visitas for all to authenticated
  using (socio_id = (select auth.uid()) and (select public.es_activo()))
  with check (socio_id = (select auth.uid()) and (select public.es_activo()));

-- ───────────── Guardar rutina: ahora también el tipo y el esfuerzo ─────────────
create or replace function public.guardar_rutina(p jsonb, p_socios uuid[], p_publicar boolean) returns uuid[]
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
          media_url = nullif(e ->> 'media_url', ''), nota = nullif(e ->> 'nota', ''), activo = true,
          tipo = coalesce(e ->> 'tipo', 'fuerza'), esfuerzo = coalesce(e ->> 'esfuerzo', 'normal')
        where id = v_ej and rutina_id = v_id;
        if not found then raise exception 'El ejercicio no pertenece a esta rutina' using errcode = '42501'; end if;
      else
        insert into public.ejercicios (rutina_id, dia, orden, grupo_muscular, nombre, series, repeticiones, peso_recomendado, descanso_seg, media_url, nota, tipo, esfuerzo)
        values (v_id, (e ->> 'dia')::smallint, (e ->> 'orden')::smallint, nullif(e ->> 'grupo_muscular', ''), e ->> 'nombre',
          (e ->> 'series')::smallint, e ->> 'repeticiones', nullif(e ->> 'peso_recomendado', ''), (e ->> 'descanso_seg')::smallint,
          nullif(e ->> 'media_url', ''), nullif(e ->> 'nota', ''), coalesce(e ->> 'tipo', 'fuerza'), coalesce(e ->> 'esfuerzo', 'normal')) returning id into v_ej;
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

revoke execute on function public.clave_ejercicio(text), public.estimar_kcal(text, text, integer, integer, jsonb, numeric), public.completar_registro(),
  public.calcular_marca(), public.cerrar_visita(uuid), public.cerrar_visitas_olvidadas(), public.validar_visita() from public, anon, authenticated;

select cron.schedule('deltafit-visitas', '20 * * * *', $$select public.cerrar_visitas_olvidadas()$$);
alter publication supabase_realtime add table public.visitas;
