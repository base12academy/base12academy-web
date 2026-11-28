// @ts-expect-error Supabase Edge resolves local TypeScript imports with their file extensions.
import { isSelectionNotice, type BulletinPublication } from "./opposition-bulletins.ts";

const months = "enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre".split(" ");
const dates = /\b(\d{2})[/-](\d{2})[/-](20\d{2})\b/;

function plain(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&(?:amp|#38);/g, "&")
    .replace(/&#(\d{1,6});/g, (_, raw) => String.fromCodePoint(Math.min(Number(raw), 0x10ffff)))
    .replace(/&([a-z]+);/gi, (entity, name) => {
      const named: Record<string, string> = { nbsp: " ", ordm: "º", ordf: "ª", quot: '"', apos: "'", ccedil: "ç", ntilde: "ñ", uuml: "ü" };
      return named[name.toLowerCase()] ?? (name.toLowerCase().endsWith("acute") && name.length === 6 ? (name[0] + "\u0301").normalize("NFC") : entity);
    })
    .replace(/\s+/g, " ").trim();
}

function isSelection(title: string) {
  return isSelectionNotice(title) || /proc[eé]s (?:selectiu|de selecci[oó])|borsa (?:de treball|d['’]ocupaci[oó])|concurs[ -]oposici[oó]|bolsa de emprego|proceso de selecci[oó]n|(?:lista|relaci[oó]n) (?:definitiva|provisional)[^.]{0,100}para la selecci[oó]n de|concursos? de acceso a cuerpos? de funcionarios? docentes?|concursos? p[uú]blicos? para la provisi[oó]n de plazas de personal docente|(?:bases|convocat[oò]ria)[^.]{0,120}(?:praza[ s]|plaça[ s]|personal)|oposiciones[^.]{0,90}(?:funcionari|pruebas)/i.test(title);
}

function convert(date: string) {
  const match = date.match(dates);
  if (!match) throw new Error("Falta la fecha del boletín");
  return `${match[3]}-${match[2]}-${match[1]}`;
}

function links(html: string) {
  return [...html.matchAll(/<a\b[^>]*\bhref\s*=\s*['"]([^'"]+)['"][^>]*>([\s\S]*?)<\/a>/gi)]
    .map(([, href, body]) => ({ href: href.replace(/&amp;/g, "&"), title: plain(body) }));
}

function official(href: string, base: string) {
  const target = new URL(href, base);
  if (target.origin !== new URL(base).origin || target.username || target.password) throw new Error("Enlace fuera de la sede oficial");
  return target.href;
}

function required(value: string | undefined | null, field: string) {
  if (!value) throw new Error(`No figura ${field} en el sumario oficial`);
  return value;
}

function selected<T>(records: T[], build: (item: T) => BulletinPublication | undefined) {
  if (!records.length) throw new Error("El sumario oficial no devolvió anuncios reconocibles");
  return records.flatMap(row => {
    const record = build(row);
    return record ? [record] : [];
  });
}

const calendarTitle = /<h[12]\b[^>]*>([\s\S]*?BOP\s+n[úu]m\.\s*\d+[\s\S]*?)<\/h[12]>/gi;

export function readOpenCmsIssue(html: string, base: string, label: string) {
  const headings = [...html.matchAll(calendarTitle)];
  const heading = plain(headings.at(-1)?.[1] ?? "");
  const number = required(heading.match(/BOP\s+n[úu]m\.\s*(\d+)/i)?.[1], "el número");
  const date = convert(heading);
  return selected([...html.matchAll(/<li\b[^>]*class="elementoListado\b[^"]*"[^>]*>([\s\S]*?)<\/li>/gi)], ([, row]) => {
    const title = plain(row.match(/<h3\b[^>]*class="titulo_elemento"[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "");
    if (!isSelection(title)) return;
    const ref = required(plain(row.match(/class="campoPersonalizado campo_3">([^<]+)/)?.[1] ?? ""), "el CVE o CSV");
    if (!/^[A-Z][A-Z-]+-20\d{2}-\d+$/.test(ref)) throw new Error("Código del anuncio inesperado");
    const entry = links(row).find(link => link.href.startsWith("/publica/buscador-anuncios/anuncio/"));
    const organisation = plain(row.match(/class="campoPersonalizado campo_1">\s*(?:<div[^>]*>\s*)?([^<]+)/)?.[1] ?? "") || null;
    return { reference: ref, date, bulletin: `${label} ${date.slice(0, 4)}/${number}`, title, organisation,
      url: official(required(entry?.href,"el enlace del anuncio"), base), pdf: null };
  });
}

export function openCmsLatest(html: string, base: string) {
  const path = links(html).find(x => /^\/publica\/consulta-de-bops\/buscador\/BOP-\d{2}-\d{2}-20\d{2}\/$/.test(x.href))?.href;
  return official(required(path, "el enlace al boletín del día"), base);
}

export function readAsturias(html: string, base: string) {
  const heading = plain(html.match(/<h1\b[^>]*class="gpa-mt-xl"[^>]*>([^<]*)/)?.[1] ?? "");
  const number = required(heading.match(/Boletín Nº\s*(\d+)/i)?.[1], "el número del BOPA");
  const [, dayOfMonth, monthName, yearOfIssue] = heading.match(/\b(\d{1,2}) de (\w+) de (20\d{2})\b/i) ?? [];
  const monthOfIssue = months.indexOf(monthName?.toLowerCase()) + 1;
  if (!yearOfIssue || !monthOfIssue) throw new Error("Falta la fecha del BOPA");
  const date = `${yearOfIssue}-${String(monthOfIssue).padStart(2,"0")}-${dayOfMonth.padStart(2,"0")}`;
  const scope = required(html.split(/id="bopa-boletin"/)[1], "el bloque de disposiciones");
  return selected([...scope.matchAll(/<dl>\s*<dt>([\s\S]*?)<\/dt>\s*<dd>([\s\S]*?)<\/dd>\s*<\/dl>/gi)], ([, headline, row]) => {
    const title = plain(headline);
    if (!isSelection(title)) return;
    const rowLinks = links(row);
    const document = rowLinks.find(link => /\/bopa\/20\d{2}\/\d{2}\/\d{2}\/20\d{2}-\d+\.pdf$/.test(link.href));
    const reference = required(title.match(/\[Cód\.\s*(20\d{2}-\d+)\]/i)?.[1], "el código del BOPA");
    const pdf = document ? official(document.href, base) : null;
    const article = rowLinks.find(link => link.href.includes(`p_r_p_dispositionReference=${reference}&`))?.href;
    return { reference, date, bulletin: `BOPA ${yearOfIssue}/${number}`, title, organisation: null,
      url: official(required(pdf ?? article,"el documento del BOPA"), base), pdf };
  });
}

export function readDocm(html: string, base: string) {
  const [, datePath, number] = html.match(/ruta=(20\d{2}\/\d{2}\/\d{2})\/pdf\/docm_(\d+)\.pdf/) ?? [];
  if (!datePath || !number) throw new Error("No se reconoció la edición del DOCM");
  const date = datePath.replaceAll("/", "-");
  return selected([...html.matchAll(/<p\b[^>]*class\s*=\s*"sumario"[^>]*>([\s\S]*?)<\/p>/gi)], ([, row]) => {
    const title = plain(row);
    if (!isSelection(title)) return;
    const link = links(row).find(entry => /\/pdf\/20\d{2}_\d+\.pdf/.test(entry.href));
    const href = required(link?.href, "el enlace del DOCM");
    const ref = required(href.match(/\/pdf\/(20\d{2}_\d+)\.pdf/)?.[1], "el NID").replace("_", "/");
    const pdf = official(href, base);
    return { reference: ref, date, bulletin: `DOCM ${date.slice(0, 4)}/${number}`, title, organisation: null, url: pdf, pdf };
  });
}

export function readBopv(xml: string, base: string) {
  const [, number, rawDate] = xml.match(/Boletín Nº\s*(\d+),\s*fecha\s*(\d{2}\/\d{2}\/20\d{2})/i) ?? [];
  if (!number || !rawDate) throw new Error("No se reconoció la edición del BOPV");
  const date = convert(rawDate);
  return selected([...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)], ([, row]) => {
    const title = plain(row.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "");
    if (!isSelection(title)) return;
    const href = required(plain(row.match(/<link>([^<]+)<\/link>/i)?.[1] ?? ""), "el enlace del BOPV");
    const [, year, numberOfNotice] = href.match(/\/datos\/(20\d{2})\/\d{2}\/\d{2}(\d{5})a\.shtml$/) ?? [];
    if (!year || !numberOfNotice) throw new Error("Número de disposición inesperado");
    return { reference: `${year}/${Number(numberOfNotice)}`, date, bulletin: `BOPV ${year}/${number}`, title, organisation: null, url: official(href, base), pdf: null };
  });
}

export function readCoruna(html: string, base: string) {
  const [, year, month, day] = html.match(/id="rutaRelativa"[^>]*value="\/publicado\/(20\d{2})\/(\d{2})\/(\d{2})"/) ?? [];
  const number = html.match(/href\s*=\s*"bop_(\d+)\.pdf"/)?.[1];
  if (!year || !number) throw new Error("No se reconoció la edición del BOP de A Coruña");
  const date = `${year}-${month}-${day}`;
  return selected([...html.matchAll(/<p\s+class\s*=\s*"resumenSumario"[^>]*>([\s\S]*?)<\/p>/gi)], ([, row]) => {
    const [identifier, entry, , htmlEntry] = links(row);
    if (!entry || !isSelection(entry.title)) return;
    const reference = required(identifier?.title.match(/^20\d{2}\/\d+$/)?.[0], "el número de anuncio");
    const pathname = `/bopportal/publicado/${year}/${month}/${day}/`;
    if (!/^20\d{2}_\d+\.pdf$/.test(entry.href)) throw new Error("PDF del BOP de A Coruña inesperado");
    const pdf = official(pathname + entry.href, base);
    const url = htmlEntry && /^20\d{2}_\d+\.html$/.test(htmlEntry.href) ? official(pathname + htmlEntry.href, base) : pdf;
    return { reference, date, bulletin: `BOP A Coruña ${year}/${number}`, title: entry.title, organisation: null, url, pdf };
  });
}

export function readCordoba(html: string, base: string) {
  const [, rawDate, issue] = html.match(/\/visor-pdf\/(\d{2}-\d{2}-20\d{2})\/(BOP-S-20\d{2}-\d+)\.pdf/) ?? [];
  if (!rawDate || !issue) throw new Error("No se reconoció la edición del BOP de Córdoba");
  const date = convert(rawDate);
  return selected([...html.matchAll(/<li\b[^>]*class="announcement\b[^"]*"[^>]*>\s*<p>([\s\S]*?)<\/p>([\s\S]*?)<\/li>/gi)], ([, headline, row]) => {
    const title = plain(headline);
    if (!isSelection(title)) return;
    const pdfLink = links(row).find(link => /\/BOP-A-20\d{2}-\d+\.pdf$/.test(link.href));
    const reference = required(pdfLink?.href.match(/\/(BOP-A-20\d{2}-\d+)\.pdf$/)?.[1], "el CVE del BOP de Córdoba");
    const url = official(pdfLink!.href, base);
    return { reference, date, bulletin: issue, title, organisation: null, url, pdf: url };
  });
}

export function readLugo(html: string, base: string) {
  const rawDate = required(html.match(/BOP DE (\d{2}\/\d{2}\/20\d{2})/i)?.[1], "la fecha del BOP de Lugo");
  const date = convert(rawDate);
  return selected(links(html).filter(link => /\/\d{2}-\d{2}-20\d{2}\.pdf#page=\d+$/.test(link.href)), row => {
    if (!isSelection(row.title)) return;
    const notice = row.title.match(/\(P[ÁA]X\.\s*\d+(?:\s*[,–-]\s*\d+)?\s*,\s*R\.\s*(\d+)\)\s*$/i);
    const reference = `${date.slice(0, 4)}/${required(notice?.[1],"el registro del BOP de Lugo")}`;
    const url = official(row.href, base);
    return { reference, date, bulletin: `BOP Lugo ${date}`, title: row.title.replace(notice![0], "").trim(), organisation: null, url, pdf: url };
  });
}

export function readJaen(html: string, base: string) {
  const [, rawDate, edition] = html.match(/fechaBoletin=(20\d{2}-\d{2}-\d{2})(?:&amp;|&)numeroBoletin=(\d+)/i) ?? [];
  const date = rawDate ?? html.match(/fechaBoletin=(20\d{2}-\d{2}-\d{2})/)?.[1];
  if (!date) throw new Error("No se reconoció la fecha de Jaén");
  return selected([...html.matchAll(/<article>\s*<p\s+class=['"]edicto['"]>([\s\S]*?)<\/p>([\s\S]*?)<\/article>/gi)], ([, headline, row]) => {
    const title = plain(headline);
    if (!isSelection(title)) return;
    const href = required(links(row).find(x => x.href.includes("numeroEdicto="))?.href,"el enlace de Jaén");
    const reference = required(row.match(/\b(BOP-20\d{2}-\d+)\.pdf/)?.[1],"el número de edicto");
    const url = official(href, base);
    return { reference, date, bulletin: `BOP Jaén ${edition ? date.slice(0, 4) + "/" + edition : date}`, title, organisation: null, url, pdf: url };
  });
}

export function jaenEditions(html: string, base: string) {
  const todayMadrid = new Intl.DateTimeFormat("en-CA", {timeZone:"Europe/Madrid",year:"numeric",month:"2-digit",day:"2-digit"}).format(new Date());
  const day = links(html).filter(x => /^\/bop\/\d{2}-\d{2}-20\d{2}$/.test(x.href))
    .filter(x => convert(x.href) <= todayMadrid).sort((a,b) => convert(b.href).localeCompare(convert(a.href))).slice(0,4);
  if (!day.length) throw new Error("No se reconoció el calendario de Jaén");
  return day.map(x => official(x.href,base));
}

export function readPontevedra(html: string, base: string) {
  const [, year, month, day, edition] = html.match(/bop\.PONTEVEDRA\.(20\d{2})(\d{2})(\d{2})\.(\d+)\.pdf/) ?? [];
  if (!year || !edition) throw new Error("No se reconoció la edición del BOPPO");
  const date = `${year}-${month}-${day}`;
  return selected([...html.matchAll(/<p\b[^>]*class="sumario"[^>]*>([\s\S]*?)<\/p>/gi)], ([, row]) => {
    const entry = links(row)[0];
    if (!entry || !isSelection(entry.title)) return;
    const reference = required(entry.href.match(/\/detalle\/-\/boppo\/20\d{2}\/\d{2}\/\d{2}\/(20\d{8})$/)?.[1], "el código de anuncio del BOPPO");
    return { reference, date, bulletin: `BOPPO ${year}/${edition}`, title: entry.title, organisation: null, url: official(entry.href,base), pdf: null };
  });
}

export function pontevedraEditions(html: string, base: string) {
  const paths = [...new Set(links(html).map(x => new URL(x.href, base)).filter(url =>
    url.origin === new URL(base).origin && /^\/detalle\/-\/boppo\/20\d{2}\/\d{2}\/\d{2}$/.test(url.pathname)).map(url => url.pathname))].sort().slice(-3);
  if (!paths.length) throw new Error("No se reconoció el calendario del BOPPO");
  return paths.map(path => official(path,base));
}

export function readCatalanBop(html: string, base: string, label: string) {
  const rows = html.split(/<div\s+class="card-body">/).slice(1);
  return selected(rows, block => {
    const row = block.split(/<\/li>\s*<\/ul>/,1)[0];
    const heading = row.match(/<h3\b[^>]*class="card-title[^"]*"[^>]*>([\s\S]*?)<\/h3>/)?.[1];
    const title = plain(row.match(/<\/h3>\s*<p[^>]*>([\s\S]*?)<\/p>/)?.[1] ?? "");
    if (!heading || !isSelection(title)) return;
    const entry = links(heading).find(link => /\/anunci\/\d+\//.test(link.href));
    const reference = required(plain(row).match(/Registre\s*:\s*(20\d{2}[-\d]+)\b/i)?.[1],"el registro del BOP");
    const date = convert(required(plain(row).match(/Data de publicació\s*:\s*(\d{2}\/\d{2}\/20\d{2})/i)?.[1],"la fecha del anuncio"));
    return { reference, date, bulletin: `${label} ${date}`, title, organisation: entry?.title ?? null,
      url: official(required(entry?.href,"el enlace del anuncio"),base), pdf:null };
  });
}

export function catalanPages(html: string, base: string) {
  const path = new URL(base).pathname.replace(/\/$/,"");
  const pages = links(html).map(x => new URL(x.href,base)).filter(u => u.origin === new URL(base).origin && u.pathname.startsWith(path+"/"))
    .flatMap(u => /^\/\d+$/.test(u.pathname.slice(path.length)) ? [Number(u.pathname.slice(path.length+1))] : []);
  const last = Math.max(1,...pages);
  if (last > 30) throw new Error("Demasiadas páginas en el sumario del BOP");
  return Array.from({length:last-1}, (_, i) => official(path+"/"+(i+2),base));
}

function writtenDate(value: string) {
  const [, day, month, year] = value.match(/\b(\d{1,2})\s+(?:de\s+|\/\s*)([a-z]+)\s+(?:de\s+|\/\s*)(20\d{2})\b/i) ?? [];
  const monthNumber = months.indexOf(month?.toLowerCase()) + 1;
  if (!year || !monthNumber) throw new Error("La fecha de la edición no se reconoció");
  return `${year}-${String(monthNumber).padStart(2,"0")}-${day.padStart(2,"0")}`;
}

export function navarraEditions(html: string, base: string) {
  const matches = links(html).map(x => x.href).filter(url => /\/boletin\/-\/sumario\/20\d{2}\/\d+$/.test(url));
  const entries = [...new Set(matches)].slice(0, 4);
  if (!entries.length) throw new Error("Falta el índice de ediciones del BON");
  return entries.map(path => official(path,base));
}

export function readNavarra(html: string, base: string) {
  const heading = required(plain(html).match(/BOLETÍN Nº\s*\d+\s*-\s*\d{1,2} de \w+ de 20\d{2}/i)?.[0],"la edición de Navarra");
  const edition = required(heading.match(/Nº\s*(\d+)/i)?.[1],"el número del BON");
  const date = writtenDate(heading);
  const prefix = `/es/anuncio/-/texto/${date.slice(0,4)}/${edition}/`;
  return selected(links(html).filter(x => x.href.includes(prefix)), entry => {
    if (!isSelection(entry.title)) return;
    const url = official(entry.href,base);
    const reference = required(new URL(url).pathname.match(/\/texto\/(20\d{2}\/\d+\/\d+)$/)?.[1],"el código del BON");
    return { reference,date,bulletin:`BON ${date.slice(0,4)}/${edition}`,title:entry.title,organisation:null,url,pdf:null };
  });
}

export function latestBoib(html: string, base: string) {
  const issue = links(html).find(x => /^\/eboibfront\/es\/20\d{2}\/\d+\/\?lang=es$/.test(x.href));
  return official(required(issue?.href,"el último BOIB"),base);
}

export function boibSection(html: string, base: string) {
  const section = links(html).find(x => /^\/eboibfront\/es\/20\d{2}\/\d+\/seccion-ii-autoridades-y-personal\/\d+$/.test(x.href));
  return official(required(section?.href,"la sección de personal del BOIB"),base);
}

export function readBoib(html: string, base: string) {
  const header = required(plain(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "").match(/BOIB Núm\.\s*\d+ - \d{1,2} \/ \w+ \/ 20\d{2}/i)?.[0],"la edición del BOIB");
  const number = required(header.match(/Núm\.\s*(\d+)/i)?.[1],"el número del BOIB");
  const date = writtenDate(header);
  return selected([...html.matchAll(/<p>([^<]+)<\/p>\s*<p class="registre">([\s\S]*?)<\/p>\s*<ul class="documents">([\s\S]*?)<\/ul>/gi)], ([, headline,register,row]) => {
    const title = plain(headline);
    if (!isSelection(title)) return;
    const reference = `${date.slice(0,4)}/${required(plain(register).match(/N[úu]mero de registro\s*(\d+)/i)?.[1],"el número de registro")}`;
    const pdfLink = links(row).find(x => /^\/eboibfront\/pdf\/es\/20\d{2}\/\d+\/\d+$/.test(x.href));
    const pdf = official(required(pdfLink?.href,"el PDF del BOIB"),base);
    return {reference,date,bulletin:`BOIB ${date.slice(0,4)}/${number}`,title,organisation:null,url:pdf,pdf};
  });
}

export function cadizEditions(html: string, origin: string) {
  const editions = [...new Set(links(html).map(x => x.href).filter(href => /^\/boletin\/Boletin-numero-\d+-del-ano-20\d{2}\/?$/.test(href)))].slice(0,3);
  if (!editions.length) throw new Error("Falta el índice de ediciones del BOP Cádiz");
  return editions.map(path => official(path,origin));
}

export function readCadiz(html: string, base: string) {
  const [, edition, year] = plain(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "").match(/Boletín número (\d+) del año (20\d{2})/) ?? [];
  if (!edition || !year) throw new Error("No se reconoció la edición del BOP de Cádiz");
  return selected(links(html).filter(link => /\/BOP\d+_\d{2}-\d{2}-\d{2}\.pdf#page=\d+$/.test(link.href)), row => {
    if (!isSelection(row.title)) return;
    const [, fileEdition, day, month, suffix] = row.href.match(/\/BOP(\d+)_(\d{2})-(\d{2})-(\d{2})\.pdf/) ?? [];
    if (fileEdition !== edition || suffix !== year.slice(-2)) throw new Error("Anuncio de otra edición de Cádiz");
    const code = required(row.title.match(/^(\d[\d.]+)\s*\.-/)?.[1],"el número de anuncio de Cádiz");
    const reference = `${year}/${code.replaceAll(".","")}`;
    const url = official(row.href,base);
    return {reference,date:`${year}-${month}-${day}`,bulletin:`BOP Cádiz ${year}/${edition}`,title:row.title.replace(/^\d[\d.]+\s*\.-\s*/,""),organisation:null,url,pdf:url};
  });
}

export function zamoraEditions(html: string, base: string) {
  const editions = [...new Set(links(html).map(x => x.href)
    .filter(path => /^\/opencms\/servicios\/BOP\/indice-bop\/[a-f0-9-]{36}\/$/.test(path)))].slice(0,5);
  if (!editions.length) throw new Error("No se reconoció el índice del BOP de Zamora");
  return editions.map(path => official(path,base));
}

export function readZamora(html: string, base: string) {
  const number = required(html.match(/<title>[^<]*\bBOP\s+(\d+)<\/title>/i)?.[1],"el número del BOP de Zamora");
  const date = writtenDate(required(html.match(/<div class="info date"><div>([^<]+)/)?.[1],"la fecha de la edición"));
  return selected(html.split('<div id="anuncio"').slice(1), row => {
    const title = plain(row.match(/<div class="body default"><div class="text">([\s\S]*?)<\/div>/)?.[1] ?? "");
    if (!isSelection(title)) return;
    const reference = required(plain(row).match(/Nº de referencia:\s*(20\d{7})/)?.[1],"el número de referencia");
    const pdfLink = links(row).find(x => x.href.endsWith("/"+reference+".pdf"));
    const pdf = official(required(pdfLink?.href,"el PDF del BOP de Zamora"),base);
    const organisation = plain(row.match(/Procedencia:\s*([^<]*)/)?.[1] ?? "") || null;
    return {reference,date,bulletin:`BOP Zamora ${date.slice(0,4)}/${number}`,title,organisation,url:pdf,pdf};
  });
}

export function soriaEditions(html: string, base: string) {
  const editions = [...new Set(links(html).map(x => x.href)
    .filter(path => /^\/index\.php\/mod\.boloficial\/mem\.detalle\/id\.\d+\/relcategoria\.210(?:\/relmenu\.149)?$/.test(path)))].slice(0,5);
  if (!editions.length) throw new Error("No se reconoció el índice del BOP de Soria");
  return editions.map(path => official(path,base));
}

export function readSoria(html: string, base: string) {
  const heading = required(plain(html.match(/<h2 class="titl">([\s\S]*?)<\/h2>/)?.[1] ?? "").match(/^BOP [^<]+/)?.[0],"el número del BOP de Soria");
  const date = writtenDate(heading);
  const noticeList = required(html.split("<h3>Sumario</h3>")[1],"el sumario del BOP de Soria");
  return selected([...noticeList.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)], ([, row]) => {
    const headlines = [...row.matchAll(/<p class="fec-f1">([\s\S]*?)<\/p>/gi)];
    const title = plain(headlines.at(-1)?.[1] ?? "").replace(/^[-–]\s*/,"");
    if (!isSelection(title) && !/\bbases\b.*\bconvocatoria\b.*\bplaza\b/i.test(title)) return;
    const link = links(row).find(x => /\/fichero\.documentos_\d+_[a-f0-9]+%232E%23pdf$/i.test(x.href));
    if (!link) return;
    const code = required(link.href.match(/fichero\.documentos_(\d+)_/)?.[1],"el número de anuncio");
    const reference = `${date.slice(0,4)}/${code}`;
    const pdf = official(link.href.replace(/^http:/,"https:"),base);
    return {reference,date,bulletin:heading,title,organisation:null,url:pdf,pdf};
  });
}

export function riojaCalendar(xml: string) {
  if (!/<aplication\b[^>]*status=['"]ok['"]/i.test(xml)) throw new Error("El BOR no devolvió el calendario");
  return [...xml.matchAll(/<day\s+value="([^"]+)"\s+numero="(\d+)"\s*\/?\s*>/gi)]
    .map(([, date, number]) => ({ date: convert(date), number }));
}

export function readRiojaXml(xml: string, base: string, edition: { date: string; number: string }) {
  const header = xmlValue(xml, "cabecera");
  const date = convert(xmlValue(header, "fecha"));
  const number = xmlValue(header, "numero").trim();
  if (!/<aplication\b[^>]*status=['"]ok['"]/i.test(xml) || date !== edition.date || number !== edition.number) {
    throw new Error("La edición XML del BOR no coincide");
  }
  const entries = [...xml.matchAll(/<organo\b\s+denominacion=(["'])([\s\S]*?)\1>([\s\S]*?)<\/organo>/gi)]
    .flatMap(([, , name, body]) => [...body.matchAll(/<anuncio>([\s\S]*?)<\/anuncio>/gi)]
      .map(([, article]) => ({ article, organisation: plain(name) || null })));
  return selected(entries, ({ article, organisation }) => {
    const title = plain(xmlValue(article, "titulo"));
    if (!isSelection(title) && !/\bpruebas selectivas\b|concurso de m[eé]ritos para la selecci[oó]n/i.test(title)) return;
    const [, content, id] = article.match(/<contenido\s+tipo=['"]html['"]>\s*(\d+-\d+-HTML-(\d+)-[A-Z0-9]+)\s*<\/contenido>/i) ?? [];
    if (!id) throw new Error("El anuncio del BOR no tiene un identificador");
    const pdfToken = article.match(/<contenido\s+tipo=['"]pdf['"]>\s*(\d+-\d+-PDF-\d+)\s*<\/contenido>/i)?.[1];
    if (pdfToken && !pdfToken.endsWith("-" + id)) throw new Error("La referencia del PDF del BOR no coincide");
    const xmlPath = `/boletin/ExportarBoletinServlet?tipo=2&fecha=${date.replaceAll("-", "/")}&referencia=${content}`;
    const pdf = pdfToken ? official(`/boletin/Bor_Boletin_visor_Servlet?referencia=${pdfToken}`, base) : null;
    return { reference: `anu-${id}`, date, bulletin: `BOR ${date.slice(0, 4)}/${number}`, title, organisation,
      url: pdf ?? official(xmlPath, base), pdf };
  });
}

interface AragonEntry {
  DOCN: string;
  FechaPublicacion: string;
  Numeroboletin: string;
  Titulo: string;
  Emisor: string;
}

export function readAragon(entries: AragonEntry[], base: string, edition: string) {
  if (!Array.isArray(entries) || !entries.length) throw new Error("El BOA no devolvió la edición");
  return selected(entries, row => {
    const title = plain(row.Titulo);
    if (!isSelection(title)) return;
    const date = row.FechaPublicacion.match(/^(20\d{2})(\d{2})(\d{2})$/)?.slice(1).join("-");
    if (!date || row.FechaPublicacion !== edition || !/^\d+$/.test(row.DOCN) || !/^\d+$/.test(row.Numeroboletin)) {
      throw new Error("La referencia o la edición del BOA no es reconocible");
    }
    const path = "/cgi-bin/EBOA/BRSCGI?CMD=VERDOC&BASE=BOLE&SEC=BUSQUEDA_AVANZADA&DOCN=" + row.DOCN;
    return { reference: row.DOCN, date, bulletin: `BOA ${date.slice(0, 4)}/${row.Numeroboletin}`, title,
      organisation: plain(row.Emisor) || null, url: official(path, base), pdf: null };
  });
}

interface DogcDocument { title: string; linkDownloadDocumentPDF: string }
interface DogcGroup { title: string; document?: DogcDocument[] }
interface DogcEdition {
  numDOGC: string;
  dateDOGC: string;
  section: { header: (DogcGroup & { subheader?: DogcGroup[] })[] }[];
}

export function readDogc(edition: DogcEdition, apiOrigin: string, number: string) {
  if (edition?.numDOGC !== number || !/^\d+$/.test(number) || !Array.isArray(edition.section) || !edition.section.length) {
    throw new Error("El DOGC no devolvió la edición solicitada");
  }
  const date = convert(edition.dateDOGC);
  const entries = edition.section.flatMap(section => section.header.flatMap(header =>
    [header, ...(header.subheader ?? [])].flatMap(group =>
      (group.document ?? []).map(document => ({ document, organisation: header.title })))));
  return selected(entries, ({ document, organisation }) => {
    const title = plain(document.title);
    if (!isSelection(title)) return;
    const pdf = official(document.linkDownloadDocumentPDF, apiOrigin);
    const reference = new URL(pdf).searchParams.get("documentId");
    if (!reference || !/^\d+$/.test(reference)) throw new Error("Falta la referencia del DOGC");
    const url = `https://dogc.gencat.cat/es/document-del-dogc/?documentId=${reference}`;
    return { reference, date, bulletin: `DOGC ${number}`, title, organisation, url, pdf };
  });
}

function xmlValue(xml: string, tag: string) {
  return xml.match(new RegExp(`<${tag}>([\\s\\S]*?)<\/${tag}>`))?.[1] ?? "";
}

export function readMurciaOpenData(dataset: unknown, today: string) {
  if (!Array.isArray(dataset) || !dataset.length) throw new Error("El índice oficial del BORM no devolvió registros");
  const entries = dataset.flatMap(row => {
    if (!Array.isArray(row) || row.length < 20 || typeof row[4] !== "string") return [];
    const date = row[4].match(/^(20\d{2}-\d{2}-\d{2}) /)?.[1];
    return date && date <= today ? [{ row, date }] : [];
  });
  const dates = [...new Set(entries.map(entry => entry.date))].sort().slice(-5);
  const latest = dates.at(-1);
  const minimum = new Date(new Date(today + "T00:00:00Z").getTime() - 14 * 86_400_000).toISOString().slice(0, 10);
  if (!latest || latest < minimum) throw new Error("El índice oficial del BORM no contiene ediciones recientes");
  const base = "https://www.borm.es";
  return selected(entries.filter(entry => dates.includes(entry.date)), ({ row, date }) => {
    const [type, notice, documentId, issue, , heading, , , , issuer, , year, , , , , reference, detail, attachment] = row;
    const title = typeof heading === "string" ? plain(heading) : "";
    if (!isSelection(title) && !/pruebas selectivas|constituci[oó]n de (?:una )?bolsa de (?:trabajo|empleo)/i.test(title)) return;
    const shortDate = date.slice(2).split("-").reverse().join("");
    if ((type !== "BOLETIN" && type !== "SUPLEMENTO") || year !== date.slice(0, 4) || !/^\d+$/.test(issue)
      || !/^\d+$/.test(notice) || !/^\d+$/.test(documentId) || reference !== `A-${shortDate}-${notice}`) {
      throw new Error("La referencia oficial del BORM no corresponde a la edición");
    }
    const url = official(detail, base);
    const pdf = official(attachment, base);
    if (new URL(pdf).pathname !== `/services/anuncio/${documentId}/pdf` || !new URL(url).hash.endsWith("/" + notice)) {
      throw new Error("El enlace del BORM no corresponde a la publicación");
    }
    const bulletin = type === "SUPLEMENTO" ? `BORM Suplemento ${year}/${issue}` : `BORM ${year}/${issue}`;
    return { reference, date, bulletin, title, organisation: typeof issuer === "string" ? plain(issuer) || null : null, url, pdf };
  });
}

export function readCantabria(html: string, base: string) {
  const label = plain(html.match(/<span class="titulo2">([^<]+)<\/span>/i)?.[1] ?? "");
  const date = convert(label);
  const number = required(label.match(/N[úu]m\.\s*(\d+)/i)?.[1], "el número del BOC");
  const rows = html.split(/<span class="spanH4">/i).slice(1).flatMap(group => {
    const organisation = plain(group.split("</span>")[0]) || null;
    return [...group.matchAll(/<p>((?:(?!<\/p>)[\s\S])*?)<\/p>\s*<div class="enlacesDoc">\s*<div class="tipoPDFanuncio">([\s\S]*?)<\/div>/gi)]
      .map(([, title, content]) => ({ title: plain(title), content, organisation }));
  });
  return selected(rows, ({ title, content, organisation }) => {
    if (!isSelection(title)) return;
    const link = links(content).find(x => /^verAnuncioAction\.do\?idAnuBlob=\d+$/.test(x.href));
    const reference = required(link?.title.match(/BOC-20\d{2}-\d+/)?.[0], "la referencia del BOC");
    const pdf = official(required(link?.href, "el documento del BOC"), base);
    return { reference, date, bulletin: `BOC ${date.slice(0, 4)}/${number}`, title, organisation, url: pdf, pdf };
  });
}

interface ValencianEdition {
  cabecera: { numeroDogv: number };
  fechaSumario: string;
  disposiciones: { titulo: string; fechaPublicacion: string; codigoInsercion: string; organismo: string; urlPdf: string }[];
}

export function readValencia(edition: ValencianEdition, base: string) {
  const number = edition.cabecera?.numeroDogv;
  if (!Number.isInteger(number) || !Array.isArray(edition.disposiciones)) throw new Error("El DOGV no devolvió una edición");
  const date = convert(edition.fechaSumario);
  const year = date.slice(0, 4);
  return selected(edition.disposiciones, row => {
    const title = plain(row.titulo);
    if (!isSelection(title)) return;
    const reference = row.codigoInsercion;
    if (!reference?.startsWith(year + "/") || !/^20\d{2}\/\d+$/.test(reference) || convert(row.fechaPublicacion) !== date) {
      throw new Error("La referencia del DOGV no coincide con la edición");
    }
    const pdf = official(row.urlPdf, base);
    return { reference, date, bulletin: `DOGV ${number}`, title, organisation: row.organismo || null, url: pdf, pdf };
  });
}

export function valenciaProvincialEdition(header: string, date: string) {
  const number = header.match(/\bNúmero\s+(\d{1,4})\b/i)?.[1];
  if (!number || spanishDate(header) !== date || !/\bS\s*U\s*M\s*A\s*R\s*I\s*O\b/i.test(header)) {
    throw new Error("El sumario del BOP de Valencia no coincide con la edición solicitada");
  }
  return number;
}

export function readProvincialEdicts(html: string, territory: "Girona" | "Lleida") {
  const pdfBase = territory === "Girona"
    ? "https://ssl4.ddgi.cat/bopV1/pdf/"
    : "https://ebop.diputaciolleida.cat/aplicacions/bop/bopV1/fitxers/pdf/";
  const heading = plain(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1] ?? "");
  const [, number, supplement] = heading.match(/^Bop número:\s*(\d+)\/(\d+)\s*-/i) ?? [];
  if (!number || !supplement) throw new Error(`Falta el número de edición del BOP de ${territory}`);
  const date = convert(heading);
  const year = date.slice(0, 4);
  const rows = [...html.matchAll(/<li\b[^>]*class="edicte"[^>]*>\s*<a\b[^>]*href="([^"]+)"[^>]*>\s*(\d+)\s*-\s*<span>([\s\S]*?)<\/span>\s*-\s*([\s\S]*?)<\/a>/gi)];
  return selected(rows, ([, href, notice, issuer, summary]) => {
    const title = plain(summary);
    if (!isSelection(title) && !/\badmes[oa]s\b.{0,100}\b(?:exclos[oa]s|convocat[oò]ria)\b|\bprovisi[oó] definitiva del lloc de treball\b/i.test(title)) return;
    const pdf = official(href, pdfBase);
    if (!pdf.startsWith(`${pdfBase}${year}/`) || !pdf.endsWith(".pdf")) {
      throw new Error(`El documento del anuncio no corresponde al BOP de ${territory}`);
    }
    const reference = `BOP-${year}_${supplement}_${number}_${notice}`;
    return { reference, date, bulletin: `BOP ${territory} ${year}/${number}/${supplement}`, title,
      organisation: plain(issuer) || null, url: pdf, pdf };
  });
}

export function castellonNotices(html: string, base: string) {
  const scope = required(html.split(/id="busquedaBoletinesForm:resultadoBusquedaBoletines"/i)[1], "el sumario del BOP de Castellón");
  const number = required(scope.match(/Sumario BOP\s+N[º°]\s*(\d+)\s*<\/label>/i)?.[1], "el número del BOP de Castellón");
  const date = convert(plain(scope.slice(0, 2500)));
  const rows = [];
  let organisation: string | null = null;
  let href: string | undefined;
  const elements = /<span class="titulo(2|4)">([\s\S]*?)<\/span>|href="(https:\/\/[^"<>]+\/PortalBOP\/api\/descargarAnuncio\/es\/[A-Za-z\d_-]+)"/gi;
  for (const [, kind, value, link] of scope.matchAll(elements)) {
    if (link) {
      href = link;
    } else if (kind === "2") {
      organisation = plain(value) || null;
      href = undefined;
    } else {
      const title = plain(value);
      if (href) rows.push({ title, organisation, url: official(href, base) });
      href = undefined;
    }
  }
  if (!rows.length) throw new Error("El sumario del BOP de Castellón no contiene anuncios reconocibles");
  return rows
    .filter(row => isSelection(row.title) || /\bpruebas selectivas\b|\bbolsa (?:de )?trabajo\b|\btribunal\b.{0,70}\bexamen\b|\bconvocatoria\b.{0,55}\bplazas?\b/i.test(row.title))
    .map(row => ({ ...row, date, bulletin: `BOP Castellón ${date.slice(0, 4)}/${number}` }));
}

export function castellonReference(contentDisposition: string | null) {
  return required(contentDisposition?.match(/\bfilename\s*=\s*"?(\d+-20\d{2})-es\.pdf(?:"|;|$)/i)?.[1],
    "el número de anuncio en el PDF del BOP de Castellón");
}

export function valenciaProvincialNotices(
  items: { str: string; transform: number[] }[],
  annotations: { url?: string; rect?: number[] }[],
  date: string,
  number: string,
  base: string,
) {
  const entries = [];
  const lines = new Map<number, typeof items>();
  for (const item of items) {
    if (!item.str) continue;
    const y = Math.round(item.transform[5] * 10) / 10;
    const line = lines.get(y) ?? [];
    line.push(item);
    lines.set(y, line);
  }
  for (const { url, rect } of annotations) {
    if (!url || !rect || rect[2] - rect[0] < 120) continue;
    const target = new URL(url, base);
    const reference = target.searchParams.get("anuncioCSV");
    if (target.origin !== new URL(base).origin || target.pathname !== "/bop/downloads"
      || !reference || !/^BOPV-20\d{2}\/\d+$/.test(reference)) continue;
    const [left, bottom, right, top] = rect;
    const starting = [...lines.keys()].find(y => y >= bottom - 1 && y < top - 1
      && lines.get(y)?.some(item => Math.abs(item.transform[4] - left) < 2));
    if (starting === undefined) throw new Error(`Falta el texto enlazado del anuncio ${reference}`);
    const fragments = [];
    const preceding = [...lines.keys()].filter(y => y <= starting).sort((a, b) => b - a);
    let previous = starting;
    for (const y of preceding) {
      if (previous - y > 14) break;
      const row = lines.get(y) ?? [];
      const words = row.filter(item => item.transform[4] >= left - 2 && item.transform[4] < right);
      if (!words.some(item => Math.abs(item.transform[4] - left) < 2)) break;
      if (y !== starting && row.some(item => /^20\d{2}\/\d+$/.test(item.str.trim()) && item.transform[4] >= right)) break;
      fragments.push(words.map(item => item.str).join(""));
      previous = y;
    }
    const title = plain(fragments.join(" "));
    if (!title) throw new Error(`Falta el título del anuncio ${reference}`);
    entries.push({ reference, title, url: official(url, base) });
  }
  return {
    read: entries.length,
    records: entries.filter(entry => isSelection(entry.title)).map(entry => ({
      ...entry, date, bulletin: `BOP Valencia ${date.slice(0, 4)}/${number}`, organisation: null, pdf: entry.url,
    })),
  };
}

function spanishDate(label: string) {
  const [, day, monthName, year] = label.match(/\b(\d{1,2}) de (\w+) de (20\d{2})\b/i) ?? [];
  const month = months.indexOf(monthName?.toLowerCase()) + 1;
  if (!day || !month || !year) throw new Error("Falta la fecha de la edición oficial");
  return `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

export function readAlava(html: string, base: string) {
  const heading = plain(html.match(/id="lblTitBOTHA">([^<]+)/)?.[1] ?? "");
  const date = spanishDate(heading);
  const number = required(heading.match(/n[º°]\s*(\d+)/i)?.[1], "el número del BOTHA");
  const year = date.slice(0, 4);
  const rows = [...html.matchAll(/<span id="(grdAnuncios__ctl\d+)_lblAnuResumen">([\s\S]*?)<\/span>/g)];
  return selected(rows, ([, id, body]) => {
    const article = links(body).find(a => a.href.includes("_C.xml&hl="));
    const title = article?.title ?? "";
    if (!isSelection(title) && !/tribunal calificador[^.]{0,130}plazas? de/i.test(title)) return;
    const pdfPath = required(html.match(new RegExp(`id="${id}_panPdf"[^>]*href="([^"]+_C\\.pdf)"`))?.[1], "el PDF del BOTHA");
    const reference = required(pdfPath.match(new RegExp(`/${year}/${number}/${year}_${number}_0*(\\d+)_C\\.pdf$`))?.[1], "el número de anuncio del BOTHA");
    const pdf = official(pdfPath, base);
    return { reference: `${year}/${reference}`, date, bulletin: `BOTHA ${year}/${number}`, title,
      organisation: null, url: official(required(article?.href, "el anuncio del BOTHA"), base), pdf };
  });
}

export function badajozIssues(html: string, base: string) {
  const dates = links(html).flatMap(({ href }) => {
    const match = href.match(/^\/bop\/index\.php\?FechaSolicitada=(20\d{6})$/);
    return match ? [match[1]] : [];
  });
  return [...new Set(dates)].sort().slice(-5).reverse().map(date => ({
    url: official(`/bop/index.php?FechaSolicitada=${date}`, base),
    date: `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}`,
  }));
}

export function readBadajoz(html: string, base: string, expectedDate: string) {
  const heading = plain(html.match(/id=['"]fecha_publicacion['"]>([^<]+)/)?.[1] ?? "");
  const date = spanishDate(heading);
  if (date !== expectedDate) throw new Error("La fecha del BOP de Badajoz no coincide");
  const rows = [...html.matchAll(/<article\b[^>]*>([\s\S]*?)<\/article>/gi)].flatMap(({ 1: body, index }) => {
    const article = links(body).find(a => /^ventana_anuncio\.php\?id_anuncio=\d+&FechaSolicitada=20\d{12}$/.test(a.href));
    if (!article) return [];
    const reference = body.match(/title="Anuncio (\d+) \/ (20\d{2})"/i);
    const section = html.slice(0, index).match(/<h3[^>]*class=['"]publicaciones_completas['"][^>]*>([^<]+)<\/h3>/gi)?.at(-1);
    return [{ article, reference, section }];
  });
  return selected(rows, ({ article, reference, section }) => {
    if (/plazas? de alumnado|presupuesto general/i.test(article.title)) return;
    if (!isSelection(article.title) && !/bases[^.]{0,90}(?:convocatoria|selecci[oó]n|provisi[oó]n)[^.]{0,100}(?:plazas?|puesto[s]? de)|pruebas selectivas para/i.test(article.title)) return;
    const year = date.slice(0, 4);
    if (reference?.[2] !== year) throw new Error("Falta la referencia del BOP de Badajoz");
    const number = required(plain(section ?? "").match(/n\.[º°]\s*(\d+)/i)?.[1], "el número del BOP de Badajoz");
    return { reference: `${year}/${reference[1]}`, date, bulletin: `BOP Badajoz ${year}/${number}`, title: article.title,
      organisation: null, url: official(article.href, base), pdf: null };
  });
}

export function albaceteArticles(html: string, base: string) {
  const [, number, dateText] = html.match(/Boletín\s+Número\s+(\d+)\s*\((\d{2}\/\d{2}\/20\d{2})\)/i) ?? [];
  if (!number || !dateText) throw new Error("No se reconoció la edición del BOP de Albacete");
  const date = convert(dateText);
  const articles = selected([...html.matchAll(/<div class="row m-0">\s*<div class="col-12">([^<]+)<\/div>\s*<div class="col-12 text-end">([\s\S]*?)<\/div>/gi)], ([, contents, details]) => {
    const title = plain(contents);
    if (!isSelection(title) && !/(?:bases|convocatoria)[^.]{0,140}selecci[oó]n[^.]{0,100}plazas?|tribunal calificador[^.]{0,100}(?:primer|único) ejercicio/i.test(title)) return;
    const document = links(details).find(a => /\/servicesajax\/descargararchivopaginaBOP\/\d+$/.test(a.href));
    const pdf = official(required(document?.href, "el PDF del anuncio de Albacete"), base);
    return { reference: "", title, date, bulletin: `BOP Albacete ${date.slice(0, 4)}/${number}`, organisation: null, url: pdf, pdf };
  });
  return articles;
}

export function decodeAlmeriaWidgets(body: string) {
  return body.replace(/\\x([a-f\d]{2})/gi, (_match, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\\(['/])/g, "$1");
}

export function almeriaLatestWidget(body: string) {
  const match = body.match(/\['zul\.wgt\.Label','([\w]+)',\{id:'labelUltimoBoletin',\$onClick:true,[^{}]*?tooltiptext:'([^']+)'/);
  if (!match) throw new Error("La consulta pública del BOP de Almería no identifica el último boletín");
  return { id: match[1], date: spanishDate(match[2]) };
}

export function almeriaIssueWidgets(body: string) {
  const widget = body.match(/\['zul\.sel\.Listbox','([\w]+)',\{[^{}]*?_totalSize:(\d+),_offset:0,/);
  if (!widget) throw new Error("El BOP de Almería no devolvió el listado de edictos");
  const rows = [...body.matchAll(/\['zul\.sel\.Listitem','([\w]+)',\{([^{}]*)\},\{\},\[([\s\S]*?)(?=\['zul\.sel\.Listitem'|$)/g)];
  if (!Number(widget[2]) || rows.length !== Number(widget[2])) throw new Error("El BOP de Almería devolvió una edición incompleta");
  return rows;
}

export function readAlmeriaIssue(rows: RegExpMatchArray[], expected: string, base: string) {
  const records = [];
  let issue: string | undefined;
  for (const [, , attributes, row] of rows) {
    if (!/(?:^|,)_loaded:true(?:,|$)/.test(attributes)) throw new Error("Faltan edictos en el BOP de Almería");
    const shownIssue = row.match(/\bvalue:'(20\d{2}\/\d+)'/)?.[1];
    const shownDate = row.match(/\bvalue:'(\d{2}\/\d{2}\/20\d{2})'/)?.[1];
    const reference = row.match(/\bvalue:'(\d+-20\d{2})'/)?.[1];
    const title = plain(row.match(/<span class='resumen'>([\s\S]*?)<\/span>/i)?.[1] ?? "");
    if (!shownIssue || !shownDate || !reference || !title || convert(shownDate) !== expected
      || (issue && shownIssue !== issue)) throw new Error("Un edicto no corresponde a la edición del BOP de Almería");
    issue = shownIssue;
    if (!isSelection(title) && !/\btribunal calificador\b|\blistado[^.]{0,90}\badmitid|\boferta de empleo p[uú]blico\b/i.test(title)) continue;
    const [number, year] = reference.split("-");
    const pdf = official(`/bop/services/manager/edicto/${year}/${number}/anuncio.pdf`, base);
    const organisation = plain(row.match(/<span class='linea1'>([\s\S]*?)<\/span>/i)?.[1] ?? "") || null;
    records.push({ reference, date: expected, bulletin: `BOP Almería ${shownIssue}`, title, organisation, url: pdf, pdf });
  }
  return records;
}

export function verifyAlmeriaEdict(firstPage: string, reference: string, date: string, bulletin: string) {
  const [number, year] = reference.split("-");
  const issue = bulletin.split("/").at(-1);
  const [, printedIssue, printedDate, printedNumber, printedYear] = firstPage.match(
    /B\.O\.P\. de Almería\s*-\s*Número\s+(\d+)\s+([^_]{1,90}?)\s+Pág\.\s*\d+\s+_+[\s\S]{0,100}?\b(\d+)\s*\/\s*(\d{2})\b/i,
  ) ?? [];
  if (!/^\d+$/.test(number) || !/^20\d{2}$/.test(year) || !/^\d+$/.test(issue ?? "")
    || printedIssue !== issue || printedNumber !== number || printedYear !== year.slice(-2)
    || spanishDate(printedDate) !== date) throw new Error("El PDF de Almería no identifica el edicto " + reference);
}

export function zaragozaArchiveNotices(xml: string, base: string, from: string, to: string) {
  const documents = [...xml.matchAll(/<registro>([\s\S]*?)<\/registro>/g)];
  if (!/<\/documento>\s*$/i.test(xml) || !documents.length || documents.length >= 400) {
    throw new Error("El archivo oficial del BOP de Zaragoza no devolvió un sumario completo");
  }
  const rows = [];
  for (const [, entry] of documents) {
    const section = plain(entry.match(/<seccion>([^<]*)<\/seccion>/i)?.[1] ?? "");
    if (!/Boletín Oficial de la Provincia de Zaragoza$/i.test(section)) continue;
    const title = plain(entry.match(/<titulo>([\s\S]*?)<\/titulo>/i)?.[1] ?? "");
    if (!isSelection(title) && !/sistema selectivo de oposici[oó]n|pruebas selectivas para/i.test(title)) continue;
    const [, year, month, day] = entry.match(/<fecha>(20\d{2})(\d{2})(\d{2})<\/fecha>/i) ?? [];
    const date = `${year}-${month}-${day}`;
    if (!year || date < from || date > to) throw new Error("El archivo del BOP de Zaragoza devolvió una fecha fuera del periodo");
    const url = official(required(entry.match(/<url>\s*&lt;enlace&gt;([^<]+?)&lt;\/enlace&gt;/i)?.[1]?.replace(/&amp;/g, "&"),
      "el enlace al PDF del BOP de Zaragoza"), base);
    if (!/^\/cgi-bin\/EBOA\/BRSCGI\?CMD=VEROBJ&MLKOB=\d+$/.test(url.slice(new URL(base).origin.length))) {
      throw new Error("El documento del archivo del BOP de Zaragoza no es válido");
    }
    const organisation = plain(entry.match(/<emisor>([\s\S]*?)<\/emisor>/i)?.[1] ?? "") || null;
    rows.push({ title, organisation, date, url, pdf: url });
  }
  return rows;
}

export function zaragozaPdfReference(header: string, date: string) {
  const [, day, monthName, year] = header.match(/\b(\d{1,2})\s+(\w+)\s+(20\d{2})\b/i) ?? [];
  const month = months.indexOf(monthName?.toLowerCase()) + 1;
  const numbers = [...header.matchAll(/\bNúm\.\s+(\d+)\b(?!\/)/gi)];
  if (!day || !month || `${year}-${String(month).padStart(2, "0")}-${day.padStart(2, "0")}` !== date
    || !/\bBOP\s*Z\b/.test(header) || !numbers[0] || !numbers[1]) {
    throw new Error(`El PDF del BOP de Zaragoza no identifica el anuncio de ${date}`);
  }
  return { bulletin: `BOP Zaragoza ${year}/${numbers[0][1]}`, reference: `${year}/${numbers[1][1]}` };
}

export function leonSummary(html: string, base: string) {
  const href = links(html).find(a => a.href.startsWith("/export/sites/bop/.galleries/DOCUMENTOS-Sumarios-en-PDF/"))?.href;
  const [, number, dateText] = html.match(/<h1>\s*<strong>BOP núm\.\s*(\d+)<\/strong>\s*del\s*(\d{2}\/\d{2}\/20\d{2})/i) ?? [];
  if (!number || !dateText || !href) throw new Error("No se reconoció la edición del BOP de León");
  return { number, date: convert(dateText), url: official(href, base) };
}

export function leonCandidate(raw: string, base: string) {
  const url = new URL(raw);
  if (url.origin !== base || !url.pathname.startsWith("/publica/buscador-anuncios/anuncio/") || url.username || url.password) return;
  const slug = url.pathname.split("/").filter(Boolean).at(-1);
  const title = (slug ?? "").replaceAll("-", " ");
  if (!isSelection(title) && !/pruebas selectivas|bases[^.]{0,140}(?:seleccion|provision)[^.]{0,80}plazas?/i.test(title)) return;
  return url.href;
}

export function leonArticle(html: string, url: string, edition: { date: string; number: string }) {
  const title = required(plain(html.match(/<h1 class="titulo_detalle">([^<]+)/)?.[1] ?? ""), "el título del BOP de León");
  const heading = required(html.match(/Fecha de publicación<\/span>\s*([^<]+)/)?.[1], "la fecha del anuncio de León");
  if (convert(heading) !== edition.date) throw new Error("La fecha del anuncio de León no coincide con el sumario");
  const organisation = plain(html.match(/class="filtro subseccion">[\s\S]*?<div class="campo">([^<]+)</)?.[1] ?? "") || null;
  const path = links(html).find(a => a.href.startsWith("/export/sites/bop/.galleries/Documentos-Anuncios-en-PDF/"))?.href;
  const pdf = official(required(path, "el PDF del anuncio de León"), url);
  return { reference: "", date: edition.date, bulletin: `BOP León ${edition.date.slice(0, 4)}/${edition.number}`, title, organisation, url, pdf };
}

interface CaceresEntry {
  csv: string;
  fechaPublicacion: number;
  numBop: number;
  tituloAnuncio: string;
  nombreEntidad: string;
  urlPdf: string;
}

export function readCaceres(entries: CaceresEntry[], base: string, date: string) {
  if (!Array.isArray(entries)) throw new Error("El BOP de Cáceres no devolvió anuncios");
  const madrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
  return selected(entries, row => {
    const title = plain(row.tituloAnuncio).replace(/^BOP-20\d{2}-\d+\s+/i, "");
    if (!isSelection(title) && !/\b(?:bases (?:de )?selecci[oó]n|bolsa de trabajo|sistema oposici[oó]n)\b/i.test(title)) return;
    if (!/^BOP-20\d{2}-\d+$/.test(row.csv) || !Number.isInteger(row.numBop) || madrid.format(row.fechaPublicacion) !== date) {
      throw new Error("El CSV o la fecha del BOP de Cáceres no coincide con la edición");
    }
    const pdf = official(row.urlPdf, base);
    if (new URL(pdf).searchParams.get("csv") !== row.csv) throw new Error("El enlace de Cáceres no coincide con el CSV");
    return { reference: row.csv, date, bulletin: `BOP Cáceres ${date.slice(0, 4)}/${row.numBop}`, title,
      organisation: row.nombreEntidad || null, url: pdf, pdf };
  });
}

interface OurenseEdition {
  boletin: { numeroBop: number; fechaPublicacion: string; edictos: { id: number; sumarioCas: string; sumarioGal: string }[] };
  edictos: { id: number; procedente?: { nombre: string } }[];
}

export function ourenseArticles(editions: OurenseEdition[], base: string, requestedDate: string) {
  if (!Array.isArray(editions) || !editions.length) throw new Error("El BOP de Ourense no devolvió la edición");
  const date = requestedDate.match(/^(20\d{2})(\d{2})(\d{2})$/)?.slice(1).join("-");
  if (!date) throw new Error("Fecha de edición inválida de Ourense");
  return editions.flatMap(({ boletin, edictos }) => {
    if (boletin.fechaPublicacion !== requestedDate || !Number.isInteger(boletin.numeroBop)) {
      throw new Error("La fecha del BOP de Ourense no coincide con la edición");
    }
    const issuers = new Map(edictos.map(row => [row.id, row.procedente?.nombre]));
    return selected(boletin.edictos, row => {
      const title = plain(row.sumarioCas || row.sumarioGal || "");
      if (!isSelection(title) && !/constituci[oó]n[^.]{0,70}bolsa de trabajo|baremaci[oó]n[^.]{0,100}aspirantes/i.test(title)) return;
      if (!Number.isInteger(row.id)) throw new Error("Falta el enlace del anuncio de Ourense");
      const pdf = official(`/portalapi/api/edicto/descargar/pdf/${row.id}/idioma/es`, base);
      return { reference: "", date, bulletin: `BOP Ourense ${date.slice(0, 4)}/${boletin.numeroBop}`,
        title, organisation: issuers.get(row.id) || null, url: pdf, pdf };
    });
  });
}

interface AlicanteRow {
  fechaPublica: string[];
  nBop: string[];
  edicto: string[];
  extracto: string[];
  ampliacion: string[];
  ubicacion: string[];
}

export function readAlicante(data: { error?: string; boletin?: { bop?: { registro: AlicanteRow[] }[] } }, date: string) {
  const rows = data.boletin?.bop?.[0]?.registro;
  if (!rows && data.error === "No existen datos en la consulta realizada o se ha producido un error") return null;
  if (!Array.isArray(rows)) throw new Error("El BOP de Alicante no devolvió una edición válida");
  const year = date.slice(0, 4);
  return selected(rows, row => {
    const title = plain(row.extracto[0]);
    if (!isSelection(title) && !/(?:lista|listado)[^.]{0,100}admitid/i.test(title)) return;
    const number = row.nBop[0];
    const reference = row.edicto[0];
    if (convert(row.fechaPublica[0]) !== date || !/^\d+$/.test(reference) || !/^\d+$/.test(number)) {
      throw new Error("La referencia o la fecha del BOP de Alicante no coincide");
    }
    const pdf = official(row.ubicacion[0], "https://www.dip-alicante.es");
    const filename = new URL(pdf).pathname.match(/\/(20\d{2})_0*(\d+)\.pdf$/);
    if (filename?.[1] !== year || filename?.[2] !== reference) throw new Error("El PDF del BOP de Alicante no coincide con el edicto");
    return { reference: `${year}/${reference}`, date, bulletin: `BOP Alicante ${year}/${number}`, title,
      organisation: row.ampliacion[0] || null, url: pdf, pdf };
  });
}

export function readGipuzkoa(html: string, issue: string, date: string) {
  const header = plain(html.match(/<title>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const number = header.match(/N[úu]mero\s+(\d+)/i)?.[1];
  if (!number || convert(header) !== date) throw new Error("La fecha del BOG no coincide con la edición");
  if (/Por motivos t[eé]cnicos el Bolet[ií]n n[úu]mero[^.]+ no est[aá] disponible en este momento/i.test(plain(html))) return null;
  const rows = [...html.matchAll(/<li>\s*<div class="titulo_anuncio">([^<]+)<\/div>([\s\S]*?)<\/li>/gi)];
  return selected(rows, ([, body, detail]) => {
    const title = plain(body);
    if (!isSelection(title)) return;
    const base = new URL(issue);
    const path = new URL("./", issue).pathname;
    const article = links(detail).find(a => /\/c\d{7}\.htm$/i.test(a.href));
    const url = official(required(article?.href, "el enlace del BOG"), issue);
    const target = new URL(url);
    const reference = required(target.pathname.match(/\/(c\d{7})\.htm$/i)?.[1], "la referencia del BOG");
    if (target.origin !== base.origin || !target.pathname.startsWith(path) || reference.slice(1, 3) !== date.slice(2, 4)) {
      throw new Error("La referencia del BOG no corresponde a la edición");
    }
    const document = links(detail).find(a => a.href.endsWith(`/${reference}.pdf`));
    const pdf = document ? official(document.href, issue) : null;
    return { reference, date, bulletin: `BOG ${date.slice(0, 4)}/${number}`, title, organisation: null, url, pdf };
  });
}

const salamancaHeading = /\bN\.\s*[º°]\s*(\d+)\s*[•·]\s*\p{L}+\s*,?\s*(\d{1,2} de \w+ de 20\d{2})/iu;

function salamancaEdition(page: string, expected: string) {
  const [, issue, label] = page.match(salamancaHeading) ?? [];
  if (!issue || spanishDate(label) !== expected) throw new Error("La fecha del BOP de Salamanca no coincide");
  return issue;
}

const salamancaCve = /\bCVE:\s*(BOP-SA-(20\d{6})-\d{3,})\b/g;

export function salamancaIndex(pages: string[], date: string) {
  const issue = salamancaEdition(pages[0] ?? "", date);
  const notices: { reference: string; label: string }[] = [];
  const encountered = new Set();
  for (const printedPage of pages) {
    const page = printedPage.replace(/https:\/\/sede\.diputaciondesalamanca\.gob\.es\/BOP\/\s+BOLETÍN OFICIAL DE LA PROVINCIA DE SALAMANCA\s+D\.L\.\s*:\s*S\.?\s*\d+-\d+/gi, " ");
    if (salamancaEdition(page, date) !== issue) throw new Error("El sumario de Salamanca mezcla ediciones");
    let start = 0;
    for (const match of page.matchAll(salamancaCve)) {
      const [, reference, printedDate] = match;
      if (printedDate !== date.replaceAll("-", "") || encountered.has(reference)) throw new Error("Código inválido en el sumario de Salamanca");
      encountered.add(reference);
      const label = plain(page.slice(start, match.index).replace(salamancaHeading, " "));
      start = match.index + match[0].length;
      const isBudget = /\bpresupuesto general\b[^.]{0,120}\bbases de ejecuci[oó]n\b/i.test(label);
      if (!isBudget && (isSelection(label) || /(?:convocatoria|bases)[^.]{0,90}para la selecci[oó]n[^.]{0,90}plazas?|tribunal[^.]{0,70}convocatoria[^.]{0,95}plazas?|(?:bolsa|oferta) de empleo p[uú]blico/i.test(label))) {
        notices.push({ reference, label });
      }
    }
  }
  if (!encountered.size) throw new Error("El sumario de Salamanca no contiene referencias oficiales");
  return { issue, notices };
}

export function salamancaNotice(page: string, { reference, label }: { reference: string; label: string }, issue: string, date: string) {
  if (salamancaEdition(page, date) !== issue || ![...page.matchAll(salamancaCve)].some(match => match[1] === reference)) {
    throw new Error("El PDF de Salamanca no coincide con el sumario");
  }
  return plain(page.match(/\bSUMARIO\s+([\s\S]+?)\bTEXTO\b/)?.[1] ?? "") || label;
}

export function toledoIssues(html: string, base: string, today: string) {
  const dates = links(html).flatMap(({ href, title }) => {
    const match = href.match(/^ebopResumen\.jsp\?publication_date=(\d{2}\/\d{2}\/20\d{2})&publication_date_to=\1$/);
    return match && /^\d{1,2}$/.test(title) ? [convert(match[1])] : [];
  });
  return [...new Set(dates)].filter(date => date <= today).sort().slice(-5).map(date => {
    const query = date.split("-").reverse().join("/");
    return { date, url: official(`ebopResumen.jsp?publication_date=${query}&publication_date_to=${query}`, base) };
  });
}

export function readToledo(html: string, base: string, expected: string) {
  const [, number, label] = html.match(/<h1>Boletín número\s+(\d+)\s+publicado el día\s+(\d{2}\/\d{2}\/20\d{2})/i) ?? [];
  if (!number || !label || convert(label) !== expected) throw new Error("La fecha del BOP de Toledo no coincide");
  const year = expected.slice(0, 4);
  const blocks = html.split(/<h3 class="publisherBlock">Anunciante\s*:\s*/i).slice(1);
  const rows = blocks.flatMap(block => {
    const [publisher] = block.split("</h3>");
    return [...block.matchAll(/<ul class="announceResumenList">([\s\S]*?)<\/ul>/gi)]
      .map(([, detail]) => ({ organisation: plain(publisher), detail }));
  });
  return selected(rows, ({ organisation, detail }) => {
    const title = plain(detail.match(/Resumen\/Asunto\s*:\s*<\/strong>([\s\S]*?)<\/li>/i)?.[1] ?? "");
    if (!isSelection(title) && !/plantilla correctora[^.]{0,30}\.\s*selecci[oó]n personal|pruebas selectivas para|bases de convocatoria provisi[oó]n/i.test(title)) return;
    const link = links(detail).find(a => /^DocGet\?id=\d+;\d+&insert_number=\d+&insert_year=20\d{2}$/.test(a.href));
    const pdf = official(required(link?.href, "el anuncio del BOP de Toledo"), base);
    const params = new URL(pdf).searchParams;
    const ref = params.get("insert_number");
    if (params.get("insert_year") !== year || !ref) throw new Error("La referencia del BOP de Toledo no coincide");
    return { reference: `${year}/${ref}`, date: expected, bulletin: `BOP Toledo ${year}/${number}`,
      title, organisation, url: pdf, pdf };
  });
}

export function tenerifeIssues(html: string, base: string, today: string) {
  const dates = links(html).flatMap(({ href }) => {
    const date = href.match(/^sumario\.php\?codigopub=1&fecha_mas_reciente=(20\d{2}-\d{2}-\d{2})$/)?.[1];
    return date && date <= today ? [date] : [];
  });
  return [...new Set(dates)].sort().slice(-3).map(date => ({
    date, url: official(`sumario.php?codigopub=1&fecha_mas_reciente=${date}`, base),
  }));
}

export function tenerifePdf(html: string, base: string, date: string) {
  const suffix = date.slice(2).split("-").reverse().join("-");
  const end = `/boletines/${date.slice(0, 4)}/${suffix}/${suffix}.pdf`;
  const path = links(html).find(({ href }) => href.endsWith(end))?.href;
  return official(required(path, "el PDF del BOP de Tenerife"), base);
}

export function readTenerife(pages: string[], pdf: string, expected: string) {
  const first = pages[0] ?? "";
  const date = spanishDate(first);
  const number = first.match(/Número\s+(\d{1,4})\b/i)?.[1];
  const toc = first.split(/SUMARIO/i)[1];
  if (date !== expected || !number || !toc) throw new Error("No se reconoció el sumario del BOP de Tenerife");
  const rows = [toc, ...pages.slice(1)].flatMap(body => [...body.matchAll(/(?:^|\s)(\d{5,8})\s+([^\d\s][\s\S]{4,1800}?)\s*\.{3,}\s*\d{3,7}(?=\s|$)/gi)]);
  return selected(rows, ([, reference, heading]) => {
    const title = plain(heading);
    if (!isSelection(title) && !/convocatoria p[uú]blica para la (?:provisi[oó]n|cobertura)|tribunal calificador de la convocatoria p[uú]blica/i.test(title)) return;
    return { reference, date, bulletin: `BOP Tenerife ${date.slice(0, 4)}/${number}`, title,
      organisation: null, url: pdf, pdf };
  });
}

export function segoviaIssues(html: string, base: string, today: string) {
  const unique = new Map(links(html).flatMap(({ href, title }) => {
    const url = new URL(href, base);
    if (url.origin !== new URL(base).origin || !url.pathname.endsWith("/bop")
      || !url.searchParams.toString().includes("mvcPath=%2Fpublisher%2Fdetail.jsp")) return [];
    const [, day, monthName, year] = title.match(/\b(\d{1,2}) de (\w+) (20\d{2})\b/i) ?? [];
    if (!year) return [];
    const date = spanishDate(`${day} de ${monthName} de ${year}`);
    return date <= today ? [[url.href, date]] as const : [];
  }));
  return [...unique].sort((first, second) => second[1].localeCompare(first[1])).slice(0, 2)
    .map(([url, date]) => ({ url, date }));
}

export function segoviaPdf(html: string, base: string, date: string) {
  const [, number, label] = html.match(/class="pagesubtitle">BOP-(\d+)-(\d{2}\/\d{2}\/20\d{2})<\/span>/i) ?? [];
  if (!number || !label || convert(label) !== date) throw new Error("La edición del BOP de Segovia no coincide");
  const content = required(html.match(/class="template template-bop">([\s\S]*?)<div class="text">/)?.[1], "el bloque del BOP de Segovia");
  const entry = links(content).find(link => /^\/documents\/\d+\/[a-f\d-]{36}$/i.test(link.href));
  return { date, number, pdf: official(required(entry?.href, "el PDF oficial de Segovia"), base) };
}

export function segoviaNotice(lines: string[], title: string, issue: { date: string; number: string; pdf: string }, page: number) {
  if (!isSelection(title) && !/tribunal de selecci[oó]n|lista (?:provisional|definitiva) de aspirantes/i.test(title)) return;
  const index = lines.findIndex(text => /^RE-\d+$/.test(text.trim()));
  if (index < 0 || spanishDate(lines.slice(0, index).join(" ")) !== issue.date ||
      !lines.slice(0, index).some(line => line.trim() === `Núm. ${issue.number}`)) {
    throw new Error("No figura la referencia del anuncio en la edición de Segovia");
  }
  const reference = lines[index].trim();
  const organisation = lines.slice(index + 1).find(line => line.trim())?.trim() || null;
  const url = issue.pdf + "#page=" + page;
  return { reference, date: issue.date, bulletin: `BOP Segovia ${issue.date.slice(0, 4)}/${issue.number}`,
    title: plain(title), organisation, url, pdf: url };
}

export function palenciaIssues(html: string, base: string, today: string) {
  const rows = links(html).flatMap(({ href }) => {
    const [, year, month, day, number] = href.match(/^\/system\/files\/bop\/20\d{2}\/(20\d{2})(\d{2})(\d{2})-bop-(\d+)-(?:Ordinario|Extraordinario)\.pdf$/i) ?? [];
    if (!year) return [];
    const date = `${year}-${month}-${day}`;
    if (date > today) return [];
    return [{ date, number, pdf: official(href, base) }];
  });
  return [...new Map(rows.map(row => [row.pdf, row])).values()]
    .sort((left, right) => right.date.localeCompare(left.date)).slice(0, 2);
}

export function palenciaHeading(raw: string) {
  const text = plain(raw).replace(/\.{3,}[\s\S]*$/, "").trim();
  const title = text.match(/\b(?:bases? (?:de |reguladoras)|convocatoria|lista(?:do)?|relaci[oó]n (?:definitiva|provisional)|nombramiento de tribunal|correcci[oó]n)[\s\S]+/i)?.[0];
  if (title && (isSelection(title) || /bolsa de empleo|pruebas selectivas|tribunal calificador/i.test(title))) return title;
}

export function readLasPalmas(pages: string[], pdf: string, expected: string) {
  const first = pages[0] ?? "";
  const heading = first.match(/Año\s+[A-ZIVXLCDM]+\s+([\s\S]{1,90}?)\s+Número\s+(\d{1,4})/i);
  if (!heading || spanishDate(heading[1]) !== expected || !/\bSUMARIO\b/i.test(first) || !/LAS PALMAS/i.test(first)) {
    throw new Error("No se reconoció el sumario del BOP de Las Palmas");
  }
  const rows = pages.flatMap(page => [...page.matchAll(/(?:^|\s)(\d{6,8}[A-Z]?)\s+([^\d\s][\s\S]{3,1200}?)\s*\.{4,}/g)]);
  return selected(rows, ([, reference, raw]) => {
    const title = plain(raw);
    if (!isSelection(title) && !/valoraci[oó]n de m[eé]ritos[^.]{0,130}aspirantes|formalizaci[oó]n del contrato[^.]{0,180}(?:aspirantes|proceso)|correcci[oó]n[^.]{0,100}bases[^.]{0,70}plazas|nombramiento[^.]{0,90}proceso de \d+ plazas/i.test(title)) return;
    return { reference, date: expected, bulletin: `BOP Las Palmas ${expected.slice(0, 4)}/${heading[2]}`, title,
      organisation: null, url: pdf, pdf };
  });
}

export function readGuadalajara(html: string, base: string) {
  const [, day, month, year, rawNumber] = html.match(/\/boletin\/pdf\/BOP(\d{2})(\d{2})(20\d{2})0*(\d+)\.pdf/i) ?? [];
  if (!year || !month || !day || !rawNumber) throw new Error("El sumario de Guadalajara no identifica la edición");
  const date = `${year}-${month}-${day}`;
  if (!new RegExp(`class=['"]cve['"]>cve${year}0*${rawNumber}<`, "i").test(html)) {
    throw new Error("El código del sumario de Guadalajara no coincide con el boletín");
  }
  const rows = [...html.matchAll(/<div class=['"]itemSumario['"]>([\s\S]*?<p class=['"]codigo_anuncio['"]>\s*\d+\s*<\/p>)/gi)];
  return selected(rows, ([, row]) => {
    const article = links(row).find(a => /^\/boletin\/index\.php\/2-anuncios\/\d+-.+/.test(a.href));
    if (!article) throw new Error("Falta el enlace oficial de un anuncio de Guadalajara");
    const title = article.title;
    if (!isSelection(title) && !/\bbolsa de trabajo\b|\btribunal calificador\b|pruebas selectivas/i.test(title)) return;
    const number = required(row.match(/class=['"]codigo_anuncio['"]>\s*(\d+)\s*</i)?.[1], "el número de anuncio de Guadalajara");
    const organisation = plain(row.match(/class=['"]pTituloCorto['"]>([^<]*)/i)?.[1] ?? "") || null;
    const pdf = official(`/boletin/pdf/pdf${year}_${number}.pdf`, base);
    return { reference: `BOP-GU-${year}-${number}`, date, bulletin: `BOP Guadalajara ${year}/${rawNumber}`, title,
      organisation, url: official(article.href, base), pdf };
  });
}

export function teruelLatest(html: string) {
  const [, year, month, day] = html.match(/\/DPT\/bopt\.nsf\/Redireccion\?OpenPage&(?:amp;)?dia=(20\d{2})(\d{2})(\d{2})"/i) ?? [];
  if (!year || !month || !day) throw new Error("La portada de Teruel no identifica la última edición");
  return `${year}-${month}-${day}`;
}

export function teruelPdfPath(date: string) {
  const [year, month, day] = date.split("-");
  return `/estatico/boletines/${year}/${Number(day)}${months[Number(month) - 1]}.pdf`;
}

export function teruelEdition(header: string, date: string) {
  const number = header.match(/Número\s+(\d{1,4})/i)?.[1];
  if (!number || spanishDate(header) !== date || !/\bS\s*U\s*M\s*A\s*R\s*I\s*O\b/i.test(header)) throw new Error("La edición del BOP de Teruel no coincide");
  return number;
}

export function readTeruelPage(lines: { text: string; y: number }[], pdf: string, date: string, number: string, pageNumber: number) {
  return lines.flatMap((line, index) => {
    const ref = line.text.match(/^Núm\.\s*(20\d{2}-\d+)$/i)?.[1];
    if (!ref || !ref.startsWith(date.slice(0, 4))) return [];
    const body = [];
    let previous: { text: string; y: number } | undefined;
    for (const next of lines.slice(index + 1, index + 11)) {
      if ((previous && previous.y - next.y > 24) || /^(?:Núm\.|Cód\.\s*Validación|DEPÓSITO LEGAL)/i.test(next.text)) break;
      body.push(next.text);
      previous = next;
    }
    const title = plain(body.join(" "));
    if (!isSelection(title) && !/\bbolsa de (?:empleo|trabajo)\b|pruebas de selecci[oó]n|lista[^.]{0,85}admitid/i.test(title)) return [];
    const issuer = lines[index - 1]?.text.trim();
    const url = pdf + "#page=" + pageNumber;
    return [{ reference: ref, date, bulletin: `BOP Teruel ${date.slice(0, 4)}/${number}`, title,
      organisation: issuer || null, url, pdf: url }];
  });
}

interface HuelvaEdition {
  success: boolean;
  fecha_publicacion: string;
  Indice: { num_bop: string; documento: string };
  Anuncios: { titulo: string; fecha_publicacion: string; csv: string; documento: string; entidad_anunciante: string }[];
}

export function readHuelva(edition: HuelvaEdition, base: string, requested: string) {
  const { fecha_publicacion: date, Indice: index, Anuncios: entries } = edition;
  const year = date?.slice(0, 4);
  if (!edition.success || date !== requested || !/^\d+$/.test(index?.num_bop ?? "") || !Array.isArray(entries)) {
    throw new Error("El BOP de Huelva no devolvió la edición solicitada");
  }
  return selected(entries, entry => {
    const title = plain(entry.titulo);
    if (!isSelection(title) && !/bases (?:de la convocatoria )?para la selecci[oó]n/i.test(title)) return;
    if (!/^BOPxs[A-Za-z0-9/+]{12,76}={0,2}$/.test(entry.csv)
      || !new RegExp(`^Anuncio_\\d+_BOP-${index.num_bop}_${year}\\.pdf$`).test(entry.documento)
      || entry.fecha_publicacion?.slice(0, 10) !== date) throw new Error("El BOP de Huelva no identifica el anuncio");
    const reference = entry.csv.replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
    const pdf = official(`/portalweb/bope/anuncios/${entry.documento}`, base);
    const url = "https://verifirma.diphuelva.es/code/" + encodeURIComponent(entry.csv);
    return { reference, date, bulletin: `BOP Huelva ${year}/${index.num_bop}`, title,
      organisation: entry.entidad_anunciante || null, url, pdf };
  });
}
