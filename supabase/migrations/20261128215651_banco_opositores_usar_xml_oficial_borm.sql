create or replace function opposition_worker_private.request_borm()
returns bigint language sql security invoker set search_path = ''
as $$
  insert into opposition_worker_private.borm_request (singleton, fetch_id)
  select true, net.http_get(
    url := 'https://transparencia.carm.es/rest-services/services/restFile/BORMIndice.xml',
    headers := jsonb_build_object('Accept','application/xml'),
    timeout_milliseconds := 40000
  )
  where exists (select 1 from public.opposition_sources where active and consultation_method = 'borm_sumario')
  on conflict (singleton) do update set fetch_id = excluded.fetch_id, forwarded_at = null
  returning fetch_id;
$$;

create or replace function opposition_worker_private.forward_borm()
returns bigint language plpgsql security invoker set search_path = ''
as $$
declare
  pending bigint;
  incoming net._http_response%rowtype;
  recent jsonb;
  day_now date := (now() at time zone 'Europe/Madrid')::date;
  outgoing bigint;
begin
  select fetch_id into pending from opposition_worker_private.borm_request
    where singleton and forwarded_at is null for update skip locked;
  if pending is null then return null; end if;
  select * into incoming from net._http_response where id = pending;
  if not found then return null; end if;
  if incoming.status_code = 200 and coalesce(length(incoming.content),0) between 20 and 20000000
    and left(ltrim(incoming.content), 5) = '<?xml'
    and position('<!DOCTYPE' in upper(incoming.content)) = 0
    and pg_input_is_valid(incoming.content,'xml') then
    select jsonb_agg(jsonb_build_array(issue_type, notice, document_id, issue, publication_date, title,
        null, null, null, issuer, null, year, null, null, null, null, reference, detail, attachment, null))
      into recent
    from xmltable('/resultados/resultado' passing xmlparse(document incoming.content) columns
      issue_type text path 'Publicacion', notice text path 'ID_Anuncio',
      document_id text path 'ID_Objeto_Digital_Anuncio', issue text path 'Num_Publicacion',
      publication_date text path 'Fec_Publicacion', title text path 'Sumario',
      issuer text path 'Anunciante', year text path 'Ejercicio_Publicacion', reference text path 'NPE',
      detail text path 'URL_HTML', attachment text path 'URL_PDF'
    ) publication
    where left(publication_date,10) between (day_now-14)::text and day_now::text;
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

