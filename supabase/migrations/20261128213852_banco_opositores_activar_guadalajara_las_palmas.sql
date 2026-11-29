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
    and s.consultation_method in ('boja_atom','bocm_rss','boc_rss','dog_rss','bop_avila_rss','bome_sumario','bocce_sumario_pdf','doe_sumario','bop_granada_sumario','bop_huesca_sumario','bop_barcelona_sumario','bop_tarragona_sumario','bopa_sumario','docm_sumario','bopv_rss','bop_coruna_sumario','bop_cordoba_sumario','bop_lugo_sumario','bop_pontevedra_sumario','boib_sumario','bon_sumario','bop_cadiz_sumario','bop_soria_sumario','bop_zamora_sumario','boa_sumario','bocantabria_sumario','dogv_sumario','bop_badajoz_sumario','botha_sumario','bop_leon_sumario','bop_caceres_sumario','bop_ourense_sumario','bop_alicante_sumario','bog_sumario','bop_toledo_sumario','bop_tenerife_sumario','bop_segovia_sumario','bop_palencia_sumario','bop_las_palmas_sumario')
    and secret.name='base12_opposition_territorial_worker';
$$;
update public.opposition_sources
set consultation_method = 'bop_las_palmas_sumario', active = true, base_url = 'https://www.boplaspalmas.net/nbop2/'
where source_type = 'boletin_provincial' and territory = 'Las Palmas' and not active;
create table opposition_worker_private.guadalajara_request (
  singleton boolean primary key default true check (singleton),
  index_request bigint not null,
  summary_request bigint,
  forwarded_at timestamptz
);
revoke all on opposition_worker_private.guadalajara_request from public, anon, authenticated, service_role;
alter table opposition_worker_private.guadalajara_request enable row level security;

create function opposition_worker_private.request_guadalajara()
returns bigint language sql security invoker set search_path = ''
as $$
  insert into opposition_worker_private.guadalajara_request (singleton, index_request)
  select true, net.http_get(
    url := 'https://boletin.dguadalajara.es/boletin/',
    timeout_milliseconds := 30000
  )
  where exists (select 1 from public.opposition_sources where active and consultation_method = 'bop_guadalajara_sumario')
  on conflict (singleton) do update set index_request = excluded.index_request,
    summary_request = null, forwarded_at = null
  returning index_request;
$$;

create function opposition_worker_private.request_guadalajara_summary()
returns bigint language plpgsql security invoker set search_path = ''
as $$
declare
  pending bigint;
  summary_path text;
  incoming net._http_response%rowtype;
  outgoing bigint;
begin
  select index_request into pending from opposition_worker_private.guadalajara_request
    where singleton and summary_request is null and forwarded_at is null for update skip locked;
  if pending is null then return null; end if;
  select * into incoming from net._http_response where id = pending;
  if not found then return null; end if;
  if incoming.status_code = 200 and coalesce(length(incoming.content),0) between 100 and 1500000 then
    summary_path := substring(incoming.content from 'href="(/boletin/index\.php/9-general/[0-9]{1,12}-Boletin-Oficial-de-la-Provincia-de-Guadalajara-num-[0-9]{1,4}-de-[a-zA-Z0-9-]{1,100})"');
  end if;
  if summary_path is null then
    perform public.opposition_territorial_failure('bop_guadalajara_sumario','No se recibió la edición de la portada del BOP de Guadalajara');
    update opposition_worker_private.guadalajara_request set forwarded_at = now() where singleton and index_request = pending;
    return null;
  end if;
  outgoing := net.http_get(
    url := 'https://boletin.dguadalajara.es' || summary_path,
    timeout_milliseconds := 30000
  );
  update opposition_worker_private.guadalajara_request set summary_request = outgoing
    where singleton and index_request = pending;
  return outgoing;
end;
$$;

create function opposition_worker_private.forward_guadalajara()
returns bigint language plpgsql security invoker set search_path = ''
as $$
declare
  pending bigint;
  incoming net._http_response%rowtype;
  outgoing bigint;
begin
  select summary_request into pending from opposition_worker_private.guadalajara_request
    where singleton and summary_request is not null and forwarded_at is null for update skip locked;
  if pending is null then return null; end if;
  select * into incoming from net._http_response where id = pending;
  if not found then return null; end if;
  if incoming.status_code is distinct from 200 or coalesce(length(incoming.content),0) not between 100 and 1500000 then
    perform public.opposition_territorial_failure('bop_guadalajara_sumario','No se recibió el sumario del BOP de Guadalajara');
  else
    select net.http_post(
      url := 'https://kishrzopzlmhgyxixefx.supabase.co/functions/v1/opposition-territorial',
      headers := jsonb_build_object('Content-Type','application/json','x-opposition-worker-token',secret.decrypted_secret),
      body := jsonb_build_object('method','bop_guadalajara_sumario','officialFeed',
        jsonb_build_array(jsonb_build_object('html',incoming.content))),
      timeout_milliseconds := 40000
    ) into strict outgoing
    from vault.decrypted_secrets secret where secret.name = 'base12_opposition_territorial_worker';
  end if;
  update opposition_worker_private.guadalajara_request set forwarded_at = now() where singleton and summary_request = pending;
  return outgoing;
end;
$$;

revoke all on function opposition_worker_private.request_guadalajara(),opposition_worker_private.request_guadalajara_summary(),
  opposition_worker_private.forward_guadalajara() from public, anon, authenticated, service_role;

update public.opposition_sources
set consultation_method = 'bop_guadalajara_sumario', active = true,
    base_url = 'https://boletin.dguadalajara.es/boletin/'
where source_type = 'boletin_provincial' and territory = 'Guadalajara' and not active;

select cron.schedule('base12-opposition-guadalajara-index','46 9,17 * * *',
  $job$ select opposition_worker_private.request_guadalajara(); $job$);
select cron.schedule('base12-opposition-guadalajara-summary','48 9,17 * * *',
  $job$ select opposition_worker_private.request_guadalajara_summary(); $job$);
select cron.schedule('base12-opposition-guadalajara-process','50 9,17 * * *',
  $job$ select opposition_worker_private.forward_guadalajara(); $job$);
