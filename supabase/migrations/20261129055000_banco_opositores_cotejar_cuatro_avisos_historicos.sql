-- Completa cuatro historiales del BOE después de cotejar sus resoluciones matrices.
-- Ninguna operación de este lote envía o encola notificaciones.
with originals(ref, published, bulletin, role, issuer, administration, places, detail) as (
  values
    ('BOE-A-2026-10452', date '2026-05-14', 'BOE-S-2026-117',
     'Personal laboral fijo de los buques Esperanza del Mar y Juan de la Cosa',
     'Instituto Social de la Marina', 'Ministerio de Inclusión, Seguridad Social y Migraciones', 60,
     'Dos procesos selectivos del Instituto Social de la Marina para los buques de apoyo sanitario. Se publicaron 50 plazas por acceso libre y 10 por promoción interna.'),
    ('BOE-A-2025-27056', date '2025-12-30', 'BOE-S-2025-314',
     'Agentes de la Hacienda Pública',
     'Agencia Estatal de Administración Tributaria', 'Ministerio de Hacienda', 1400,
     'Resolución de 22 de diciembre de 2025. El BOE publica 1.000 plazas de acceso libre y 400 de promoción interna.')
)
insert into public.opposition_calls (
  source_id, source_external_id, official_call_identifier, official_call_identifier_authority,
  slug, title, summary, organisation, administration, territory, province, locality, specialty,
  group_category, vacancies, access_system, publication_date, official_url, bulletin_name, bulletin_identifier,
  last_official_update
)
select s.id, o.ref, o.ref, 'BOE', lower(o.ref), o.role, o.detail,
  o.issuer, o.administration, 'España', null, null, o.role,
  null, o.places, 'Acceso libre y promoción interna', o.published,
  'https://www.boe.es/diario_boe/txt.php?id=' || o.ref, s.name, o.bulletin,
  o.published::timestamp at time zone 'Europe/Madrid'
from originals o cross join public.opposition_sources s
where s.consultation_method = 'boe_sumario_api' and s.source_type = 'boletin_estatal'
on conflict (source_id, source_external_id) do nothing;

insert into public.opposition_publications (
  call_id, source_id, external_id, publication_type, publication_date, bulletin_name, bulletin_identifier,
  official_url, official_pdf_url, change_summary, relevance
)
select c.id, c.source_id, c.official_call_identifier, 'convocatoria', c.publication_date, c.bulletin_name,
  c.bulletin_identifier, c.official_url,
  'https://www.boe.es/boe/dias/' || to_char(c.publication_date, 'YYYY/MM/DD') || '/pdfs/' || c.official_call_identifier || '.pdf',
  'Publicación original de las bases en el BOE.', 'informativa'
from public.opposition_calls c join public.opposition_sources s on s.id = c.source_id
where s.consultation_method = 'boe_sumario_api'
  and c.official_call_identifier_authority = 'BOE' and c.active
  and c.official_call_identifier in ('BOE-A-2026-10452', 'BOE-A-2025-27056')
on conflict (source_id, external_id) do nothing;

do $migration$
declare
  verified record;
  notice_row public.opposition_publications%rowtype;
  previous_call public.opposition_calls%rowtype;
  original_call public.opposition_calls%rowtype;
begin
  for verified in
    select * from (values
      ('BOE-A-2026-19071', 'BOE-A-2026-10452', 'listas', 'modificacion'),
      ('BOE-A-2026-19132', 'BOE-A-2026-16382', 'listas', 'listas'),
      ('BOE-A-2026-19134', 'BOE-A-2025-27053', 'listas', 'modificacion'),
      ('BOE-A-2026-19135', 'BOE-A-2025-27056', 'convocatoria', 'seleccion')
    ) as f(notice, original, old_type, new_type)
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
      or notice_row.publication_type is distinct from verified.old_type then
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
    set call_id = original_call.id, publication_type = verified.new_type
    where id = notice_row.id;

    update public.opposition_calls
    set related_external_ids = array_append(array_remove(related_external_ids, verified.notice), verified.notice),
        status = case when status <> 'publicada' or exists (
          select 1 from public.opposition_publications
          where call_id = original_call.id and publication_date > notice_row.publication_date
        ) then status when verified.new_type = 'listas' then 'listas publicadas' else 'actualizada' end,
        last_official_update = greatest(last_official_update, notice_row.publication_date::timestamp at time zone 'Europe/Madrid')
    where id = original_call.id;

    update public.opposition_calls
    set active = false, official_call_identifier = null, official_call_identifier_authority = null
    where id = previous_call.id;
  end loop;
end;
$migration$;

-- La corrección BOE-A-2026-19071 modifica la lista provisional de julio.
insert into public.opposition_publications (
  call_id, source_id, external_id, publication_type, publication_date, bulletin_name,
  bulletin_identifier, official_url, official_pdf_url, change_summary, relevance
)
select c.id, c.source_id, 'BOE-A-2026-16387', 'listas', date '2026-07-28',
  c.bulletin_name, 'BOE-S-2026-183',
  'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-16387',
  'https://www.boe.es/boe/dias/2026/07/28/pdfs/BOE-A-2026-16387.pdf',
  'Relación provisional del proceso selectivo del Instituto Social de la Marina publicado en BOE-A-2026-10452.',
  'informativa'
from public.opposition_calls c join public.opposition_sources s on s.id = c.source_id
where c.official_call_identifier = 'BOE-A-2026-10452'
  and c.official_call_identifier_authority = 'BOE' and c.active and s.consultation_method = 'boe_sumario_api'
on conflict (source_id, external_id) do nothing;
