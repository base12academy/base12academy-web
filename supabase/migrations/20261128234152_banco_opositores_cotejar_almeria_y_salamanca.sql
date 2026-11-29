-- Cotejo manual de anuncios de Almería y Salamanca con sus expedientes originales.
-- Las altas de este lote son históricas. No se crean alertas ni notificaciones.
create temporary table banco_cotejo_raices (
  ref text primary key, method text, authority text, title text, detail text,
  issuer text, region text, province text, locality text, vacancies integer,
  access_system text, group_category text, status text, date date, bulletin text,
  url text, pdf text
) on commit drop;

insert into banco_cotejo_raices values
  ('BOE-A-2026-17781', 'boe_sumario_api', 'BOE',
   'Convocatoria de varias plazas de la Diputación Provincial de Almería',
   'El anuncio incluye cuatro plazas de Administrativo/a de Administración General por oposición en turno libre. Las bases se publicaron en el BOP de Almería n.º 131, de 10 de julio de 2026.',
   'Diputación Provincial de Almería', 'Andalucía', 'Almería', null, null, null, null,
   'publicada', '2026-08-15', 'BOE-S-2026-200',
   'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-17781',
   'https://www.boe.es/boe/dias/2026/08/15/pdfs/BOE-A-2026-17781.pdf'),
  ('BOE-A-2026-21831', 'boe_sumario_api', 'BOE',
   'Jefe/a de Dotación del Ayuntamiento de Almería',
   'Cinco plazas del servicio de extinción de incendios. Las bases se publicaron en el BOP de Almería n.º 171, de 4 de septiembre de 2026.',
   'Ayuntamiento de Almería', 'Andalucía', 'Almería', 'Almería', 5, 'Concurso-oposición por promoción interna', 'C1',
   'listas publicadas', '2026-10-20', 'BOE-S-2026-260',
   'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-21831',
   'https://www.boe.es/boe/dias/2026/10/20/pdfs/BOE-A-2026-21831.pdf'),
  ('BOE-A-2026-11031', 'boe_sumario_api', 'BOE',
   'Coordinador/a de Servicios Culturales del Ayuntamiento de Ciudad Rodrigo',
   'Una plaza de personal laboral fijo. Bases publicadas en el BOP de Salamanca n.º 91, de 15 de mayo de 2026, con CVE BOP-SA-20260515-007.',
   'Ayuntamiento de Ciudad Rodrigo', 'Castilla y León', 'Salamanca', 'Ciudad Rodrigo', 1, 'Oposición en turno libre', null,
   'actualizada', '2026-05-22', 'BOE-S-2026-125',
   'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-11031',
   'https://www.boe.es/boe/dias/2026/05/22/pdfs/BOE-A-2026-11031.pdf'),
  ('BOE-A-2025-4781', 'boe_sumario_api', 'BOE',
   'Psicología y Educación de la Diputación Provincial de Salamanca',
   'Una plaza de Psicólogo/a y dos de Educador/a por promoción interna. Bases publicadas en el BOP de Salamanca n.º 34, de 19 de febrero de 2025, y rectificadas en el n.º 40, de 27 de febrero de 2025.',
   'Diputación Provincial de Salamanca', 'Castilla y León', 'Salamanca', null, 3, 'Concurso-oposición por promoción interna', null,
   'publicada', '2025-03-11', 'BOE-S-2025-60',
   'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-4781',
   'https://www.boe.es/boe/dias/2025/03/11/pdfs/BOE-A-2025-4781.pdf'),
  ('BOE-A-2025-6553', 'boe_sumario_api', 'BOE',
   'Personal de Limpieza del Ayuntamiento de Monterrubio de Armuña',
   'Una plaza de personal laboral fijo de la oferta de 2023. Bases del BOP de Salamanca n.º 39, de 26 de febrero de 2025, con CVE BOP-SA-20250226-010, rectificadas en el BOP n.º 45, de 10 de marzo de 2025.',
   'Ayuntamiento de Monterrubio de Armuña', 'Castilla y León', 'Salamanca', 'Monterrubio de Armuña', 1, 'Concurso-oposición', null,
   'finalizada', '2025-04-01', 'BOE-S-2025-78',
   'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-6553',
   'https://www.boe.es/boe/dias/2025/04/01/pdfs/BOE-A-2025-6553.pdf'),
  ('BOP-SA-20260824-002', 'bop_salamanca_sumario', 'BOP Salamanca',
   'Dinamización Sociocultural del Ayuntamiento de Aldearrubia',
   'Una plaza vacante mediante contrato laboral temporal de sustitución y creación de bolsa de empleo. Las bases establecen la selección por concurso.',
   'Ayuntamiento de Aldearrubia', 'Castilla y León', 'Salamanca', 'Aldearrubia', 1, 'Concurso', 'A2',
   'listas publicadas', '2026-08-24', 'BOP Salamanca 2026/162',
   'https://www.lasalina.es/documentacion/bop/2026/20260824/BOP-SA-20260824-002.pdf',
   'https://www.lasalina.es/documentacion/bop/2026/20260824/BOP-SA-20260824-002.pdf');

create temporary table banco_cotejo_avisos (
  method text, ref text, root text references banco_cotejo_raices (ref),
  kind text, exam_date date, detail text, primary key (method,ref)
) on commit drop;

insert into banco_cotejo_avisos values
  ('bop_almeria_sumario', '3351-2026', 'BOE-A-2026-17781', 'fecha_examen', '2026-12-17',
   'Lista definitiva y primer ejercicio del turno libre de cuatro plazas de Administrativo/a. La prueba se fija para el 17 de diciembre de 2026 a las 12:00, en el Pabellón Moisés Ruiz. La fecha solo corresponde a este perfil del anuncio conjunto.'),
  ('bop_almeria_sumario', '3337-2026', 'BOE-A-2026-21831', 'listas', null,
   'Lista provisional y designación del tribunal. La sesión del 30 de noviembre de 2026 a las 08:00 corresponde a la constitución del tribunal y a la fase de concurso.'),
  ('bop_salamanca_sumario', 'BOP-SA-20261127-006', 'BOE-A-2026-11031', 'modificacion', null,
   'Modificación de la composición del tribunal de la plaza de Coordinador/a de Servicios Culturales.'),
  ('bop_salamanca_sumario', 'BOP-SA-20261125-002', 'BOE-A-2025-4781', 'nombramiento', null,
   'Nombramiento relativo únicamente a la plaza de Psicólogo/a de promoción interna, código 2024B01. El aviso cita el BOP de Salamanca n.º 34, de 19 de febrero de 2025.'),
  ('bop_salamanca_sumario', 'BOP-SA-20261123-009', 'BOE-A-2025-6553', 'nombramiento', null,
   'Contratación tras finalizar el proceso de una plaza de Personal de Limpieza de la oferta de empleo de 2023.'),
  ('bop_salamanca_sumario', 'BOP-SA-20261124-004', 'BOP-SA-20260824-002', 'listas', null,
   'Lista definitiva de Dinamización Sociocultural y bolsa de empleo. Cita expresamente las bases del BOP de Salamanca n.º 162, de 24 de agosto de 2026.'),
  ('bop_salamanca_sumario', 'BOP-SA-20261124-010', null, null, null,
   'Oferta de Empleo Público de Galindo y Perahuy de 2026. El anuncio aprueba la oferta y no abre un plazo de solicitudes.');

insert into public.opposition_calls (
  source_id, source_external_id, official_call_identifier_authority, official_call_identifier,
  slug, title, summary, organisation, administration, territory, province, locality,
  vacancies, access_system, group_category, status, publication_date, bulletin_name, bulletin_identifier,
  official_url, last_official_update
)
select s.id, r.ref, r.authority, r.ref, lower(r.ref), r.title, r.detail, r.issuer,
  'Administración Local', r.region, r.province, r.locality, r.vacancies, r.access_system,
  r.group_category, r.status, r.date, s.name, r.bulletin, r.url, r.date::timestamptz
from banco_cotejo_raices r
join public.opposition_sources s on s.consultation_method = r.method
on conflict do nothing;

insert into public.opposition_publications (
  call_id, source_id, external_id, publication_type, publication_date, bulletin_name,
  bulletin_identifier, official_url, official_pdf_url, change_summary, relevance
)
select c.id, s.id, r.ref, case when r.authority = 'BOE' then 'convocatoria' else 'bases' end,
  r.date, s.name, r.bulletin, r.url, r.pdf, r.detail, 'informativa'
from banco_cotejo_raices r
join public.opposition_sources s on s.consultation_method = r.method
join public.opposition_calls c on c.official_call_identifier = r.ref
  and c.official_call_identifier_authority = r.authority and c.active
union all
select c.id, i.source_id, i.external_id, a.kind, i.publication_date, s.name,
  i.bulletin_identifier, i.official_url, i.official_pdf_url, a.detail, 'informativa'
from banco_cotejo_avisos a
join banco_cotejo_raices r on r.ref = a.root
join public.opposition_sources s on s.consultation_method = a.method
join public.opposition_territorial_inbox i on i.source_id = s.id and i.external_id = a.ref
join public.opposition_calls c on c.official_call_identifier = r.ref
  and c.official_call_identifier_authority = r.authority and c.active
on conflict (source_id, external_id) do nothing;

insert into opposition_worker_private.territorial_reviews (
  source_id, external_id, decision, prior_reference, publication_type, evidence_note,
  evidence_url, official_pdf_url, confirmed_exam_date
)
select i.source_id, i.external_id, case when a.root is null then 'programa_previo' else 'vinculada' end,
  a.root, a.kind, a.detail, i.official_url, i.official_pdf_url, a.exam_date
from banco_cotejo_avisos a
join public.opposition_sources s on s.consultation_method = a.method
join public.opposition_territorial_inbox i on i.source_id = s.id and i.external_id = a.ref
on conflict (source_id, external_id) do nothing;

-- Comprueba ambas referencias antes de considerar resuelto cada cruce.
do $$
begin
  if exists (
    select 1
    from banco_cotejo_avisos a
    where not exists (
      select 1
      from public.opposition_sources s
      join opposition_worker_private.territorial_reviews v
        on v.source_id = s.id and v.external_id = a.ref
      left join public.opposition_publications p
        on p.source_id = v.source_id and p.external_id = v.external_id
      left join public.opposition_calls c on c.id = p.call_id and c.active
      where s.consultation_method = a.method
        and v.prior_reference is not distinct from a.root
        and ((a.root is null and p.id is null) or c.official_call_identifier = a.root)
    )
  ) then
    raise exception 'No se pudo confirmar el vínculo de los boletines de Almería y Salamanca';
  end if;
end
$$;

update public.opposition_calls c
set last_official_update = greatest(c.last_official_update, latest.date::timestamptz)
from (
  select p.call_id, max(p.publication_date) as date
  from banco_cotejo_avisos a
  join public.opposition_sources s on s.consultation_method = a.method
  join public.opposition_publications p on p.source_id = s.id and p.external_id = a.ref
  group by p.call_id
) latest
where c.id = latest.call_id and c.last_official_update < latest.date::timestamptz;
