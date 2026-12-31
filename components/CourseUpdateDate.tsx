const initialUpdate = "2026-11-25";

const updatesByCourse: Readonly<Record<string, string>> = {
  "administrativo-uma": "2026-12-31",
  "administrativo-estado": "2026-11-28",
  "auxiliar-administrativo-estado": "2026-11-28",
  "tecnico-auxiliar-informatica-estado": "2026-11-28",
};

const dateFormat = new Intl.DateTimeFormat("es-ES", {
  dateStyle: "long",
  timeZone: "UTC",
});

export default function CourseUpdateDate({ slug }: { slug: string }) {
  const date = Object.hasOwn(updatesByCourse, slug) ? updatesByCourse[slug] : initialUpdate;

  return (
    <small style={{ display: "block", marginBlock: "0.5rem", fontSize: "0.875rem" }}>
      Última actualización del curso · <time dateTime={date} style={{ fontWeight: 700 }}>{dateFormat.format(new Date(date))}</time>
    </small>
  );
}
