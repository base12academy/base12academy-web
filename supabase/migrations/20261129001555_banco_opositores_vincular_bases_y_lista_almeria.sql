-- Anuncios históricos cotejados con el BOE-A-2026-17781 y los PDF firmados
-- del BOP de Almería. No se modifica el estado del expediente ni se encolan avisos.
do $$
declare
  almeria_source public.opposition_sources.id%type;
  expediente public.opposition_calls.id%type;
begin
  select id into strict almeria_source
  from public.opposition_sources
  where consultation_method = 'bop_almeria_sumario';

  select c.id into strict expediente
  from public.opposition_calls c
  where c.official_call_identifier_authority = 'BOE'
    and c.official_call_identifier = 'BOE-A-2026-17781'
    and c.active
    and exists (
      select 1 from public.opposition_publications p
      where p.call_id = c.id and p.source_id = almeria_source
        and p.external_id = '3351-2026'
    );

  insert into public.opposition_publications (
    call_id, source_id, external_id, publication_type, publication_date,
    bulletin_name, bulletin_identifier, official_url, official_pdf_url,
    change_summary, relevance
  )
  select expediente, s.id, p.ref, p.kind, p.published, s.name, p.bulletin,
    p.url, p.url, p.summary, 'informativa'
  from public.opposition_sources s
  cross join (values
    ('1931-2026', 'bases', date '2026-07-10', 'BOP Almería 2026/131',
     'https://app.dipalme.org/bop/services/manager/edicto/2026/1931/anuncio.pdf',
     'Bases específicas de las cuatro plazas de Administrativo/a de Administración General por oposición en turno libre.'),
    ('2592-2026', 'listas', date '2026-09-29', 'BOP Almería 2026/188',
     'https://app.dipalme.org/bop/services/manager/edicto/2026/2592/anuncio.pdf',
     'Lista provisional de las cuatro plazas de Administrativo/a de Administración General. La resolución concede diez días hábiles de subsanación.')
  ) as p(ref, kind, published, bulletin, url, summary)
  where s.id = almeria_source
  on conflict (source_id, external_id) do nothing;

  if exists (
    select 1 from public.opposition_publications p
    where p.source_id = almeria_source and p.external_id in ('1931-2026', '2592-2026')
      and p.call_id <> expediente
  ) then
    raise exception 'Hay un vínculo previo incompatible con BOE-A-2026-17781';
  end if;
end
$$;
