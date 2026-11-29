-- Fuente: BOE-A-2026-21831 y anuncio 3337-2026 del BOP de Almería.
-- Se conserva el expediente y su URL existentes.
update public.opposition_calls c
set title = 'Jefe/a de Dotación del Ayuntamiento de Almería',
    summary = 'Cinco plazas del servicio de extinción de incendios. Las bases se publicaron en el BOP de Almería n.º 171, de 4 de septiembre de 2026.',
    organisation = 'Ayuntamiento de Almería',
    administration = 'Administración Local',
    territory = 'Andalucía',
    province = 'Almería',
    locality = 'Almería',
    specialty = 'Jefe/a de Dotación',
    group_category = 'C1',
    access_system = 'Concurso-oposición por promoción interna',
    status = case when c.status = 'publicada' then 'listas publicadas' else c.status end
where c.official_call_identifier_authority = 'BOE' and c.official_call_identifier = 'BOE-A-2026-21831'
  and c.active and c.territory = 'España'
  and exists (
    select 1
    from public.opposition_publications p join public.opposition_sources s on s.id=p.source_id
    where p.call_id=c.id and p.external_id='3337-2026' and s.consultation_method='bop_almeria_sumario'
  );
