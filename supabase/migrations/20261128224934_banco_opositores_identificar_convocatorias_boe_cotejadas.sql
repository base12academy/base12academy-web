-- Convocatorias originales cotejadas con los metadatos XML del BOE.
with verified(reference, published) as (
  values
    ('BOE-A-2026-18375', date '2026-09-01'),
    ('BOE-A-2026-18377', date '2026-09-01'),
    ('BOE-A-2026-18381', date '2026-09-01'),
    ('BOE-A-2026-18458', date '2026-09-02'),
    ('BOE-A-2026-18527', date '2026-09-03'),
    ('BOE-A-2026-18528', date '2026-09-03'),
    ('BOE-A-2026-18782', date '2026-09-08'),
    ('BOE-A-2026-18819', date '2026-09-08'),
    ('BOE-A-2026-18840', date '2026-09-09'),
    ('BOE-A-2026-19013', date '2026-09-11'),
    ('BOE-A-2026-19219', date '2026-09-15'),
    ('BOE-A-2026-19358', date '2026-09-17'),
    ('BOE-A-2026-19651', date '2026-09-22'),
    ('BOE-A-2026-19786', date '2026-09-24'),
    ('BOE-A-2026-19902', date '2026-09-25'),
    ('BOE-A-2026-19903', date '2026-09-25'),
    ('BOE-A-2026-20034', date '2026-09-28'),
    ('BOE-A-2026-20785', date '2026-10-06'),
    ('BOE-A-2026-20935', date '2026-10-08'),
    ('BOE-A-2026-21589', date '2026-10-16'),
    ('BOE-A-2026-21594', date '2026-10-16'),
    ('BOE-A-2026-21595', date '2026-10-16'),
    ('BOE-A-2026-21637', date '2026-10-17'),
    ('BOE-A-2026-21696', date '2026-10-19'),
    ('BOE-A-2026-21702', date '2026-10-19')
)
update public.opposition_calls c
set official_call_identifier = v.reference,
    official_call_identifier_authority = 'BOE'
from verified v
join public.opposition_publications p on p.external_id = v.reference
  and p.publication_date = v.published and p.publication_type = 'convocatoria'
  and p.official_url = 'https://www.boe.es/diario_boe/txt.php?id=' || v.reference
join public.opposition_sources s on s.id = p.source_id and s.source_type = 'boletin_estatal'
where c.id = p.call_id and c.source_id = p.source_id and c.source_external_id = v.reference
  and c.active and c.official_call_identifier is null;
