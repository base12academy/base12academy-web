import {
  bomeIssues, readAvilaFeed, readBocFeed, readBocmFeed, readBocylFeed, readBojaFeed, readBomeIssue,
  readDogFeed, verifyBojaArticle, ceutaIssueLinks, ceutaPdfPath, readCeutaSummary, doeIssues, readDoeIssue,
} from "../../../lib/opposition-bulletins.ts";
import {
  decodeAlmeriaWidgets, almeriaLatestWidget, almeriaIssueWidgets, readAlmeriaIssue, verifyAlmeriaEdict, salamancaIndex, salamancaNotice,
  castellonNotices, castellonReference, readProvincialEdicts, valenciaProvincialEdition, valenciaProvincialNotices, zaragozaArchiveNotices, zaragozaPdfReference,
  readHuelva, readTeruelPage, teruelEdition, teruelLatest, teruelPdfPath, readGuadalajara, readLasPalmas, palenciaHeading, palenciaIssues, segoviaIssues, segoviaNotice, segoviaPdf, readTenerife, tenerifeIssues, tenerifePdf, readToledo, toledoIssues, readAlicante, readGipuzkoa, ourenseArticles, readCaceres, leonArticle, leonCandidate, leonSummary, albaceteArticles, badajozIssues, readAlava, readBadajoz, boibSection, cadizEditions, latestBoib, navarraEditions, readBoib, readCadiz, readNavarra,
  catalanPages, jaenEditions, openCmsLatest, pontevedraEditions, readAsturias, readBopv, readCatalanBop,
  readCordoba, readCoruna, readDocm, readJaen, readLugo, readOpenCmsIssue, readPontevedra,
  readAragon, readCantabria, readDogc, readMurciaOpenData, readRiojaXml, riojaCalendar, readSoria, readValencia, readZamora, soriaEditions, zamoraEditions,
} from "../../../lib/opposition-territorial-summaries.ts";

async function fetchOfficialResponse(url, options) {
  const response = await fetch(url, { headers: { "Accept-Encoding": "identity" }, signal: AbortSignal.timeout(12_000), ...options });
  if (!response.ok) throw new Error(`HTTP ${response.status} en ${new URL(url).hostname}${new URL(url).pathname}`);
  if (new URL(response.url).hostname !== new URL(url).hostname) {
    throw new Error("La sede oficial redirigió a otro dominio");
  }
  return response;
}

async function fetchOfficial(url) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      return await (await fetchOfficialResponse(url)).text();
    } catch (error) {
      if (attempt > 0) throw error;
    }
  }
  throw new Error("No se pudo leer la fuente oficial");
}

function openCmsCollector(origin, label) {
  return async () => {
    const index = origin + "/publica/consulta-de-bops/";
    const issue = openCmsLatest(await fetchOfficial(index), origin);
    return readOpenCmsIssue(await fetchOfficial(issue), origin, label);
  };
}

function catalanCollector(index, label) {
  return async () => {
    const first = await fetchOfficial(index);
    const records = readCatalanBop(first, index, label);
    const pages = catalanPages(first, index);
    for (let start = 0; start < pages.length; start += 5) {
      const batch = pages.slice(start, start + 5);
      records.push(...(await Promise.all(batch.map(async url => readCatalanBop(await fetchOfficial(url), url, label)))).flat());
    }
    if (new Set(records.map(x => x.date)).size > 1) throw new Error("El boletín cambió durante la lectura");
    return [...new Map(records.map(record => [record.reference, record])).values()];
  };
}

function canaryProvincialPdfCollector(base, label, read) {
  return async () => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const editions = tenerifeIssues(await fetchOfficial(base + "main1.php"), base, today);
    if (!editions.length) throw new Error(`El calendario del ${label} no devolvió ediciones`);
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    for (const { date, url } of editions) {
      const pdf = tenerifePdf(await fetchOfficial(url), base, date);
      const bytes = new Uint8Array(await (await fetchOfficialResponse(pdf)).arrayBuffer());
      if (bytes.byteLength > 20_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error(`El ${label} no devolvió un PDF válido`);
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        const pages = [];
        for (let index = 1; index <= Math.min(4, document.numPages); index++) {
          const contents = await (await document.getPage(index)).getTextContent();
          pages.push(contents.items.map(item => item.str ?? "").join(" "));
        }
        records.push(...read(pages, pdf, date));
      } finally {
        await document.cleanup?.();
      }
    }
    return records;
  };
}

const collectors = {
  bop_almeria_sumario: async () => {
    const origin = "https://app.dipalme.org";
    const publicPage = origin + "/bop/publico.zul";
    const startUrl = origin + "/bop/publicoValidar.zul?" + new URLSearchParams({ protocolo: "https", urlInicial: publicPage });
    const page = decodeAlmeriaWidgets(await fetchOfficial(startUrl));
    const desktop = page.match(/\bdt:'([\w]+)'/)?.[1];
    const session = page.match(/\buu:'\/bop\/zkau;jsessionid=([A-F0-9]+)'/)?.[1];
    const echo = page.match(/\[\{\$u:'([\w]+)'\},"onAfterComposeNinguna"\]/)?.[1];
    if (!desktop || !session || !echo || /captcha/i.test(page)) throw new Error("La sede del BOP de Almería no devolvió una sesión pública válida");
    const action = async (sequence, widget, command, data) => {
      const form = new URLSearchParams({ dtid: desktop, cmd_0: command, uuid_0: widget, data_0: JSON.stringify(data) });
      if (command === "echo") form.set("opt_0", "i");
      const response = await fetchOfficialResponse(origin + "/bop/zkau", {
        method: "POST", redirect: "error", signal: AbortSignal.timeout(15_000), body: form,
        headers: { "ZK-SID": String(sequence), Cookie: "JSESSIONID=" + session, Referer: publicPage, Origin: origin },
      });
      const body = await response.text();
      if (response.headers.get("ZK-Error") || !body.trimStart().startsWith('{"rs":')) {
        throw new Error("El BOP de Almería rechazó la consulta pública");
      }
      return decodeAlmeriaWidgets(body);
    };
    const latest = almeriaLatestWidget(await action(1, echo, "echo", { "": ["onAfterComposeNinguna"] }));
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const first = new Date(Date.parse(today + "T00:00:00Z") - 9 * 86_400_000).toISOString().slice(0, 10);
    if (latest.date < first || latest.date > today) throw new Error("El BOP de Almería no ofrece una edición reciente");
    const edition = almeriaIssueWidgets(await action(2, latest.id, "onClick", {}));
    const records = readAlmeriaIssue(edition, latest.date, origin);
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    for (const record of records) {
      const bytes = new Uint8Array(await (await fetchOfficialResponse(record.pdf)).arrayBuffer());
      if (bytes.byteLength > 16_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error("El BOP de Almería no devolvió un PDF válido");
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        const content = await (await document.getPage(1)).getTextContent();
        verifyAlmeriaEdict(content.items.map(item => item.str ?? "").join(" "), record.reference, record.date, record.bulletin);
      } finally {
        await document.cleanup?.();
      }
    }
    return records;
  },
  bop_castellon_sumario: async () => {
    const origin = "https://bop.dipcas.es";
    const rows = castellonNotices(await fetchOfficial(origin + "/PortalBOP/"), origin);
    const records = [];
    for (let start = 0; start < rows.length; start += 5) {
      const batch = await Promise.all(rows.slice(start, start + 5).map(async row => {
        const response = await fetchOfficialResponse(row.url, { redirect: "error" });
        const body = response.body?.getReader();
        if (!body) throw new Error("El BOP de Castellón no devolvió un documento");
        try {
          const { value } = await body.read();
          if (!value || new TextDecoder().decode(value.subarray(0, 5)) !== "%PDF-") {
            throw new Error("El BOP de Castellón no devolvió un PDF válido");
          }
          const reference = castellonReference(response.headers.get("Content-Disposition"));
          return { ...row, reference, pdf: row.url };
        } finally {
          await body.cancel().catch(() => undefined);
        }
      }));
      records.push(...batch);
    }
    return records;
  },
  bop_girona_sumario: async () => readProvincialEdicts(await fetchOfficial("https://www.ddgi.cat/bop/"), "Girona"),
  bop_lleida_sumario: async () => readProvincialEdicts(await fetchOfficial("https://ebop.diputaciolleida.cat/bop/"), "Lleida"),
  bop_valencia_sumario: async () => {
    const base = "https://bop.dival.es";
    const portal = await fetchOfficial(base + "/bop/xhtml/portal.xhtml");
    const [, day, month, year] = portal.match(/id="calen_input"[^>]*value="(\d{2})\/(\d{2})\/(20\d{2})"/) ?? [];
    if (!year) throw new Error("La portada del BOP de Valencia no identifica la última edición");
    const latest = Date.parse(`${year}-${month}-${day}T00:00:00Z`);
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    let found = 0;
    for (let offset = 0; offset < 7 && found < 3; offset++) {
      const date = new Date(latest - offset * 86_400_000).toISOString().slice(0, 10);
      const boletinFecha = date.split("-").reverse().join("/");
      const url = base + "/bop/downloads?" + new URLSearchParams({ boletinFecha, lang: "es" });
      const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(12_000) });
      if (response.status === 404 && offset) continue;
      if (!response.ok) throw new Error(`El BOP de Valencia no devolvió ${date} (HTTP ${response.status})`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength > 12_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error("El BOP de Valencia no devolvió un sumario PDF válido");
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        if (document.numPages > 40) throw new Error("El sumario del BOP de Valencia supera el tamaño procesable");
        const header = (await (await document.getPage(1)).getTextContent()).items.map(item => item.str ?? "").join(" ");
        const number = valenciaProvincialEdition(header, date);
        let read = 0;
        for (let index = 1; index <= document.numPages; index++) {
          const page = await document.getPage(index);
          const contents = await page.getTextContent();
          const items = contents.items.filter(item => item.str && item.transform);
          const parsed = valenciaProvincialNotices(items, await page.getAnnotations(), date, number, base);
          read += parsed.read;
          records.push(...parsed.records);
        }
        if (!read) throw new Error("El sumario del BOP de Valencia no contiene referencias de anuncios");
        found++;
      } finally {
        await document.cleanup?.();
      }
    }
    return records;
  },
  bop_palencia_sumario: async () => {
    const base = "https://www.diputaciondepalencia.es/servicios/boletin-oficial-provincia";
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const editions = palenciaIssues(await fetchOfficial(base), base, today);
    if (!editions.length) throw new Error("La portada del BOP de Palencia no devolvió ediciones");
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    for (const issue of editions) {
      const bytes = new Uint8Array(await (await fetchOfficialResponse(issue.pdf)).arrayBuffer());
      if (bytes.byteLength > 16_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error("El BOP de Palencia no devolvió un PDF válido");
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        const starts = new Map();
        const issueDate = new Intl.DateTimeFormat("es-ES", { timeZone: "UTC", day: "numeric", month: "long", year: "numeric" })
          .format(new Date(issue.date + "T00:00:00Z"));
        for (let pageNumber = 1; pageNumber <= Math.min(4, document.numPages); pageNumber++) {
          const page = await document.getPage(pageNumber);
          const raw = (await page.getTextContent()).items.filter(item => item.transform && item.str?.trim());
          if (pageNumber === 1) {
            const title = raw.map(item => item.str).join(" ");
            if (!title.includes(issueDate) || !title.includes("Núm. " + issue.number)) {
              throw new Error("La fecha o el número del PDF de Palencia no coincide");
            }
          }
          for (const link of await page.getAnnotations()) {
            if (!link.dest || !link.rect) continue;
            const dest = typeof link.dest === "string" ? await document.getDestination(link.dest) : link.dest;
            const target = dest?.[0];
            const pageIndex = typeof target === "object" && target !== null ? await document.getPageIndex(target) : target;
            if (!Number.isInteger(pageIndex) || pageIndex < pageNumber || pageIndex >= document.numPages) continue;
            const [left, bottom, right, top] = link.rect;
            const text = raw.filter(item => item.transform[4] >= left - 5 && item.transform[4] <= right
              && item.transform[5] >= bottom - 2 && item.transform[5] <= top).map(item => item.str).join(" ");
            starts.set(pageIndex + 1, palenciaHeading(text) ?? starts.get(pageIndex + 1));
          }
        }
        const ordered = [...starts].sort((left, right) => left[0] - right[0]);
        if (!ordered.length) throw new Error("El sumario de Palencia no contiene entradas");
        for (const [index, [start, title]] of ordered.entries()) {
          if (!title) continue;
          const end = index + 1 < ordered.length ? ordered[index + 1][0] - 1 : document.numPages;
          const raw = (await (await document.getPage(end)).getTextContent()).items.filter(item => item.str?.trim());
          const footer = raw.findIndex(item => /\bNúm\.\s*\d+/.test(item.str) && item.str.includes(issueDate));
          const ref = footer > 1 ? raw[footer - 2] : undefined;
          if (!ref || !/^\d{3,6}$/.test(ref.str.trim()) || ref.transform[4] < 450) {
            throw new Error("No figura el número de inserción al final del anuncio de Palencia");
          }
          const url = issue.pdf + "#page=" + start;
          records.push({ reference: issue.date.slice(0, 4) + "/" + ref.str.trim(), title, date: issue.date,
            organisation: null, bulletin: `BOP Palencia ${issue.date.slice(0, 4)}/${issue.number}`, url, pdf: url });
        }
      } finally {
        await document.cleanup?.();
      }
    }
    return records;
  },
  bop_segovia_sumario: async () => {
    const base = "https://www.dipsegovia.es/bop";
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const editions = segoviaIssues(await fetchOfficial(base), base, today);
    if (!editions.length) throw new Error("La portada del BOP de Segovia no devolvió ediciones");
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    for (const { date, url } of editions) {
      const issue = segoviaPdf(await fetchOfficial(url), base, date);
      const bytes = new Uint8Array(await (await fetchOfficialResponse(issue.pdf)).arrayBuffer());
      if (bytes.byteLength > 15_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error("El BOP de Segovia no devolvió un PDF válido");
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        const headings = new Map();
        for (let index = 1; index <= Math.min(4, document.numPages); index++) {
          const page = await document.getPage(index);
          const items = (await page.getTextContent()).items.filter(item => item.transform && item.str?.trim());
          for (const annotation of await page.getAnnotations()) {
            if (!annotation.dest || !annotation.rect) continue;
            const dest = typeof annotation.dest === "string" ? await document.getDestination(annotation.dest) : annotation.dest;
            const ref = dest?.[0];
            const target = (typeof ref === "object" && ref !== null ? await document.getPageIndex(ref) : ref) + 1;
            if (!Number.isInteger(target) || target <= index || target > document.numPages) continue;
            const [x, y, right, top] = annotation.rect;
            const fragments = items.filter(({ transform }) =>
              transform[4] >= x - 6 && transform[4] <= right && transform[5] >= y - 2 && transform[5] <= top);
            if (fragments.length) {
              const entries = headings.get(target) ?? [];
              entries.push(...fragments);
              headings.set(target, entries);
            }
          }
        }
        if (!headings.size) throw new Error("El sumario del BOP de Segovia no contiene enlaces");
        for (const [page, items] of headings) {
          const marker = items.find(item => /^\.{3,}$/.test(item.str.trim()));
          if (!marker) continue;
          const parts = [...new Set(items.filter(item => item.fontName === marker.fontName
            && !/^\d+$|^\.{3,}$/.test(item.str.trim())))].sort((first, second) =>
            Math.abs(first.transform[5] - second.transform[5]) > 1
              ? second.transform[5] - first.transform[5]
              : first.transform[4] - second.transform[4]);
          const title = parts.map((item, index) => {
            const previous = parts[index - 1];
            if (previous && Math.abs(previous.transform[5] - item.transform[5]) < 1
              && Math.abs(previous.transform[4] + previous.width - item.transform[4]) < 0.2) return item.str;
            return " " + item.str;
          }).join("").trim();
          if (!/selectiv|selecci|oposici|admitid|convoca/i.test(title)) continue;
          const contents = await (await document.getPage(page)).getTextContent();
          const notice = segoviaNotice(contents.items.map(item => item.str ?? ""), title, issue, page);
          if (notice) records.push(notice);
        }
      } finally {
        await document.cleanup?.();
      }
    }
    return records;
  },
  bop_huelva_sumario: async () => {
    const origin = "https://s2.diphuelva.es";
    const publish = async (type, date) => {
      const response = await fetchOfficialResponse(origin + "/lib/bope/anuncios_bop/ajaxAnuncios.php", {
        method: "POST", body: new URLSearchParams({ tipo: type, fecha: date }),
      });
      return response.json();
    };
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const latest = await publish("1", today);
    const day = latest.fecha_publicacion;
    if (!latest.success || !/^20\d{2}-\d{2}-\d{2}$/.test(day) || day > today) {
      throw new Error("La portada de Huelva no devolvió la última edición");
    }
    const records = readHuelva(latest, origin, day);
    const date = new Date(day + "T00:00:00Z");
    for (let offset = 1; offset <= 4; offset++) {
      const earlier = new Date(date.getTime() - offset * 86_400_000).toISOString().slice(0, 10);
      const issue = await publish("2", earlier);
      if (issue.success) {
        records.push(...readHuelva(issue, origin, earlier));
      } else if (issue.fecha_elegida !== earlier || issue.mensaje !== "Fallo al consultar el último boletín") {
        throw new Error("El calendario de Huelva devolvió una respuesta inesperada");
      }
    }
    return records;
  },
  bop_teruel_sumario: async () => {
    const origin = "https://236ws.dpteruel.es";
    const latest = teruelLatest(await fetchOfficial(origin + "/DPT/bopt.nsf/inicio.xsp"));
    const latestDay = new Date(latest + "T00:00:00Z");
    const dates = Array.from({ length: 5 }, (_, offset) =>
      new Date(latestDay.getTime() - offset * 86_400_000).toISOString().slice(0, 10));
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    let found = 0;
    for (const date of dates) {
      const pdf = origin + teruelPdfPath(date);
      const response = await fetch(pdf, { redirect: "error", signal: AbortSignal.timeout(12_000) });
      if (response.status === 404 && date !== latest) continue;
      if (!response.ok) throw new Error(`El BOP de Teruel no devolvió el PDF de ${date} (HTTP ${response.status})`);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength > 20_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error("El BOP de Teruel no devolvió un PDF válido");
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        if (document.numPages > 250) throw new Error("La edición de Teruel supera el tamaño procesable");
        const header = (await (await document.getPage(1)).getTextContent()).items.map(item => item.str ?? "").join(" ");
        const number = teruelEdition(header, date);
        for (let page = 2; page <= document.numPages; page++) {
          const text = await (await document.getPage(page)).getTextContent();
          const lines = [];
          for (const item of text.items) {
            if (!item.transform || !item.str) continue;
            const y = item.transform[5];
            const last = lines.at(-1);
            if (last && Math.abs(last.y - y) < 1) last.text += item.str;
            else lines.push({ y, text: item.str });
          }
          records.push(...readTeruelPage(lines, pdf, date, number, page));
        }
        found++;
      } finally {
        await document.cleanup?.();
      }
      if (found === 3) break;
    }
    return records;
  },
  bop_guadalajara_sumario: async feed => {
    if (!Array.isArray(feed) || feed.length !== 1 || typeof feed[0]?.html !== "string" || feed[0].html.length > 1_500_000) {
      throw new Error("Falta el sumario del BOP de Guadalajara");
    }
    return readGuadalajara(feed[0].html, "https://boletin.dguadalajara.es");
  },
  bop_las_palmas_sumario: canaryProvincialPdfCollector("https://www.boplaspalmas.net/nbop2/", "BOP de Las Palmas", readLasPalmas),
  bop_tenerife_sumario: canaryProvincialPdfCollector("https://www.bopsantacruzdetenerife.es/bopsc2/", "BOP de Tenerife", readTenerife),
  bop_salamanca_sumario: async () => {
    const base = "https://www.lasalina.es/documentacion/bop/";
    const madrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    const dates = Array.from({ length: 7 }, (_, offset) => madrid.format(new Date(Date.now() - offset * 86_400_000)));
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const pages = async (url, firstPageOnly = false) => {
      const response = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(8_000) });
      if (response.status === 404 && !firstPageOnly) return null;
      if (!response.ok) throw new Error("El PDF oficial de Salamanca devolvió HTTP " + response.status);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength > 8_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error("El BOP de Salamanca no devolvió un PDF válido");
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        if (!firstPageOnly && document.numPages > 30) throw new Error("El sumario de Salamanca supera el tamaño esperado");
        const text = [];
        for (let i = 1; i <= (firstPageOnly ? 1 : document.numPages); i++) {
          const content = await (await document.getPage(i)).getTextContent();
          text.push(content.items.map(item => item.str ?? "").join(" "));
        }
        return text;
      } finally {
        await document.cleanup?.();
      }
    };
    const editions = await Promise.all(dates.map(async date => {
      const compact = date.replaceAll("-", "");
      const path = base + date.slice(0, 4) + "/" + compact + "/";
      const index = await pages(path + "BOP-SA-" + compact + "-000.pdf");
      return index && { date, path, ...salamancaIndex(index, date) };
    }));
    if (editions.every(edition => edition === null)) throw new Error("El BOP de Salamanca no devolvió un sumario reciente");
    const records = [];
    for (const edition of editions.filter(Boolean)) {
      const { date, path, issue, notices } = edition;
      for (const notice of notices) {
        const { reference } = notice;
        const pdf = path + reference + ".pdf";
        const [firstPage] = await pages(pdf, true);
        const title = salamancaNotice(firstPage, notice, issue, date);
        records.push({ reference, date, bulletin: "BOP Salamanca " + date.slice(0, 4) + "/" + issue, title, organisation: null, url: pdf, pdf });
      }
    }
    return records;
  },
  bop_toledo_sumario: async () => {
    const base = "https://bop.diputoledo.es/webEbop/";
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const editions = toledoIssues(await fetchOfficial(base + "ebopCalendar.jsp"), base, today);
    if (!editions.length) throw new Error("El calendario de Toledo no devolvió ediciones");
    return (await Promise.all(editions.map(async ({ url, date }) => readToledo(await fetchOfficial(url), base, date)))).flat();
  },
  bop_alicante_sumario: async () => {
    const api = "https://sede.diputacionalicante.es/wp-content/themes/Desarrollo-Diputacion/webservices/wseConsultaAjax.php";
    const madrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    const dates = Array.from({ length: 5 }, (_, offset) => madrid.format(new Date(Date.now() - offset * 86_400_000)));
    const editions = await Promise.all(dates.map(async date => {
      const day = date.split("-").reverse().join("/");
      const param = `<raiz><entrada><registro><fechaPub>${day}</fechaPub><tipoorganismo></tipoorganismo></registro></entrada></raiz>`;
      const url = api + "?" + new URLSearchParams({ nemo: "BOP_CON", param, usuario: "-" });
      return readAlicante(JSON.parse(await fetchOfficial(url)), date);
    }));
    if (editions.every(edition => edition === null)) throw new Error("El BOP de Alicante no devolvió ediciones");
    return editions.flatMap(edition => edition ?? []);
  },
  bog_sumario: async () => {
    const origin = "https://egoitza.gipuzkoa.eus/gao-bog/castell/bog/";
    const madrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    const dates = Array.from({ length: 5 }, (_, offset) => madrid.format(new Date(Date.now() - offset * 86_400_000)));
    const editions = await Promise.all(dates.map(async date => {
      const url = origin + date.replaceAll("-", "/") + "/bc" + date.slice(2).replaceAll("-", "") + ".htm";
      const response = await fetchOfficialResponse(url);
      const html = new TextDecoder("iso-8859-15").decode(await response.arrayBuffer());
      return readGipuzkoa(html, url, date);
    }));
    if (editions.every(edition => edition === null)) throw new Error("El calendario del BOG no devolvió ediciones disponibles");
    return editions.flatMap(edition => edition ?? []);
  },
  bop_caceres_sumario: async () => {
    const base = "https://bop.dip-caceres.es/bop/";
    const query = async path => JSON.parse(await fetchOfficial(base + "services/" + path)).data;
    const latest = await query("boletines/ultimoBop");
    if (!Number.isInteger(latest?.idBoletin)) throw new Error("Falta la edición del BOP de Cáceres");
    const madrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    const months = new Set([0, 6].map(offset => madrid.format(new Date(Date.now() - offset * 86_400_000)).slice(0, 7)));
    const calendars = await Promise.all([...months].map(async cell => {
      const [year, month] = cell.split("-");
      const entries = await query(`boletines/bopMesAntSig?mes=${Number(month)}&anio=${year}`);
      if (!Array.isArray(entries)) throw new Error("El BOP de Cáceres no devolvió el calendario");
      return entries.filter(row => Number.isInteger(row.idBoletin) && row.idBoletin <= latest.idBoletin && Number.isInteger(row.diaBop))
        .map(row => ({ id: row.idBoletin, date: `${cell}-${String(row.diaBop).padStart(2, "0")}` }));
    }));
    const editions = calendars.flat().sort((left, right) => right.id - left.id).slice(0, 5);
    if (!editions.length) throw new Error("El calendario del BOP de Cáceres no devolvió ediciones");
    return (await Promise.all(editions.map(async ({ id, date }) => readCaceres(
      await query(`anuncios/anunciosAnunciantes?idBoletin=${id}`), base, date
    )))).flat();
  },
  bop_ourense_sumario: async () => {
    const base = "https://bop.depourense.es";
    const api = base + "/portalapi/api/boletin/";
    const latest = (await fetchOfficial(api + "ultimaFecha")).trim();
    if (!/^20\d{6}$/.test(latest)) throw new Error("El BOP de Ourense no devolvió la última fecha");
    const calendar = JSON.parse(await fetchOfficial(api + "listado?fecha=" + latest.slice(0, 6)));
    if (!Array.isArray(calendar) || !calendar.includes(latest)) throw new Error("El BOP de Ourense no devolvió el calendario");
    const editions = [...new Set(calendar)].filter(date => /^20\d{6}$/.test(date) && date <= latest).sort().slice(-5);
    const candidates = (await Promise.all(editions.map(async date => ourenseArticles(
      JSON.parse(await fetchOfficial(api + "getFecha/" + date)), base, date
    )))).flat();
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    for (const item of candidates) {
      const response = await fetchOfficialResponse(item.pdf);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength > 12_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error("El BOP de Ourense no devolvió un PDF válido");
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        const page = await document.getPage(1);
        const body = (await page.getTextContent()).items.map(part => part.str ?? "").join(" ");
        const reference = body.match(/CSV:\s*([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})/i)?.[1];
        if (!reference) throw new Error("No figura el CSV en el anuncio del BOP de Ourense");
        records.push({ ...item, reference });
      } finally {
        await document.cleanup?.();
      }
    }
    return records;
  },
  bop_leon_sumario: async () => {
    const origin = "https://bop.dipuleon.es";
    const index = origin + "/publica/consulta-de-bops/";
    const edition = leonSummary(await fetchOfficial(openCmsLatest(await fetchOfficial(index), origin)), origin);
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const openPdf = async url => {
      const response = await fetchOfficialResponse(url);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength > 12_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
        throw new Error("El BOP de León no devolvió un PDF válido");
      }
      return await getDocumentProxy(bytes, { isEvalSupported: false });
    };
    const summary = await openPdf(edition.url);
    const urls = new Set();
    try {
      for (let pageNumber = 1; pageNumber <= summary.numPages; pageNumber++) {
        const page = await summary.getPage(pageNumber);
        for (const annotation of await page.getAnnotations()) {
          if (!annotation.url) continue;
          const url = leonCandidate(annotation.url, origin);
          if (url) urls.add(url);
        }
      }
    } finally {
      await summary.cleanup?.();
    }
    const records = [];
    for (const url of urls) {
      const row = leonArticle(await fetchOfficial(url), url, edition);
      const article = await openPdf(row.pdf);
      try {
        const page = await article.getPage(1);
        const body = (await page.getTextContent()).items.map(item => item.str ?? "").join(" ");
        const reference = body.match(/CVE del anuncio:\s*(BOP-LE-20\d{2}-\d+)/i)?.[1];
        if (!reference?.startsWith(`BOP-LE-${row.date.slice(0, 4)}-${edition.number}`)) {
          throw new Error("Falta el CVE del anuncio del BOP de León");
        }
        records.push({ ...row, reference });
      } finally {
        await article.cleanup?.();
      }
    }
    return records;
  },
  bop_zaragoza_sumario: async () => {
    const base = "https://www.boa.aragon.es/cgi-bin/EBOA/BRSCGI";
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    const startDate = new Date(Date.parse(today + "T00:00:00Z") - 6 * 86_400_000).toISOString().slice(0, 10);
    const params = new URLSearchParams({ CMD: "VERLST", OUTPUTMODE: "XML", BASE: "BZHT", DOCS: "1-400", SEC: "OPENDATABOAXML", SORT: "-PUBL", SEPARADOR: "",
      "@PUBL-GE": startDate.replaceAll("-", ""), "@PUBL-LE": today.replaceAll("-", ""), NUMB: "", RANG: "", "TITU-C": "", "FDIS-C": "",
      TITU: "", "ORGA-C": "", "TEXT-C": "", "SECC-C": "zaragoza", SECC: "", "SUBS-C": "" });
    const response = await fetchOfficialResponse(base + "?" + params, { signal: AbortSignal.timeout(25_000) });
    const xml = new TextDecoder("windows-1252").decode(await response.arrayBuffer());
    const candidates = zaragozaArchiveNotices(xml, base, startDate, today);
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    for (let start = 0; start < candidates.length; start += 5) {
      records.push(...await Promise.all(candidates.slice(start, start + 5).map(async item => {
        const bytes = new Uint8Array(await (await fetchOfficialResponse(item.pdf)).arrayBuffer());
        if (bytes.byteLength > 16_000_000 || new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
          throw new Error("El archivo del BOP de Zaragoza no devolvió un PDF válido");
        }
        const document = await getDocumentProxy(bytes, { isEvalSupported: false });
        try {
          const content = await (await document.getPage(1)).getTextContent();
          const header = content.items.slice(0, 30).map(line => line.str ?? "").join(" ");
          return { ...item, ...zaragozaPdfReference(header, item.date) };
        } finally {
          await document.cleanup?.();
        }
      })));
    }
    return records;
  },
  botha_sumario: async () => {
    const url = "https://www.araba.eus/botha/Inicio/SGBO5001.aspx";
    const index = await fetchOfficial(url);
    const dates = [...new Set([...index.matchAll(/FechaBotha=(\d{2})\/(\d{2})\/(20\d{2})[\x27"]/g)]
      .map(([, day, month, year]) => `${year}-${month}-${day}`))].sort().slice(-5);
    if (!dates.length) throw new Error("El calendario del BOTHA no devolvió ediciones");
    return (await Promise.all(dates.map(async date => {
      const issue = url + "?FechaBotha=" + date.split("-").reverse().join("/");
      const rows = readAlava(await fetchOfficial(issue), url);
      if (rows.some(row => row.date !== date)) throw new Error("La edición del BOTHA no coincide");
      return rows;
    }))).flat();
  },
  bop_badajoz_sumario: async () => {
    const base = "https://www.dip-badajoz.es/bop/";
    const editions = badajozIssues(await fetchOfficial(base), base);
    if (!editions.length) throw new Error("El calendario del BOP de Badajoz no devolvió ediciones");
    return (await Promise.all(editions.map(async issue => readBadajoz(await fetchOfficial(issue.url), base, issue.date)))).flat();
  },
  bop_albacete_sumario: async feed => {
    const origin = "https://bop.dipualba.es";
    if (!Array.isArray(feed) || !feed.length || feed.length > 3) throw new Error("Faltan los sumarios oficiales de Albacete");
    const candidates = feed.flatMap(({ date, html }) => {
      if (!/^20\d{2}-\d{2}-\d{2}$/.test(date) || typeof html !== "string" || html.length > 150_000) {
        throw new Error("El BOP de Albacete no devolvió un sumario válido");
      }
      const rows = albaceteArticles(html, origin);
      if (rows.some(row => row.date !== date)) throw new Error("La fecha del BOP de Albacete no coincide");
      return rows;
    });
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    for (const item of candidates) {
      const archiveId = Number(new URL(item.pdf).pathname.split("/").at(-1));
      if (!Number.isSafeInteger(archiveId) || archiveId < 1 || archiveId > 2147483647) {
        throw new Error("El sumario de Albacete no identifica el PDF oficial del anuncio");
      }
      const request = () => rpc("opposition_albacete_official_pdf", { archive_id: archiveId });
      const encoded = await request().catch(request);
      const bytes = Uint8Array.from(atob(encoded), character => character.charCodeAt(0));
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        const page = await document.getPage(document.numPages);
        const text = await page.getTextContent();
        const reference = text.items.map(fragment => fragment.str?.trim()).filter(Boolean).at(-1);
        if (!/^\d{1,3}\.\d{3}$/.test(reference ?? "")) throw new Error("No figura el número oficial del anuncio de Albacete");
        records.push({ ...item, reference: item.date.slice(0, 4) + "/" + reference.replace(".", "") });
      } finally {
        await document.cleanup?.();
      }
    }
    return records;
  },
  bocantabria_sumario: async () => {
    const base = "https://boc.cantabria.es/boces/";
    const madrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    const months = new Set([0, 6].map(offset => madrid.format(new Date(Date.now() - offset * 86_400_000)).slice(0, 7)));
    const calendars = await Promise.all([...months].map(async month => {
      const [year, number] = month.split("-");
      return JSON.parse(await fetchOfficial(base + `busquedaBoletines.do?mes=${Number(number)}&year=${year}`));
    }));
    const entries = calendars.flat().filter(row => Number.isInteger(row.id) && [0, 1, 3].includes(row.tipoBol)
      && Number.isFinite(row.fecBolMilis)).sort((a, b) => b.fecBolMilis - a.fecBolMilis).slice(0, 5);
    if (!entries.length) throw new Error("El calendario del BOC no devolvió ediciones");
    const records = await Promise.all(entries.map(async row => {
      const endpoint = row.tipoBol === 0 ? "verBoletin.do?idBolOrd=" : "verBoletinExtraordinario.do?id=";
      const read = async url => {
        const response = await fetchOfficialResponse(url);
        return new TextDecoder("windows-1252").decode(await response.arrayBuffer());
      };
      if (row.tipoBol !== 3) return readCantabria(await read(base + endpoint + row.id), base);
      const [year, month, day] = madrid.format(new Date(row.fecBolMilis)).split("-");
      const html = await read(base + `verBoletin.do?dia=${Number(day)}&mes=${Number(month)}&anio=${year}&tipoBol=1`);
      const issueIds = [...new Set([...html.matchAll(/href="verBoletinExtraordinario\.do\?id=(\d+)"/g)].map(match => match[1]))];
      if (!issueIds.length) throw new Error("El BOC no devolvió las ediciones extraordinarias");
      return (await Promise.all(issueIds.map(async id => readCantabria(await read(base + endpoint + id), base)))).flat();
    }));
    return records.flat();
  },
  dogv_sumario: async () => {
    const origin = "https://dogv.gva.es";
    const api = origin + "/dogv-portal/dogv";
    const read = async path => JSON.parse(await fetchOfficial(api + path));
    let edition = await read("/latest?lang=es_es");
    const records = [];
    for (let index = 0; index < 3; index++) {
      const number = edition?.cabecera?.numeroDogv;
      if (!Number.isInteger(number)) throw new Error("Falta el número del DOGV");
      const versions = await read(`/${number}/versionesSumario`);
      if (!Array.isArray(versions) || !versions.length || !versions.every(Number.isInteger)) {
        throw new Error("El DOGV no devolvió las versiones del sumario");
      }
      const editions = versions.length === 1
        ? [edition]
        : await Promise.all(versions.map(order => read(`/${number}?ordenSumario=${order}&lang=es_es`)));
      records.push(...editions.flatMap(issue => readValencia(issue, origin)));
      if (index === 2) break;
      const date = edition.fechaSumario.split("-").reverse().join("-");
      const { fechaDogvAnterior: previous } = await read(`/anteriorYSiguiente?date=${date}&lang=es_es`);
      if (!previous) break;
      if (!/^20\d{2}-\d{2}-\d{2}$/.test(previous) || previous >= date) throw new Error("La fecha anterior del DOGV no es válida");
      edition = await read(`?date=${previous}&lang=es_es`);
    }
    return records;
  },
  borm_sumario: async feed => {
    const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    if (!Array.isArray(feed) || feed.length > 1000) throw new Error("Falta el índice oficial del BORM");
    return readMurciaOpenData(feed, today);
  },
  boa_sumario: async () => {
    const origin = "https://www.boa.aragon.es";
    const path = origin + "/cgi-bin/EBOA/BRSCGI?CMD=VERLST&BASE=BOLE&DOCS=1-250&SEC=OPENDATABOAJSONELI&OUTPUTMODE=JSON&SORT=-PUBL&SEPARADOR=&PUBL-C=";
    const formatter = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    const dates = Array.from({ length: 5 }, (_, offset) =>
      formatter.format(new Date(Date.now() - offset * 86_400_000)).replaceAll("-", ""));
    const editions = await Promise.all(dates.map(async date => {
      const response = await fetchOfficialResponse(path + date);
      const raw = new TextDecoder("windows-1252").decode(await response.arrayBuffer());
      if (/<span class="titulo">No se han recuperado documentos<\/span>/.test(raw)) return null;
      return readAragon(JSON.parse(raw), origin, date);
    }));
    if (editions.every(edition => edition === null)) throw new Error("No se encontraron ediciones del BOA");
    return editions.flatMap(edition => edition ?? []);
  },
  dogc_sumario: async feed => {
    if (!Array.isArray(feed) || !feed.length || feed.length > 6) throw new Error("Faltan los sumarios del DOGC");
    return feed.flatMap(({ number, summary }) => {
      if (typeof number !== "string" || !/^\d+$/.test(number) || !Array.isArray(summary?.sumaris) || summary.sumaris.length !== 1) {
        throw new Error("El DOGC no devolvió el sumario solicitado");
      }
      return readDogc(summary.sumaris[0], "https://portaldogc.gencat.cat", number);
    });
  },
  bor_sumario: async () => {
    const origin = "https://ias1.larioja.org";
    const api = origin + "/boletin/ExportarBoletinServlet?";
    const madrid = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" });
    const today = madrid.format(new Date());
    const months = new Set([today.slice(0, 7), madrid.format(new Date(Date.now() - 7 * 86_400_000)).slice(0, 7)]);
    const read = async params => {
      const response = await fetchOfficialResponse(api + params);
      return new TextDecoder("windows-1252").decode(await response.arrayBuffer());
    };
    const calendars = await Promise.all([...months].map(async key => {
      const [year, month] = key.split("-");
      return riojaCalendar(await read(`tipo=3&mes=${Number(month)}&anio=${year}`));
    }));
    const editions = calendars.flat().filter(item => item.date <= today)
      .sort((first, second) => second.date.localeCompare(first.date) || Number(second.number) - Number(first.number)).slice(0, 5);
    if (!editions.length) throw new Error("No se encontraron ediciones recientes del BOR");
    return (await Promise.all(editions.map(async edition => readRiojaXml(
      await read(`tipo=1&fecha=${edition.date.replaceAll("-", "/")}&numero=${edition.number}`), origin, edition
    )))).flat();
  },
  bop_soria_sumario: async () => {
    const origin = "https://bop.dipsoria.es";
    const editions = soriaEditions(await fetchOfficial(origin + "/index.php/mod.boloficial/relmenu.149"), origin);
    return (await Promise.all(editions.map(async url => readSoria(await fetchOfficial(url), origin)))).flat();
  },
  bop_zamora_sumario: async () => {
    const origin = "https://www.diputaciondezamora.es";
    const editions = zamoraEditions(await fetchOfficial(origin + "/opencms/servicios/BOP/bop/index.html"), origin);
    return (await Promise.all(editions.map(async url => readZamora(await fetchOfficial(url), origin)))).flat();
  },
  bon_sumario: async () => {
    const origin = "https://bon.navarra.es";
    const editions = navarraEditions(await fetchOfficial(origin + "/es/indice-boletines"), origin);
    return (await Promise.all(editions.map(async url => readNavarra(await fetchOfficial(url), origin)))).flat();
  },
  boib_sumario: async () => {
    const origin = "https://www.caib.es";
    const edition = latestBoib(await fetchOfficial(origin + "/eboibfront/?lang=es"), origin);
    const section = boibSection(await fetchOfficial(edition), origin);
    return readBoib(await fetchOfficial(section), origin);
  },
  bop_cadiz_sumario: async () => {
    const origin = "https://www.bopcadiz.es";
    const editions = cadizEditions(await fetchOfficial("https://bopcadiz.es/boletin"), origin);
    return (await Promise.all(editions.map(async url => readCadiz(await fetchOfficial(url + (url.endsWith("/") ? "" : "/")), origin)))).flat();
  },
  bop_sevilla_sumario: async feed => {
    const origin = "https://bopsevilla.dipusevilla.es";
    if (!Array.isArray(feed) || !feed.length || feed.length > 5) throw new Error("Faltan ediciones del BOP de Sevilla");
    return feed.flatMap(({ date, html }) => {
      if (typeof html !== "string" || html.length > 1_500_000 || !/^20\d{2}-\d{2}-\d{2}$/.test(date)) {
        throw new Error("El BOP de Sevilla no devolvió una edición válida");
      }
      const expected = date.split("-").reverse().join("/");
      if (!html.match(new RegExp(`<h[12]><strong>BOP núm\\.\\s*\\d+</strong> del ${expected}</h[12]>`, "i"))) {
        throw new Error("El BOP de Sevilla devolvió una fecha distinta a la solicitada");
      }
      return readOpenCmsIssue(html, origin, "BOP Sevilla");
    });
  },
  bop_granada_sumario: openCmsCollector("https://bop.dipgra.es", "BOP Granada"),
  bop_huesca_sumario: openCmsCollector("https://bop.dphuesca.es", "BOP Huesca"),
  bop_barcelona_sumario: catalanCollector("https://bop.diba.cat/butlleti-del-dia", "BOPB"),
  bop_tarragona_sumario: catalanCollector("https://aplicacions.dipta.cat/bopt/web/butlleti-del-dia", "BOPT"),
  bopa_sumario: async () => {
    const origin = "https://miprincipado.asturias.es";
    return readAsturias(await fetchOfficial(origin + "/bopa/ultimos-boletines?p_r_p_summaryLastBopa=true"), origin);
  },
  docm_sumario: async () => {
    const url = "https://docm.jccm.es/portaldocm/sumario.do";
    const response = await fetchOfficialResponse(url);
    return readDocm(await response.text(), response.url);
  },
  bopv_rss: async () => {
    const origin = "https://www.euskadi.eus";
    const response = await fetchOfficialResponse(origin + "/bopv2/datos/Ultimo.xml");
    return readBopv(new TextDecoder("windows-1252").decode(await response.arrayBuffer()), origin);
  },
  bop_coruna_sumario: async () => {
    const origin = "https://bop.dacoruna.gal";
    return readCoruna(await fetchOfficial(origin + "/bopportal/ultimoBoletin"), origin);
  },
  bop_cordoba_sumario: async () => {
    const origin = "https://bop.dipucordoba.es";
    return readCordoba(await fetchOfficial(origin + "/"), origin);
  },
  bop_lugo_sumario: async () => {
    const origin = "https://www.deputacionlugo.gal";
    return readLugo(await fetchOfficial(origin + "/boletin-oficial-da-provincia-de-lugo/ultimo-bop"), origin);
  },
  bop_jaen_sumario: async () => {
    const origin = "https://bop.dipujaen.es";
    const issues = jaenEditions(await fetchOfficial(origin + "/"), origin);
    const responses = await Promise.all(issues.map(async url => {
      const response = await fetchOfficialResponse(url);
      const html = new TextDecoder("windows-1252").decode(await response.arrayBuffer());
      return /id=['"]noBoletin['"]/i.test(html) ? null : readJaen(html, origin);
    }));
    if (responses.every(rows => rows === null)) throw new Error("No se encontró una edición reciente del BOP de Jaén");
    return responses.flatMap(rows => rows ?? []);
  },
  bop_pontevedra_sumario: async () => {
    const origin = "https://boppo.depo.gal";
    const issues = pontevedraEditions(await fetchOfficial(origin + "/es"), origin);
    return (await Promise.all(issues.map(async url => readPontevedra(await fetchOfficial(url), origin)))).flat();
  },
  boja_atom: async () => {
    const records = readBojaFeed(await fetchOfficial("https://www.juntadeandalucia.es/boja/distribucion/s53.xml"));
    const verified = [];
    for (let start = 0; start < records.length; start += 8) {
      const batch = records.slice(start, start + 8);
      verified.push(...await Promise.all(batch.map(async record => verifyBojaArticle(record, await fetchOfficial(record.url)))));
    }
    return verified;
  },
  bocm_rss: async () => readBocmFeed(await fetchOfficial("https://www.bocm.es/ultimo-boletin.xml")),
  bocyl_rss: async feed => {
    if (typeof feed !== "string" || feed.length > 1_000_000) throw new Error("Falta el RSS oficial recibido por Supabase");
    return readBocylFeed(feed);
  },
  boc_rss: async () => readBocFeed(await fetchOfficial("https://www.gobiernodecanarias.org/boc/feeds/capitulo/autoridades_personal_oposiciones.rss")),
  dog_rss: async () => readDogFeed(await fetchOfficial("https://www.xunta.gal/diario-oficial-galicia/rss/Seccion7_gl.rss")),
  doe_sumario: async () => {
    const issues = doeIssues(await fetchOfficial("https://doe.juntaex.es/")).slice(0, 5);
    const batches = await Promise.all(issues.map(async issue => readDoeIssue(await fetchOfficial(issue), issue)));
    return batches.flat();
  },
  bop_avila_rss: async () => readAvilaFeed(await fetchOfficial("https://www.diputacionavila.es/bop/rss.xml")),
  bocce_sumario_pdf: async () => {
    const base = "https://www.ceuta.es";
    const issues = ceutaIssueLinks(await fetchOfficial(`${base}/ceuta/documentos/`)).slice(0, 2);
    const { getDocumentProxy } = await import("npm:unpdf@2.2.3");
    const records = [];
    for (const issue of issues) {
      const page = await fetchOfficial(`${base}${issue.path}?Itemid=`);
      const pdf = base + ceutaPdfPath(page, issue.issue, issue.date);
      const response = await fetchOfficialResponse(pdf);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.byteLength > 12_000_000 || new TextDecoder().decode(bytes.slice(0, 5)) !== "%PDF-") {
        throw new Error("El fichero de la edición del BOCCE no es un PDF válido");
      }
      const document = await getDocumentProxy(bytes, { isEvalSupported: false });
      try {
        const pages = [];
        for (let pageNumber = 1; pageNumber <= Math.min(3, document.numPages); pageNumber++) {
          const text = await (await document.getPage(pageNumber)).getTextContent();
          pages.push(text.items.map(item => item.str ?? "").join(" "));
        }
        records.push(...readCeutaSummary(pages, { ...issue, pdf }));
      } finally {
        await document.cleanup?.();
      }
    }
    return records;
  },
  bome_sumario: async () => {
    const base = "https://bomemelilla.es";
    const paths = bomeIssues(await fetchOfficial(base)).slice(0, 8);
    return (await Promise.all(paths.map(async path => readBomeIssue(await fetchOfficial(base + path), path)))).flat();
  },
};

async function rpc(name, input) {
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !key) throw new Error("Configuración de Supabase incompleta");
  const response = await fetch(`${url}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Supabase rechazó ${name} (HTTP ${response.status})`);
  return response.json();
}

Deno.serve(async request => {
  if (request.method !== "POST") return Response.json({ error: "Método no permitido" }, { status: 405 });
  const token = request.headers.get("x-opposition-worker-token") ?? "";
  if (!/^[0-9a-f]{64}$/.test(token)) return Response.json({ error: "No autorizado" }, { status: 401 });

  let method;
  try {
    if (!(await rpc("opposition_territorial_authorize", { worker_token: token }))) {
      return Response.json({ error: "No autorizado" }, { status: 401 });
    }
    const body = await request.json().catch(() => null);
    if (!body || typeof body.method !== "string" || !Object.prototype.hasOwnProperty.call(collectors, body.method)) {
      return Response.json({ error: "Fuente no reconocida" }, { status: 400 });
    }
    const sourceMethod = body.method;
    method = sourceMethod;
    const records = await collectors[sourceMethod](body.officialFeed);
    if (records.length > 400) throw new Error("La fuente supera el tamaño esperado");

    if (body.verify === true) {
      return Response.json({ ok: true, method, verified: records.length, latest: records.map(r => r.date).sort().at(-1) ?? null });
    }
    const result = await rpc("opposition_territorial_capture", { source_method: method, records });
    return Response.json({ ok: true, method, ...result });
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : "Error consultando la fuente oficial";
    if (method) await rpc("opposition_territorial_failure", { source_method: method, failure: message }).catch(() => undefined);
    return Response.json({ ok: false, method, error: message }, { status: 502 });
  }
});
