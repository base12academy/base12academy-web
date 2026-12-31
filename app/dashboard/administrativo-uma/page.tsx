import index from "@/lib/oppositions/administrativo-uma/index.json";
import SharedOppositionCourse from "@/components/SharedOppositionCourse";
export default function Page(){return <SharedOppositionCourse index={index} materialsHref="/dashboard/administrativo-uma/materiales" materialsLabel="Guía y recursos del curso"/>;}
