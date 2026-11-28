-- Cada vínculo se cotejó con la fecha, el órgano y el puesto de la convocatoria en el BOE.
do $migration$
declare
  verified record;
  notice_row public.opposition_publications%rowtype;
  legacy_call public.opposition_calls%rowtype;
  original_call public.opposition_calls%rowtype;
begin
  for verified in
    with origins as (
      select * from jsonb_to_recordset($originals$
[
  {
    "ref": "BOE-A-2026-15403",
    "title": "Resolución de 8 de julio de 2026, del Consejo de Seguridad Nuclear, por la que se convoca la provisión de puestos de trabajo por el sistema de libre designación.",
    "published": "2026-07-15",
    "department": "Consejo de Seguridad Nuclear",
    "organisation": "Consejo de Seguridad Nuclear",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/15/pdfs/BOE-A-2026-15403.pdf",
    "bulletin": "BOE-S-2026-171",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-10353",
    "title": "Resolución de 6 de mayo de 2026, de la Dirección de la Agencia Estatal Agencia Espacial Española, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación.",
    "published": "2026-05-13",
    "department": "Ministerio de Ciencia, Innovación y Universidades",
    "organisation": "Ministerio de Ciencia, Innovación y Universidades",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/05/13/pdfs/BOE-A-2026-10353.pdf",
    "bulletin": "BOE-S-2026-116",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-25622",
    "title": "Resolución de 5 de diciembre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre, en la Carrera Diplomática.",
    "published": "2025-12-15",
    "department": "Ministerio de Asuntos Exteriores, Unión Europea y Cooperación",
    "organisation": "Ministerio de Asuntos Exteriores, Unión Europea y Cooperación",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/15/pdfs/BOE-A-2025-25622.pdf",
    "bulletin": "BOE-S-2025-300",
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-13966",
    "title": "Resolución de 21 de junio de 2026, de la Subsecretaría, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación.",
    "published": "2026-06-27",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/27/pdfs/BOE-A-2026-13966.pdf",
    "bulletin": "BOE-S-2026-156",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15242",
    "title": "Resolución de 2 de julio de 2026, de la Subsecretaría, por la que se convoca la provisión de puestos de trabajo por el sistema de libre designación.",
    "published": "2026-07-13",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/13/pdfs/BOE-A-2026-15242.pdf",
    "bulletin": "BOE-S-2026-169",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14678",
    "title": "Resolución 430/38307/2026, de 29 de junio, de la Subsecretaría, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación.",
    "published": "2026-07-07",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/07/pdfs/BOE-A-2026-14678.pdf",
    "bulletin": "BOE-S-2026-164",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12333",
    "title": "Resolución de 28 de mayo de 2026, de la Presidencia de la Autoridad Independiente de Responsabilidad Fiscal, AAI, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación.",
    "published": "2026-06-08",
    "department": "Ministerio de Hacienda",
    "organisation": "Ministerio de Hacienda",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/08/pdfs/BOE-A-2026-12333.pdf",
    "bulletin": "BOE-S-2026-139",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12200",
    "title": "Acuerdo de 26 de mayo de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convocan pruebas de especialización para la provisión de plazas de Magistrado especialista en el orden jurisdiccional contencioso-administrativo.",
    "published": "2026-06-06",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/06/pdfs/BOE-A-2026-12200.pdf",
    "bulletin": "BOE-S-2026-138",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-19218",
    "title": "Orden ISM/960/2026, de 11 de septiembre, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación.",
    "published": "2026-09-15",
    "department": "Ministerio de Inclusión, Seguridad Social y Migraciones",
    "organisation": "Ministerio de Inclusión, Seguridad Social y Migraciones",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/09/15/pdfs/BOE-A-2026-19218.pdf",
    "bulletin": "BOE-S-2026-228",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15488",
    "title": "Orden de 25 de junio de 2026, del Departamento de Justicia y Derechos Humanos, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación en el Servicio Común de Tramitación de la Audiencia Provincial de Álava.",
    "published": "2026-07-16",
    "department": "Comunidad Autónoma del País Vasco",
    "organisation": "Comunidad Autónoma del País Vasco",
    "territory": "País Vasco",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/16/pdfs/BOE-A-2026-15488.pdf",
    "bulletin": "BOE-S-2026-172",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-16576",
    "title": "Resolución de 20 de julio de 2026, de la Presidencia de la Agencia Estatal de Administración Tributaria, por la que se convocan pruebas para la obtención de la especialidad de Administración Tributaria en el Cuerpo General Auxiliar de la Administración del Estado.",
    "published": "2026-07-30",
    "department": "Ministerio de Hacienda",
    "organisation": "Ministerio de Hacienda",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/30/pdfs/BOE-A-2026-16576.pdf",
    "bulletin": "BOE-S-2026-185",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-23922",
    "title": "Resolución de 18 de noviembre de 2025, conjunta de las Presidencias del Congreso de los Diputados y del Senado, por la que se aprueban las bases de la convocatoria de oposición para la provisión de plazas del Cuerpo de Asesores Facultativos de las Cortes Generales, especialidad en Medios de Comunicación Social, turnos libre, restringido y de discapacidad.",
    "published": "2025-11-26",
    "department": "Cortes Generales",
    "organisation": "Cortes Generales",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/11/26/pdfs/BOE-A-2025-23922.pdf",
    "bulletin": "BOE-S-2025-284",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-13670",
    "title": "Resolución de 17 de junio de 2026, de la Dirección General de la Función Pública, por la que se publica la convocatoria para la provisión de puesto de trabajo reservado al personal funcionario de administración local con habilitación de carácter nacional, por el sistema de libre designación.",
    "published": "2026-06-24",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/24/pdfs/BOE-A-2026-13670.pdf",
    "bulletin": "BOE-S-2026-153",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-23231",
    "title": "Resolución de 11 de noviembre de 2025, de la Subsecretaría, por la que se convoca la provisión de puestos de trabajo por el sistema de libre designación.",
    "published": "2025-11-17",
    "department": "Ministerio de Asuntos Exteriores, Unión Europea y Cooperación",
    "organisation": "Ministerio de Asuntos Exteriores, Unión Europea y Cooperación",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/11/17/pdfs/BOE-A-2025-23231.pdf",
    "bulletin": "BOE-S-2025-276",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15154",
    "title": "Resolución de 29 de junio de 2026, de la Presidencia del Consejo Superior de Deportes, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación.",
    "published": "2026-07-11",
    "department": "Ministerio de Educación, Formación Profesional y Deportes",
    "organisation": "Ministerio de Educación, Formación Profesional y Deportes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/11/pdfs/BOE-A-2026-15154.pdf",
    "bulletin": "BOE-S-2026-168",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15613",
    "title": "Resolución de 7 de julio de 2026, de la Dirección General de la Función Pública, por la que se publica la convocatoria para la provisión de puestos de trabajo reservados al personal funcionario de Administración Local con habilitación de carácter nacional, por el sistema de libre designación.",
    "published": "2026-07-17",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/17/pdfs/BOE-A-2026-15613.pdf",
    "bulletin": "BOE-S-2026-173",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-11206",
    "title": "Resolución de 13 de mayo de 2026, de la Subsecretaría, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación.",
    "published": "2026-05-25",
    "department": "Ministerio de Trabajo y Economía Social",
    "organisation": "Ministerio de Trabajo y Economía Social",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/05/25/pdfs/BOE-A-2026-11206.pdf",
    "bulletin": "BOE-S-2026-127",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15155",
    "title": "Resolución de 18 de junio de 2026, de la Subsecretaría, por la que se convoca la provisión de puesto de trabajo por el sistema de libre designación.",
    "published": "2026-07-11",
    "department": "Ministerio de Trabajo y Economía Social",
    "organisation": "Ministerio de Trabajo y Economía Social",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/11/pdfs/BOE-A-2026-15155.pdf",
    "bulletin": "BOE-S-2026-168",
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  }
]
$originals$::jsonb) as o(
        ref text, title text, published date, department text, organisation text, territory text,
        province text, locality text, pdf text, bulletin text, group_category text, specialty text,
        access text, vacancies integer
      )
    ), links as (
      select * from jsonb_to_recordset($links$
[
  {
    "notice": "BOE-A-2026-18170",
    "ref": "BOE-A-2026-15403",
    "old_type": "cambio_plazo",
    "new_type": "modificacion",
    "new_status": null,
    "origin_path": "BOE 171 de 15-07-2026, Resolución de 08-07-2026, Consejo de Seguridad Nuclear"
  },
  {
    "notice": "BOE-A-2026-18269",
    "ref": "BOE-A-2026-10353",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "BOE 116 de 13-05-2026; Resolución de 06-05-2026, Agencia Espacial Española"
  },
  {
    "notice": "BOE-A-2026-18374",
    "ref": "BOE-A-2025-25622",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "new_status": null,
    "origin_path": "BOE 300 de 15-12-2025, Resolución de 05-12-2025, Carrera Diplomática"
  },
  {
    "notice": "BOE-A-2026-18385",
    "ref": "BOE-A-2026-13966",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "BOE de 27-06-2026, Resolución de 21-06-2026, Transformación Digital"
  },
  {
    "notice": "BOE-A-2026-18529",
    "ref": "BOE-A-2026-15242",
    "old_type": "convocatoria",
    "new_type": "modificacion",
    "new_status": null,
    "origin_path": "BOE 169 de 13-07-2026; Resolución de 02-07-2026, anexo de Jefaturas Provinciales de Inspección de Telecomunicaciones"
  },
  {
    "notice": "BOE-A-2026-18722",
    "ref": "BOE-A-2026-14678",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "Resolución 430/38307/2026 de 29-06-2026, Defensa"
  },
  {
    "notice": "BOE-A-2026-19558",
    "ref": "BOE-A-2026-12333",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "Resolución de 28-05-2026, AIReF; puesto 5322413"
  },
  {
    "notice": "BOE-A-2026-19865",
    "ref": "BOE-A-2026-12200",
    "old_type": "listas",
    "new_type": "listas",
    "new_status": "listas publicadas",
    "origin_path": "Acuerdo de 26-05-2026, especialización en orden contencioso-administrativo"
  },
  {
    "notice": "BOE-A-2026-19867",
    "ref": "BOE-A-2026-19218",
    "old_type": "anulacion",
    "new_type": "anulacion",
    "new_status": "anulada",
    "origin_path": "Orden ISM/960/2026, BOE 228 de 15-09-2026"
  },
  {
    "notice": "BOE-A-2026-19871",
    "ref": "BOE-A-2026-15488",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "BOE 172 de 16-07-2026, Orden de 25-06-2026 según el cuerpo del aviso, Audiencia Provincial de Álava"
  },
  {
    "notice": "BOE-A-2026-20026",
    "ref": "BOE-A-2026-16576",
    "old_type": "listas",
    "new_type": "listas",
    "new_status": "listas publicadas",
    "origin_path": "BOE de 30-07-2026, Resolución de 20-07-2026, especialidad de Administración Tributaria del Cuerpo General Auxiliar"
  },
  {
    "notice": "BOE-A-2026-21340",
    "ref": "BOE-A-2025-23922",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "new_status": null,
    "origin_path": "Resolución de 18-11-2025, Asesores Facultativos de las Cortes, Medios de Comunicación Social"
  },
  {
    "notice": "BOE-A-2026-21346",
    "ref": "BOE-A-2026-13670",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "BOE de 24-06-2026, Oficial Mayor del Ayuntamiento de Salamanca"
  },
  {
    "notice": "BOE-A-2026-21554",
    "ref": "BOE-A-2025-23231",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": null,
    "origin_path": "BOE 276 de 17-11-2025, Resolución de 11-11-2025, Ministerio de Asuntos Exteriores; solo puesto número 2"
  },
  {
    "notice": "BOE-A-2026-21689",
    "ref": "BOE-A-2026-15154",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "BOE de 11-07-2026, Resolución CSD de 29-06-2026, puesto 4860022"
  },
  {
    "notice": "BOE-A-2026-21695",
    "ref": "BOE-A-2026-15613",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": null,
    "origin_path": "BOE de 17-07-2026, puestos de habilitación nacional de la Comunidad de Madrid"
  },
  {
    "notice": "BOE-A-2026-21815",
    "ref": "BOE-A-2026-11206",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "BOE de 25-05-2026, Resolución de 13-05-2026, Ministerio de Trabajo, SEPE"
  },
  {
    "notice": "BOE-A-2026-21816",
    "ref": "BOE-A-2026-15155",
    "old_type": "convocatoria",
    "new_type": "resolucion",
    "new_status": "cerrada",
    "origin_path": "BOE de 11-07-2026, Resolución de 18-06-2026, Ministerio de Trabajo"
  }
]
$links$::jsonb) as l(notice text, ref text, old_type text, new_type text, new_status text, origin_path text)
    )
    select o.*, l.notice, l.old_type, l.new_type, l.new_status
    from links l join origins o on o.ref = l.ref
    order by l.notice
  loop
    select p.* into notice_row
    from public.opposition_publications p
    join public.opposition_sources s on s.id = p.source_id
    where p.external_id = verified.notice and s.source_type = 'boletin_estatal'
    for update of p;
    if not found then continue; end if;

    select * into legacy_call from public.opposition_calls where id = notice_row.call_id for update;
    if legacy_call.official_call_identifier = verified.ref
      and legacy_call.official_call_identifier_authority = 'BOE' then continue; end if;
    if not legacy_call.active or legacy_call.source_external_id is distinct from verified.notice
      or legacy_call.official_call_identifier is not null
      or legacy_call.source_id is distinct from notice_row.source_id
      or notice_row.publication_type is distinct from verified.old_type
      or verified.published >= notice_row.publication_date then
      raise exception 'El aviso % requiere revisión antes de vincularse', verified.notice;
    end if;

    if exists (select 1 from public.opposition_alerts where call_id = legacy_call.id)
      or exists (select 1 from public.opposition_notification_log where call_id = legacy_call.id)
      or exists (select 1 from public.opposition_publications where call_id = legacy_call.id and id <> notice_row.id) then
      raise exception 'La ficha % contiene relaciones que requieren revisión', verified.notice;
    end if;

    select * into original_call from public.opposition_calls
    where source_id = notice_row.source_id and source_external_id = verified.ref
    for update;
    if not found then
      insert into public.opposition_calls (
        source_id, source_external_id, official_call_identifier_authority, official_call_identifier,
        slug, title, organisation, administration, territory, province, locality, group_category,
        specialty, vacancies, access_system, status, publication_date, official_url, bulletin_name,
        bulletin_identifier, last_official_update
      ) values (
        notice_row.source_id, verified.ref, 'BOE', verified.ref,
        lower(verified.ref), verified.title, verified.organisation, verified.department, verified.territory,
        verified.province, verified.locality, verified.group_category, verified.specialty, verified.vacancies,
        verified.access, 'actualizada', verified.published,
        'https://www.boe.es/diario_boe/txt.php?id=' || verified.ref,
        'Boletín Oficial del Estado', verified.bulletin, notice_row.publication_date::timestamp at time zone 'Europe/Madrid'
      ) returning * into original_call;

      insert into public.opposition_publications (
        call_id, source_id, external_id, publication_type, publication_date, bulletin_name,
        bulletin_identifier, official_url, official_pdf_url, change_summary
      ) values (
        original_call.id, notice_row.source_id, verified.ref, 'convocatoria', verified.published,
        'Boletín Oficial del Estado', verified.bulletin, original_call.official_url, verified.pdf, verified.title
      );
    elsif not original_call.active or original_call.official_call_identifier is distinct from verified.ref
      or original_call.official_call_identifier_authority is distinct from 'BOE' then
      raise exception 'No se puede reutilizar sin revisión la convocatoria %', verified.ref;
    end if;

    update public.opposition_publications
    set call_id = original_call.id, publication_type = verified.new_type,
        relevance = case when verified.new_type in ('cambio_plazo', 'anulacion', 'fecha_examen') then 'critica' else relevance end
    where id = notice_row.id;

    update public.opposition_calls
    set related_external_ids = array_append(array_remove(related_external_ids, verified.notice), verified.notice),
        status = case when verified.new_status is not null and not exists (
          select 1 from public.opposition_publications
          where call_id = original_call.id and publication_date > notice_row.publication_date
        ) then verified.new_status else status end,
        last_official_update = greatest(last_official_update, notice_row.publication_date::timestamp at time zone 'Europe/Madrid')
    where id = original_call.id;

    update public.opposition_calls set active = false where id = legacy_call.id;
  end loop;
end;
$migration$;

-- Estas publicaciones son documentos generales o nombramientos sin una convocatoria
-- individual identificable en el texto. Se conserva el documento con su referencia,
-- fuera del catálogo de convocatorias.
do $archive$
declare
  document record;
begin
  for document in
    select * from (values
      ('BOE-A-2026-19351', 'temario'),
      ('BOE-A-2026-19493', 'nombramiento'),
      ('BOE-A-2026-19494', 'nombramiento'),
      ('BOE-A-2026-20763', 'normativa')
    ) as f(reference, kind)
  loop
    if exists (
      select 1 from public.opposition_calls c
      join public.opposition_sources s on s.id = c.source_id
      where c.source_external_id = document.reference and s.source_type = 'boletin_estatal'
        and (
          exists (select 1 from public.opposition_alerts a where a.call_id = c.id)
          or exists (select 1 from public.opposition_notification_log n where n.call_id = c.id)
          or exists (select 1 from public.opposition_publications p where p.call_id = c.id and p.external_id <> document.reference)
        )
    ) then
      raise exception 'El documento % tiene relaciones pendientes de revisión', document.reference;
    end if;

    update public.opposition_publications p
    set publication_type = document.kind
    from public.opposition_calls c, public.opposition_sources s
    where p.call_id = c.id and p.source_id = s.id and c.source_id = s.id
      and s.source_type = 'boletin_estatal' and p.external_id = document.reference
      and c.source_external_id = document.reference and c.official_call_identifier is null;
    update public.opposition_calls c
    set active = false, status = 'documentacion'
    from public.opposition_sources s
    where s.id = c.source_id and s.source_type = 'boletin_estatal'
      and c.source_external_id = document.reference and c.official_call_identifier is null;
  end loop;
end;
$archive$;
