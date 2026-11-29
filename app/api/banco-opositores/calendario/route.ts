import { NextRequest, NextResponse } from "next/server";
import { oppositionTerritories } from "@/lib/opposition-geography";
import { getSupabase } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const month = request.nextUrl.searchParams.get("month") ?? "";
  const territory = request.nextUrl.searchParams.get("territory") ?? "";
  if (!/^20\d\d-(?:0[1-9]|1[012])$/.test(month)) {
    return NextResponse.json({ error: "Mes no válido." }, { status: 400 });
  }
  const [year, monthNumber] = month.split("-").map(Number);
  const start = `${month}-01`;
  const end = new Date(Date.UTC(year, monthNumber, 1)).toISOString().slice(0, 10);
  const supabase = getSupabase();

  const fields = ["application_start", "application_end", "exam_date"];
  let query = supabase.from("opposition_calls")
    .select("id,slug,title,application_start,application_end,exam_date")
    .eq("active", true)
    .neq("status", "anulada")
    .or(fields.map(field => `and(${field}.gte.${start},${field}.lt.${end})`).join(","))
    .order("id");
  let notices = supabase.from("opposition_publications")
    .select("id,event_date,event_title,official_url,call:opposition_calls!inner(id,slug)")
    .gte("event_date", start)
    .lt("event_date", end)
    .eq("call.active", true)
    .neq("call.status", "anulada")
    .order("event_date")
    .order("id");
  if (territory === "España" || oppositionTerritories.some(([name]) => name === territory)) {
    query = query.eq("territory", territory);
    notices = notices.eq("call.territory", territory);
  }
  const [calls, exams] = await Promise.all([query, notices]);
  if (calls.error || exams.error) return NextResponse.json({ error: "No se pudo cargar el calendario." }, { status: 500 });
  return NextResponse.json({ calls: calls.data ?? [], publishedExams: exams.data ?? [] });
}
