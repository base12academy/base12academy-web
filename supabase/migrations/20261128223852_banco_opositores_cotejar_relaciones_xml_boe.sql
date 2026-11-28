-- Relaciones de origen verificadas en el apartado «Anteriores» del XML oficial del BOE.
do $migration$
declare
  verified record;
  notice_row public.opposition_publications%rowtype;
  previous_call public.opposition_calls%rowtype;
  original_call public.opposition_calls%rowtype;
begin
  for verified in
    select * from (values
      ('BOE-A-2026-18553', 'BOE-A-2026-18463', 'modificacion', 'modificacion', 'actualizada', null::date),
      ('BOE-A-2026-19870', 'BOE-A-2026-19716', 'modificacion', 'modificacion', 'actualizada', null),
      ('BOE-A-2026-20783', 'BOE-A-2026-18737', 'convocatoria', 'resolucion', 'cerrada', null),
      ('BOE-A-2026-20848', 'BOE-A-2026-18384', 'listas', 'listas', 'listas publicadas', null),
      ('BOE-A-2026-21343', 'BOE-A-2026-20627', 'modificacion', 'cambio_plazo', 'actualizada', null),
      ('BOE-A-2026-21344', 'BOE-A-2026-20628', 'modificacion', 'cambio_plazo', 'actualizada', null),
      ('BOE-A-2026-21478', 'BOE-A-2026-18219', 'listas', 'listas', 'examen convocado', date '2026-11-22'),
      ('BOE-A-2026-21896', 'BOE-A-2026-21813', 'modificacion', 'modificacion', 'actualizada', null),
      ('BOE-A-2026-22001', 'BOE-A-2026-20196', 'modificacion', 'modificacion', 'actualizada', null)
    ) as f(notice, original, old_type, new_type, new_status, exam_day)
  loop
    select p.* into notice_row
    from public.opposition_publications p
    join public.opposition_sources s on s.id = p.source_id
    where p.external_id = verified.notice and s.source_type = 'boletin_estatal'
    for update of p;
    if not found then continue; end if;

    select * into previous_call from public.opposition_calls where id = notice_row.call_id for update;
    if previous_call.source_external_id = verified.original then continue; end if;
    if previous_call.source_external_id is distinct from verified.notice
      or previous_call.official_call_identifier is not null
      or previous_call.source_id is distinct from notice_row.source_id
      or notice_row.publication_type is distinct from verified.old_type then
      raise exception 'La ficha % requiere revisar su vinculación', verified.notice;
    end if;

    select * into original_call from public.opposition_calls
    where source_id = notice_row.source_id and official_call_identifier = verified.original
      and official_call_identifier_authority = 'BOE' and active
    for update;
    if not found then continue; end if;

    if exists (select 1 from public.opposition_alerts where call_id = previous_call.id)
      or exists (select 1 from public.opposition_notification_log where call_id = previous_call.id)
      or exists (select 1 from public.opposition_publications where call_id = previous_call.id and id <> notice_row.id) then
      raise exception 'La ficha % contiene relaciones que requieren revisión', verified.notice;
    end if;

    update public.opposition_publications
    set call_id = original_call.id, publication_type = verified.new_type,
        relevance = case when verified.new_type = 'cambio_plazo' then 'critica' else relevance end
    where id = notice_row.id;

    update public.opposition_calls
    set related_external_ids = array_append(array_remove(related_external_ids, verified.notice), verified.notice),
        status = case when exists (
          select 1 from public.opposition_publications
          where call_id = original_call.id and publication_date > notice_row.publication_date
        ) then status else verified.new_status end,
        exam_date = coalesce(exam_date, verified.exam_day),
        last_official_update = greatest(last_official_update, notice_row.publication_date::timestamp at time zone 'Europe/Madrid')
    where id = original_call.id;

    update public.opposition_calls set active = false where id = previous_call.id;
  end loop;
end;
$migration$;
