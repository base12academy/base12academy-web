const initialUpdate = "2026-11-25";

const updatesByCourse: Readonly<Record<string, string>> = {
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
    <span style={{
      display: "block",
      width: "fit-content",
      maxWidth: "100%",
      boxSizing: "border-box",
      marginBlock: "0.75rem",
      padding: "0.5rem 0.8rem",
      borderInlineStart: "4px solid #197258",
      borderRadius: "4px",
      backgroundColor: "#eaf6f0",
      color: "#173f34",
      fontSize: "1rem",
      lineHeight: 1.5,
    }}>
      Última actualización del curso · <time dateTime={date} style={{ fontWeight: 700 }}>{dateFormat.format(new Date(date))}</time>
    </span>
  );
}
