-- Cada vínculo procede de la sección «Anteriores» del XML del BOE.
-- La última referencia de cada cadena se comprobó como convocatoria de apertura.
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
    "ref": "BOE-A-2026-795",
    "title": "Resolución de 9 de enero de 2026, de la Dirección General de la Policía, por la que se convoca proceso selectivo para la provisión de plazas de personal facultativo y técnico del Cuerpo Nacional de Policía.",
    "published": "2026-01-14",
    "department": "Ministerio del Interior",
    "organisation": "Ministerio del Interior",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/01/14/pdfs/BOE-A-2026-795.pdf",
    "bulletin": "BOE-S-2026-12",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": 31
  },
  {
    "ref": "BOE-A-2026-14587",
    "title": "Resolución de 24 de junio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, como personal laboral fijo fuera de convenio, en la categoría de Médico de Sanidad Marítima en el Instituto Social de la Marina.",
    "published": "2026-07-06",
    "department": "Ministerio de Inclusión, Seguridad Social y Migraciones",
    "organisation": "Ministerio de Inclusión, Seguridad Social y Migraciones",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/06/pdfs/BOE-A-2026-14587.pdf",
    "bulletin": "BOE-S-2026-163",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14359",
    "title": "Resolución de 25 de junio de 2026, del Consejo de Seguridad Nuclear, por la que se convoca concurso específico para la provisión de puestos de trabajo.",
    "published": "2026-07-02",
    "department": "Consejo de Seguridad Nuclear",
    "organisation": "Consejo de Seguridad Nuclear",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/02/pdfs/BOE-A-2026-14359.pdf",
    "bulletin": "BOE-S-2026-160",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-4150",
    "title": "Resolución de 16 de febrero de 2026, de la Universidad de León, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre, en la Escala Auxiliar.",
    "published": "2026-02-23",
    "department": "Universidades",
    "organisation": "Universidad de León",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/02/23/pdfs/BOE-A-2026-4150.pdf",
    "bulletin": "BOE-S-2026-48",
    "summary": null,
    "group_category": "C2",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2024-27550",
    "title": "Resolución de 26 de diciembre de 2024, del Consorcio de la Zona Especial Canaria, por la que se convoca proceso selectivo para la provisión, por promoción interna, de plazas de Auxiliar Administrativo, nivel 2.",
    "published": "2024-12-31",
    "department": "Ministerio de Hacienda",
    "organisation": "Ministerio de Hacienda",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2024/12/31/pdfs/BOE-A-2024-27550.pdf",
    "bulletin": "BOE-S-2024-315",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-24182",
    "title": "Resolución de 23 de noviembre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre, en la Escala de Médicos Inspectores del Cuerpo de Inspección Sanitaria de la Administración de la Seguridad Social.",
    "published": "2025-11-29",
    "department": "Ministerio de Inclusión, Seguridad Social y Migraciones",
    "organisation": "Ministerio de Inclusión, Seguridad Social y Migraciones",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/11/29/pdfs/BOE-A-2025-24182.pdf",
    "bulletin": "BOE-S-2025-287",
    "summary": null,
    "group_category": "A1",
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-22801",
    "title": "Resolución de 31 de octubre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en el Cuerpo de Ingenieros Geógrafos.",
    "published": "2025-11-11",
    "department": "Ministerio de Transportes y Movilidad Sostenible",
    "organisation": "Ministerio de Transportes y Movilidad Sostenible",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/11/11/pdfs/BOE-A-2025-22801.pdf",
    "bulletin": "BOE-S-2025-271",
    "summary": null,
    "group_category": "A2",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-22802",
    "title": "Resolución de 31 de octubre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en la Escala Superior de Especialistas en Transporte, Infraestructuras y Seguridad de los Organismos Autónomos y las Agencias Estatales del Ministerio de Transportes, Movilidad y Agenda Urbana, especialidad Seguridad e Interoperabilidad Ferroviaria.",
    "published": "2025-11-11",
    "department": "Ministerio de Transportes y Movilidad Sostenible",
    "organisation": "Ministerio de Transportes y Movilidad Sostenible",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/11/11/pdfs/BOE-A-2025-22802.pdf",
    "bulletin": "BOE-S-2025-271",
    "summary": null,
    "group_category": "A2",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-4685",
    "title": "Orden PJC/144/2026, de 24 de febrero, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en el Cuerpo de Letrados de la Administración de Justicia.",
    "published": "2026-02-28",
    "department": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "organisation": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/02/28/pdfs/BOE-A-2026-4685.pdf",
    "bulletin": "BOE-S-2026-53",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14786",
    "title": "Resolución de 3 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M3, M2, M1, E2 y E1 sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-08",
    "department": "Ministerio del Interior",
    "organisation": "Ministerio del Interior",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/08/pdfs/BOE-A-2026-14786.pdf",
    "bulletin": "BOE-S-2026-165",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14792",
    "title": "Resolución de 3 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo en los grupos profesionales M3 y M1 sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-08",
    "department": "Ministerio de Sanidad",
    "organisation": "Ministerio de Sanidad",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/08/pdfs/BOE-A-2026-14792.pdf",
    "bulletin": "BOE-S-2026-165",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15059",
    "title": "Resolución de 6 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M3, M2, M1, E2 y E1 sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-10",
    "department": "Ministerio de Política Territorial y Memoria Democrática",
    "organisation": "Ministerio de Política Territorial y Memoria Democrática",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15059.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-27053",
    "title": "Orden PJC/1549/2025, de 22 de diciembre, por la que se convocan procesos selectivos para ingreso, por el sistema general de acceso libre, mediante de oposición, a los Cuerpos de Gestión Procesal y Administrativa, Tramitación Procesal y Administrativa y Auxilio Judicial de la Administración de Justicia.",
    "published": "2025-12-30",
    "department": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "organisation": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/30/pdfs/BOE-A-2025-27053.pdf",
    "bulletin": "BOE-S-2025-314",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15053",
    "title": "Resolución de 8 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en el grupo profesional M1-Educación Infantil, sujeto al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-10",
    "department": "Ministerio de Hacienda",
    "organisation": "Ministerio de Hacienda",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15053.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15052",
    "title": "Resolución de 8 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en el grupo profesional E2, sujeto al IV Convenio colectivo único para el personal laboral de la Administración General del Estado, especialidad «Conducción de vehículos de transporte por carretera», en el Parque Móvil del Estado, O.A.",
    "published": "2026-07-10",
    "department": "Ministerio de Hacienda",
    "organisation": "Ministerio de Hacienda",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15052.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15057",
    "title": "Resolución de 3 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M2, M1, E2 y E1 sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-10",
    "department": "Ministerio de Trabajo y Economía Social",
    "organisation": "Ministerio de Trabajo y Economía Social",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15057.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-25937",
    "title": "Resolución de 16 de diciembre de 2025, de la Secretaría de Estado de Función Pública, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en el Cuerpo Superior de Administradores Civiles del Estado.",
    "published": "2025-12-18",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/18/pdfs/BOE-A-2025-25937.pdf",
    "bulletin": "BOE-S-2025-303",
    "summary": null,
    "group_category": "A2",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15067",
    "title": "Resolución de 7 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo en los grupos profesionales M1 y E2, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-10",
    "department": "Ministerio de Juventud e Infancia",
    "organisation": "Ministerio de Juventud e Infancia",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15067.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-25059",
    "title": "Resolución 430/38508/2025, de 27 de noviembre, de la Subsecretaría, por la que se convoca proceso selectivo para acceso, por promoción interna, al Cuerpo de Maestros de Arsenales de la Armada.",
    "published": "2025-12-09",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/09/pdfs/BOE-A-2025-25059.pdf",
    "bulletin": "BOE-S-2025-295",
    "summary": null,
    "group_category": "C2",
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-8146",
    "title": "Orden TDF/335/2026, de 1 de abril, por la que se convocan pruebas selectivas para el acceso, por promoción interna, a la Subescala de Secretaría, categoría Superior, de la Escala de funcionarios de administración local con habilitación de carácter nacional.",
    "published": "2026-04-13",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/04/13/pdfs/BOE-A-2026-8146.pdf",
    "bulletin": "BOE-S-2026-90",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-3811",
    "title": "Resolución de 20 de febrero de 2025, de la Dirección General de Seguridad Jurídica y Fe Pública, por la que se convoca oposición libre para obtener el título de Notaria o Notario.",
    "published": "2025-02-26",
    "department": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "organisation": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/02/26/pdfs/BOE-A-2025-3811.pdf",
    "bulletin": "BOE-S-2025-49",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-26153",
    "title": "Resolución 430/38525/2025, de 9 de diciembre, de la Subsecretaría, por la que se convoca proceso selectivo, por el sistema general de acceso libre, para acceso a la condición de personal estatutario fijo en plazas de la categoría de Celador/a, de Lavandero/a, de Limpiador/a, de Peón/Peona, de Pinche, y de Planchador/a, en la Red Sanitaria Militar.",
    "published": "2025-12-20",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/20/pdfs/BOE-A-2025-26153.pdf",
    "bulletin": "BOE-S-2025-305",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15055",
    "title": "Resolución de 7 de julio de 2026, de la Dirección General de la Policía, por la que se convoca oposición libre para cubrir plazas de alumnos/as de la Escuela Nacional de Policía, de la División de Formación y Perfeccionamiento, aspirantes a ingreso en la Escala Básica, categoría de Policía, del Cuerpo Nacional de Policía.",
    "published": "2026-07-10",
    "department": "Ministerio del Interior",
    "organisation": "Ministerio del Interior",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15055.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-26148",
    "title": "Resolución 400/38542/2025, 18 de diciembre, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre, en la Escala de Científicos Superiores de la Defensa.",
    "published": "2025-12-20",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/20/pdfs/BOE-A-2025-26148.pdf",
    "bulletin": "BOE-S-2025-305",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12577",
    "title": "Resolución de 3 de junio de 2026, de la Universidad Nacional de Educación a Distancia, por la que se convocan pruebas selectivas para la provisión, por el sistema general de acceso libre, de plaza de personal laboral, Grupo III, Nivel B.",
    "published": "2026-06-10",
    "department": "Universidades",
    "organisation": "Universidad Nacional de Educación a Distancia",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/10/pdfs/BOE-A-2026-12577.pdf",
    "bulletin": "BOE-S-2026-141",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14279",
    "title": "Resolución de 23 de junio de 2026, de la Universidad Nacional de Educación a Distancia, por la que se convocan pruebas selectivas para la provisión, por el sistema general de acceso libre, de plaza de personal laboral, Grupo I, Nivel B.",
    "published": "2026-07-01",
    "department": "Universidades",
    "organisation": "Universidad Nacional de Educación a Distancia",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/01/pdfs/BOE-A-2026-14279.pdf",
    "bulletin": "BOE-S-2026-159",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-24968",
    "title": "Resolución 430/38507/2025, de 27 de noviembre, de la Subsecretaría, por la que se convoca proceso selectivo para acceso, por el sistema general de acceso libre, en el Cuerpo de Ingenieros Técnicos de Arsenales de la Armada.",
    "published": "2025-12-08",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/08/pdfs/BOE-A-2025-24968.pdf",
    "bulletin": "BOE-S-2025-294",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-25060",
    "title": "Resolución 430/38509/2025, de 27 de noviembre, de la Subsecretaría, por la que se convoca proceso selectivo para acceso, por el sistema general de acceso libre, en el Cuerpo de Oficiales de Arsenales de la Armada.",
    "published": "2025-12-09",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/09/pdfs/BOE-A-2025-25060.pdf",
    "bulletin": "BOE-S-2025-295",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2024-27432",
    "title": "Resolución de 23 de diciembre de 2024, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en la Escala de Técnicos Facultativos Superiores de Organismos Autónomos del Ministerio de Medio Ambiente.",
    "published": "2024-12-30",
    "department": "Ministerio para la Transición Ecológica y el Reto Demográfico",
    "organisation": "Ministerio para la Transición Ecológica y el Reto Demográfico",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2024/12/30/pdfs/BOE-A-2024-27432.pdf",
    "bulletin": "BOE-S-2024-314",
    "summary": null,
    "group_category": "A2",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-26156",
    "title": "Resolución de 4 de diciembre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para el ingreso, por el sistema general de acceso libre, en la Escala de Gestión de Organismos Autónomos, especialidad Sanidad y Consumo.",
    "published": "2025-12-20",
    "department": "Ministerio de Sanidad",
    "organisation": "Ministerio de Sanidad",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/20/pdfs/BOE-A-2025-26156.pdf",
    "bulletin": "BOE-S-2025-305",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-11381",
    "title": "Resolución de 18 de mayo de 2026, de la Universidad de Alcalá, por la que se convoca proceso selectivo para la provisión, por el sistema general de acceso libre y promoción interna, de plaza de personal laboral de la categoría de Titulado/a Superior.",
    "published": "2026-05-26",
    "department": "Universidades",
    "organisation": "Universidad de Alcalá",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/05/26/pdfs/BOE-A-2026-11381.pdf",
    "bulletin": "BOE-S-2026-128",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2022-23795",
    "title": "Orden JUS/1327/2022, de 28 de diciembre, por la que se convoca proceso selectivo extraordinario para acceso por el turno libre, a los Cuerpos de Gestión Procesal y Administrativa, Tramitación Procesal y Administrativa y Auxilio Judicial de la Administración de Justicia, por el sistema de concurso oposición.",
    "published": "2022-12-30",
    "department": "Ministerio de Justicia",
    "organisation": "Ministerio de Justicia",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2022/12/30/pdfs/BOE-A-2022-23795.pdf",
    "bulletin": "BOE-S-2022-313",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-26907",
    "title": "Resolución de 23 de diciembre de 2025, de la Secretaría de Estado de Función Pública, por la que se convoca proceso selectivo para acceso, para el cambio de régimen jurídico del personal laboral fijo incluido en el Anexo II del IV Convenio Único para el personal laboral de la Administración General del Estado, a la Escala Técnica de Gestión de Organismos Autónomos.",
    "published": "2025-12-29",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/29/pdfs/BOE-A-2025-26907.pdf",
    "bulletin": "BOE-S-2025-313",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-2352",
    "title": "Resolución de 19 de enero de 2026, de la Presidencia del Tribunal de Cuentas, por la que se convoca concurso específico para la provisión de puestos de trabajo.",
    "published": "2026-02-02",
    "department": "Tribunal de Cuentas",
    "organisation": "Tribunal de Cuentas",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/02/02/pdfs/BOE-A-2026-2352.pdf",
    "bulletin": "BOE-S-2026-29",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-25938",
    "title": "Resolución de 16 de diciembre de 2025, de la Secretaría de Estado de Función Pública, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en el Cuerpo Superior de Sistemas y Tecnologías de la Información de la Administración del Estado.",
    "published": "2025-12-18",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/18/pdfs/BOE-A-2025-25938.pdf",
    "bulletin": "BOE-S-2025-303",
    "summary": null,
    "group_category": "A2",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-8309",
    "title": "Resolución de 21 de abril de 2025, de la Secretaría de Estado de Función Pública, por la que se convoca proceso selectivo para el acceso a la Escala de Gestión de Organismos Autónomos para el cambio de régimen jurídico del personal laboral fijo incluido en el anexo II del IV Convenio Único para el personal laboral de la Administración General del Estado.",
    "published": "2025-04-25",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/04/25/pdfs/BOE-A-2025-8309.pdf",
    "bulletin": "BOE-S-2025-100",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-25939",
    "title": "Resolución de 16 de diciembre de 2025, de la Secretaría de Estado de Función Pública, por la que se convoca proceso selectivo para acceso, por el sistema de promoción interna, para personal funcionario y personal laboral fijo, en la Escala Técnica de Gestión de Organismos Autónomos.",
    "published": "2025-12-18",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/18/pdfs/BOE-A-2025-25939.pdf",
    "bulletin": "BOE-S-2025-303",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12199",
    "title": "Acuerdo de 26 de mayo de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convocan pruebas de promoción y especialización en los asuntos propios de los órganos de lo mercantil.",
    "published": "2026-06-06",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/06/pdfs/BOE-A-2026-12199.pdf",
    "bulletin": "BOE-S-2026-138",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12201",
    "title": "Acuerdo de 26 de mayo de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convocan pruebas de especialización para la provisión de plazas de Magistrado especialista en el orden jurisdiccional social.",
    "published": "2026-06-06",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/06/pdfs/BOE-A-2026-12201.pdf",
    "bulletin": "BOE-S-2026-138",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2024-20942",
    "title": "Resolución de 1 de octubre de 2024, de la Dirección General de Seguridad Jurídica y Fe Pública, por la que se convoca oposición entre notarias y notarios.",
    "published": "2024-10-14",
    "department": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "organisation": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2024/10/14/pdfs/BOE-A-2024-20942.pdf",
    "bulletin": "BOE-S-2024-248",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15056",
    "title": "Resolución de 6 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M3, M2, M1, E2 y E1, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-10",
    "department": "Ministerio de Educación, Formación Profesional y Deportes",
    "organisation": "Ministerio de Educación, Formación Profesional y Deportes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15056.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-24967",
    "title": "Resolución 430/38506/2025, de 27 de noviembre, de la Subsecretaría, por la que se convoca proceso selectivo para acceso, por promoción interna, al Cuerpo de Ingenieros Técnicos de Arsenales de la Armada.",
    "published": "2025-12-08",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/08/pdfs/BOE-A-2025-24967.pdf",
    "bulletin": "BOE-S-2025-294",
    "summary": null,
    "group_category": "C1",
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14791",
    "title": "Resolución de 6 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M1 y E1, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-08",
    "department": "Ministerio de Vivienda y Agenda Urbana",
    "organisation": "Ministerio de Vivienda y Agenda Urbana",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/08/pdfs/BOE-A-2026-14791.pdf",
    "bulletin": "BOE-S-2026-165",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14258",
    "title": "Resolución de 24 de junio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para la provisión de plazas de personal laboral fijo, fuera de convenio, de Profesor Tutti (violín, viola y fagot-contrafagot) de la Orquesta Nacional de España, y la elaboración de relaciones de candidatos, dependiente del Instituto Nacional de las Artes Escénicas y de la Música.",
    "published": "2026-07-01",
    "department": "Ministerio de Cultura",
    "organisation": "Ministerio de Cultura",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/01/pdfs/BOE-A-2026-14258.pdf",
    "bulletin": "BOE-S-2026-159",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14794",
    "title": "Orden TDF/684/2026, de 3 de julio, por la que se convocan pruebas selectivas para el acceso, por el sistema de promoción interna, a la Subescala de Intervención-Tesorería, categoría de entrada, de la Escala de funcionarios de Administración Local con habilitación de carácter nacional.",
    "published": "2026-07-08",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/08/pdfs/BOE-A-2026-14794.pdf",
    "bulletin": "BOE-S-2026-165",
    "summary": null,
    "group_category": "A2",
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14795",
    "title": "Orden TDF/685/2026, de 6 de julio, por la que se convocan pruebas selectivas para acceso, por promoción interna, a la Subescala de Secretaría, categoría de Entrada, de la Escala de funcionarios de Administración Local con habilitación de carácter nacional.",
    "published": "2026-07-08",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/08/pdfs/BOE-A-2026-14795.pdf",
    "bulletin": "BOE-S-2026-165",
    "summary": null,
    "group_category": "A2",
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12918",
    "title": "Acuerdo de 4 de junio de 2026, de la Comisión de Selección a la que se refiere el artículo 305 de la Ley Orgánica del Poder Judicial, por el que se convocan pruebas selectivas para la provisión de plazas de alumnos y alumnas de la Escuela Judicial para su posterior acceso a la Carrera Judicial por la categoría de juez/a, y plazas de alumnos y alumnas del Centro de Estudios Jurídicos, para su posterior ingreso en la Carrera Fiscal por la categoría de Abogado/a Fiscal.",
    "published": "2026-06-15",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/15/pdfs/BOE-A-2026-12918.pdf",
    "bulletin": "BOE-S-2026-145",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-23564",
    "title": "Resolución de 13 de noviembre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en la Escala Auxiliar de Archivos, Bibliotecas y Museos de Organismos Autónomos del Ministerio de Cultura, y para el cambio de régimen jurídico del personal laboral fijo incluido en el anexo II del IV Convenio Único para el personal laboral de la Administración General del Estado.",
    "published": "2025-11-21",
    "department": "Ministerio de Cultura",
    "organisation": "Ministerio de Cultura",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/11/21/pdfs/BOE-A-2025-23564.pdf",
    "bulletin": "BOE-S-2025-280",
    "summary": null,
    "group_category": "C2",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12913",
    "title": "Acuerdo de 9 de junio de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convoca proceso selectivo para la provisión de plazas, entre juristas de reconocida competencia con más de diez años de ejercicio profesional en las materias propias del orden jurisdiccional contencioso-administrativo, para el acceso a la Carrera Judicial, categoría de Magistrado/a.",
    "published": "2026-06-15",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/15/pdfs/BOE-A-2026-12913.pdf",
    "bulletin": "BOE-S-2026-145",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12914",
    "title": "Acuerdo de 9 de junio de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convoca proceso selectivo para la provisión de plazas, entre juristas de reconocida competencia con más de diez años de ejercicio profesional en las materias propias del orden jurisdiccional civil, para el acceso a la Carrera Judicial, categoría de Magistrado/a.",
    "published": "2026-06-15",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/15/pdfs/BOE-A-2026-12914.pdf",
    "bulletin": "BOE-S-2026-145",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12916",
    "title": "Acuerdo de 9 de junio de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convoca proceso selectivo para la provisión de plazas, entre juristas de reconocida competencia con más de diez años de ejercicio profesional en las materias propias de los órganos con competencias compartidas en los órdenes jurisdiccionales civil y penal, para el acceso a la Carrera Judicial, categoría de Magistrado/a.",
    "published": "2026-06-15",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/15/pdfs/BOE-A-2026-12916.pdf",
    "bulletin": "BOE-S-2026-145",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12915",
    "title": "Acuerdo de 9 de junio de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convoca proceso selectivo para la provisión de plazas, entre juristas de reconocida competencia con más de diez años de ejercicio profesional en las materias propias del orden jurisdiccional penal, para el acceso a la Carrera Judicial, categoría de Magistrado/a.",
    "published": "2026-06-15",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/15/pdfs/BOE-A-2026-12915.pdf",
    "bulletin": "BOE-S-2026-145",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12917",
    "title": "Acuerdo de 9 de junio de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convoca proceso selectivo para la provisión de plazas, entre juristas de reconocida competencia con más de diez años de ejercicio profesional en las materias propias del orden jurisdiccional social, para el acceso a la Carrera Judicial, categoría de Magistrado/a.",
    "published": "2026-06-15",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/15/pdfs/BOE-A-2026-12917.pdf",
    "bulletin": "BOE-S-2026-145",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14677",
    "title": "Resolución 430/38310/2026, de 1 de julio, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema de acceso libre y promoción interna, como personal laboral fijo en los grupos profesionales M3, M2, M1, E2 y E1 sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-07",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/07/pdfs/BOE-A-2026-14677.pdf",
    "bulletin": "BOE-S-2026-164",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-27063",
    "title": "Resolución de 26 de diciembre de 2025, de la Presidencia del Consejo Superior de Deportes, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre, como personal laboral fijo fuera de convenio, en la categoría de Médico, Director del Centro de Medicina del Deporte en el Consejo Superior de Deportes.",
    "published": "2025-12-30",
    "department": "Ministerio de Educación, Formación Profesional y Deportes",
    "organisation": "Ministerio de Educación, Formación Profesional y Deportes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/30/pdfs/BOE-A-2025-27063.pdf",
    "bulletin": "BOE-S-2025-314",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14912",
    "title": "Resolución de 6 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M2, M1 y E1, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-09",
    "department": "Ministerio de Derechos Sociales, Consumo y Agenda 2030",
    "organisation": "Ministerio de Derechos Sociales, Consumo y Agenda 2030",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/09/pdfs/BOE-A-2026-14912.pdf",
    "bulletin": "BOE-S-2026-166",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-26735",
    "title": "Resolución de 9 de diciembre de 2025, de la Dirección de la Agencia Estatal Boletín Oficial del Estado, por la que se convoca proceso selectivo para la provisión, por el sistema de general de acceso libre, de plazas de Oficial/Oficiala Primera de Oficios Propios de Prensa, especialidad de Preimpresión.",
    "published": "2025-12-27",
    "department": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "organisation": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/27/pdfs/BOE-A-2025-26735.pdf",
    "bulletin": "BOE-S-2025-312",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-27062",
    "title": "Resolución de 26 de diciembre de 2025, de la Presidencia del Consejo Superior de Deportes, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre, como personal laboral fijo fuera de convenio, en la categoría de Médico Especialista en Cardiología en el Consejo Superior de Deportes.",
    "published": "2025-12-30",
    "department": "Ministerio de Educación, Formación Profesional y Deportes",
    "organisation": "Ministerio de Educación, Formación Profesional y Deportes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/30/pdfs/BOE-A-2025-27062.pdf",
    "bulletin": "BOE-S-2025-314",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-497",
    "title": "Resolución de 29 de diciembre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en la Escala de Técnicos Facultativos Superiores de Organismos Autónomos del Ministerio de Agricultura, Pesca y Alimentación.",
    "published": "2026-01-09",
    "department": "Ministerio de Agricultura, Pesca y Alimentación",
    "organisation": "Ministerio de Agricultura, Pesca y Alimentación",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/01/09/pdfs/BOE-A-2026-497.pdf",
    "bulletin": "BOE-S-2026-8",
    "summary": null,
    "group_category": "A2",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14789",
    "title": "Resolución de 6 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M3 y M1 sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-08",
    "department": "Ministerio de Agricultura, Pesca y Alimentación",
    "organisation": "Ministerio de Agricultura, Pesca y Alimentación",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/08/pdfs/BOE-A-2026-14789.pdf",
    "bulletin": "BOE-S-2026-165",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14911",
    "title": "Resolución de 7 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo en los grupos profesionales M3, M2, M1, E2 y E1, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-09",
    "department": "Ministerio de Cultura",
    "organisation": "Ministerio de Cultura",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/09/pdfs/BOE-A-2026-14911.pdf",
    "bulletin": "BOE-S-2026-166",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-27153",
    "title": "Resolución de 26 de diciembre de 2025, de la Presidencia del Consejo Superior de Deportes, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre como personal laboral fijo fuera de convenio, en la categoría de Técnico Deportivo en el Consejo Superior de Deportes.",
    "published": "2025-12-31",
    "department": "Ministerio de Educación, Formación Profesional y Deportes",
    "organisation": "Ministerio de Educación, Formación Profesional y Deportes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/31/pdfs/BOE-A-2025-27153.pdf",
    "bulletin": "BOE-S-2025-315",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-850",
    "title": "Resolución de 23 de diciembre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre, en el Cuerpo de Ingenieros Navales.",
    "published": "2026-01-15",
    "department": "Ministerio de Transportes y Movilidad Sostenible",
    "organisation": "Ministerio de Transportes y Movilidad Sostenible",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/01/15/pdfs/BOE-A-2026-850.pdf",
    "bulletin": "BOE-S-2026-13",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14915",
    "title": "Resolución de 2 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo en los grupos profesionales M3, M2, M1, E2 y E1 sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-09",
    "department": "Ministerio de Inclusión, Seguridad Social y Migraciones",
    "organisation": "Ministerio de Inclusión, Seguridad Social y Migraciones",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/09/pdfs/BOE-A-2026-14915.pdf",
    "bulletin": "BOE-S-2026-166",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-9982",
    "title": "Resolución 160/38243/2026, de 5 de mayo, de la Dirección General de la Guardia Civil, por la que se convocan pruebas selectivas para ingreso en los centros docentes de formación para la incorporación a la Escala de Cabos y Guardias del Cuerpo de la Guardia Civil.",
    "published": "2026-05-08",
    "department": "Ministerio de Defensa",
    "organisation": "Ministerio de Defensa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/05/08/pdfs/BOE-A-2026-9982.pdf",
    "bulletin": "BOE-S-2026-112",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14914",
    "title": "Resolución de 6 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M3, M2, M1, E2 y E1, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado, y se encomienda la gestión del proceso al Consejo Superior de Investigaciones Científicas.",
    "published": "2026-07-09",
    "department": "Ministerio de Ciencia, Innovación y Universidades",
    "organisation": "Ministerio de Ciencia, Innovación y Universidades",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/09/pdfs/BOE-A-2026-14914.pdf",
    "bulletin": "BOE-S-2026-166",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14916",
    "title": "Resolución de 7 julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por sistema general de acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M1 y E2, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-09",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/09/pdfs/BOE-A-2026-14916.pdf",
    "bulletin": "BOE-S-2026-166",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-12380",
    "title": "Resolución de 1 de junio de 2026, de la Universidad de Salamanca, por la que se convoca concurso de acceso a plazas de cuerpos docentes universitarios.",
    "published": "2026-06-08",
    "department": "Universidades",
    "organisation": "Universidad de Salamanca",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/08/pdfs/BOE-A-2026-12380.pdf",
    "bulletin": "BOE-S-2026-139",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15054",
    "title": "Resolución de 7 de julio de 2026, de la Dirección General de la Policía, por la que se convoca oposición libre para cubrir plazas de alumnos/as de la Escuela Nacional de Policía, de la División de Formación y Perfeccionamiento, aspirantes a ingreso en la Escala Ejecutiva, categoría de Inspector/a, de la Policía Nacional.",
    "published": "2026-07-10",
    "department": "Ministerio del Interior",
    "organisation": "Ministerio del Interior",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15054.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Oposición",
    "vacancies": 150
  },
  {
    "ref": "BOE-A-2026-16382",
    "title": "Acuerdo de 21 de julio de 2026, de la Comisión Permanente del Consejo General del Poder Judicial, por el que se convoca concurso para la provisión de plaza de Letrado/a del Gabinete Técnico al servicio del Tribunal Supremo.",
    "published": "2026-07-28",
    "department": "Consejo General del Poder Judicial",
    "organisation": "Consejo General del Poder Judicial",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/28/pdfs/BOE-A-2026-16382.pdf",
    "bulletin": "BOE-S-2026-183",
    "summary": null,
    "group_category": "A1",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14909",
    "title": "Resolución de 6 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general acceso libre y promoción interna, como personal laboral fijo, en los grupos profesionales M2, M1, E2 y E1, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-09",
    "department": "Ministerio de Transportes y Movilidad Sostenible",
    "organisation": "Ministerio de Transportes y Movilidad Sostenible",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/09/pdfs/BOE-A-2026-14909.pdf",
    "bulletin": "BOE-S-2026-166",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-16036",
    "title": "Resolución de 14 de julio de 2026, conjunta de las Presidencias del Congreso de los Diputados y del Senado, por la que se convoca oposición para el Cuerpo de Ujieres de las Cortes Generales, por los turnos libre y discapacidad.",
    "published": "2026-07-23",
    "department": "Cortes Generales",
    "organisation": "Cortes Generales",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/23/pdfs/BOE-A-2026-16036.pdf",
    "bulletin": "BOE-S-2026-178",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-11994",
    "title": "Resolución de 25 de mayo de 2026, de la Universidad de Valladolid, por la que se convoca proceso selectivo para la provisión, por el sistema general de acceso libre, de plazas de personal laboral fijo de los Grupos I, II, III y IVA.",
    "published": "2026-06-04",
    "department": "Universidades",
    "organisation": "Universidad de Valladolid",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/04/pdfs/BOE-A-2026-11994.pdf",
    "bulletin": "BOE-S-2026-136",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14451",
    "title": "Resolución de 18 de junio de 2026, de la Dirección General de Justicia y Víctimas del Terrorismo, de la Consejería de Presidencia, Justicia, Seguridad y Simplificación Administrativa, por la que se convoca concurso específico para la provisión de puesto de trabajo singularizado en el Instituto de Medicina Legal y Ciencias Forenses de Cantabria.",
    "published": "2026-07-03",
    "department": "Comunidad Autónoma de Cantabria",
    "organisation": "Comunidad Autónoma de Cantabria",
    "territory": "Cantabria",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/03/pdfs/BOE-A-2026-14451.pdf",
    "bulletin": "BOE-S-2026-161",
    "summary": null,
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
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-634",
    "title": "Resolución de 23 de diciembre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en el Cuerpo de Ingenieros Técnicos de Obras Públicas.",
    "published": "2026-01-12",
    "department": "Ministerio de Transportes y Movilidad Sostenible",
    "organisation": "Ministerio de Transportes y Movilidad Sostenible",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/01/12/pdfs/BOE-A-2026-634.pdf",
    "bulletin": "BOE-S-2026-10",
    "summary": null,
    "group_category": "C1",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14910",
    "title": "Resolución de 3 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo en los grupos profesionales M2, M1 y E2, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-09",
    "department": "Ministerio de Industria y Turismo",
    "organisation": "Ministerio de Industria y Turismo",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/09/pdfs/BOE-A-2026-14910.pdf",
    "bulletin": "BOE-S-2026-166",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-10130",
    "title": "Resolución de 19 de mayo de 2025, de la Secretaría de Estado de Función Pública, por la que se convoca proceso selectivo para el ingreso como personal laboral fijo en el grupo profesional E0, especialidad Tareas Complementarias de Apoyo, sujeto al IV Convenio colectivo único para el personal laboral de la Administración General del Estado, en plazas reservadas para personas que acrediten discapacidad intelectual.",
    "published": "2025-05-22",
    "department": "Ministerio para la Transformación Digital y de la Función Pública",
    "organisation": "Ministerio para la Transformación Digital y de la Función Pública",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/05/22/pdfs/BOE-A-2025-10130.pdf",
    "bulletin": "BOE-S-2025-123",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-23239",
    "title": "Resolución de 7 de noviembre de 2025, de la Universidad de Cantabria, por la que se convoca concurso de acceso a plazas de cuerpos de docentes universitarios.",
    "published": "2025-11-17",
    "department": "Universidades",
    "organisation": "Universidad de Cantabria",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/11/17/pdfs/BOE-A-2025-23239.pdf",
    "bulletin": "BOE-S-2025-276",
    "summary": null,
    "group_category": null,
    "specialty": "Comercializacion e Investigacion de Mercados",
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15152",
    "title": "Orden PJC/705/2026, de 9 de julio, por la que se convoca proceso selectivo para ingreso, por el sistema de general de acceso libre y promoción interna, como personal laboral fijo en los grupos profesionales M3, M2 y M1, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-11",
    "department": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "organisation": "Ministerio de la Presidencia, Justicia y Relaciones con las Cortes",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/11/pdfs/BOE-A-2026-15152.pdf",
    "bulletin": "BOE-S-2026-168",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-26269",
    "title": "Resolución de 16 de diciembre de 2025, de la Presidencia del Tribunal de Cuentas, por la que se convocan pruebas selectivas, por el sistema de concurso-oposición, para la provisión de plazas de personal laboral fijo, por promoción interna, en la categoría profesional de Oficial de Gestión y Servicios Comunes.",
    "published": "2025-12-22",
    "department": "Tribunal de Cuentas",
    "organisation": "Tribunal de Cuentas",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/22/pdfs/BOE-A-2025-26269.pdf",
    "bulletin": "BOE-S-2025-306",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-26268",
    "title": "Resolución de 16 de diciembre de 2025, de la Presidencia del Tribunal de Cuentas, por la que se convocan pruebas selectivas, por el sistema de concurso-oposición, para la provisión de plazas de personal laboral fijo, por promoción interna, en la categoría profesional de Técnico/a Superior de Gestión y Servicios Comunes.",
    "published": "2025-12-22",
    "department": "Tribunal de Cuentas",
    "organisation": "Tribunal de Cuentas",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/22/pdfs/BOE-A-2025-26268.pdf",
    "bulletin": "BOE-S-2025-306",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": "Concurso-oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-15062",
    "title": "Resolución de 3 de julio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, como personal laboral fijo en los grupos profesionales M3, M2, M1 y E2, sujetos al IV Convenio colectivo único para el personal laboral de la Administración General del Estado.",
    "published": "2026-07-10",
    "department": "Ministerio de Economía, Comercio y Empresa",
    "organisation": "Ministerio de Economía, Comercio y Empresa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/07/10/pdfs/BOE-A-2026-15062.pdf",
    "bulletin": "BOE-S-2026-167",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-27059",
    "title": "Resolución de 23 de diciembre de 2025, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre y promoción interna, en el Cuerpo Técnico de Auditoría y Contabilidad.",
    "published": "2025-12-30",
    "department": "Ministerio de Hacienda",
    "organisation": "Ministerio de Hacienda",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/30/pdfs/BOE-A-2025-27059.pdf",
    "bulletin": "BOE-S-2025-314",
    "summary": null,
    "group_category": "C1",
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-13226",
    "title": "Resolución de 14 de junio de 2026, de la Subsecretaría, por la que se convoca proceso selectivo para ingreso, por el sistema general de acceso libre, en el Cuerpo de Ayudantes de Instituciones Penitenciarias.",
    "published": "2026-06-18",
    "department": "Ministerio del Interior",
    "organisation": "Ministerio del Interior",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/18/pdfs/BOE-A-2026-13226.pdf",
    "bulletin": "BOE-S-2026-148",
    "summary": null,
    "group_category": "C1",
    "specialty": null,
    "access": "Oposición",
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-14191",
    "title": "Resolución de 24 de junio de 2026, de la Universidad de Sevilla, por la que se convoca concurso de acceso a plazas de cuerpos docentes universitarios.",
    "published": "2026-06-30",
    "department": "Universidades",
    "organisation": "Universidad de Sevilla",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/30/pdfs/BOE-A-2026-14191.pdf",
    "bulletin": "BOE-S-2026-158",
    "summary": null,
    "group_category": null,
    "specialty": "Antropología Social",
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-13915",
    "title": "Resolución de 19 de junio de 2026, de la Universidad de Málaga, por la que se convoca concurso de acceso a plazas de cuerpos docentes universitarios.",
    "published": "2026-06-26",
    "department": "Universidades",
    "organisation": "Universidad de Málaga",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/06/26/pdfs/BOE-A-2026-13915.pdf",
    "bulletin": "BOE-S-2026-155",
    "summary": null,
    "group_category": null,
    "specialty": "Microbiología",
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2026-17870",
    "title": "Resolución de 27 de julio de 2026, de la Universidad de Valladolid, por la que se convoca proceso selectivo para la provisión, por el sistema general de acceso libre, de plaza de personal laboral de la categoría de Titulado Superior Técnico en Educación Física.",
    "published": "2026-08-17",
    "department": "Universidades",
    "organisation": "Universidad de Valladolid",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2026/08/17/pdfs/BOE-A-2026-17870.pdf",
    "bulletin": "BOE-S-2026-201",
    "summary": null,
    "group_category": null,
    "specialty": null,
    "access": null,
    "vacancies": null
  },
  {
    "ref": "BOE-A-2025-26897",
    "title": "Resolución de 22 de diciembre de 2025, de la Subsecretaría, por la que se convocan procesos selectivos para ingreso, por el sistema general de acceso libre y promoción interna, en el Cuerpo de Diplomados en Estadística del Estado.",
    "published": "2025-12-29",
    "department": "Ministerio de Economía, Comercio y Empresa",
    "organisation": "Ministerio de Economía, Comercio y Empresa",
    "territory": "España",
    "province": null,
    "locality": null,
    "pdf": "https://www.boe.es/boe/dias/2025/12/29/pdfs/BOE-A-2025-26897.pdf",
    "bulletin": "BOE-S-2025-313",
    "summary": null,
    "group_category": "C1",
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
    "notice": "BOE-A-2026-18169",
    "ref": "BOE-A-2026-795",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-17091 → BOE-A-2026-795"
  },
  {
    "notice": "BOE-A-2026-18270",
    "ref": "BOE-A-2026-14587",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14587"
  },
  {
    "notice": "BOE-A-2026-18320",
    "ref": "BOE-A-2026-14359",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-14359"
  },
  {
    "notice": "BOE-A-2026-18353",
    "ref": "BOE-A-2026-4150",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-4150"
  },
  {
    "notice": "BOE-A-2026-18456",
    "ref": "BOE-A-2024-27550",
    "old_type": "anulacion",
    "new_type": "anulacion",
    "origin_path": "BOE-A-2024-27550"
  },
  {
    "notice": "BOE-A-2026-18457",
    "ref": "BOE-A-2025-24182",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-24182"
  },
  {
    "notice": "BOE-A-2026-18524",
    "ref": "BOE-A-2025-22801",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-22801"
  },
  {
    "notice": "BOE-A-2026-18525",
    "ref": "BOE-A-2025-22802",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-22802"
  },
  {
    "notice": "BOE-A-2026-18587",
    "ref": "BOE-A-2026-4685",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2026-4685"
  },
  {
    "notice": "BOE-A-2026-18588",
    "ref": "BOE-A-2026-14786",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14786"
  },
  {
    "notice": "BOE-A-2026-18589",
    "ref": "BOE-A-2026-14792",
    "old_type": "fecha_examen",
    "new_type": "fecha_examen",
    "origin_path": "BOE-A-2026-14792"
  },
  {
    "notice": "BOE-A-2026-18648",
    "ref": "BOE-A-2026-15059",
    "old_type": "cambio_plazo",
    "new_type": "cambio_plazo",
    "origin_path": "BOE-A-2026-15059"
  },
  {
    "notice": "BOE-A-2026-18721",
    "ref": "BOE-A-2025-27053",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2025-27053"
  },
  {
    "notice": "BOE-A-2026-18724",
    "ref": "BOE-A-2026-15053",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15053"
  },
  {
    "notice": "BOE-A-2026-18779",
    "ref": "BOE-A-2026-15052",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15052"
  },
  {
    "notice": "BOE-A-2026-18780",
    "ref": "BOE-A-2026-15057",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15057"
  },
  {
    "notice": "BOE-A-2026-18781",
    "ref": "BOE-A-2025-25937",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2025-25937"
  },
  {
    "notice": "BOE-A-2026-18784",
    "ref": "BOE-A-2026-15067",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15067"
  },
  {
    "notice": "BOE-A-2026-19009",
    "ref": "BOE-A-2025-25059",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-25059"
  },
  {
    "notice": "BOE-A-2026-19012",
    "ref": "BOE-A-2026-8146",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15240 → BOE-A-2026-8146"
  },
  {
    "notice": "BOE-A-2026-19213",
    "ref": "BOE-A-2025-3811",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-3811"
  },
  {
    "notice": "BOE-A-2026-19276",
    "ref": "BOE-A-2025-26153",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2025-26153"
  },
  {
    "notice": "BOE-A-2026-19277",
    "ref": "BOE-A-2026-15055",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15055"
  },
  {
    "notice": "BOE-A-2026-19348",
    "ref": "BOE-A-2025-26148",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-26148"
  },
  {
    "notice": "BOE-A-2026-19349",
    "ref": "BOE-A-2026-15052",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-18779 → BOE-A-2026-15052"
  },
  {
    "notice": "BOE-A-2026-19464",
    "ref": "BOE-A-2026-12577",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-12577"
  },
  {
    "notice": "BOE-A-2026-19465",
    "ref": "BOE-A-2026-14279",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14279"
  },
  {
    "notice": "BOE-A-2026-19555",
    "ref": "BOE-A-2025-24968",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-24968"
  },
  {
    "notice": "BOE-A-2026-19556",
    "ref": "BOE-A-2025-25060",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-25060"
  },
  {
    "notice": "BOE-A-2026-19563",
    "ref": "BOE-A-2024-27432",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2024-27432"
  },
  {
    "notice": "BOE-A-2026-19564",
    "ref": "BOE-A-2025-26156",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-26156"
  },
  {
    "notice": "BOE-A-2026-19649",
    "ref": "BOE-A-2026-15059",
    "old_type": "fecha_examen",
    "new_type": "fecha_examen",
    "origin_path": "BOE-A-2026-15059"
  },
  {
    "notice": "BOE-A-2026-19672",
    "ref": "BOE-A-2026-11381",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2026-11381"
  },
  {
    "notice": "BOE-A-2026-19710",
    "ref": "BOE-A-2022-23795",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2022-23795"
  },
  {
    "notice": "BOE-A-2026-19714",
    "ref": "BOE-A-2025-26907",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2025-26907"
  },
  {
    "notice": "BOE-A-2026-19715",
    "ref": "BOE-A-2026-2352",
    "old_type": "cambio_plazo",
    "new_type": "cambio_plazo",
    "origin_path": "BOE-A-2026-2352"
  },
  {
    "notice": "BOE-A-2026-19717",
    "ref": "BOE-A-2022-23795",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2022-23795"
  },
  {
    "notice": "BOE-A-2026-19718",
    "ref": "BOE-A-2022-23795",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2022-23795"
  },
  {
    "notice": "BOE-A-2026-19719",
    "ref": "BOE-A-2022-23795",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2022-23795"
  },
  {
    "notice": "BOE-A-2026-19784",
    "ref": "BOE-A-2025-25938",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2025-25938"
  },
  {
    "notice": "BOE-A-2026-19785",
    "ref": "BOE-A-2025-8309",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-8309"
  },
  {
    "notice": "BOE-A-2026-19866",
    "ref": "BOE-A-2025-27053",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-12731 → BOE-A-2025-27053"
  },
  {
    "notice": "BOE-A-2026-19869",
    "ref": "BOE-A-2025-25939",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2025-25939"
  },
  {
    "notice": "BOE-A-2026-19953",
    "ref": "BOE-A-2026-12199",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-12199"
  },
  {
    "notice": "BOE-A-2026-19954",
    "ref": "BOE-A-2026-12201",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-12201"
  },
  {
    "notice": "BOE-A-2026-19955",
    "ref": "BOE-A-2024-20942",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2024-20942"
  },
  {
    "notice": "BOE-A-2026-20031",
    "ref": "BOE-A-2026-15056",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15056"
  },
  {
    "notice": "BOE-A-2026-20166",
    "ref": "BOE-A-2025-24967",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-24967"
  },
  {
    "notice": "BOE-A-2026-20169",
    "ref": "BOE-A-2026-14791",
    "old_type": "cambio_plazo",
    "new_type": "cambio_plazo",
    "origin_path": "BOE-A-2026-14791"
  },
  {
    "notice": "BOE-A-2026-20170",
    "ref": "BOE-A-2026-14258",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14258"
  },
  {
    "notice": "BOE-A-2026-20171",
    "ref": "BOE-A-2026-14794",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14794"
  },
  {
    "notice": "BOE-A-2026-20172",
    "ref": "BOE-A-2026-14795",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14795"
  },
  {
    "notice": "BOE-A-2026-20316",
    "ref": "BOE-A-2026-12918",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-12918"
  },
  {
    "notice": "BOE-A-2026-20319",
    "ref": "BOE-A-2026-15053",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15053"
  },
  {
    "notice": "BOE-A-2026-20320",
    "ref": "BOE-A-2025-23564",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-23564"
  },
  {
    "notice": "BOE-A-2026-20541",
    "ref": "BOE-A-2026-12913",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-12913"
  },
  {
    "notice": "BOE-A-2026-20542",
    "ref": "BOE-A-2026-12914",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-12914"
  },
  {
    "notice": "BOE-A-2026-20543",
    "ref": "BOE-A-2026-12916",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-12916"
  },
  {
    "notice": "BOE-A-2026-20544",
    "ref": "BOE-A-2026-12915",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-12915"
  },
  {
    "notice": "BOE-A-2026-20545",
    "ref": "BOE-A-2026-12917",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-12917"
  },
  {
    "notice": "BOE-A-2026-20546",
    "ref": "BOE-A-2026-14677",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14677"
  },
  {
    "notice": "BOE-A-2026-20547",
    "ref": "BOE-A-2025-27063",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-27063"
  },
  {
    "notice": "BOE-A-2026-20548",
    "ref": "BOE-A-2026-14912",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14912"
  },
  {
    "notice": "BOE-A-2026-20610",
    "ref": "BOE-A-2026-4685",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-18587 → BOE-A-2026-4685"
  },
  {
    "notice": "BOE-A-2026-20611",
    "ref": "BOE-A-2025-26735",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-26735"
  },
  {
    "notice": "BOE-A-2026-20613",
    "ref": "BOE-A-2025-26148",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-19348 → BOE-A-2025-26148"
  },
  {
    "notice": "BOE-A-2026-20616",
    "ref": "BOE-A-2025-27062",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-27062"
  },
  {
    "notice": "BOE-A-2026-20622",
    "ref": "BOE-A-2026-497",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-497"
  },
  {
    "notice": "BOE-A-2026-20623",
    "ref": "BOE-A-2026-14789",
    "old_type": "fecha_examen",
    "new_type": "fecha_examen",
    "origin_path": "BOE-A-2026-14789"
  },
  {
    "notice": "BOE-A-2026-20624",
    "ref": "BOE-A-2026-14911",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14911"
  },
  {
    "notice": "BOE-A-2026-20760",
    "ref": "BOE-A-2025-27053",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-19866 → BOE-A-2026-12731 → BOE-A-2025-27053"
  },
  {
    "notice": "BOE-A-2026-20761",
    "ref": "BOE-A-2026-15056",
    "old_type": "fecha_examen",
    "new_type": "fecha_examen",
    "origin_path": "BOE-A-2026-15056"
  },
  {
    "notice": "BOE-A-2026-20764",
    "ref": "BOE-A-2025-27153",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-27153"
  },
  {
    "notice": "BOE-A-2026-20846",
    "ref": "BOE-A-2026-850",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2026-850"
  },
  {
    "notice": "BOE-A-2026-20850",
    "ref": "BOE-A-2026-14915",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14915"
  },
  {
    "notice": "BOE-A-2026-20936",
    "ref": "BOE-A-2026-9982",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2026-9982"
  },
  {
    "notice": "BOE-A-2026-20998",
    "ref": "BOE-A-2026-14914",
    "old_type": "fecha_examen",
    "new_type": "fecha_examen",
    "origin_path": "BOE-A-2026-14914"
  },
  {
    "notice": "BOE-A-2026-20999",
    "ref": "BOE-A-2026-14916",
    "old_type": "fecha_examen",
    "new_type": "fecha_examen",
    "origin_path": "BOE-A-2026-14916"
  },
  {
    "notice": "BOE-A-2026-21027",
    "ref": "BOE-A-2026-12380",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2026-12380"
  },
  {
    "notice": "BOE-A-2026-21112",
    "ref": "BOE-A-2026-12199",
    "old_type": "convocatoria",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-12199"
  },
  {
    "notice": "BOE-A-2026-21113",
    "ref": "BOE-A-2026-12201",
    "old_type": "convocatoria",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-12201"
  },
  {
    "notice": "BOE-A-2026-21114",
    "ref": "BOE-A-2026-15054",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15054"
  },
  {
    "notice": "BOE-A-2026-21115",
    "ref": "BOE-A-2026-15057",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-15057"
  },
  {
    "notice": "BOE-A-2026-21257",
    "ref": "BOE-A-2026-16382",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-16382"
  },
  {
    "notice": "BOE-A-2026-21259",
    "ref": "BOE-A-2024-20942",
    "old_type": "convocatoria",
    "new_type": "fecha_examen",
    "origin_path": "BOE-A-2024-20942"
  },
  {
    "notice": "BOE-A-2026-21260",
    "ref": "BOE-A-2026-14909",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14909"
  },
  {
    "notice": "BOE-A-2026-21341",
    "ref": "BOE-A-2026-16036",
    "old_type": "convocatoria",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-16036"
  },
  {
    "notice": "BOE-A-2026-21383",
    "ref": "BOE-A-2026-11994",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-11994"
  },
  {
    "notice": "BOE-A-2026-21481",
    "ref": "BOE-A-2026-14451",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-14451"
  },
  {
    "notice": "BOE-A-2026-21553",
    "ref": "BOE-A-2026-12200",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-12200"
  },
  {
    "notice": "BOE-A-2026-21558",
    "ref": "BOE-A-2026-634",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2026-634"
  },
  {
    "notice": "BOE-A-2026-21559",
    "ref": "BOE-A-2026-14910",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14910"
  },
  {
    "notice": "BOE-A-2026-21560",
    "ref": "BOE-A-2026-14912",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-20548 → BOE-A-2026-14912"
  },
  {
    "notice": "BOE-A-2026-21562",
    "ref": "BOE-A-2025-10130",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2025-10130"
  },
  {
    "notice": "BOE-A-2026-21582",
    "ref": "BOE-A-2025-23239",
    "old_type": "convocatoria",
    "new_type": "anulacion",
    "origin_path": "BOE-A-2025-23239"
  },
  {
    "notice": "BOE-A-2026-21687",
    "ref": "BOE-A-2026-15152",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15152"
  },
  {
    "notice": "BOE-A-2026-21688",
    "ref": "BOE-A-2026-15052",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-15052"
  },
  {
    "notice": "BOE-A-2026-21697",
    "ref": "BOE-A-2025-26269",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-26269"
  },
  {
    "notice": "BOE-A-2026-21698",
    "ref": "BOE-A-2025-26268",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-26268"
  },
  {
    "notice": "BOE-A-2026-21808",
    "ref": "BOE-A-2026-12918",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-12918"
  },
  {
    "notice": "BOE-A-2026-21812",
    "ref": "BOE-A-2026-14786",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-14786"
  },
  {
    "notice": "BOE-A-2026-21819",
    "ref": "BOE-A-2026-15062",
    "old_type": "fecha_examen",
    "new_type": "fecha_examen",
    "origin_path": "BOE-A-2026-15062"
  },
  {
    "notice": "BOE-A-2026-21894",
    "ref": "BOE-A-2026-12918",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-21808 → BOE-A-2026-12918"
  },
  {
    "notice": "BOE-A-2026-21895",
    "ref": "BOE-A-2025-27059",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-27059"
  },
  {
    "notice": "BOE-A-2026-21965",
    "ref": "BOE-A-2026-12200",
    "old_type": "convocatoria",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-12200"
  },
  {
    "notice": "BOE-A-2026-21966",
    "ref": "BOE-A-2026-13226",
    "old_type": "listas",
    "new_type": "listas",
    "origin_path": "BOE-A-2026-13226"
  },
  {
    "notice": "BOE-A-2026-22002",
    "ref": "BOE-A-2026-14191",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-14191"
  },
  {
    "notice": "BOE-A-2026-22003",
    "ref": "BOE-A-2026-13915",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2026-13915"
  },
  {
    "notice": "BOE-A-2026-22005",
    "ref": "BOE-A-2026-17870",
    "old_type": "modificacion",
    "new_type": "modificacion",
    "origin_path": "BOE-A-2026-17870"
  },
  {
    "notice": "BOE-A-2026-22246",
    "ref": "BOE-A-2025-26897",
    "old_type": "convocatoria",
    "new_type": "resultados",
    "origin_path": "BOE-A-2025-26897"
  }
]
$links$::jsonb) as l(notice text, ref text, old_type text, new_type text, origin_path text)
    )
    select o.*, l.notice, l.old_type, l.new_type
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
        last_official_update = greatest(last_official_update, notice_row.publication_date::timestamp at time zone 'Europe/Madrid')
    where id = original_call.id;

    update public.opposition_calls set active = false where id = legacy_call.id;
  end loop;
end;
$migration$;
