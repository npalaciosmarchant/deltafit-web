-- DeltaFit · 4/4 · Envío automático de push, recordatorios y actualización en vivo
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron;

-- Llama a la función "enviar-push". Lee la URL y la clave desde Vault (ver README, paso 5).
create function public.disparar_push() returns void
language plpgsql security definer set search_path = '' as $$
declare v_url text; v_clave text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'deltafit_url';
  select decrypted_secret into v_clave from vault.decrypted_secrets where name = 'deltafit_push_clave';
  if v_url is null or v_clave is null then return; end if; -- aún sin configurar: los avisos quedan en la app
  perform net.http_post(url := v_url || '/functions/v1/enviar-push', body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave', v_clave), timeout_milliseconds := 30000);
end $$;

create function public.al_notificar() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from nuevas) then perform public.disparar_push(); end if;
  return null;
exception when others then return null; -- un problema de push nunca impide guardar el plan
end $$;
create trigger al_notificar after insert on public.notificaciones
  referencing new table as nuevas for each statement execute function public.al_notificar();

revoke execute on function public.disparar_push(), public.al_notificar() from public, anon, authenticated;

select cron.schedule('deltafit-recordatorios', '5 * * * *', $$select public.generar_recordatorios()$$);
-- Reintenta lo que no salió.
select cron.schedule('deltafit-reintentar-push', '*/5 * * * *',
  $$select public.disparar_push() where exists (select 1 from public.notificaciones where push_estado in ('pendiente', 'enviando'))$$);
select cron.schedule('deltafit-limpieza', '30 7 * * 0', $$delete from cron.job_run_details where end_time < now() - interval '14 days'$$);

-- Realtime respeta RLS: cada socio recibe solo cambios de sus propias filas.
alter publication supabase_realtime add table public.notificaciones, public.membresias, public.planes_nutricion,
  public.rutinas, public.publicaciones, public.ajustes, public.perfiles, public.pagos;
