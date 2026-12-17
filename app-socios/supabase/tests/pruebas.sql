-- Pruebas de permisos, privacidad, renovaciones y avisos.
-- Úsalo en un proyecto sin socios (local o recién creado): varias pruebas cuentan filas.
-- Corre todo dentro de una transacción que se deshace al final: no deja datos.
--   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f supabase/tests/pruebas.sql
begin;
create function pg_temp.soy(p uuid) returns void language sql as
  $$ select set_config('request.jwt.claims', case when p is null then '' else json_build_object('sub', p, 'role', 'authenticated')::text end, true) $$;
create function pg_temp.ok(p boolean, p_que text) returns void language plpgsql as
  $$ begin if p is not true then raise exception 'FALLA: %', p_que; end if; raise notice 'ok  %', p_que; end $$;
-- Ejecuta y exige que falle.
create function pg_temp.no(p_sql text, p_que text) returns void language plpgsql as $$
begin
  begin execute p_sql; exception when others then raise notice 'ok  bloqueado: % (%)', p_que, sqlerrm; return; end;
  raise exception 'FALLA: se permitió %', p_que;
end $$;

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin@prueba.cl', '{"nombre":"Admin"}'),
  ('00000000-0000-0000-0000-00000000000a', 'ana@prueba.cl', '{"nombre":"Ana","rol":"admin"}'),
  ('00000000-0000-0000-0000-00000000000b', 'beto@prueba.cl', '{"nombre":"Beto"}');
select pg_temp.ok((select rol from public.perfiles where nombre = 'Ana') = 'socio', 'el rol no se puede pedir al registrarse');
update public.perfiles set rol = 'admin' where nombre = 'Admin';

-- ── Administrador arma los datos
select pg_temp.soy('00000000-0000-0000-0000-0000000000ad'); set local role authenticated;
select pg_temp.ok(public.contratar_plan('00000000-0000-0000-0000-00000000000a', (select id from public.planes where orden = 1),
  p_pago_monto => 30000, p_pago_medio => 'efectivo') is not null, 'admin contrata plan con pago');
select pg_temp.ok((select estado_pago = 'pagado' and renovacion_de is null and vence_el = (inicia_el + interval '1 month')::date - 1
  from public.membresias_detalle), 'vencimiento y pago calculados');
select public.contratar_plan('00000000-0000-0000-0000-00000000000a', (select id from public.planes where orden = 1));
select pg_temp.ok((select count(*) = 2 and count(renovacion_de) = 1 from public.membresias), 'renovar conserva el contrato anterior');
select pg_temp.ok((select vence_el = (select max(vence_el) from public.membresias) and estado = 'activa' from public.resumen_socios where nombre = 'Ana'), 'los días restantes suman la renovación');
select pg_temp.no($$select public.contratar_plan('00000000-0000-0000-0000-00000000000a', (select id from public.planes where orden = 1), public.hoy())$$, 'membresías cruzadas');
select pg_temp.no($$insert into public.membresias (socio_id, plan_nombre, precio, inicia_el, vence_el) values ('00000000-0000-0000-0000-00000000000a','x',1,'2026-01-01','2026-01-02')$$, 'crear membresías sin pasar por la operación');

create temp table t (k text primary key, id uuid);
insert into t select 'nut', public.guardar_nutricion('{"socio_id":"00000000-0000-0000-0000-00000000000a","nombre":"Volumen","origen":"formulario","inicia_el":"2026-01-01","comidas":[{"tipo":"desayuno","hora":"08:00","alimentos":[{"alimento":"Avena","cantidad":"60 g"}]}]}', false);
insert into t select 'rut', (public.guardar_rutina('{"nombre":"Fuerza","nivel":"inicial","origen":"formulario","inicia_el":"2026-01-01","ejercicios":[{"dia":1,"orden":0,"nombre":"Sentadilla","series":4,"repeticiones":"8"},{"dia":3,"orden":0,"nombre":"Press banca","series":4,"repeticiones":"8"}]}',
  array['00000000-0000-0000-0000-00000000000a','00000000-0000-0000-0000-00000000000b']::uuid[], false))[1];
select pg_temp.ok((select count(*) = 2 from public.rutinas), 'una rutina para varios socios crea una copia por socio');
insert into public.observaciones_internas (socio_id, texto) values ('00000000-0000-0000-0000-00000000000a', 'nota interna');
select pg_temp.no($$insert into public.mediciones (socio_id, peso_kg) values ('00000000-0000-0000-0000-00000000000a', 70)$$, 'admin registra medidas sin consentimiento');

-- ── Ana: borradores invisibles
select pg_temp.soy('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) = 0 from public.planes_nutricion) and (select count(*) = 0 from public.comidas) and (select count(*) = 0 from public.rutinas) and (select count(*) = 0 from public.ejercicios), 'el socio no ve borradores');
select pg_temp.ok((select count(*) = 0 from public.observaciones_internas) and (select count(*) = 0 from public.auditoria) and (select count(*) = 0 from public.envios), 'el socio no ve notas internas, auditoría ni envíos');
select pg_temp.no($$update public.perfiles set rol = 'admin' where id = auth.uid()$$, 'el socio se hace admin');
select pg_temp.no($$update public.perfiles set email = 'otro@x.cl' where id = auth.uid()$$, 'el socio cambia su correo en el perfil');
select pg_temp.no($$select public.indicadores()$$, 'el socio ve indicadores');
select pg_temp.no($$select public.guardar_nutricion('{}', true)$$, 'el socio publica planes');
select pg_temp.no($$select public.enviar_notificacion(gen_random_uuid(), 'hola', 'hola', '{"tipo":"todos"}')$$, 'el socio envía avisos');
select pg_temp.no($$select public.notificar(auth.uid(), 'x', 'x', 'x', '/', 'x')$$, 'el socio llama funciones internas');
select pg_temp.no($$select * from public.tomar_push()$$, 'el socio toma la cola de push');
select pg_temp.no($$insert into public.pagos (socio_id, monto, medio) values (auth.uid(), 1, 'efectivo')$$, 'el socio registra un pago');
select pg_temp.no($$insert into public.mediciones (socio_id, peso_kg) values (auth.uid(), 70)$$, 'guardar medidas sin consentimiento');
insert into public.consentimientos (socio_id, tipo, otorgado, version) values (auth.uid(), 'datos_salud', true, 'x');
insert into public.mediciones (socio_id, peso_kg) values (auth.uid(), 70);
select pg_temp.ok((select count(*) = 1 from public.mediciones), 'con consentimiento, el socio guarda medidas');
select pg_temp.no($$insert into public.consentimientos (socio_id, tipo, otorgado, version) values ('00000000-0000-0000-0000-00000000000b', 'datos_salud', true, 'x')$$, 'consentir por otra persona');

-- ── Publicar
select pg_temp.soy('00000000-0000-0000-0000-0000000000ad');
select pg_temp.ok((select count(*) = 1 from public.mediciones), 'con consentimiento, el admin ve el progreso');
select public.guardar_nutricion(jsonb_build_object('id', (select id from t where k = 'nut'), 'nombre', 'Volumen', 'origen', 'formulario', 'inicia_el', '2026-01-01',
  'comidas', '[{"tipo":"desayuno","alimentos":[{"alimento":"Avena","cantidad":"80 g"}]}]'::jsonb), true);
select public.guardar_rutina(jsonb_build_object('id', r.id, 'nombre', r.nombre, 'nivel', 'inicial', 'origen', 'formulario', 'inicia_el', public.hoy() - 6,
  'ejercicios', (select jsonb_agg(to_jsonb(e)) from public.ejercicios e where e.rutina_id = r.id)), null, true) from public.rutinas r;
select pg_temp.no($$select public.guardar_nutricion(jsonb_build_object('id', (select id from t where k = 'nut'), 'nombre', 'X1', 'origen', 'formulario', 'inicia_el', '2026-01-01'), false)$$, 'despublicar por accidente');
insert into storage.objects (bucket_id, name) values ('documentos', '00000000-0000-0000-0000-00000000000a/publicado.pdf'), ('documentos', '00000000-0000-0000-0000-00000000000a/borrador.pdf');
insert into t select 'pdf', public.guardar_nutricion('{"socio_id":"00000000-0000-0000-0000-00000000000a","nombre":"En PDF","origen":"pdf","pdf_path":"00000000-0000-0000-0000-00000000000a/publicado.pdf","inicia_el":"2026-02-01"}', true);
select pg_temp.no($$select public.guardar_nutricion('{"socio_id":"00000000-0000-0000-0000-00000000000b","nombre":"Cruzado","origen":"pdf","pdf_path":"00000000-0000-0000-0000-00000000000a/publicado.pdf","inicia_el":"2026-02-01"}', true)$$, 'asignar a Beto un PDF de Ana');

-- ── Ana ve lo suyo
select pg_temp.soy('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select array_agg(estado::text order by estado) = '{publicado,archivado}' from public.planes_nutricion), 'el plan anterior pasa al historial');
select pg_temp.ok((select count(*) = 1 from public.rutinas) and (select count(*) = 2 from public.ejercicios), 'Ana ve solo su rutina');
select pg_temp.ok((select array_agg(name) = '{00000000-0000-0000-0000-00000000000a/publicado.pdf}' from storage.objects), 'Ana abre el PDF publicado, no el borrador');
select pg_temp.ok((select count(*) from public.notificaciones where tipo in ('nutricion', 'entrenamiento')) = 3, 'cada publicación generó un aviso');
insert into public.registros_entrenamiento (ejercicio_id, completado, peso_kg, repeticiones) select id, true, 60, '8,8,8,8' from public.ejercicios order by dia limit 1;
select pg_temp.ok((select (public.cumplimiento(id) ->> 'semana_hechos')::int = 1 and (public.cumplimiento(id) ->> 'semana_programados')::int = 2 from public.rutinas), 'porcentaje de cumplimiento');
insert into t select 'ej', ejercicio_id from public.registros_entrenamiento;
update public.notificaciones set leida_en = now();
select pg_temp.no($$update public.notificaciones set titulo = 'x'$$, 'el socio altera un aviso');
select public.guardar_suscripcion('https://push.ejemplo/1', 'k', 'a', 'tel');

-- ── Beto no ve nada de Ana
select pg_temp.soy('00000000-0000-0000-0000-00000000000b');
select pg_temp.ok((select count(*) = 1 from public.perfiles), 'Beto ve solo su perfil');
select pg_temp.ok((select count(*) = 0 from public.planes_nutricion) and (select count(*) = 0 from public.comidas) and (select count(*) = 0 from public.membresias)
  and (select count(*) = 0 from public.membresias_detalle) and (select count(*) = 0 from public.pagos) and (select count(*) = 0 from public.mediciones)
  and (select count(*) = 0 from public.registros_entrenamiento) and (select count(*) = 0 from storage.objects)
  and (select count(*) = 0 from public.suscripciones_push) and (select count(*) = 0 from public.consentimientos), 'Beto no ve planes, pagos, medidas, registros ni archivos de Ana');
select pg_temp.ok((select count(*) = 1 from public.notificaciones), 'Beto ve solo su aviso');
select pg_temp.no($$insert into public.registros_entrenamiento (ejercicio_id) values ((select id from t where k = 'ej'))$$, 'Beto registra en la rutina de Ana');
select pg_temp.no($$insert into storage.objects (bucket_id, name) values ('avatares', '00000000-0000-0000-0000-00000000000a/x.jpg')$$, 'Beto sube archivos a la carpeta de Ana');
select pg_temp.ok(not public.tiene_consentimiento('00000000-0000-0000-0000-00000000000a', 'datos_salud'), 'Beto no averigua consentimientos ajenos');

-- ── Editar la rutina conserva los registros
select pg_temp.soy('00000000-0000-0000-0000-0000000000ad');
select public.guardar_rutina(jsonb_build_object('id', rutina_id, 'nombre', 'Fuerza 2', 'nivel', 'inicial', 'origen', 'formulario', 'inicia_el', public.hoy(),
  'ejercicios', '[{"dia":2,"orden":0,"nombre":"Remo","series":3,"repeticiones":"10"}]'::jsonb), null, true) from public.registros_entrenamiento;
select pg_temp.ok((select count(*) = 1 and bool_and(ejercicio_nombre = 'Sentadilla') from public.registros_entrenamiento), 'quitar un ejercicio conserva lo registrado');

-- ── Máximos, calorías y tiempo en el gimnasio
select pg_temp.soy('00000000-0000-0000-0000-00000000000b');
create temp table p as select e.id as ej from public.ejercicios e where e.nombre = 'Press banca';
create function pg_temp.banca(p_dias integer, p_series jsonb) returns text language plpgsql as $$
declare v_id uuid;
begin
  insert into public.registros_entrenamiento (ejercicio_id, fecha, completado, series) select ej, public.hoy() - p_dias, true, p_series from p
    on conflict (socio_id, ejercicio_id, fecha) do update set series = excluded.series returning id into v_id;
  return (select tipo || ' ' || kg || 'x' || reps || ' antes ' || anterior_kg || 'x' || anterior_reps from public.marcas where registro_id = v_id);
end $$;
select pg_temp.ok(pg_temp.banca(21, '[{"kg":80,"reps":6}]') is null, 'la primera vez es la referencia, no un máximo');
select pg_temp.ok(pg_temp.banca(14, '[{"kg":60,"reps":10},{"kg":85,"reps":6}]') = 'peso 85.00x6 antes 80.00x6', '80 kg × 6 → 85 kg × 6 es un máximo');
select pg_temp.ok(pg_temp.banca(7, '[{"kg":85,"reps":6}]') is null, 'repetir lo mismo no es un máximo');
select pg_temp.ok(pg_temp.banca(7, '[{"kg":85,"reps":8}]') = 'repeticiones 85.00x8 antes 85.00x6', 'más repeticiones con el mismo peso es un máximo');
select pg_temp.ok(pg_temp.banca(0, '[{"kg":40,"reps":20}]') is null, 'un calentamiento liviano no es un máximo');
select pg_temp.ok(pg_temp.banca(0, '[{"kg":800,"reps":8}]') like 'peso 800%', 'un error de tipeo cuenta...');
select pg_temp.ok(pg_temp.banca(0, '[{"kg":80,"reps":8}]') is null, 'corregido, ya no hay máximo');
select pg_temp.ok((select count(*) from public.notificaciones where tipo = 'marca' and cuerpo like '%800%') = 0, '...hasta corregirlo: se borra el máximo y el aviso');
select pg_temp.ok((select array_agg(cuerpo order by cuerpo) = '{"Press banca: 8 repeticiones con 85 kg. Antes, 6.","Press banca: 85 kg × 6. Antes, 80 kg × 6."}' from public.notificaciones where tipo = 'marca'), 'una felicitación por máximo, con el texto correcto');
select pg_temp.no($$select pg_temp.banca(0, '[{"kg":-5,"reps":8}]')$$, 'series con valores imposibles');
select pg_temp.no($$insert into public.marcas select id, socio_id, 'x', 'peso', 999, 1, 1, 1, fecha from public.registros_entrenamiento limit 1$$, 'inventarse un máximo');
-- 1 serie de 8: (8×4 s + 60 s) × 3,5 MET × 3,5 × 70 kg / 200
select pg_temp.ok((select kcal = 6.6 from public.registros_entrenamiento where fecha = public.hoy()), 'calorías aproximadas según la fórmula');
insert into public.visitas (id, entrada) values ('22222222-2222-2222-2222-222222222222', now() - interval '90 minutes');
update public.visitas set salida = now() where id = '22222222-2222-2222-2222-222222222222';
select pg_temp.ok((select salida - entrada = interval '90 minutes' from public.visitas), 'marcar ingreso y salida');
select pg_temp.no($$insert into public.visitas (entrada) values (now() + interval '1 hour')$$, 'marcar ingreso en el futuro');
select pg_temp.no($$insert into public.visitas (socio_id) values ('00000000-0000-0000-0000-00000000000a')$$, 'marcar ingreso por otra persona');
insert into public.visitas (entrada) values (now() - interval '20 hours');
insert into public.visitas (entrada) values (now());
select pg_temp.ok((select count(*) = 1 from public.visitas where salida is null) and (select count(*) = 1 from public.visitas where estimada and salida - entrada = interval '1 hour'), 'si olvidó la salida, el nuevo ingreso cierra el anterior como estimado');
select pg_temp.soy('00000000-0000-0000-0000-00000000000a');
select pg_temp.ok((select count(*) = 0 from public.visitas) and (select count(*) = 0 from public.marcas), 'Ana no ve visitas ni máximos de Beto');
select pg_temp.soy('00000000-0000-0000-0000-0000000000ad');
select pg_temp.ok((select count(*) = 3 from public.visitas) and (select count(*) = 2 from public.marcas), 'el admin ve visitas y máximos');

-- ── Envíos sin duplicar
select pg_temp.ok(public.enviar_notificacion('11111111-1111-1111-1111-111111111111', 'Aviso', 'Mañana abrimos', '{"tipo":"todos"}') = 2
  and public.enviar_notificacion('11111111-1111-1111-1111-111111111111', 'Aviso', 'Mañana abrimos', '{"tipo":"todos"}') = 2, 'reenviar devuelve el mismo envío');
select pg_temp.ok((select count(*) from public.notificaciones where tipo = 'mensaje') = 2, 'enviar dos veces el mismo aviso no duplica');
select pg_temp.ok((select count(*) from public.auditoria where actor_nombre = 'Admin') > 5
  and not exists (select 1 from public.auditoria where tabla in ('mediciones', 'planes_nutricion') and detalle is not null), 'auditoría completa y sin datos de salud');
select pg_temp.ok((select count(*) = 0 from public.suscripciones_push), 'el admin no ve dispositivos de socios');

-- ── Recordatorios, suspensión y retiro de consentimiento (como servidor)
reset role; select pg_temp.soy(null);
do $$ declare m uuid; d int; begin
  delete from public.membresias;
  insert into public.membresias (socio_id, plan_nombre, precio, inicia_el, vence_el) values ('00000000-0000-0000-0000-00000000000b', 'Plan Libre', 30000, public.hoy() - 20, public.hoy() + 7) returning id into m;
  foreach d in array array[7, 5, 3, 1, -1] loop
    update public.membresias set vence_el = public.hoy() + d where id = m;
    perform pg_temp.ok(public.generar_recordatorios(true) = case when d = 5 then 0 else 1 end and public.generar_recordatorios(true) = 0, 'recordatorio a ' || d || ' días: una sola vez');
  end loop;
  perform pg_temp.ok((select estado = 'vencida' from public.resumen_socios where nombre = 'Beto'), 'estado vencida');
  update public.membresias set vence_el = public.hoy() + 5, suspendida_el = public.hoy() - 4 where id = m;
  perform pg_temp.ok((select estado = 'suspendida' and dias_restantes = 9 from public.resumen_socios where nombre = 'Beto'), 'suspendida congela los días');
  perform pg_temp.soy('00000000-0000-0000-0000-0000000000ad');
  perform public.reactivar_membresia(m);
  perform pg_temp.ok((select vence_el = public.hoy() + 9 from public.membresias where id = m), 'reactivar devuelve los días detenidos');
end $$;
select pg_temp.soy(null);
select pg_temp.ok((select count(*) from public.tomar_push(500)) > 0 and (select count(*) from public.tomar_push(500)) = 0, 'cada push se entrega a un solo proceso');
insert into public.consentimientos (socio_id, tipo, otorgado, version) values ('00000000-0000-0000-0000-00000000000a', 'datos_salud', false, 'x');
select pg_temp.soy('00000000-0000-0000-0000-0000000000ad'); set local role authenticated;
select pg_temp.ok((select count(*) = 0 from public.mediciones), 'al retirar el consentimiento, el admin deja de ver el progreso');
reset role; select pg_temp.soy(null);
update public.perfiles set activo = false where nombre = 'Ana';
select pg_temp.soy('00000000-0000-0000-0000-00000000000a'); set local role authenticated;
select pg_temp.ok((select count(*) = 0 from public.planes_nutricion) and (select count(*) = 0 from public.rutinas), 'una cuenta desactivada pierde acceso de inmediato');

-- ── Visitante sin sesión
select pg_temp.soy(null); set local role anon;
select pg_temp.no('select * from public.perfiles', 'un visitante lee perfiles');
select pg_temp.no('select * from public.resumen_socios', 'un visitante lee el resumen de socios');
select pg_temp.no('select public.indicadores()', 'un visitante lee indicadores');
select pg_temp.ok(jsonb_array_length(public.info_publica() -> 'planes') = 8, 'la web pública puede leer precios y horarios');
rollback;
