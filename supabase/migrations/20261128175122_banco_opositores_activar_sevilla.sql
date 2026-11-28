create table opposition_worker_private.sevilla_request (
  singleton boolean primary key default true check (singleton),
  index_request bigint not null,
  issue_date date,
  summary_request bigint,
  forwarded_at timestamptz
);
revoke all on opposition_worker_private.sevilla_request from public, anon, authenticated, service_role;
alter table opposition_worker_private.sevilla_request enable row level security;

create function opposition_worker_private.request_sevilla()
returns bigint language sql security invoker set search_path = ''
as $$
  insert into opposition_worker_private.sevilla_request (singleton, index_request)
  select true, net.http_get(
    url := 'https://bopsevilla.dipusevilla.es/publica/consulta-de-bops/',
    timeout_milliseconds := 30000
  )
  where exists (select 1 from public.opposition_sources where active and consultation_method = 'bop_sevilla_sumario')
  on conflict (singleton) do update set index_request = excluded.index_request,
    issue_date = null, summary_request = null, forwarded_at = null
  returning index_request;
$$;

create function opposition_worker_private.request_sevilla_summary()
returns bigint language plpgsql security invoker set search_path = ''
as $$
declare
  pending bigint;
  day_path text;
  day_value date;
  iso_day text;
  incoming net._http_response%rowtype;
  outgoing bigint;
begin
  select index_request into pending from opposition_worker_private.sevilla_request
    where singleton and summary_request is null and forwarded_at is null for update skip locked;
  if pending is null then return null; end if;
  select * into incoming from net._http_response where id = pending;
  if not found then return null; end if;
  if incoming.status_code = 200 and coalesce(length(incoming.content),0) between 100 and 1500000 then
    day_path := substring(incoming.content from '<a class="ver-boletin" href="/publica/consulta-de-bops/buscador/BOP-([0-9]{2}-[0-9]{2}-20[0-9]{2})/"');
    if day_path is not null then
      iso_day := substring(day_path,7,4) || '-' || substring(day_path,4,2) || '-' || substring(day_path,1,2);
      if pg_input_is_valid(iso_day,'date') then day_value := iso_day::date; end if;
    end if;
  end if;
  if day_value is null or to_char(day_value, 'DD-MM-YYYY') <> day_path
    or day_value > (now() at time zone 'Europe/Madrid')::date then
    perform public.opposition_territorial_failure('bop_sevilla_sumario','No se recibió la edición de la portada del BOP de Sevilla');
    update opposition_worker_private.sevilla_request set forwarded_at = now() where singleton and index_request = pending;
    return null;
  end if;
  outgoing := net.http_get(
    url := 'https://bopsevilla.dipusevilla.es/publica/consulta-de-bops/buscador/BOP-' || day_path || '/',
    timeout_milliseconds := 30000
  );
  update opposition_worker_private.sevilla_request set issue_date = day_value, summary_request = outgoing
    where singleton and index_request = pending;
  return outgoing;
end;
$$;

create function opposition_worker_private.forward_sevilla()
returns bigint language plpgsql security invoker set search_path = ''
as $$
declare
  pending bigint;
  day_value date;
  incoming net._http_response%rowtype;
  outgoing bigint;
begin
  select summary_request, issue_date into pending, day_value from opposition_worker_private.sevilla_request
    where singleton and summary_request is not null and forwarded_at is null for update skip locked;
  if pending is null then return null; end if;
  select * into incoming from net._http_response where id = pending;
  if not found then return null; end if;
  if incoming.status_code is distinct from 200 or coalesce(length(incoming.content),0) not between 100 and 1500000 then
    perform public.opposition_territorial_failure('bop_sevilla_sumario','No se recibió el sumario del BOP de Sevilla');
  else
    select net.http_post(
      url := 'https://kishrzopzlmhgyxixefx.supabase.co/functions/v1/opposition-territorial',
      headers := jsonb_build_object('Content-Type','application/json','x-opposition-worker-token',secret.decrypted_secret),
      body := jsonb_build_object('method','bop_sevilla_sumario','officialFeed',
        jsonb_build_array(jsonb_build_object('date',day_value,'html',incoming.content))),
      timeout_milliseconds := 40000
    ) into strict outgoing
    from vault.decrypted_secrets secret where secret.name = 'base12_opposition_territorial_worker';
  end if;
  update opposition_worker_private.sevilla_request set forwarded_at = now() where singleton and summary_request = pending;
  return outgoing;
end;
$$;

revoke all on function opposition_worker_private.request_sevilla(),opposition_worker_private.request_sevilla_summary(),
  opposition_worker_private.forward_sevilla() from public, anon, authenticated, service_role;

update public.opposition_sources
set consultation_method = 'bop_sevilla_sumario', active = true,
    base_url = 'https://bopsevilla.dipusevilla.es/publica/consulta-de-bops/'
where source_type = 'boletin_provincial' and territory = 'Sevilla' and not active;

select cron.schedule('base12-opposition-sevilla-index','41 9,17 * * *',
  $job$ select opposition_worker_private.request_sevilla(); $job$);
select cron.schedule('base12-opposition-sevilla-summary','43 9,17 * * *',
  $job$ select opposition_worker_private.request_sevilla_summary(); $job$);
select cron.schedule('base12-opposition-sevilla-process','45 9,17 * * *',
  $job$ select opposition_worker_private.forward_sevilla(); $job$);
