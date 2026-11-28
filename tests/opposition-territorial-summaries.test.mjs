import test from "node:test";
import assert from "node:assert/strict";
import {
  valenciaProvincialEdition, valenciaProvincialNotices, zaragozaArchiveNotices, zaragozaPdfReference,
  readMurciaOpenData, readHuelva, readRiojaXml, riojaCalendar, readGuadalajara, readLasPalmas, readTeruelPage, readTenerife, readToledo, catalanPages, openCmsLatest, readAsturias, readBadajoz, readCaceres, readCatalanBop, readOpenCmsIssue,
} from "../lib/opposition-territorial-summaries.ts";

test("Zaragoza uses the original notice number from the archived PDF", () => {
  const base = "https://www.boa.aragon.es/cgi-bin/EBOA/BRSCGI";
  const url = base + "?CMD=VEROBJ&MLKOB=12345";
  const format = section => `<registro><docn>99999</docn><fecha>20261127</fecha>
    <seccion>${section}</seccion><emisor>Ayuntamiento</emisor><titulo>Convocatoria de proceso selectivo</titulo>
    <url>&lt;enlace&gt;${url.replace("&", "&amp;")}&lt;/enlace&gt;</url></registro>`;
  const xml = `<documento>${format("Boletín Oficial de Aragón")}${format("VIII. Boletín Oficial de la Provincia de Zaragoza")}</documento>`;
  const notices = zaragozaArchiveNotices(xml, base, "2026-11-22", "2026-11-28");
  assert.deepEqual(notices.map(row => row.pdf), [url]);
  assert.deepEqual(zaragozaPdfReference("Núm. 274   27 noviembre 2026  BOP Z 31  SECCIÓN SEXTA  Núm. 8082", notices[0].date),
    { bulletin: "BOP Zaragoza 2026/274", reference: "2026/8082" });
});

test("Valencia preserves the PDF's registered CSV across publication years", () => {
  const base = "https://bop.dival.es";
  const date = "2027-01-04";
  const number = valenciaProvincialEdition("Número 2 4 de enero de 2027 SUMARIO", date);
  const url = `${base}/bop/downloads?anuncioCSV=BOPV-2026/14506&lang=es`;
  const item = (str, x, y) => ({ str, transform: [1, 0, 0, 1, x, y] });
  const { read, records } = valenciaProvincialNotices([
    item("Anuncio sobre el proceso de selección", 104, 300),
    item("para una plaza de auxiliar administrativo.", 104, 288),
    item("2026/14506", 472, 300),
  ], [{ url, rect: [104, 299, 452, 311] }, { url, rect: [472, 299, 522, 311] }], date, number, base);
  assert.equal(read, 1);
  assert.equal(records[0].reference, "BOPV-2026/14506");
  assert.equal(records[0].title, "Anuncio sobre el proceso de selección para una plaza de auxiliar administrativo.");
  assert.equal(records[0].bulletin, "BOP Valencia 2027/2");
});

test("reads the official code and publication date in an OpenCms provincial bulletin", () => {
  const base = "https://bop.dipgra.es";
  const issue = '/publica/consulta-de-bops/buscador/BOP-27-11-2026/';
  assert.equal(openCmsLatest(`<a href="${issue}">Ver boletín</a>`, base), base + issue);
  const [notice] = readOpenCmsIssue(`
    <h2><strong>BOP núm. 230</strong> del 27/11/2026</h2>
    <li class="elementoListado pagina_1">
      <a href="/publica/buscador-anuncios/anuncio/lista/">Ir al detalle</a>
      <h3 class="titulo_elemento">Lista provisional de admitidos al proceso selectivo</h3>
      <div class="campoPersonalizado campo_1"><div>Ayuntamiento</div></div>
      <div class="campoPersonalizado campo_3">BOP-GRA-2026-230033</div>
    </li>`, base, "BOP Granada");
  assert.equal(notice.reference, "BOP-GRA-2026-230033");
  assert.equal(notice.date, "2026-11-27");
  assert.equal(notice.organisation, "Ayuntamiento");
});

test("uses the edition date for BOPA entries when the viewer link contains a different date", () => {
  const base = "https://miprincipado.asturias.es";
  const [notice] = readAsturias(`
    <h1 class="gpa-mt-xl">Boletín Nº 230 del viernes 27 de noviembre de 2026</h1>
    <div id="bopa-boletin">
      <dl><dt>Convocatoria para proveer plazas. <strong>[Cód. 2026-09531]</strong></dt>
      <dd><a href="/bopa/disposiciones?p_r_p_dispositionReference=2026-09531&amp;p_r_p_dispositionDate=28%2F11%2F2026">Texto</a></dd></dl>
    </div>`, base);
  assert.equal(notice.reference, "2026-09531");
  assert.equal(notice.date, "2026-11-27");
  assert.equal(notice.pdf, null);
});

test("reads Catalan notices using the published register and restricts pagination to the same site", () => {
  const base = "https://bop.diba.cat/butlleti-del-dia";
  const [notice] = readCatalanBop(`
    <div class="card-body"><h3 class="card-title h6"><a href="/anunci/4019972/proces">Ajuntament</a></h3>
    <p>Convocatòria del procés de selecció de personal per constituir una borsa de treball.</p>
    <ul><li><span>Registre</span>: 202610185346</li><li><span>Data de publicació</span>: 27/11/2026</li></ul></div>`, base, "BOPB");
  assert.equal(notice.reference, "202610185346");
  assert.deepEqual(catalanPages('<a href="/butlleti-del-dia/3">3</a><a href="https://unrelated.example/butlleti-del-dia/4">4</a>', base),
    [base + "/2", base + "/3"]);
});

test("Badajoz uses the published notice number and excludes budget announcements", () => {
  const html = `
    <h1 id='fecha_publicacion'>Día 26 de noviembre de 2026</h1>
    <h3 class='publicaciones_completas'>Boletín ordinario n.º&nbsp;227</h3>
    <article><a href="ventana_anuncio.php?id_anuncio=165425&amp;FechaSolicitada=20261126000000"
      title="Anuncio 4687 / 2026">Bases de la convocatoria de tres plazas de Administrativo/a por el sistema de concurso-oposición</a></article>
    <article><a href="ventana_anuncio.php?id_anuncio=165426&amp;FechaSolicitada=20261126000000"
      title="Anuncio 4688 / 2026">Aprobación definitiva del presupuesto general, bases de ejecución y plantilla de personal</a></article>
  `;
  const entries = readBadajoz(html, "https://www.dip-badajoz.es/bop/", "2026-11-26");
  assert.deepEqual(entries.map(entry => entry.reference), ["2026/4687"]);
  assert.throws(() => readBadajoz(html, "https://www.dip-badajoz.es/bop/", "2026-11-27"), /fecha/);
});

test("Cáceres validates the notice CSV and Madrid publication date", () => {
  const base = "https://bop.dip-caceres.es/bop/";
  const row = {
    csv: "BOP-2026-5556", numBop: 228, fechaPublicacion: Date.parse("2026-11-26T23:00:00.000Z"),
    tituloAnuncio: "BOP-2026-5556 Convocatoria para cubrir la plaza por concurso-oposición",
    nombreEntidad: "Ayuntamiento", urlPdf: "services/anuncios/contenidoPdfIdAnuncio?csv=BOP-2026-5556",
  };
  const [notice] = readCaceres([row], base, "2026-11-27");
  assert.equal(notice.reference, row.csv);
  assert.equal(notice.organisation, row.nombreEntidad);
  assert.throws(() => readCaceres([{ ...row, urlPdf: row.urlPdf.replace("5556", "5557") }], base, "2026-11-27"), /CSV/);
});

test("Tenerife uses the register number from the official PDF summary", () => {
  const pdf = "https://www.bopsantacruzdetenerife.es/boletines/2026/27-11-26/27-11-26.pdf";
  const pages = [`Número 144 Viernes, 27 de noviembre de 2026 SUMARIO NÚMERO REGISTRO
    2389428 Anuncio relativo a la convocatoria pública para la provisión de plazas de Administrativo/a ...... 31771
    433433 Información pública de la Asociación de Empresarios ............. 31770`];
  const [notice] = readTenerife(pages, pdf, "2026-11-27");
  assert.equal(notice.reference, "2389428");
  assert.equal(notice.pdf, pdf);
  assert.throws(() => readTenerife(pages, pdf, "2026-11-26"), /sumario/);
});

test("Toledo reads the insertion number and issuer within the edition", () => {
  const base = "https://bop.diputoledo.es/webEbop/";
  const [notice] = readToledo(`
    <h1>Boletín número 227 publicado el día 27/11/2026</h1>
    <h3 class="publisherBlock">Anunciante : AYUNTAMIENTO</h3>
    <ul class="announceResumenList">
      <li><a href="DocGet?id=26115429;0&amp;insert_number=5434&amp;insert_year=2026">Ver anuncio</a></li>
      <li><strong>Resumen/Asunto : </strong>Convocatoria y Bases proceso selectivo urgente</li>
    </ul>`, base, "2026-11-27");
  assert.equal(notice.reference, "2026/5434");
  assert.equal(notice.organisation, "AYUNTAMIENTO");
});

test("Las Palmas reads entries placed before the cover title in the signed PDF text", () => {
  const text = "2394336 Bases específicas de convocatoria para cubrir 11 plazas de Auxiliar ....... "
    + "GOBIERNO DE CANARIAS LAS PALMAS Año CI Viernes, 27 de noviembre de 2026 Número 142 SUMARIO";
  const [entry] = readLasPalmas([text], "https://www.boplaspalmas.net/bop.pdf", "2026-11-27");
  assert.equal(entry.reference, "2394336");
  assert.equal(entry.date, "2026-11-27");
});

test("Guadalajara uses the displayed announcement number instead of the article id", () => {
  const base = "https://boletin.dguadalajara.es";
  const fixture = `
    <div class='itemSumario'><h3><a href='/boletin/index.php/2-anuncios/66781-ANUNCIO'>Creación de una bolsa de trabajo</a></h3>
    <p class='pTituloCorto'>AYUNTAMIENTO</p><div><p class="codigo_anuncio">3152</p></div></div>
    <p class='cve'>cve20260228</p><a href='/boletin/pdf/BOP271120260228.pdf'>Boletín</a>`;
  const [entry] = readGuadalajara(fixture, base);
  assert.equal(entry.reference, "BOP-GU-2026-3152");
  assert.equal(entry.pdf, base + "/boletin/pdf/pdf2026_3152.pdf");
  assert.throws(() => readGuadalajara(fixture.replace("cve20260228", "cve20260227"), base), /no coincide/);
});

test("Teruel separates the notice heading from subsequent body text", () => {
  const title = "Relación provisional de aspirantes admitidos y excluidos";
  const [entry] = readTeruelPage([
    {text: "HIJAR", y: 710}, {text: "Núm. 2026-3581", y: 697},
    {text: title, y: 660}, {text: "Texto del anuncio", y: 600},
  ], "https://236ws.dpteruel.es/bop.pdf", "2026-11-26", "227", 2);
  assert.equal(entry.reference, "2026-3581");
  assert.equal(entry.title, title);
  assert.match(entry.pdf, /#page=2$/);
});

test("La Rioja preserves distinct issues on a common publication date", () => {
  const calendar = `<aplication status='ok'>
    <day value="27/11/2026" numero="230"/><day value="27/11/2026" numero="231"/>
    </aplication>`;
  const [first, second] = riojaCalendar(calendar);
  assert.equal(first.date, second.date);
  assert.notEqual(first.number, second.number);
  const xml = `<aplication status='ok'><boletin><cabecera><fecha>27-11-2026</fecha><numero>230</numero></cabecera>
    <organo denominacion='SERVICIO RIOJANO DE SALUD'><anuncio>
    <titulo><![CDATA[Convocatoria de pruebas selectivas]]></titulo>
    <contenido tipo='html'>43555466-8-HTML-581195-X</contenido>
    <contenido tipo='pdf'>43593373-1-PDF-581195</contenido></anuncio></organo>
    </boletin></aplication>`;
  const [entry] = readRiojaXml(xml, "https://ias1.larioja.org", first);
  assert.equal(entry.reference, "anu-581195");
  assert.equal(entry.organisation, "SERVICIO RIOJANO DE SALUD");
  assert.throws(() => readRiojaXml(xml, "https://ias1.larioja.org", second), /no coincide/);
});

test("Huelva keeps the exact verifier code beside its storage key", () => {
  const csv = "BOPxs26226A+/B7reZ/I7dYxPg=";
  const [entry] = readHuelva({
    success: true, fecha_publicacion: "2026-11-24", Indice: { num_bop: "226" },
    Anuncios: [{ titulo: "Bases de convocatoria para cubrir dos plazas", fecha_publicacion: "2026-11-24T10:10:10Z",
      csv, documento: "Anuncio_385785_BOP-226_2026.pdf", entidad_anunciante: "Ayuntamiento" }],
  }, "https://s2.diphuelva.es", "2026-11-24");
  assert.match(entry.reference, /^[A-Za-z0-9_-]+$/);
  assert.equal(decodeURIComponent(new URL(entry.url).pathname.split("/").at(-1)), csv);
});

test("Murcia reads the exact publication code and validates the signed document link", () => {
  const notice = ["SUPLEMENTO", "2482", "843164", "6", "2026-05-29 00:00:00", "Convocatoria de pruebas selectivas",
    "Comunidad Autónoma", "I", "2. Autoridades y Personal", "Consejería de Educación", "0", "2026", "RESOLUCION",
    "", "", "", "A-290526-2482", "https://www.borm.es/#/home/anuncio/29-05-2026/2482",
    "https://www.borm.es/services/anuncio/843164/pdf", "2"];
  const [entry] = readMurciaOpenData([notice], "2026-05-30");
  assert.equal(entry.reference, "A-290526-2482");
  assert.equal(entry.bulletin, "BORM Suplemento 2026/6");
  assert.throws(() => readMurciaOpenData([notice], "2026-06-30"), /ediciones recientes/);
});
