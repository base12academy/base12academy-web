alter table public.opposition_publications
  add column event_date date,
  add column event_title text,
  add constraint opposition_publications_exam_event_check
    check (
      (event_date is null and event_title is null)
      or (event_date is not null and event_title is not null
          and event_date >= publication_date and length(btrim(event_title)) between 1 and 300)
    );

create index opposition_publications_event_date_idx
  on public.opposition_publications (event_date) where event_date is not null;

-- La fecha oficial afecta a un único perfil del anuncio conjunto del BOE.
update public.opposition_publications p
set event_date = v.confirmed_exam_date,
    event_title = 'Primer ejercicio de Administrativo/a de la Diputación Provincial de Almería, turno libre, a las 12:00 en el Pabellón Moisés Ruiz'
from opposition_worker_private.territorial_reviews v
join public.opposition_sources s on s.id = v.source_id
where p.source_id = v.source_id and p.external_id = v.external_id
  and s.consultation_method = 'bop_almeria_sumario'
  and v.external_id = '3351-2026' and v.decision = 'vinculada'
  and v.confirmed_exam_date = date '2026-12-17';
