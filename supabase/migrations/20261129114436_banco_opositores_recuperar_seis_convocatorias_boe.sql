-- Resoluciones originales del BOE núm. 213, publicado el 29 de agosto de 2026.
-- El texto de cada resolución acredita las plazas. La carga histórica no encola avisos.
with verified(reference, locality, territory, specialty, vacancies, summary) as (
  values
    ('BOE-A-2026-18294', 'Gijón', 'Asturias', 'Director/a de Programas', 6, '6 plazas de personal laboral fijo en turno libre. El plazo original era de 20 días hábiles.'),
    ('BOE-A-2026-18295', 'Gijón', 'Asturias', 'Técnico/a de Programas', 3, '3 plazas de personal laboral fijo en turno libre. El plazo original era de 20 días hábiles.'),
    ('BOE-A-2026-18296', 'Móstoles', 'Madrid', 'Técnico/a Medio de Juventud', 1, '1 plaza de personal laboral fijo reservada a personas con discapacidad. El plazo original era de 20 días naturales.'),
    ('BOE-A-2026-18297', 'Móstoles', 'Madrid', 'Monitor/a Físico-Deportivo/a', 6, '6 plazas de personal laboral fijo en turno libre. El plazo original era de 20 días naturales.'),
    ('BOE-A-2026-18298', 'Móstoles', 'Madrid', 'Operario/a de Servicios (Oficios, Deporte y Cultura)', 30, '30 plazas: 1 de personal funcionario y 29 de personal laboral fijo. De las laborales, 23 son de turno libre y 6 están reservadas a personas con discapacidad. El plazo original era de 20 días naturales.'),
    ('BOE-A-2026-18299', 'Villavieja del Lozoya', 'Madrid', 'Técnico/a de Gestión de Asuntos Generales', 1, '1 plaza de Administración General por turno libre de estabilización. El plazo original era de 20 días hábiles.')
), source as (
  select id, name
  from public.opposition_sources
  where source_type = 'boletin_estatal' and consultation_method = 'boe_sumario_api'
), new_calls as (
  insert into public.opposition_calls (
    source_id, source_external_id, official_call_identifier, official_call_identifier_authority,
    slug, title, summary, organisation, administration, territory, province, locality, specialty,
    vacancies, access_system, status, publication_date, official_url, bulletin_name,
    bulletin_identifier, last_official_update
  )
  select s.id, v.reference, v.reference, 'BOE',
    lower(v.reference), v.specialty || ' — Ayuntamiento de ' || v.locality,
    v.summary, 'Ayuntamiento de ' || v.locality, 'ADMINISTRACIÓN LOCAL',
    v.territory, v.territory, v.locality, v.specialty,
    v.vacancies, 'Concurso-oposición', 'cerrada', date '2026-08-29',
    'https://www.boe.es/diario_boe/txt.php?id=' || v.reference, s.name,
    'BOE-S-2026-213', date '2026-08-29'::timestamp at time zone 'Europe/Madrid'
  from verified v cross join source s
  where not exists (
    select 1 from public.opposition_publications p
    where p.source_id = s.id and p.external_id = v.reference
  )
  on conflict (source_id, source_external_id) do nothing
  returning id, source_id, source_external_id, summary, publication_date,
    official_url, bulletin_name, bulletin_identifier
)
insert into public.opposition_publications (
  call_id, source_id, external_id, publication_type, publication_date, official_url,
  official_pdf_url, bulletin_name, bulletin_identifier, change_summary, relevance
)
select id, source_id, source_external_id, 'convocatoria', publication_date, official_url,
  'https://www.boe.es/boe/dias/2026/08/29/pdfs/' || source_external_id || '.pdf',
  bulletin_name, bulletin_identifier, summary, 'informativa'
from new_calls
on conflict (source_id, external_id) do nothing;
