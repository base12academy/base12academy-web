create or replace function opposition_worker_private.dispatch()
returns table(method text, request_id bigint)
language sql security invoker set search_path = ''
as $$
  select s.consultation_method, net.http_post(
    url := 'https://kishrzopzlmhgyxixefx.supabase.co/functions/v1/opposition-territorial',
    headers := jsonb_build_object('Content-Type','application/json','x-opposition-worker-token',secret.decrypted_secret),
    body := jsonb_build_object('method',s.consultation_method), timeout_milliseconds := 75000
  )
  from public.opposition_sources s
  cross join vault.decrypted_secrets secret
  where s.active and s.source_type <> 'boletin_estatal'
    and s.consultation_method in ('boja_atom','bocm_rss','boc_rss','dog_rss','bop_avila_rss','bome_sumario','bocce_sumario_pdf','doe_sumario','bop_granada_sumario','bop_huesca_sumario','bop_barcelona_sumario','bop_tarragona_sumario','bopa_sumario','docm_sumario','bopv_rss','bop_coruna_sumario','bop_cordoba_sumario','bop_lugo_sumario','bop_pontevedra_sumario','boib_sumario','bon_sumario','bop_cadiz_sumario','bop_soria_sumario','bop_zamora_sumario','boa_sumario','bocantabria_sumario','dogv_sumario','bop_badajoz_sumario','botha_sumario','bop_leon_sumario','bop_caceres_sumario','bop_ourense_sumario','bop_alicante_sumario','bog_sumario','bop_toledo_sumario','bop_tenerife_sumario','bop_segovia_sumario','bop_palencia_sumario','bop_las_palmas_sumario','bop_teruel_sumario','bop_huelva_sumario','bor_sumario')
    and secret.name='base12_opposition_territorial_worker';
$$;

create table opposition_worker_private.borm_request (
  singleton boolean primary key default true check (singleton),
  fetch_id bigint not null,
  forwarded_at timestamptz
);
revoke all on opposition_worker_private.borm_request from public, anon, authenticated, service_role;
alter table opposition_worker_private.borm_request enable row level security;

create function opposition_worker_private.request_borm()
returns bigint language sql security invoker set search_path = ''
as $$
  insert into opposition_worker_private.borm_request (singleton, fetch_id)
  select true, net.http_get(
    url := 'https://transparencia.carm.es/rest-services/services/restFile/BORMIndice.json',
    timeout_milliseconds := 40000
  )
  where exists (select 1 from public.opposition_sources where active and consultation_method = 'borm_sumario')
  on conflict (singleton) do update set fetch_id = excluded.fetch_id, forwarded_at = null
  returning fetch_id;
$$;

create function opposition_worker_private.forward_borm()
returns bigint language plpgsql security invoker set search_path = ''
as $$
declare
  pending bigint;
  incoming net._http_response%rowtype;
  official_index jsonb;
  recent jsonb;
  day_now date := (now() at time zone 'Europe/Madrid')::date;
  outgoing bigint;
begin
  select fetch_id into pending from opposition_worker_private.borm_request
    where singleton and forwarded_at is null for update skip locked;
  if pending is null then return null; end if;
  select * into incoming from net._http_response where id = pending;
  if not found then return null; end if;
  if incoming.status_code = 200 and coalesce(length(incoming.content),0) between 20 and 15000000
    and pg_input_is_valid(incoming.content,'jsonb') then
    official_index := incoming.content::jsonb;
  end if;
  if jsonb_typeof(official_index) = 'array' then
    select jsonb_agg(row_data) into recent
    from jsonb_array_elements(official_index) row_data
    where left(row_data->>4,10) between (day_now-14)::text and day_now::text;
  end if;
  if recent is null or jsonb_array_length(recent) > 1000 then
    perform public.opposition_territorial_failure('borm_sumario','El índice oficial del BORM no devolvió ediciones recientes válidas');
  else
    select net.http_post(
      url := 'https://kishrzopzlmhgyxixefx.supabase.co/functions/v1/opposition-territorial',
      headers := jsonb_build_object('Content-Type','application/json','x-opposition-worker-token',secret.decrypted_secret),
      body := jsonb_build_object('method','borm_sumario','officialFeed',recent),
      timeout_milliseconds := 40000
    ) into strict outgoing
    from vault.decrypted_secrets secret where secret.name = 'base12_opposition_territorial_worker';
  end if;
  update opposition_worker_private.borm_request set forwarded_at = now() where singleton and fetch_id = pending;
  return outgoing;
end;
$$;

revoke all on function opposition_worker_private.request_borm(),opposition_worker_private.forward_borm()
  from public, anon, authenticated, service_role;
select cron.schedule('base12-opposition-borm-download','47 9,17 * * *',
  $job$ select opposition_worker_private.request_borm(); $job$);
select cron.schedule('base12-opposition-borm-process','49 9,17 * * *',
  $job$ select opposition_worker_private.forward_borm(); $job$);
