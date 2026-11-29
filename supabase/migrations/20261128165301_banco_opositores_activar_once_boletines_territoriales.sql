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
    and s.consultation_method in ('boja_atom','bocm_rss','boc_rss','dog_rss','bop_avila_rss','bome_sumario','bocce_sumario_pdf','doe_sumario','bop_granada_sumario','bop_huesca_sumario','bop_barcelona_sumario','bop_tarragona_sumario','bopa_sumario','docm_sumario','bopv_rss','bop_coruna_sumario','bop_cordoba_sumario','bop_lugo_sumario','bop_pontevedra_sumario')
    and secret.name='base12_opposition_territorial_worker';
$$;

update public.opposition_sources s
set consultation_method = v.method, active = true, base_url = v.base_url
from (values
  ('boletin_provincial','Granada','bop_granada_sumario','https://bop.dipgra.es/publica/consulta-de-bops/'),
  ('boletin_provincial','Huesca','bop_huesca_sumario','https://bop.dphuesca.es/publica/consulta-de-bops/'),
  ('boletin_provincial','Barcelona','bop_barcelona_sumario','https://bop.diba.cat/butlleti-del-dia'),
  ('boletin_provincial','Tarragona','bop_tarragona_sumario','https://aplicacions.dipta.cat/bopt/web/butlleti-del-dia'),
  ('boletin_autonomico','Asturias','bopa_sumario','https://miprincipado.asturias.es/bopa'),
  ('boletin_autonomico','Castilla-La Mancha','docm_sumario','https://docm.jccm.es/portaldocm/sumario.do'),
  ('boletin_autonomico','País Vasco','bopv_rss','https://www.euskadi.eus/bopv2/datos/Ultimo.xml'),
  ('boletin_provincial','A Coruña','bop_coruna_sumario','https://bop.dacoruna.gal/bopportal/ultimoBoletin'),
  ('boletin_provincial','Córdoba','bop_cordoba_sumario','https://bop.dipucordoba.es/'),
  ('boletin_provincial','Lugo','bop_lugo_sumario','https://www.deputacionlugo.gal/boletin-oficial-da-provincia-de-lugo/ultimo-bop'),
  ('boletin_provincial','Pontevedra','bop_pontevedra_sumario','https://boppo.depo.gal/es')
) v(kind,territory,method,base_url)
where s.source_type=v.kind and s.territory=v.territory and not s.active;
