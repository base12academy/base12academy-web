-- Enlaza avisos históricos que citan expresamente su publicación de origen.
-- La rectificación BOE-A-2026-18199 corrige el Ayuntamiento de BOE-A-2026-17745.
do $migration$
declare
  verified record;
  notice_row public.opposition_publications%rowtype;
  previous_call public.opposition_calls%rowtype;
  original_call public.opposition_calls%rowtype;
  new_status text;
begin
  for verified in
    select * from jsonb_to_recordset($facts$
[
  {
    "notice": "BOE-A-2026-18197",
    "original": "BOE-A-2026-17744",
    "kind": "anulacion",
    "published": "2026-08-14",
    "title": "Resolución de 10 de agosto de 2026, del Ayuntamiento de Berja (Almería), referente a la convocatoria para proveer una plaza.",
    "source_title": "Resolución de 10 de agosto de 2026, del Ayuntamiento de Berja (Almería), referente a la convocatoria para proveer una plaza.",
    "summary": "En el «Boletín Oficial de la Provincia de Almería» número 132, de 13 de julio de 2026, se han publicado las bases que han de regir la convocatoria para proveer:\n\nUna plaza de Técnico/a de Administración General, perteneciente a la escala de Administración General, subescala Técnica y clase Superior, por el sistema de concurso-oposición, en turno libre.\n\nSe ha publicado, asimismo, un extracto de la convocatoria en el «Boletín Oficial de la Junta de Andalucía» número 152, de 7 de agosto de 2026.\n\nEl plazo de presentación de solicitudes será de diez días hábiles a contar desde el siguiente al de la publicación de esta resolución en el «Boletín Oficial del Estado».",
    "pdf": "https://www.boe.es/boe/dias/2026/08/14/pdfs/BOE-A-2026-17744.pdf",
    "official_url": "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-17744",
    "bulletin": "BOE-S-2026-199",
    "organisation": "Ayuntamiento de Berja (Almería)",
    "territory": "Andalucía",
    "province": "Almería",
    "locality": "Berja",
    "specialty": "Técnico/a de Administración General",
    "vacancies": 1,
    "access": "Concurso-oposición"
  },
  {
    "notice": "BOE-A-2026-18199",
    "original": "BOE-A-2026-17745",
    "kind": "modificacion",
    "published": "2026-08-14",
    "title": "Resolución de 10 de agosto de 2026, del Ayuntamiento de La Almunia de Doña Godina (Zaragoza), referente a la convocatoria para proveer una plaza.",
    "source_title": "Resolución de 10 de agosto de 2026, del Ayuntamiento de Zaragoza, referente a la convocatoria para proveer una plaza.",
    "summary": "En el «Boletín Oficial de la Provincia de Zaragoza» número 182, de 10 de agosto de 2026, se han publicado las bases que han de regir la convocatoria para proveer:\n\nUna plaza de Oficial de Policía Local, perteneciente a la escala de Administración Especial, subescala Servicios especiales y clase Policía Local y sus auxiliares, por el sistema de concurso-oposición, en turno de promoción interna.\n\nEl plazo de presentación de solicitudes será de veinte días hábiles a contar desde el siguiente al de la publicación de esta resolución en el «Boletín Oficial del Estado».",
    "pdf": "https://www.boe.es/boe/dias/2026/08/14/pdfs/BOE-A-2026-17745.pdf",
    "official_url": "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-17745",
    "bulletin": "BOE-S-2026-199",
    "organisation": "Ayuntamiento de La Almunia de Doña Godina (Zaragoza)",
    "territory": "Aragón",
    "province": "Zaragoza",
    "locality": "La Almunia de Doña Godina",
    "specialty": "Oficial de Policía Local",
    "vacancies": 1,
    "access": "Concurso-oposición"
  },
  {
    "notice": "BOE-A-2026-18459",
    "original": "BOE-A-2026-17892",
    "kind": "modificacion",
    "published": "2026-08-18",
    "title": "Resolución de 3 de agosto de 2026, del Ayuntamiento de Oviedo (Asturias), referente a la convocatoria para proveer puesto de trabajo por el sistema de concurso.",
    "source_title": "Resolución de 3 de agosto de 2026, del Ayuntamiento de Oviedo (Asturias), referente a la convocatoria para proveer puesto de trabajo por el sistema de concurso.",
    "summary": "En el «Boletín Oficial del Principado de Asturias» número 136, de 16 de julio de 2026, se han publicado las bases que han de regir la convocatoria para proveer por concurso:\n\nUn puesto de Jefe/a de Sección de Auditoría y Control Financiero, perteneciente a la escala de Administración General/Especial, subescala Técnica.\n\nEl plazo de presentación de solicitudes será de quince días naturales a contar desde el siguiente al de la publicación de esta resolución en el «Boletín Oficial del Estado».",
    "pdf": "https://www.boe.es/boe/dias/2026/08/18/pdfs/BOE-A-2026-17892.pdf",
    "official_url": "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-17892",
    "bulletin": "BOE-S-2026-202",
    "organisation": "Ayuntamiento de Oviedo (Asturias)",
    "territory": "Asturias",
    "province": "Asturias",
    "locality": "Oviedo",
    "specialty": "Jefe/a de Sección de Auditoría y Control Financiero",
    "vacancies": 1,
    "access": "Concurso"
  },
  {
    "notice": "BOE-A-2026-18493",
    "original": "BOE-A-2026-17928",
    "kind": "modificacion",
    "published": "2026-08-19",
    "title": "Resolución de 13 de agosto de 2026, del Ayuntamiento de Lloseta (Illes Balears), referente a la convocatoria para proveer una plaza.",
    "source_title": "Resolución de 13 de agosto de 2026, del Ayuntamiento de Lloseta (Illes Balears), referente a la convocatoria para proveer una plaza.",
    "summary": "En el «Boletín Oficial de Islas Baleares» número 90, de 18 de julio de 2026, se han publicado las bases que han de regir la convocatoria para proveer:\n\nUna plaza de Técnico/a Administración General, perteneciente a la escala de Administración General, subescala Técnica y clase Superior, por el sistema de concurso-oposición, en turno libre.\n\nEl plazo de presentación de solicitudes será de veinte días hábiles a contar desde el siguiente al de la publicación de esta resolución en el «Boletín Oficial del Estado».",
    "pdf": "https://www.boe.es/boe/dias/2026/08/19/pdfs/BOE-A-2026-17928.pdf",
    "official_url": "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-17928",
    "bulletin": "BOE-S-2026-203",
    "organisation": "Ayuntamiento de Lloseta (Illes Balears)",
    "territory": "Illes Balears",
    "province": "Illes Balears",
    "locality": "Lloseta",
    "specialty": "Técnico/a de Administración General",
    "vacancies": 1,
    "access": "Concurso-oposición"
  },
  {
    "notice": "BOE-A-2026-18954",
    "original": "BOE-A-2026-17308",
    "kind": "anulacion",
    "published": "2026-08-08",
    "title": "Resolución de 3 de agosto de 2026, del Ayuntamiento de Daimiel (Ciudad Real), referente a la convocatoria para proveer varias plazas.",
    "source_title": "Resolución de 3 de agosto de 2026, del Ayuntamiento de Daimiel (Ciudad Real), referente a la convocatoria para proveer varias plazas.",
    "summary": "En el «Boletín Oficial de la Provincia de Ciudad Real» número 146, de 3 de agosto de 2026, se han publicado las bases que han de regir la convocatoria para proveer:\n\nCinco plazas de Policía Local, pertenecientes a la escala de Administración Especial, subescala Servicios especiales y clase Policía Local y sus auxiliares, por el sistema de oposición, en turno libre.\n\nEl plazo de presentación de solicitudes será de veinte días hábiles a contar desde el siguiente al de la publicación de esta resolución en el «Boletín Oficial del Estado».",
    "pdf": "https://www.boe.es/boe/dias/2026/08/08/pdfs/BOE-A-2026-17308.pdf",
    "official_url": "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-17308",
    "bulletin": "BOE-S-2026-193",
    "organisation": "Ayuntamiento de Daimiel (Ciudad Real)",
    "territory": "Castilla-La Mancha",
    "province": "Ciudad Real",
    "locality": "Daimiel",
    "specialty": "Policía Local",
    "vacancies": 5,
    "access": "Oposición"
  },
  {
    "notice": "BOE-A-2026-19245",
    "original": "BOE-A-2025-20643",
    "kind": "anulacion",
    "published": "2025-10-15",
    "title": "Resolución de 7 de octubre de 2025, del Ayuntamiento de Constantí (Tarragona), referente a la convocatoria para proveer una plaza.",
    "source_title": "Resolución de 7 de octubre de 2025, del Ayuntamiento de Constantí (Tarragona), referente a la convocatoria para proveer una plaza.",
    "summary": "En el «Boletín Oficial de la Provincia de Tarragona», de 7 de octubre de 2025, se han publicado las bases que han de regir la convocatoria para proveer:\n\nUna plaza de Oficial de Primera de la plantilla de personal laboral fijo, por el sistema de concurso-oposición, en turno libre.\n\nEl plazo de presentación de solicitudes será de veinte días hábiles a contar desde el siguiente al de la última publicación en el «Boletín Oficial de la Provincia de Tarragona» o en el «Diari Oficial de la Generalitat de Catalunya» o en el «Boletín Oficial del Estado».",
    "pdf": "https://www.boe.es/boe/dias/2025/10/15/pdfs/BOE-A-2025-20643.pdf",
    "official_url": "https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-20643",
    "bulletin": "BOE-S-2025-248",
    "organisation": "Ayuntamiento de Constantí (Tarragona)",
    "territory": "Cataluña",
    "province": "Tarragona",
    "locality": "Constantí",
    "specialty": "Oficial de Primera",
    "vacancies": 1,
    "access": "Concurso-oposición"
  },
  {
    "notice": "BOE-A-2026-19502",
    "original": "BOE-A-2026-19145",
    "kind": "modificacion"
  },
  {
    "notice": "BOE-A-2026-19895",
    "original": "BOE-A-2026-19160",
    "kind": "anulacion"
  },
  {
    "notice": "BOE-A-2026-20193",
    "original": "BOE-A-2026-19095",
    "kind": "modificacion"
  },
  {
    "notice": "BOE-A-2026-20880",
    "original": "BOE-A-2026-19166",
    "kind": "modificacion"
  },
  {
    "notice": "BOE-A-2026-21117",
    "original": "BOE-A-2026-19141",
    "kind": "anulacion"
  }
]
$facts$::jsonb) as f(
      notice text, original text, kind text, published date, title text, source_title text,
      summary text, pdf text, official_url text, bulletin text, organisation text, territory text,
      province text, locality text, specialty text, vacancies integer, access text
    )
  loop
    select p.* into notice_row
    from public.opposition_publications p
    join public.opposition_sources s on s.id = p.source_id
    where s.source_type = 'boletin_estatal' and p.external_id = verified.notice
      and p.publication_type = verified.kind
    for update of p;
    if not found then continue; end if;

    select * into previous_call from public.opposition_calls where id = notice_row.call_id for update;
    if previous_call.source_external_id = verified.original then continue; end if;
    if previous_call.source_external_id is distinct from verified.notice
      or previous_call.official_call_identifier is not null
      or previous_call.source_id is distinct from notice_row.source_id then
      raise exception 'El aviso % ya tiene otra vinculación', verified.notice;
    end if;

    select * into original_call from public.opposition_calls
    where source_id = notice_row.source_id and source_external_id = verified.original
    for update;

    new_status := case verified.kind when 'anulacion' then 'anulada' else 'actualizada' end;
    if original_call.id is null then
      if verified.title is null then continue; end if;
      update public.opposition_calls
      set source_external_id = verified.original, official_call_identifier = verified.original,
          official_call_identifier_authority = 'BOE', title = verified.title,
          summary = verified.summary, publication_date = verified.published, official_url = verified.official_url,
          bulletin_identifier = verified.bulletin, organisation = verified.organisation,
          territory = verified.territory, province = verified.province, locality = verified.locality,
          specialty = verified.specialty, vacancies = verified.vacancies, access_system = verified.access,
          status = new_status,
          related_external_ids = array_append(array_remove(related_external_ids, verified.notice), verified.notice)
      where id = previous_call.id;

      insert into public.opposition_publications(
        call_id, source_id, external_id, publication_type, publication_date, bulletin_name,
        bulletin_identifier, official_url, official_pdf_url, change_summary
      )
      values (
        previous_call.id, notice_row.source_id, verified.original, 'convocatoria',
        verified.published, 'Boletín Oficial del Estado', verified.bulletin, verified.official_url,
        verified.pdf, verified.source_title
      );
      continue;
    end if;

    if original_call.official_call_identifier is distinct from verified.original
      or original_call.official_call_identifier_authority is distinct from 'BOE' then
      raise exception 'Falta la identidad BOE de la convocatoria %', verified.original;
    end if;
    if exists (select 1 from public.opposition_alerts where call_id = previous_call.id)
      or exists (select 1 from public.opposition_notification_log where call_id = previous_call.id)
      or exists (select 1 from public.opposition_publications where call_id = previous_call.id and id <> notice_row.id) then
      raise exception 'La ficha % contiene relaciones que requieren revisión', verified.notice;
    end if;

    update public.opposition_publications set call_id = original_call.id where id = notice_row.id;
    update public.opposition_calls
    set related_external_ids = array_append(array_remove(related_external_ids, verified.notice), verified.notice),
        status = case when exists (
          select 1 from public.opposition_publications
          where call_id = original_call.id and publication_date > notice_row.publication_date
        ) then status else new_status end,
        last_official_update = greatest(last_official_update, notice_row.publication_date::timestamp at time zone 'Europe/Madrid')
    where id = original_call.id;
    update public.opposition_calls set active = false where id = previous_call.id;
  end loop;
end;
$migration$;
