-- Las diez referencias se han cotejado con el sumario del BOE. Cada título indica una plaza.
update public.opposition_calls c set vacancies = 1
from public.opposition_sources s
where c.source_id=s.id and s.source_type='boletin_estatal'
  and c.active and c.vacancies is null and c.official_call_identifier_authority='BOE'
  and c.created_at < timestamptz '2026-11-28 00:00:00+00'
  and c.title ~* 'Ayuntamiento.+referente a la convocatoria para proveer una plaza\.$'
  and c.official_call_identifier in (
    'BOE-A-2026-18198',
    'BOE-A-2026-18488',
    'BOE-A-2026-18817',
    'BOE-A-2026-19896',
    'BOE-A-2026-19897',
    'BOE-A-2026-20326',
    'BOE-A-2026-20654',
    'BOE-A-2026-20655',
    'BOE-A-2026-20857',
    'BOE-A-2026-21999'
  );

-- La rectificación de la UNED cita la convocatoria BOE-A-2026-16617, que faltaba.
insert into public.opposition_calls (
  source_id,source_external_id,official_call_identifier,official_call_identifier_authority,
  slug,title,summary,organisation,administration,territory,specialty,vacancies,access_system,
  bulletin_name,bulletin_identifier,publication_date,official_url,last_official_update
)
select s.id,'BOE-A-2026-16617','BOE-A-2026-16617','BOE',
  'boe-a-2026-16617','Catedráticos de Universidad de la UNED',
  'Concurso de acceso a once plazas de Catedrático de Universidad. Los perfiles y las áreas figuran en el anexo I.',
  'Universidad Nacional de Educación a Distancia','Universidades','España','Catedrático de Universidad',11,'Concurso de acceso',
  s.name,'BOE-S-2026-185',date '2026-07-30',
  'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-16617',date '2026-07-30'::timestamp at time zone 'Europe/Madrid'
from public.opposition_sources s
where s.consultation_method='boe_sumario_api' and s.source_type='boletin_estatal'
on conflict (source_id,source_external_id) do nothing;

insert into public.opposition_publications (
  call_id,source_id,external_id,publication_type,publication_date,bulletin_name,bulletin_identifier,
  official_url,official_pdf_url,change_summary,relevance
)
select c.id,c.source_id,c.official_call_identifier,'convocatoria',c.publication_date,c.bulletin_name,c.bulletin_identifier,
  c.official_url,'https://www.boe.es/boe/dias/2026/07/30/pdfs/BOE-A-2026-16617.pdf','Publicación original del concurso de acceso en el BOE.','informativa'
from public.opposition_calls c join public.opposition_sources s on s.id=c.source_id
where c.active and c.official_call_identifier='BOE-A-2026-16617' and c.official_call_identifier_authority='BOE' and s.consultation_method='boe_sumario_api'
on conflict (source_id,external_id) do nothing;

do $migration$
declare
  verified record;
  notice_row public.opposition_publications%rowtype;
  previous_call public.opposition_calls%rowtype;
  original_call public.opposition_calls%rowtype;
begin
  for verified in
    select * from (values
      ('BOE-A-2026-21381', 'BOE-A-2026-16617'),
      ('BOE-A-2026-21973', 'BOE-A-2026-21700')
    ) as f(notice, original)
  loop
    select p.* into notice_row
    from public.opposition_publications p
    join public.opposition_sources s on s.id = p.source_id
    where p.external_id = verified.notice and s.source_type = 'boletin_estatal'
    for update of p;
    if not found then raise exception 'Falta la publicación %', verified.notice; end if;

    select * into previous_call from public.opposition_calls where id = notice_row.call_id for update;
    if previous_call.official_call_identifier = verified.original
      and previous_call.official_call_identifier_authority = 'BOE' then continue; end if;
    if previous_call.source_external_id is distinct from verified.notice
      or (previous_call.official_call_identifier is not null and (
        previous_call.official_call_identifier is distinct from verified.notice
        or previous_call.official_call_identifier_authority is distinct from 'BOE'
      ))
      or previous_call.source_id is distinct from notice_row.source_id
      or notice_row.publication_type is distinct from 'modificacion' then
      raise exception 'La ficha % requiere revisar su vinculación', verified.notice;
    end if;

    select * into original_call from public.opposition_calls
    where source_id = notice_row.source_id and official_call_identifier = verified.original
      and official_call_identifier_authority = 'BOE' and active
    for update;
    if not found or not exists (
      select 1 from public.opposition_publications p
      where p.call_id = original_call.id and p.source_id = original_call.source_id
        and p.external_id = verified.original and p.publication_type = 'convocatoria'
    ) then raise exception 'Falta la convocatoria original %', verified.original; end if;

    if exists (select 1 from public.opposition_alerts where call_id = previous_call.id)
      or exists (select 1 from public.opposition_notification_log where call_id = previous_call.id)
      or exists (select 1 from public.opposition_publications where call_id = previous_call.id and id <> notice_row.id) then
      raise exception 'La ficha % contiene relaciones que requieren revisión', verified.notice;
    end if;

    update public.opposition_publications
    set call_id = original_call.id
    where id = notice_row.id;

    update public.opposition_calls
    set related_external_ids = array_append(array_remove(related_external_ids, verified.notice), verified.notice),
        status = case when status <> 'publicada' or exists (
          select 1 from public.opposition_publications
          where call_id = original_call.id and publication_date > notice_row.publication_date
        ) then status else 'actualizada' end,
        last_official_update = greatest(last_official_update, notice_row.publication_date::timestamp at time zone 'Europe/Madrid')
    where id = original_call.id;

    update public.opposition_calls
    set active = false, official_call_identifier = null, official_call_identifier_authority = null
    where id = previous_call.id;
  end loop;
end;
$migration$;
