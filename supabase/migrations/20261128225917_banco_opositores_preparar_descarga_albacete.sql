create or replace function public.opposition_albacete_official_pdf(archive_id integer)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  document opposition_worker_http.http_response;
  bytes bytea;
begin
  if archive_id is null or archive_id < 1 then
    raise exception 'Identificador de PDF del BOP de Albacete no válido';
  end if;
  select * into document from opposition_worker_http.http_get(
    'https://bop.dipualba.es/servicesajax/descargararchivopaginaBOP/' || archive_id
  );
  if document.status is distinct from 200 then
    raise exception 'No se pudo descargar el PDF oficial del BOP de Albacete';
  end if;
  bytes := opposition_worker_http.text_to_bytea(document.content);
  if length(bytes) > 8000000 or substring(bytes from 1 for 5) is distinct from decode('255044462d', 'hex') then
    raise exception 'El BOP de Albacete no devolvió un PDF oficial válido';
  end if;
  return encode(bytes, 'base64');
end;
$$;
revoke all on function public.opposition_albacete_official_pdf(integer) from public, anon, authenticated;
grant execute on function public.opposition_albacete_official_pdf(integer) to service_role;

create or replace function opposition_worker_private.dispatch_albacete(verification boolean default false)
returns bigint
language plpgsql
security invoker
set search_path = ''
as $$
declare
  today date := (now() at time zone 'Europe/Madrid')::date;
  incoming opposition_worker_http.http_response;
  calendar jsonb;
  edition record;
  feed jsonb := '[]'::jsonb;
  outgoing bigint;
begin
  if not verification and not exists (
    select 1 from public.opposition_sources where active and consultation_method = 'bop_albacete_sumario'
  ) then return null; end if;

  select * into incoming from opposition_worker_http.http_get(
    'https://bop.dipualba.es/servicesajax/obtenerdiaspublicacion?a=' || today
  );
  if incoming.status is distinct from 200 or not pg_input_is_valid(incoming.content, 'jsonb')
    or incoming.content::jsonb->>'codigoError' is distinct from '' then
    raise exception 'No se pudo consultar el calendario oficial del BOP de Albacete';
  end if;
  calendar := convert_from(decode(incoming.content::jsonb->>'yedata','base64'),'UTF8')::jsonb;

  for edition in
    select distinct entry->>'start' as day, entry->>'idbop' as number
    from jsonb_array_elements(calendar) entry
    where entry->>'start' ~ '^20[0-9]{2}-[0-9]{2}-[0-9]{2}$'
      and entry->>'start' between (today - 10)::text and today::text
      and entry->>'idbop' ~ '^[0-9]+$'
    order by day desc, number desc limit 3
  loop
    select * into incoming from opposition_worker_http.http_get(
      'https://bop.dipualba.es/servicesajax/busquedapornumbop?a=' || edition.number || '&b=' || left(edition.day, 4)
    );
    if incoming.status is distinct from 200 or not pg_input_is_valid(incoming.content, 'jsonb')
      or incoming.content::jsonb->>'codigoError' is distinct from ''
      or coalesce(length(incoming.content::jsonb->>'yedata'), 0) not between 100 and 150000 then
      raise exception 'No se pudo leer el sumario oficial del BOP de Albacete de %', edition.day;
    end if;
    feed := feed || jsonb_build_array(jsonb_build_object('date', edition.day, 'html', incoming.content::jsonb->>'yedata'));
  end loop;
  if jsonb_array_length(feed) = 0 then raise exception 'El calendario de Albacete no contiene ediciones recientes'; end if;

  select net.http_post(
    url := 'https://kishrzopzlmhgyxixefx.supabase.co/functions/v1/opposition-territorial',
    headers := jsonb_build_object('Content-Type','application/json','x-opposition-worker-token',secret.decrypted_secret),
    body := jsonb_build_object('method','bop_albacete_sumario','verify',verification,'officialFeed',feed),
    timeout_milliseconds := 75000
  ) into strict outgoing
  from vault.decrypted_secrets secret where secret.name = 'base12_opposition_territorial_worker';
  return outgoing;
end;
$$;
revoke all on function opposition_worker_private.dispatch_albacete(boolean) from public, anon, authenticated, service_role;
