import { NextResponse } from "next/server";
import { publicCallFields, type OppositionCall } from "@/lib/oppositions";
import { oppositionTerritories } from "@/lib/opposition-geography";
import { getSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const stopWords = new Set([
  "estoy", "quiero", "preparando", "preparar", "oposicion", "oposiciones",
  "para", "como", "otras", "puede", "pueden", "interesar", "interesan",
  "tengo", "vivo", "busco", "unas", "unos", "esta", "este", "del", "las",
  "los", "una", "con", "por", "que", "me", "en", "de", "y", "o",
]);

function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ]+/g, " ")
    .trim();
}

function tokens(value: string) {
  return new Set(
    normalize(value)
      .split(/\s+/)
      .filter((word) => word.length >= 3 && !stopWords.has(word))
  );
}

function sharedWords(left: Set<string>, right: Set<string>) {
  return [...left].filter((word) => right.has(word));
}

function resolveScope(territory: string) {
  const query = normalize(territory);
  for (const [name, provinces] of oppositionTerritories) {
    if (normalize(name) === query) return { column: "territory", names: [name] };
    for (const province of provinces.split("|").filter(Boolean)) {
      const aliases = province.split("/");
      if (aliases.some((alias) => normalize(alias) === query)) {
        return { column: "province", names: aliases };
      }
    }
  }
  if (query === "espana" || query === "estado") return { column: "territory", names: ["España", "Estado"] };
  return null;
}

async function findCandidates(goalTokens: Set<string>, scope: ReturnType<typeof resolveScope>) {
  const searchTerms = [...goalTokens].slice(0, 12);
  if (!searchTerms.length) return [];
  const supabase = getSupabase();
  const result = scope
    ? await supabase.from("opposition_calls")
        .select(publicCallFields)
        .eq("active", true)
        .in(scope.column, scope.names)
        .or(searchTerms.flatMap((term) => ["title", "organisation", "specialty", "summary"]
          .map((column) => `${column}.ilike.%${term}%`)).join(","))
        .order("publication_date", { ascending: false })
        .order("id")
        .limit(120)
    : await supabase.rpc("opposition_orientation_candidates", { search_terms: searchTerms });
  if (result.error) throw result.error;
  return (result.data ?? []) as unknown as OppositionCall[];
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      preparation?: string;
      territory?: string;
      group?: string;
      qualification?: string;
    };
    const preparation = typeof body?.preparation === "string" ? body.preparation.trim().slice(0, 180) : "";
    const territory = typeof body?.territory === "string" ? body.territory.trim().slice(0, 80) : "";
    const group = typeof body?.group === "string" ? body.group.trim().slice(0, 30) : "";

    if (preparation.length < 3) {
      return NextResponse.json(
        { error: "Cuéntame qué oposición o tipo de plaza estás preparando." },
        { status: 400 }
      );
    }

    const goalTokens = tokens(preparation);
    const scope = territory ? resolveScope(territory) : null;
    const candidates = await findCandidates(goalTokens, scope);
    const normalizedTerritory = normalize(territory);
    const normalizedGroup = normalize(group);

    const ranked = candidates
      .map((call) => {
        const callTokens = tokens(
          [call.title, call.specialty, call.organisation, call.administration, scope ? call.summary : null].filter(Boolean).join(" ")
        );
        const shared = sharedWords(goalTokens, callTokens);
        const sameTerritory = Boolean(scope || (normalizedTerritory
          && [call.territory, call.province, call.locality].some((value) => value && normalize(value) === normalizedTerritory)));
        const sameGroup = Boolean(
          normalizedGroup && normalize(call.group_category ?? "") === normalizedGroup
        );
        const score = shared.length * 8 + (sameTerritory ? 4 : 0) + (sameGroup ? 3 : 0);
        const reasons = [
          shared.length ? `Coincide en: ${shared.slice(0, 4).join(", ")}` : null,
          sameTerritory ? `Coincide con el territorio ${territory}` : null,
          sameGroup ? `Coincide con el grupo ${group}` : null,
          shared.length ? null : "Coincide con términos relacionados con la preparación",
        ].filter(Boolean) as string[];

        return { call, score, reasons, sameTerritory, termMatches: shared.length };
      })
      .filter((item) => !territory || item.sameTerritory);

    const completeMatches = goalTokens.size > 1
      ? ranked.filter((item) => item.termMatches === goalTokens.size)
      : [];
    const recommendations = (completeMatches.length ? completeMatches : ranked)
      .sort((a, b) => b.score - a.score || b.call.publication_date.localeCompare(a.call.publication_date))
      .slice(0, 5)
      .map(({ call, score, reasons }) => ({
        id: call.id,
        slug: call.slug,
        title: call.title,
        organisation: call.organisation,
        territory: call.territory,
        group: call.group_category,
        publicationDate: call.publication_date,
        matchedTerms: score,
        reasons,
        officialUrl: call.official_url,
        base12CourseSlug: call.base12_course_slug,
      }));

    return NextResponse.json({
      answer: recommendations.length
        ? "He comparado tu objetivo con convocatorias oficiales ya publicadas. Estas son las coincidencias verificables más próximas. Revisa siempre la ficha y la fuente oficial antes de decidir."
        : "No encuentro ahora una coincidencia suficientemente respaldada por las convocatorias oficiales cargadas. Puedes ampliar el territorio o describir la plaza de otra forma; no voy a inventar una compatibilidad.",
      recommendations,
      qualificationNote: body.qualification
        ? "Comprueba la titulación exigida en las bases de cada convocatoria."
        : null,
    });
  } catch (error) {
    console.error("Error en Fernando para Banco de Opositores", error);
    return NextResponse.json(
      { error: "Fernando no puede consultar ahora las convocatorias oficiales." },
      { status: 500 }
    );
  }
}
