-- Correcciones de la Universidad de Jaén cotejadas con las convocatorias del BOE.
do $migration$
declare
  verified record;
  notice_row public.opposition_publications%rowtype;
  previous_call public.opposition_calls%rowtype;
  original_call public.opposition_calls%rowtype;
begin
  for verified in
    select * from (values
      ('BOE-A-2026-25062', 'BOE-A-2026-20204'),
      ('BOE-A-2026-25063', 'BOE-A-2026-14535'),
      ('BOE-A-2026-25064', 'BOE-A-2026-15345')
    ) as f(notice, original)
  loop
    select p.* into notice_row
    from public.opposition_publications p
    join public.opposition_sources s on s.id = p.source_id
    where p.external_id = verified.notice and s.source_type = 'boletin_estatal'
    for update of p;
    if not found then continue; end if;

    select * into previous_call from public.opposition_calls where id = notice_row.call_id for update;
    if previous_call.official_call_identifier = verified.original
      and previous_call.official_call_identifier_authority = 'BOE' then continue; end if;
    if previous_call.source_external_id is distinct from verified.notice
      or previous_call.official_call_identifier is not null
      or previous_call.source_id is distinct from notice_row.source_id
      or notice_row.publication_type is distinct from 'modificacion' then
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

    update public.opposition_calls set active = false where id = previous_call.id;
  end loop;
end;
$migration$;
