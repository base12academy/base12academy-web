-- BOE-A-2026-20318 remite a las bases firmadas de la AEAT (CSV BQMQ2RT2TF4FJ86J).
-- Base 1.2: 12 plazas de la OEP 2025 y 28 plazas de la OEP 2026.
update public.opposition_calls c
set vacancies = 40
from public.opposition_sources s
where c.source_id = s.id
  and c.official_call_identifier = 'BOE-A-2026-20318'
  and c.active
    and c.created_at <= timestamptz '2026-11-27 17:40:08 Europe/Madrid'
    and c.official_call_identifier_authority = 'BOE'
    and c.vacancies is null
    and s.source_type = 'boletin_estatal'
    and s.consultation_method = 'boe_sumario_api'
    and exists (
      select 1 from public.opposition_publications p
      where p.call_id = c.id and p.source_id = c.source_id and p.external_id = c.official_call_identifier
    );
