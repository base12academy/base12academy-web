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
    and s.consultation_method in ('boja_atom','bocm_rss','boc_rss','dog_rss','bop_avila_rss','bome_sumario','bocce_sumario_pdf','doe_sumario','bop_granada_sumario','bop_huesca_sumario','bop_barcelona_sumario','bop_tarragona_sumario','bopa_sumario','docm_sumario','bopv_rss','bop_coruna_sumario','bop_cordoba_sumario','bop_lugo_sumario','bop_pontevedra_sumario','boib_sumario','bon_sumario','bop_cadiz_sumario','bop_soria_sumario','bop_zamora_sumario','boa_sumario','bocantabria_sumario','dogv_sumario','bop_badajoz_sumario','botha_sumario','bop_leon_sumario','bop_caceres_sumario','bop_ourense_sumario','bop_alicante_sumario','bog_sumario','bop_toledo_sumario','bop_tenerife_sumario')
    and secret.name='base12_opposition_territorial_worker';
$$;
update public.opposition_sources s
set consultation_method = v.method, active = true, base_url = v.url
from (values
  ('Toledo','bop_toledo_sumario','https://bop.diputoledo.es/webEbop/ebopCalendar.jsp'),
  ('Santa Cruz de Tenerife','bop_tenerife_sumario','https://www.bopsantacruzdetenerife.es/bopsc2/main1.php')
) v(territory,method,url)
where s.source_type = 'boletin_provincial' and s.territory = v.territory and not s.active;
