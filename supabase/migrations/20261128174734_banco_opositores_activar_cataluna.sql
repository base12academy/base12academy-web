create table opposition_worker_private.dogc_request (
  singleton boolean primary key default true check (singleton),
  latest_request bigint not null,
  issue_number text,
  summary_request bigint,
  forwarded_at timestamptz,
  check (issue_number is null or issue_number ~ '^[0-9]{1,8}$')
);
revoke all on opposition_worker_private.dogc_request from public, anon, authenticated, service_role;
alter table opposition_worker_private.dogc_request enable row level security;

create function opposition_worker_private.request_dogc()
returns bigint language sql security invoker set search_path = ''
as $$
  insert into opposition_worker_private.dogc_request (singleton, latest_request)
  select true, net.http_post(
    url := 'https://portaldogc.gencat.cat/eadop-rest/api/dogc/summaryLastPublishedDOGC?language=es',
    body := '{}'::jsonb, timeout_milliseconds := 30000
  )
  where exists (select 1 from public.opposition_sources where active and consultation_method = 'dogc_sumario')
  on conflict (singleton) do update
    set latest_request = excluded.latest_request, issue_number = null,
        summary_request = null, forwarded_at = null
  returning latest_request;
$$;

create function opposition_worker_private.request_dogc_summary()
returns bigint language plpgsql security invoker set search_path = ''
as $$
declare
  pending bigint;
  number text;
  incoming net._http_response%rowtype;
  outgoing bigint;
begin
  select latest_request into pending from opposition_worker_private.dogc_request
    where singleton and summary_request is null and forwarded_at is null for update skip locked;
  if pending is null then return null; end if;
  select * into incoming from net._http_response where id = pending;
  if not found then return null; end if;
  if incoming.status_code = 200 and coalesce(length(incoming.content),0) between 10 and 100000
    and pg_input_is_valid(incoming.content,'jsonb') then
    number := incoming.content::jsonb #>> '{sumaris,0,numDOGC}';
  end if;
  if number is null or number !~ '^[0-9]{1,8}$' then
    perform public.opposition_territorial_failure('dogc_sumario','No se recibió el número del último DOGC');
    update opposition_worker_private.dogc_request set forwarded_at = now() where singleton and latest_request = pending;
    return null;
  end if;
  outgoing := net.http_post(
    url := 'https://portaldogc.gencat.cat/eadop-rest/api/dogc/summaryDOGC?language=es&numDOGC=' || number,
    body := '{}'::jsonb, timeout_milliseconds := 30000
  );
  update opposition_worker_private.dogc_request
    set issue_number = number, summary_request = outgoing
    where singleton and latest_request = pending;
  return outgoing;
end;
$$;

create function opposition_worker_private.forward_dogc()
returns bigint language plpgsql security invoker set search_path = ''
as $$
declare
  pending bigint;
  number text;
  incoming net._http_response%rowtype;
  payload jsonb;
  outgoing bigint;
begin
  select summary_request, issue_number into pending, number
    from opposition_worker_private.dogc_request
    where singleton and summary_request is not null and forwarded_at is null for update skip locked;
  if pending is null then return null; end if;
  select * into incoming from net._http_response where id = pending;
  if not found then return null; end if;
  if incoming.status_code = 200 and coalesce(length(incoming.content),0) between 10 and 1500000
    and pg_input_is_valid(incoming.content,'jsonb') then
    payload := incoming.content::jsonb;
  end if;
  if (payload #>> '{sumaris,0,numDOGC}') is distinct from number then
    perform public.opposition_territorial_failure('dogc_sumario','No se recibió el sumario solicitado del DOGC');
  else
    select net.http_post(
      url := 'https://kishrzopzlmhgyxixefx.supabase.co/functions/v1/opposition-territorial',
      headers := jsonb_build_object('Content-Type','application/json','x-opposition-worker-token',secret.decrypted_secret),
      body := jsonb_build_object('method','dogc_sumario','officialFeed',
        jsonb_build_array(jsonb_build_object('number',number,'summary',payload))),
      timeout_milliseconds := 40000
    ) into strict outgoing
    from vault.decrypted_secrets secret where secret.name = 'base12_opposition_territorial_worker';
  end if;
  update opposition_worker_private.dogc_request set forwarded_at = now() where singleton and summary_request = pending;
  return outgoing;
end;
$$;

revoke all on function opposition_worker_private.request_dogc(),opposition_worker_private.request_dogc_summary(),
  opposition_worker_private.forward_dogc() from public, anon, authenticated, service_role;

update public.opposition_sources
set consultation_method = 'dogc_sumario', active = true, base_url = 'https://dogc.gencat.cat/es/'
where source_type = 'boletin_autonomico' and territory = 'Cataluña' and not active;

select cron.schedule('base12-opposition-dogc-latest','40 9,17 * * *',
  $job$ select opposition_worker_private.request_dogc(); $job$);
select cron.schedule('base12-opposition-dogc-summary','42 9,17 * * *',
  $job$ select opposition_worker_private.request_dogc_summary(); $job$);
select cron.schedule('base12-opposition-dogc-process','44 9,17 * * *',
  $job$ select opposition_worker_private.forward_dogc(); $job$);
