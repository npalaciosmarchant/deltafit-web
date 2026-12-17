-- DeltaFit · 2/4 · Roles, Row Level Security, archivos privados y auditoría
create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.perfiles where id = auth.uid() and rol = 'admin' and activo) $$;

create function public.es_activo() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.perfiles where id = auth.uid() and activo) $$;

-- Vale la última decisión del socio. Solo responde sobre uno mismo o a un administrador.
create function public.tiene_consentimiento(p_socio uuid, p_tipo public.tipo_consentimiento) returns boolean
language sql stable security definer set search_path = '' as $$
  select (p_socio = auth.uid() or public.es_admin()) and coalesce(
    (select otorgado from public.consentimientos
      where socio_id = p_socio and tipo = p_tipo order by id desc limit 1), false)
$$;

-- Perfil automático al crear el usuario. El rol NUNCA se lee de los metadatos.
create function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.perfiles (id, nombre, email, telefono, rol)
  values (new.id,
    coalesce(nullif(trim(left(new.raw_user_meta_data ->> 'nombre', 120)), ''), 'Socio ' || left(new.id::text, 4)),
    coalesce(new.email, ''), left(new.raw_user_meta_data ->> 'telefono', 30), 'socio');
  return new;
end $$;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_perfil();

create function public.sincronizar_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.perfiles set email = coalesce(new.email, '') where id = new.id;
  return new;
end $$;
create trigger al_cambiar_email after update of email on auth.users
  for each row when (old.email is distinct from new.email) execute function public.sincronizar_email();

-- Un socio edita sus datos de contacto, nunca su rol, estado o correo.
create function public.proteger_perfil() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  new.actualizado_en := now();
  if auth.uid() is null then return new; end if; -- servidor
  if (new.id, new.email, new.creado_en) is distinct from (old.id, old.email, old.creado_en)
     and pg_trigger_depth() = 1 then
    raise exception 'Ese dato no se puede modificar' using errcode = '42501';
  end if;
  if not public.es_admin() and (new.rol, new.activo) is distinct from (old.rol, old.activo) then
    raise exception 'Solo un administrador puede cambiar el rol o el estado' using errcode = '42501';
  end if;
  if old.id = auth.uid() and (new.rol, new.activo) is distinct from (old.rol, old.activo) then
    raise exception 'No puedes cambiar tu propio rol ni desactivarte' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger proteger_perfil before update on public.perfiles
  for each row execute function public.proteger_perfil();

-- El nombre y la rutina del registro salen del ejercicio, no del cliente.
create function public.completar_registro() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  select e.nombre, e.rutina_id, r.socio_id, r.estado into v
    from public.ejercicios e join public.rutinas r on r.id = e.rutina_id where e.id = new.ejercicio_id;
  if v.socio_id is distinct from new.socio_id or v.estado = 'borrador' then
    raise exception 'El ejercicio no pertenece a tu rutina' using errcode = '42501';
  end if;
  if new.fecha > public.hoy() then
    raise exception 'No se puede registrar un día futuro' using errcode = '22023';
  end if;
  new.rutina_id := v.rutina_id;
  new.ejercicio_nombre := v.nombre;
  new.actualizado_en := now();
  return new;
end $$;
create trigger completar_registro before insert or update on public.registros_entrenamiento
  for each row execute function public.completar_registro();

-- ───────────── Permisos de tabla ─────────────
-- Se parte de cero y se concede lo justo. RLS filtra las filas.
revoke all on all tables in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;

grant select on public.perfiles, public.consentimientos, public.observaciones_internas, public.planes, public.membresias,
  public.pagos, public.planes_nutricion, public.comidas, public.rutinas, public.ejercicios, public.registros_entrenamiento,
  public.mediciones, public.objetivos, public.fotos_progreso, public.ajustes, public.entrenadores, public.publicaciones,
  public.envios, public.notificaciones, public.suscripciones_push, public.auditoria to authenticated;
grant update on public.perfiles, public.ajustes to authenticated;
grant insert (socio_id, tipo, otorgado, version) on public.consentimientos to authenticated;
grant insert, delete on public.observaciones_internas to authenticated;
grant insert, update, delete on public.planes, public.entrenadores, public.publicaciones to authenticated;
grant update (observaciones) on public.membresias to authenticated;
grant insert on public.pagos to authenticated;
grant update (estado, nota) on public.pagos to authenticated;
grant delete on public.planes_nutricion, public.rutinas to authenticated;
grant insert, update, delete on public.registros_entrenamiento, public.mediciones, public.objetivos, public.fotos_progreso to authenticated;
grant update (leida_en) on public.notificaciones to authenticated;
grant delete on public.suscripciones_push to authenticated;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

-- ───────────── RLS ─────────────
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

create policy "ver perfil" on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or (select public.es_admin()));
create policy "editar perfil" on public.perfiles for update to authenticated
  using ((id = (select auth.uid()) and (select public.es_activo())) or (select public.es_admin()))
  with check (id = (select auth.uid()) or (select public.es_admin()));

create policy "ver consentimientos" on public.consentimientos for select to authenticated
  using (socio_id = (select auth.uid()) or (select public.es_admin()));
create policy "decidir consentimiento propio" on public.consentimientos for insert to authenticated
  with check (socio_id = (select auth.uid()) and (select public.es_activo()));

create policy "observaciones solo admin" on public.observaciones_internas for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

create policy "ver planes" on public.planes for select to authenticated
  using (activo or (select public.es_admin()));
create policy "gestionar planes" on public.planes for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

create policy "ver membresias" on public.membresias for select to authenticated
  using ((socio_id = (select auth.uid()) and (select public.es_activo())) or (select public.es_admin()));
create policy "anotar membresias" on public.membresias for update to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

create policy "ver pagos" on public.pagos for select to authenticated
  using ((socio_id = (select auth.uid()) and (select public.es_activo())) or (select public.es_admin()));
create policy "registrar pagos" on public.pagos for insert to authenticated with check (
  (select public.es_admin()) and (membresia_id is null or exists (
    select 1 from public.membresias m where m.id = membresia_id and m.socio_id = pagos.socio_id)));
create policy "corregir pagos" on public.pagos for update to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

-- El socio nunca ve borradores.
create policy "ver nutricion" on public.planes_nutricion for select to authenticated
  using ((socio_id = (select auth.uid()) and estado <> 'borrador' and (select public.es_activo())) or (select public.es_admin()));
create policy "borrar borrador nutricion" on public.planes_nutricion for delete to authenticated
  using (estado = 'borrador' and version = 0 and (select public.es_admin()));
create policy "ver comidas" on public.comidas for select to authenticated
  using (exists (select 1 from public.planes_nutricion p where p.id = plan_id));

create policy "ver rutinas" on public.rutinas for select to authenticated
  using ((socio_id = (select auth.uid()) and estado <> 'borrador' and (select public.es_activo())) or (select public.es_admin()));
create policy "borrar borrador rutina" on public.rutinas for delete to authenticated
  using (estado = 'borrador' and version = 0 and (select public.es_admin()));
create policy "ver ejercicios" on public.ejercicios for select to authenticated
  using (exists (select 1 from public.rutinas r where r.id = rutina_id));

create policy "ver registros" on public.registros_entrenamiento for select to authenticated
  using ((socio_id = (select auth.uid()) and (select public.es_activo())) or (select public.es_admin()));
create policy "registrar entrenamiento" on public.registros_entrenamiento for all to authenticated
  using (socio_id = (select auth.uid()) and (select public.es_activo()))
  with check (socio_id = (select auth.uid()) and (select public.es_activo()));

-- Progreso: el administrador accede solo mientras el socio mantenga su consentimiento.
do $$ declare t text; begin
  foreach t in array array['mediciones', 'objetivos', 'fotos_progreso'] loop
    execute format($p$
      create policy "progreso propio" on public.%1$I for select to authenticated
        using (socio_id = (select auth.uid()) and (select public.es_activo()));
      create policy "borrar progreso propio" on public.%1$I for delete to authenticated
        using (socio_id = (select auth.uid()) and (select public.es_activo()));
      create policy "agregar progreso propio" on public.%1$I for insert to authenticated
        with check (socio_id = (select auth.uid()) and (select public.es_activo()) and public.tiene_consentimiento(socio_id, 'datos_salud'));
      create policy "editar progreso propio" on public.%1$I for update to authenticated
        using (socio_id = (select auth.uid()) and (select public.es_activo()))
        with check (socio_id = (select auth.uid()) and public.tiene_consentimiento(socio_id, 'datos_salud'));
      create policy "progreso con consentimiento" on public.%1$I for all to authenticated
        using ((select public.es_admin()) and public.tiene_consentimiento(socio_id, 'datos_salud'))
        with check ((select public.es_admin()) and public.tiene_consentimiento(socio_id, 'datos_salud'));
    $p$, t);
  end loop;
end $$;

create policy "ver ajustes" on public.ajustes for select to authenticated using (true);
create policy "editar ajustes" on public.ajustes for update to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

create policy "ver entrenadores" on public.entrenadores for select to authenticated
  using (activo or (select public.es_admin()));
create policy "gestionar entrenadores" on public.entrenadores for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

create policy "ver publicaciones" on public.publicaciones for select to authenticated using (
  (publicada_en is not null and visible_desde <= public.hoy() and (visible_hasta is null or visible_hasta >= public.hoy()))
  or (select public.es_admin()));
create policy "gestionar publicaciones" on public.publicaciones for all to authenticated
  using ((select public.es_admin())) with check ((select public.es_admin()));

create policy "ver envios" on public.envios for select to authenticated using ((select public.es_admin()));
create policy "ver notificaciones" on public.notificaciones for select to authenticated
  using (socio_id = (select auth.uid()) or (select public.es_admin()));
create policy "marcar leida" on public.notificaciones for update to authenticated
  using (socio_id = (select auth.uid())) with check (socio_id = (select auth.uid()));
create policy "ver suscripciones propias" on public.suscripciones_push for select to authenticated
  using (usuario_id = (select auth.uid()));
create policy "borrar suscripciones propias" on public.suscripciones_push for delete to authenticated
  using (usuario_id = (select auth.uid()));
create policy "ver auditoria" on public.auditoria for select to authenticated using ((select public.es_admin()));

-- ───────────── Archivos ─────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('documentos', 'documentos', false, 15728640, array['application/pdf']),
  ('avatares',   'avatares',   false,  5242880, array['image/jpeg','image/png','image/webp']),
  ('progreso',   'progreso',   false, 10485760, array['image/jpeg','image/png','image/webp']),
  ('contenido',  'contenido',  true,  52428800, array['image/jpeg','image/png','image/webp','video/mp4'])
on conflict (id) do nothing;

-- Rutas: documentos|avatares|progreso → {socio_id}/{archivo}
create policy "documentos: admin" on storage.objects for all to authenticated
  using (bucket_id = 'documentos' and (select public.es_admin()))
  with check (bucket_id = 'documentos' and (select public.es_admin()));
-- El socio abre un PDF solo si está en un plan suyo ya publicado (lo decide la RLS de esas tablas).
create policy "documentos: socio" on storage.objects for select to authenticated using (
  bucket_id = 'documentos' and (storage.foldername(name))[1] = (select auth.uid())::text and (
    exists (select 1 from public.planes_nutricion p where p.pdf_path = name)
    or exists (select 1 from public.rutinas r where r.pdf_path = name)));

create policy "avatares: ver" on storage.objects for select to authenticated using (
  bucket_id = 'avatares' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.es_admin())));
create policy "avatares: subir" on storage.objects for insert to authenticated with check (
  bucket_id = 'avatares' and (((storage.foldername(name))[1] = (select auth.uid())::text and (select public.es_activo())) or (select public.es_admin())));
create policy "avatares: borrar" on storage.objects for delete to authenticated using (
  bucket_id = 'avatares' and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.es_admin())));

create policy "progreso: propio" on storage.objects for select to authenticated using (
  bucket_id = 'progreso' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.es_activo()));
create policy "progreso: subir propio" on storage.objects for insert to authenticated with check (
  bucket_id = 'progreso' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.es_activo())
  and public.tiene_consentimiento((select auth.uid()), 'datos_salud'));
create policy "progreso: borrar propio" on storage.objects for delete to authenticated using (
  bucket_id = 'progreso' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "progreso: admin con consentimiento" on storage.objects for select to authenticated using (
  case when bucket_id = 'progreso' and (select public.es_admin())
    then public.tiene_consentimiento(((storage.foldername(name))[1])::uuid, 'datos_salud') else false end);

create policy "contenido: admin" on storage.objects for all to authenticated
  using (bucket_id = 'contenido' and (select public.es_admin()))
  with check (bucket_id = 'contenido' and (select public.es_admin()));

-- ───────────── Auditoría ─────────────
-- Guarda quién, qué y qué campos. Los valores solo en tablas comerciales: nunca copia datos de salud.
create function public.auditar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_new jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  v_old jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  v_fila jsonb := coalesce(v_new, v_old);
  v_campos text[];
begin
  if auth.uid() is not null and not public.es_admin() then return null; end if; -- acciones del propio socio
  if tg_op = 'UPDATE' then
    select array_agg(k order by k) into v_campos from jsonb_object_keys(v_new) k
      where v_new -> k is distinct from v_old -> k and k <> 'actualizado_en';
    if v_campos is null then return null; end if;
  end if;
  insert into public.auditoria (actor_id, actor_nombre, accion, tabla, registro_id, socio_id, campos, detalle)
  values (auth.uid(), coalesce((select nombre from public.perfiles where id = auth.uid()), 'Sistema'),
    lower(tg_op), tg_table_name, v_fila ->> 'id',
    case when tg_table_name = 'perfiles' then (v_fila ->> 'id')::uuid else (v_fila ->> 'socio_id')::uuid end,
    v_campos,
    case when tg_table_name in ('membresias', 'pagos', 'planes') then
      case when tg_op = 'UPDATE' then
        (select jsonb_object_agg(k, jsonb_build_object('antes', v_old -> k, 'despues', v_new -> k)) from unnest(v_campos) k)
      else v_fila - 'observaciones' - 'nota' end
    end);
  return null;
end $$;
do $$ declare t text; begin
  foreach t in array array['perfiles','observaciones_internas','planes','membresias','pagos','planes_nutricion','rutinas',
    'mediciones','objetivos','fotos_progreso','ajustes','entrenadores','publicaciones','envios'] loop
    execute format('create trigger auditar after insert or update or delete on public.%I for each row execute function public.auditar()', t);
  end loop;
end $$;
