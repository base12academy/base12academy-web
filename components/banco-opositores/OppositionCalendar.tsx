"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { madridDate } from "@/lib/opposition-geography";
import styles from "@/app/banco-opositores/banco.module.css";

type CalendarCall = {
  id: string;
  slug: string;
  title: string;
  application_start: string | null;
  application_end: string | null;
  exam_date: string | null;
};

type PublishedExam = {
  id: string;
  event_date: string;
  event_title: string;
  official_url: string;
  call: { id: string; slug: string };
};

type CalendarData = {
  calls: CalendarCall[];
  publishedExams: PublishedExam[];
};

type CalendarResult = { month: string; territory: string } & ({ data: CalendarData; error?: never } | { data?: never; error: string });

type CalendarEvent = {
  key: string;
  date: string;
  label: string;
  slug: string;
  title: string;
  officialUrl: string | null;
};

const dates = [
  ["application_start", "Apertura de solicitudes"],
  ["application_end", "Fin de solicitudes"],
  ["exam_date", "Examen"],
] as const;

export default function OppositionCalendar({ territory }: { territory: string }) {
  const [month, setMonth] = useState(() => madridDate().slice(0, 7));
  const [result, setResult] = useState<CalendarResult | null>(null);

  function chooseMonth(value: string) {
    if (!/^20\d\d-(?:0[1-9]|1[012])$/.test(value) || value === month) return;
    setResult(null);
    setMonth(value);
  }

  function moveMonth(step: number) {
    const [year, index] = month.split("-").map(Number);
    chooseMonth(new Date(Date.UTC(year, index - 1 + step, 1)).toISOString().slice(0, 7));
  }

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ month, territory });
    fetch(`/api/banco-opositores/calendario?${params}`, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("No se pudo cargar la agenda.");
        return (await response.json()) as CalendarData;
      })
      .then(data => { if (!controller.signal.aborted) setResult({ month, territory, data }); })
      .catch((reason: Error) => { if (!controller.signal.aborted) setResult({ month, territory, error: reason.message }); });
    return () => controller.abort();
  }, [month, territory]);

  const current = result?.month === month && result.territory === territory ? result : null;
  const calendar = current?.data;
  const error = current?.error;
  const publishedExams = calendar?.publishedExams ?? [];
  const events = (calendar?.calls ?? []).flatMap(call => dates.flatMap<CalendarEvent>(([key, label]) => {
    const date = call[key];
    if (!date?.startsWith(month) || (key === "exam_date" && publishedExams.some(
      exam => exam.call.id === call.id && exam.event_date === date,
    ))) return [];
    return [{ key: `${call.id}-${key}`, date, label, slug: call.slug, title: call.title, officialUrl: null }];
  }));
  events.push(...publishedExams.map(exam => ({
    key: exam.id, date: exam.event_date, label: "Examen", slug: exam.call.slug,
    title: exam.event_title, officialUrl: exam.official_url,
  })));
  events.sort((a, b) => a.date.localeCompare(b.date) || a.title.localeCompare(b.title));

  return (
    <section className={styles.searchPanel} aria-labelledby="calendar-heading">
      <h2 id="calendar-heading">Calendario oficial</h2>
      <div className={styles.calendarNavigation}>
        <button className={styles.outlineButton} type="button" onClick={() => moveMonth(-1)}>Mes anterior</button>
        <label>Mes <input type="month" value={month} onChange={event => chooseMonth(event.target.value)} /></label>
        <button className={styles.outlineButton} type="button" onClick={() => moveMonth(1)}>Mes siguiente</button>
      </div>
      {error && <p role="alert">{error}</p>}
      {!error && !calendar && <p role="status">Cargando fechas oficiales…</p>}
      {calendar && (events.length ? (
        <ul className={styles.calendarEvents}>{events.map(({ key, date, label, slug, title, officialUrl }) => (
          <li key={key}>
            <time dateTime={date}>{date.split("-").reverse().join("/")}</time>
            <span>{label}</span>
            <Link href={`/banco-opositores/convocatoria/${slug}`}>{title}</Link>
            {officialUrl && <> · <a href={officialUrl} target="_blank" rel="noopener noreferrer">Publicación oficial</a></>}
          </li>
        ))}</ul>
      ) : <p>No hay fechas oficiales registradas para este mes.</p>)}
    </section>
  );
}
