"use client";

import CourseUpdateDate from "@/components/CourseUpdateDate";
import { healthOppositions } from "@/lib/oppositions/health-catalog";
import ClassAvailabilityRequestForm from "@/components/ClassAvailabilityRequestForm";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import officeProgram from "../lib/ofimatica-content.json";
import ClassBookingCalendar from "./ClassBookingCalendar";
import RecommendedBadge from "./RecommendedBadge";
import { isPeriodicTableIncludedPlan } from "@/lib/chemistry/periodic-table-product";
import { supabase } from "@/lib/supabaseClient";
import { bundledOppositionEnrollment } from "@/lib/haciendas-universidades";
import testStyles from "./TestOpo12.module.css";
import { TEST_PRICE, testCoursePath } from "@/lib/test-opo12/catalog";
import tehaloStyles from "./TehaloOppositionCard.module.css";
import TehaloConfigurator from "./tehalo-opositores/TehaloConfigurator";

type Family = "Tropa y Marinería" | "Clases Online" | "Oposiciones" | "Cursos Online" | "Bachillerato y PAU";
type Course = { family: Family; name: string; region?: string };
type Plan = { name: string; price: string; detail: string; includes: string[] };
type EnrollmentAccess = {
  course_slug: string;
  plan_slug: string;
  status: string;
  starts_at: string;
  expires_at: string | null;
};

const BUNDLED_OPPOSITION_SLUGS = {
  "Administrativos Haciendas Locales": "administrativos-haciendas-locales",
  "Auxiliares Administrativos Haciendas Locales": "auxiliares-haciendas-locales",
  "Administrativos de Universidades": "administrativos-universidades",
  "Auxiliares Administrativos de Universidades": "auxiliares-universidades",
} as const;

const familyLabels: Record<Family, string> = {"Oposiciones":"Oposiciones - Test","Bachillerato y PAU":"Bachillerato - PAU","Clases Online":"Clases de apoyo","Cursos Online":"Cursos","Tropa y Marinería":"Tropa y Marinería"};
const healthCourses = Object.entries(healthOppositions);

const recentOppositionSlugs: Record<string, string> = {
  "Administrativo C1 de la Universidad de Málaga":"administrativo-uma",
  "Agentes de la Hacienda Pública": "agentes-hacienda-publica",
  "Auxilio Judicial": "auxilio-judicial",
  "Tramitación Procesal y Administrativa": "tramitacion-procesal",
  "Policía Nacional · Escala Básica": "policia-nacional-escala-basica",
  "Guardia Civil · Cabos y Guardias": "guardia-civil-cabos-guardias"
};

const COURSE_ACCESS: Record<string,{slug:string;href:string}> = {
  ...Object.fromEntries(Object.entries(recentOppositionSlugs).map(([name, slug]) => [name, {slug, href: `/dashboard/${slug}`}])),
  ...Object.fromEntries(healthCourses.map(([slug, course]) => [course.title, { slug, href: `/dashboard/${slug}` }])),
  ...Object.fromEntries(Object.entries(BUNDLED_OPPOSITION_SLUGS)
    .map(([name, slug]) => [name, { slug, href: `/dashboard/haciendas-universidades/${slug}` }])),
  "Historia de España": { slug:"historia-espana", href:"/dashboard/historia-espana" },
  "Historia de la Filosofía": { slug:"historia-filosofia", href:"/dashboard/filosofia" },
  "Matemáticas II": { slug:"matematicas-ii", href:"/dashboard/matematicas-ii" },
  "Matemáticas Aplicadas a las CCSS": { slug:"matematicas-aplicadas-ccss", href:"/dashboard/matematicas-aplicadas-ccss" },
  "Competencias y Productividad Digital, Ofimática e IA": { slug:"ofimatica", href:"/dashboard/ofimatica" },
  "Administrativo de la Junta de Andalucía": { slug:"administrativo-ja", href:"/dashboard/administrativo-ja" },
  "Auxiliar Administrativo de la Junta de Andalucía": { slug:"auxiliar-administrativo-ja", href:"/dashboard/auxiliar-administrativo-ja" },
  "Administrativo del Estado": { slug:"administrativo-estado", href:"/dashboard/administrativo-estado" },
  "Auxiliar Administrativo del Estado": { slug:"auxiliar-administrativo-estado", href:"/dashboard/auxiliar-administrativo-estado" },
  "Celador del Servicio Andaluz de Salud": { slug:"celador-sas", href:"/dashboard/celador-sas" },
  "Administrativo del Servicio Andaluz de Salud": { slug:"administrativo-sas", href:"/dashboard/administrativo-sas" },
  "Auxiliar Administrativo del Servicio Andaluz de Salud": { slug:"auxiliar-administrativo-sas", href:"/dashboard/auxiliar-administrativo-sas" },
  "Administrativo de la Seguridad Social": { slug:"administrativo-seguridad-social", href:"/dashboard/administrativo-seguridad-social" },
  "Auxiliar Administrativo de la Seguridad Social": { slug:"auxiliar-administrativo-seguridad-social", href:"/dashboard/auxiliar-administrativo-seguridad-social" },
  "Administrativo de la Comunidad de Madrid": { slug:"administrativo-comunidad-madrid", href:"/dashboard/administrativo-comunidad-madrid" },
  "Auxiliar Administrativo de la Comunidad de Madrid": { slug:"auxiliar-administrativo-comunidad-madrid", href:"/dashboard/auxiliar-administrativo-comunidad-madrid" },
  "Administrativo del SERMAS": { slug:"administrativo-sermas", href:"/dashboard/administrativo-sermas" },
  "Auxiliar Administrativo del SERMAS": { slug:"auxiliar-administrativo-sermas", href:"/dashboard/auxiliar-administrativo-sermas" },
  "Administrativo de la Generalitat Valenciana": { slug:"administrativo-generalitat-valenciana", href:"/dashboard/administrativo-generalitat-valenciana" },
  "Auxiliar Administrativo de la Generalitat Valenciana": { slug:"auxiliar-administrativo-generalitat-valenciana", href:"/dashboard/auxiliar-administrativo-generalitat-valenciana" },
  "Administrativo del Sistema Valenciano de Salud": { slug:"administrativo-sanidad-valenciana", href:"/dashboard/administrativo-sanidad-valenciana" },
  "Técnico Auxiliar de Informática del Estado": { slug:"tecnico-auxiliar-informatica-estado", href:"/dashboard/tecnico-auxiliar-informatica-estado" },
  "Ayudantes de Instituciones Penitenciarias": { slug:"ayudantes-instituciones-penitenciarias", href:"/dashboard/ayudantes-instituciones-penitenciarias" },
  "Tropa y Marinería": { slug:"tropa-y-marineria", href:"/dashboard/tropa-y-marineria" },
};

const PURCHASABLE_OPPOSITION_NAMES = new Set<string>([
  "Administrativo C1 de la Universidad de Málaga",
  ...healthCourses.map(([, course]) => course.title),
  ...Object.entries(BUNDLED_OPPOSITION_SLUGS)
    .filter(([, slug]) => bundledOppositionEnrollment[slug])
    .map(([name]) => name),
  "Administrativo de la Junta de Andalucía",
  "Auxiliar Administrativo de la Junta de Andalucía",
  "Administrativo del Estado",
  "Auxiliar Administrativo del Estado",
  "Administrativo de la Comunidad de Madrid",
  "Auxiliar Administrativo de la Comunidad de Madrid",
  "Administrativo de la Seguridad Social",
  "Auxiliar Administrativo de la Seguridad Social",
  "Administrativo del Servicio Andaluz de Salud",
  "Auxiliar Administrativo del Servicio Andaluz de Salud",
  "Celador del Servicio Andaluz de Salud",
  "Administrativo del SERMAS",
  "Auxiliar Administrativo del SERMAS",
  "Administrativo de la Generalitat Valenciana",
  "Auxiliar Administrativo de la Generalitat Valenciana",
  "Administrativo del Sistema Valenciano de Salud",
  "Técnico Auxiliar de Informática del Estado",
  "Ayudantes de Instituciones Penitenciarias",
]);

const officePresentationMedia: Record<string, { videoUrl: string; videoPoster: string }> = {
  "Competencias digitales": {
    videoUrl: "/videos/competencias-digitales-presentacion.mp4",
    videoPoster: "/images/posters/competencias-digitales.png",
  },
  "Ofimática": {
    videoUrl: "/videos/ofimatica-presentacion.mp4",
    videoPoster: "/images/posters/ofimatica.png",
  },
  "Productividad Digital e IA": {
    videoUrl: "/videos/productividad-digital-ia-presentacion.mp4",
    videoPoster: "/images/posters/productividad-digital-ia.png",
  },
};

const bachillerato = [
  "Historia de España",
  "Historia de la Filosofía",
  "Matemáticas II",
  "Matemáticas Aplicadas a las CCSS",
  "Lengua y Literatura",
  "Física",
  "Química",
];

const bachilleratoWithoutPremium = new Set([
  "Matemáticas II",
  "Matemáticas Aplicadas a las CCSS",
  "Lengua y Literatura",
  "Física",
  "Química",
]);

const bachilleratoUpdating = new Set(["Física", "Química"]);

const online = [
  "Competencias y Productividad Digital, Ofimática e IA",
  "Protocolo Institucional",
  "Protocolo Social y Empresarial",
  "Gestión Eficaz del Tiempo para Profesionales y Empresarios",
];

const tropa = [
  "Tropa y Marinería",
];

const clasesOnline = [
  "Historia · Universidad",
  "Historia y Filosofía · ESO y Bachillerato",
  "Solicitud de clases · Otras asignaturas",
];

const celadorChguv = healthOppositions["celador-chguv-co32-24"].title;

const oposiciones = [
  ["Universidad de Málaga", "Administrativo C1 de la Universidad de Málaga"],
  ["Hacienda", "Agentes de la Hacienda Pública"],
  ["Justicia", "Auxilio Judicial"],
  ["Justicia", "Tramitación Procesal y Administrativa"],
  ["Fuerzas y Cuerpos de Seguridad", "Policía Nacional · Escala Básica"],
  ["Fuerzas y Cuerpos de Seguridad", "Guardia Civil · Cabos y Guardias"],
  ["Haciendas Locales", "Administrativos Haciendas Locales"],
  ["Haciendas Locales", "Auxiliares Administrativos Haciendas Locales"],
  ["Universidades", "Administrativos de Universidades"],
  ["Universidades", "Auxiliares Administrativos de Universidades"],
  ["Andalucía", "Administrativo de la Junta de Andalucía"],
  ["Andalucía", "Auxiliar Administrativo de la Junta de Andalucía"],
  ["Andalucía", "Administrativo del Servicio Andaluz de Salud"],
  ["Andalucía", "Auxiliar Administrativo del Servicio Andaluz de Salud"],
  ["Andalucía", "Celador del Servicio Andaluz de Salud"],
  ["Andalucía", "Telefonista del Servicio Andaluz de Salud"],
  ["Madrid", "Administrativo de la Comunidad de Madrid"],
  ["Madrid", "Auxiliar Administrativo de la Comunidad de Madrid"],
  ["Madrid", "Administrativo del SERMAS"],
  ["Madrid", "Auxiliar Administrativo del SERMAS"],
  ["Madrid", "Celador del SERMAS"],
  ["Comunidad Valenciana", "Administrativo de la Generalitat Valenciana"],
  ["Comunidad Valenciana", "Auxiliar Administrativo de la Generalitat Valenciana"],
  ["Comunidad Valenciana", "Administrativo del Sistema Valenciano de Salud"],
  ["Comunidad Valenciana", healthOppositions["auxiliar-administrativo-chguv-co34-24"].title],
  ["Comunidad Valenciana", celadorChguv],
  ["Estado", "Administrativo del Estado"],
  ["Estado", "Auxiliar Administrativo del Estado"],
  ["Estado", "Administrativo de la Seguridad Social"],
  ["Estado", "Auxiliar Administrativo de la Seguridad Social"],
  ["Estado", "Técnico Auxiliar de Informática del Estado"],
  ["Estado", "Ayudantes de Instituciones Penitenciarias"],
] as const;

const allCourses: Course[] = [
  ...tropa.map((name) => ({ family: "Tropa y Marinería" as const, name })),
  ...clasesOnline.map((name) => ({ family: "Clases Online" as const, name })),
  ...oposiciones.map(([region, name]) => ({ family: "Oposiciones" as const, name, region })),
  ...online.map((name) => ({ family: "Cursos Online" as const, name })),
  ...bachillerato.map((name) => ({ family: "Bachillerato y PAU" as const, name })),
];

function plansFor(course: Course): Plan[] {
  if(course.name==="Administrativo C1 de la Universidad de Málaga")return [
    {name:"Esencial",price:"149 €",detail:"Preparación UMA · 12 meses",includes:["30 temas: 28 de legislación y 2 de Word/Excel 2024","280 comprobaciones con explicación","Glosario de 281 términos y 150 preguntas cerradas para Rocío"]},
    {name:"Estándar",price:"299 €",detail:"Banco y entrenamiento UMA · 12 meses",includes:["Todo lo incluido en Esencial","Banco de 1.400 preguntas: 50 por tema del primer ejercicio","Tres simulacros de 100 preguntas y 5 reservas","Tres prácticas de Word y Excel con soluciones","Historial y acompañamiento de Rocío y Fernando"]},
    {name:"Premium",price:"599 €",detail:"Preparación ampliada UMA · 12 meses",includes:["Todo lo incluido en Estándar","Laboratorio adicional de Word y Excel","Plan individual y registro de progreso"]},
  ];
  if (course.name === "Ayudantes de Instituciones Penitenciarias") return [
    { name: "Esencial", price: "149 €", detail: "Preparación a tu ritmo · 12 meses", includes: ["Temario de 50 temas con explicaciones", "Glosario de 157 términos", "10 preguntas de comprobación por tema", "Preguntas cerradas y abiertas a Rocío"] },
    { name: "Estándar", price: "299 €", detail: "Estudio y entrenamiento · 12 meses", includes: ["Todo lo incluido en Esencial", "Banco de 50 preguntas por tema (2.500 preguntas)", "10 simulacros completos de 120 preguntas", "80 supuestos prácticos de 5 preguntas", "Simulacros aleatorios de 20 preguntas", "Historial y progresión de resultados", "Acompañamiento de Rocío y Fernando"] },
    { name: "Premium", price: "599 €", detail: "Seguimiento humano semanal · 12 meses", includes: ["Todo lo incluido en Estándar", "Plan de estudio personalizado", "Revisión prioritaria del progreso", "Tutoría humana individual de 30 minutos cada semana", "Calendario de reserva modificable"] },
  ];
  if (course.name === "Matemáticas Aplicadas a las CCSS") {
    return [
      {
        name: "Esencial",
        price: "249 €",
        detail: "Bachillerato · explicación y entrenamiento",
        includes: [
          "44 explicaciones construidas desde problemas y procedimientos",
          "44 vídeos explicativos paso a paso",
          "Preguntas de Rocío y comprobaciones por explicación",
          "Glosario operativo",
          "Apoyo Inteligente con Rocío y Fernando",
          "Sin entrenamiento específico PAU",
        ],
      },
      {
        name: "Estándar",
        price: "299 €",
        detail: "Bachillerato + entrenamiento PAU",
        includes: [
          "Todo lo incluido en Esencial",
          "Banco PAU con problemas y soluciones",
          "Simulacros por comunidad autónoma",
          "Perfiles PAU territoriales",
          "Entrenamiento específico para la prueba",
          "Apoyo Inteligente con Rocío y Fernando",
        ],
      },
      {
        name: "PAU",
        price: "199 €",
        detail: "Entrenamiento específico PAU",
        includes: [
          "Banco PAU con problemas y soluciones",
          "Simulacros por comunidad autónoma",
          "Perfiles PAU territoriales",
          "Práctica de procedimientos y decisiones de examen",
          "Apoyo Inteligente",
          "Sin añadir un temario paralelo",
        ],
      },
    ];
  }

  if (course.family === "Bachillerato y PAU") {
    const plans = [
      { name: "Esencial", price: "249 €", detail: "Comprende y domina 2.º de Bachillerato", includes: ["Curso completo y temario estructurado", "Vídeos explicativos y texto de cada contenido", "Pruebas tipo test", "Banco de textos, imágenes y recursos", "Asistente virtual de apoyo", "Sin entrenamiento específico PAU"] },
      { name: "Estándar", price: "299 €", detail: "Bachillerato más entrenamiento PAU", includes: ["Todo lo incluido en Esencial", "Preparación específica para la PAU", "Pruebas tipo test y de desarrollo", "Banco de textos, imágenes y modelos PAU", "Comprobaciones para avanzar por el temario", "Entrenamiento con método y seguridad"] },
      { name: "Premium", price: "399 €", detail: "Preparación avanzada y acompañamiento", includes: ["Todo lo incluido en Estándar", "Preparación PAU avanzada", "Más pruebas de desarrollo y recursos didácticos", "Banco ampliado de textos e imágenes", "Mentoría de apoyo", "Mayor seguimiento y exigencia académica"] },
      { name: "PAU", price: "199 €", detail: "Entrenamiento exclusivo para la prueba", includes: ["Preparación específica para la PAU", "Pruebas y modelos tipo PAU", "Banco de textos, imágenes y ejercicios", "Entrenamiento de respuestas de desarrollo", "Asistente virtual", "Mentoría de apoyo"] },
    ];

    const plansWithSubjectExtras = plans.map((plan) =>
      isPeriodicTableIncludedPlan(course.name, plan.name)
        ? {
            ...plan,
            includes: [
              ...plan.includes,
              "Tabla Periódica Interactiva incluida gratuitamente: 118 elementos, tendencias, comparación y Clara",
            ],
          }
        : plan,
    );

    return bachilleratoWithoutPremium.has(course.name)
      ? plansWithSubjectExtras.filter((plan) => plan.name !== "Premium")
      : plansWithSubjectExtras;
  }
  if (course.name === "Competencias y Productividad Digital, Ofimática e IA") {
    return [
      { name: "Competencias digitales", price: "49 €", detail: "Competencias digitales de uso habitual · Acceso durante 6 meses", includes: ["Entorno digital, Word, Excel, PowerPoint, Outlook, archivos, Internet, nube y PDF de uso habitual", "Prácticas, retos y comprobaciones para demostrar competencias", "Acompañamiento virtual con Profesora IA Rocío y Tutor IA Fernando", "Certificado Base12 de Competencias digitales tras completar el itinerario y demostrar las competencias exigidas"] },
      { name: "Ofimática", price: "119 €", detail: "Ofimática y herramientas profesionales · Acceso durante 9 meses", includes: ["Todo lo incluido en Competencias digitales", "Documentos y datos avanzados: formularios, Access, Power Query y Power BI funcional", "Colaboración estructurada, multimedia y automatizaciones sencillas", "Certificado Base12 de Ofimática tras completar el itinerario y demostrar las competencias exigidas"] },
      { name: "Productividad Digital e IA", price: "239 €", detail: "Automatización, productividad e IA aplicada · Acceso durante 12 meses", includes: ["Todo lo incluido en Ofimática", "Publicación y distribución de Power BI, flujos, aprobaciones y control operativo", "Automatización avanzada e inteligencia artificial integrada en procesos profesionales", "Certificado Base12 de Productividad Digital e IA tras completar el itinerario y demostrar las competencias exigidas"] },
    ];
  }
  if (course.name === "Tropa y Marinería") {
    return [
      {
        name: "Esencial",
        price: "139 €",
        detail: "Entrenamiento esencial · 14.000 preguntas",
        includes: [
          "14.000 preguntas de entrenamiento",
          "Acceso al itinerario Tropa y Marinería",
          "Rocío · Profesora IA",
          "Fernando · Tutor IA",
        ],
      },
      {
        name: "Operativa",
        price: "209 €",
        detail: "Entrenamiento ampliado · 21.000 preguntas",
        includes: [
          "21.000 preguntas de entrenamiento",
          "Acceso ampliado al itinerario Tropa y Marinería",
          "Rocío · Profesora IA",
          "Fernando · Tutor IA",
        ],
      },
      {
        name: "Integral",
        price: "279 €",
        detail: "Preparación completa · 28.000 preguntas",
        includes: [
          "28.000 preguntas de entrenamiento",
          "Acceso completo al itinerario Tropa y Marinería",
          "Rocío · Profesora IA",
          "Fernando · Tutor IA",
        ],
      },
    ];
  }

  if (course.name === "Historia · Universidad") {
    return [
      {
        name: "5 horas",
        price: "125 €",
        detail: "5 clases online de 1 hora · Historia universitaria",
        includes: [
          "5 horas de clases individuales online de Historia",
          "Reserva mediante agenda según disponibilidad",
          "Clases mediante Google Meet",
          "Classroom individual por alumno y asignatura",
          "WhatsApp de Base12 Academy para mensajería rápida",
          "Bono válido durante 2 meses desde la compra",
        ],
      },
      {
        name: "10 horas",
        price: "230 €",
        detail: "10 clases online de 1 hora · Historia universitaria",
        includes: [
          "10 horas de clases individuales online de Historia",
          "Reserva mediante agenda según disponibilidad",
          "Clases mediante Google Meet",
          "Classroom individual por alumno y asignatura",
          "WhatsApp de Base12 Academy para mensajería rápida",
          "Bono válido durante 2 meses desde la compra",
        ],
      },
      {
        name: "15 horas",
        price: "300 €",
        detail: "15 clases online de 1 hora · Historia universitaria",
        includes: [
          "15 horas de clases individuales online de Historia",
          "Reserva mediante agenda según disponibilidad",
          "Clases mediante Google Meet",
          "Classroom individual por alumno y asignatura",
          "WhatsApp de Base12 Academy para mensajería rápida",
          "Bono válido durante 2 meses desde la compra",
        ],
      },
      {
        name: "20 horas",
        price: "400 €",
        detail: "20 clases online de 1 hora · Historia universitaria",
        includes: [
          "20 horas de clases individuales online de Historia",
          "Reserva mediante agenda según disponibilidad",
          "Clases mediante Google Meet",
          "Classroom individual por alumno y asignatura",
          "WhatsApp de Base12 Academy para mensajería rápida",
          "Bono válido durante 2 meses desde la compra",
        ],
      },
    ];
  }

  if (course.name === "Historia y Filosofía · ESO y Bachillerato") {
    return [
      {
        name: "5 horas",
        price: "100 €",
        detail: "5 clases online de 1 hora · Historia y Filosofía",
        includes: [
          "5 horas para Historia y/o Filosofía",
          "4.º ESO, 1.º y 2.º de Bachillerato",
          "Reserva mediante agenda según disponibilidad",
          "Clases mediante Google Meet",
          "Classroom individual por alumno y asignatura",
          "WhatsApp de Base12 Academy para mensajería rápida",
          "Bono válido durante 2 meses desde la compra",
        ],
      },
      {
        name: "10 horas",
        price: "190 €",
        detail: "10 clases online de 1 hora · Historia y Filosofía",
        includes: [
          "10 horas para Historia y/o Filosofía",
          "4.º ESO, 1.º y 2.º de Bachillerato",
          "Reserva mediante agenda según disponibilidad",
          "Clases mediante Google Meet",
          "Classroom individual por alumno y asignatura",
          "WhatsApp de Base12 Academy para mensajería rápida",
          "Bono válido durante 2 meses desde la compra",
        ],
      },
      {
        name: "15 horas",
        price: "280 €",
        detail: "15 clases online de 1 hora · Historia y Filosofía",
        includes: [
          "15 horas para Historia y/o Filosofía",
          "4.º ESO, 1.º y 2.º de Bachillerato",
          "Reserva mediante agenda según disponibilidad",
          "Clases mediante Google Meet",
          "Classroom individual por alumno y asignatura",
          "WhatsApp de Base12 Academy para mensajería rápida",
          "Bono válido durante 2 meses desde la compra",
        ],
      },
      {
        name: "20 horas",
        price: "340 €",
        detail: "20 clases online de 1 hora · Historia y Filosofía",
        includes: [
          "20 horas para Historia y/o Filosofía",
          "4.º ESO, 1.º y 2.º de Bachillerato",
          "Reserva mediante agenda según disponibilidad",
          "Clases mediante Google Meet",
          "Classroom individual por alumno y asignatura",
          "WhatsApp de Base12 Academy para mensajería rápida",
          "Bono válido durante 2 meses desde la compra",
        ],
      },
    ];
  }

  if (course.name === "Solicitud de clases · Otras asignaturas") {
    return [
      {
        name: "Solicitud",
        price: "Consultar",
        detail: "Matemáticas, Lengua, Física y Química",
        includes: [
          "Matemáticas II",
          "Matemáticas Aplicadas a las CCSS",
          "Lengua y Literatura",
          "Física y Química",
          "Física",
          "Química",
          "Solicitud previa de disponibilidad",
          "La contratación se habilitará después de la confirmación de Base12 Academy",
        ],
      },
    ];
  }

  if (course.family === "Cursos Online") {
    return [
      { name: "Esencial", price: "69,90 €", detail: "Comprender los contenidos esenciales", includes: ["Todos los vídeos del programa", "Síntesis, claves y 2 comprobaciones por contenido", "Glosario y Profesor IA básico", "Sin casos, diagnóstico, proyecto ni mentoría", "Certificado de realización"] },
      { name: "Estándar", price: "119,90 €", detail: "Aplicar lo aprendido de forma autónoma", includes: ["Todo lo incluido en Esencial", "Desarrollo aplicado completo", "4 comprobaciones explicadas por contenido", "Casos y aplicaciones prácticas", "Diagnóstico final con mínimo del 70 %", "Proyecto autoguiado con rúbrica", "Certificado de aprovechamiento"] },
      { name: "Premium", price: "249,90 €", detail: "Aplicar con revisión y acompañamiento", includes: ["Todo lo incluido en Estándar", "Revisión humana completa del proyecto", "Comprobación posterior de los ajustes", "Una mentoría individual de 45 minutos", "Hasta 3 consultas breves sobre el proyecto", "Informe de fortalezas y prioridades de mejora", "Certificado Premium"] },
    ];
  }
  const oppositionPlans = [
    { name: "Esencial", price: "149 €", detail: "Preparación completa a tu ritmo · 12 meses", includes: ["Temario estructurado de la oposición", "Glosarios y cuadros de apoyo", "Fuentes oficiales vinculadas", "Un test de comprobación por tema", "Preguntas cerradas y abiertas a Rocío"] },
    { name: "Estándar", price: "299 €", detail: "Más práctica y entrenamiento · 12 meses", includes: ["Todo lo incluido en Esencial", "Banco de 50 preguntas por tema", "Simulacros de 20 preguntas aleatorias", "Historial y progresión de resultados", "Acompañamiento de Rocío y Fernando"] },
    { name: "Premium", price: "599 €", detail: "Seguimiento humano semanal · 12 meses", includes: ["Todo lo incluido en Estándar", "Plan de estudio personalizado", "Revisión prioritaria del progreso", "Tutoría humana individual de 30 minutos cada semana", "Calendario de reserva modificable"] },
  ];
  if (course.name === "Agentes de la Hacienda Pública") {
    return oppositionPlans.map(plan => plan.name === "Estándar"
      ? { ...plan, includes: plan.includes.map(item => item === "Banco de 50 preguntas por tema" ? "Banco de preguntas organizado en 32 temas" : item) }
      : plan);
  }
  const jaPremiumSimulationCourses = new Set([
    "Administrativo de la Junta de Andalucía",
    "Auxiliar Administrativo de la Junta de Andalucía",
  ]);
  if (jaPremiumSimulationCourses.has(course.name)) {
    return oppositionPlans.map((plan) => plan.name === "Premium"
      ? { ...plan, includes: [...plan.includes, "10 simulacros completos del curso, con corrección y explicaciones"] }
      : plan);
  }
  const health = healthCourses.find(([, item]) => item.title === course.name)?.[1];
  if (health) {
    return oppositionPlans.map(plan => {
      if (plan.name === "Esencial") return { ...plan, includes: [`Temario de ${health.themes} temas con explicaciones`, "Glosario y preguntas de Rocío", "Comprobación de 10 preguntas por tema"] };
      if (plan.name === "Estándar") return { ...plan, includes: [...plan.includes, `${health.standardModels} simulacros de entrenamiento con corrección`] };
      const extraModels = health.premiumModels - health.standardModels;
      return { ...plan, includes: [...plan.includes, ...(extraModels ? [`${extraModels} simulacros adicionales (${health.premiumModels} en total)`] : [])] };
    });
  }
  if (!Object.hasOwn(BUNDLED_OPPOSITION_SLUGS, course.name)) return oppositionPlans;
  return oppositionPlans.map(plan => ({
    ...plan,
    includes: [...plan.includes, "Un módulo autonómico de la comunidad que elijas, con normativa, instituciones, competencias y ejercicios."],
  }));
}

function isRecommendedPlan(course: Course, plan: Plan) {
  if (course.family === "Tropa y Marinería") return plan.name === "Operativa";

  if (
    course.name === "Historia · Universidad" ||
    course.name === "Historia y Filosofía · ESO y Bachillerato"
  ) {
    return plan.name === "10 horas";
  }

  if (course.family === "Oposiciones") return plan.name === "Estándar";

  if (course.name === "Competencias y Productividad Digital, Ofimática e IA") {
    return plan.name === "Ofimática";
  }

  if (course.family === "Cursos Online" || course.family === "Bachillerato y PAU") {
    return plan.name === "Estándar";
  }

  return false;
}

type CourseCatalogProps = { purchaseOnlySlug?: string; autoOpenPurchase?: boolean; purchasePlanSlug?: string };
function publicSlugFor(course: Course) {
  return COURSE_ACCESS[course.name]?.slug ?? course.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
export default function CourseCatalog({ purchaseOnlySlug, autoOpenPurchase = false, purchasePlanSlug }: CourseCatalogProps = {}) {
  const [family, setFamily] = useState<Family>("Oposiciones");
  const [search, setSearch] = useState("");
  const [course, setCourse] = useState<Course | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [marketing, setMarketing] = useState(false);
  const [immediateAccess, setImmediateAccess] = useState(false);
  const [withdrawalAcknowledged, setWithdrawalAcknowledged] = useState(false);
  const [presentationVideo, setPresentationVideo] = useState<string | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [classHoldReady, setClassHoldReady] = useState(false);
  const [enrollments, setEnrollments] = useState<EnrollmentAccess[]>([]);
  const [tehaloOpen, setTehaloOpen] = useState(false);
  const [tehaloStage, setTehaloStage] = useState<1 | 2>(1);

  const filtered = useMemo(
    () => allCourses.filter((item) => (item.family === family || (family === "Oposiciones" && item.family === "Tropa y Marinería")) && item.name.toLowerCase().includes(search.toLowerCase())),
    [family, search],
  );

  useEffect(() => {
    let alive = true;
    void (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (alive) setEnrollments([]);
        return;
      }
      const { data } = await supabase
        .from("course_enrollments")
        .select("course_slug,plan_slug,status,starts_at,expires_at")
        .eq("user_id", user.id)
        .in("status", ["active", "pending"]);
      if (alive) setEnrollments((data || []) as EnrollmentAccess[]);
    })();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const selectFamily = (event: Event) => {
      const selected = (event as CustomEvent<Family>).detail;
      if (!["Oposiciones", "Bachillerato y PAU", "Clases Online", "Tropa y Marinería", "Cursos Online"].includes(selected)) return;
      setFamily(selected === "Tropa y Marinería" ? "Oposiciones" : selected);
      setSearch("");
    };
    window.addEventListener("b12:select-family", selectFamily);
    return () => window.removeEventListener("b12:select-family", selectFamily);
  }, []);

  const selectedAccess = course ? COURSE_ACCESS[course.name] : undefined;
  const selectedEnrollment = selectedAccess
    ? enrollments.find((enrollment) => {
        if (enrollment.course_slug !== selectedAccess.slug) return false;
        const now = Date.now();
        const starts = Date.parse(enrollment.starts_at);
        const expires = enrollment.expires_at ? Date.parse(enrollment.expires_at) : null;
        return starts <= now && (expires === null || expires >= now);
      }) ?? null
    : null;

  const purchasableBachillerato =
    course?.family === "Bachillerato y PAU" &&
    (
      course.name === "Historia de España" ||
      course.name === "Historia de la Filosofía" ||
      course.name === "Matemáticas II" ||
      course.name === "Matemáticas Aplicadas a las CCSS"
    );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const families: Record<string, Family> = {
      oposiciones: "Oposiciones",
      bachillerato: "Bachillerato y PAU",
      clases: "Clases Online",
      tropa: "Oposiciones",
      cursos: "Cursos Online",
    };
    const requestedFamily = families[params.get("familia") ?? ""];
    if (requestedFamily) setFamily(requestedFamily);
    const requested = params.get("curso") ?? "";
    const requestedBono = params.get("bono") ?? "";
    const requestedNames: Record<string, string> = {
      "administrativo-uma":"Administrativo C1 de la Universidad de Málaga",
      ...Object.fromEntries(healthCourses.map(([slug, item]) => [slug, item.title])),
      "administrativos-universidades": "Administrativos de Universidades",
      "auxiliares-universidades": "Auxiliares Administrativos de Universidades",
      "administrativo-ja": "Administrativo de la Junta de Andalucía",
      "auxiliar-administrativo-ja": "Auxiliar Administrativo de la Junta de Andalucía",
      "auxiliar-administrativo-estado": "Auxiliar Administrativo del Estado",
      "administrativo-estado": "Administrativo del Estado",
      "celador-sas": "Celador del Servicio Andaluz de Salud",
      "administrativo-sas": "Administrativo del Servicio Andaluz de Salud",
      "auxiliar-administrativo-sas": "Auxiliar Administrativo del Servicio Andaluz de Salud",
      "administrativo-seguridad-social": "Administrativo de la Seguridad Social",
      "auxiliar-administrativo-seguridad-social": "Auxiliar Administrativo de la Seguridad Social",
      "administrativo-comunidad-madrid": "Administrativo de la Comunidad de Madrid",
      "auxiliar-administrativo-comunidad-madrid": "Auxiliar Administrativo de la Comunidad de Madrid",
      "clases-online-eso-bach": "Historia y Filosofía · ESO y Bachillerato",
      "clases-online-universidad": "Historia · Universidad",
      "clases-online-solicitud": "Solicitud de clases · Otras asignaturas",
      "historia-espana": "Historia de España",
      "historia-filosofia": "Historia de la Filosofía",
      "matematicas-ii": "Matemáticas II",
      "matematicas-aplicadas-ccss": "Matemáticas Aplicadas a las CCSS",
      quimica: "Química",
    };
    const requestedName = requestedNames[requested] ?? "";
    if (!requestedName) return;
    const requestedCourse = allCourses.find((item) => item.name === requestedName);
    if (requestedCourse) {
      setFamily(requestedCourse.family === "Tropa y Marinería" ? "Oposiciones" : requestedCourse.family);
      open(requestedCourse, requestedBono);
    }
  }, []);

  useEffect(() => {
    if (!purchaseOnlySlug || !autoOpenPurchase) return;
    const selectedCourse = allCourses.find((item) =>
      (item.family === "Oposiciones" || item.family === "Tropa y Marinería") && publicSlugFor(item) === purchaseOnlySlug
    );
    if (!selectedCourse) return;
    const selectedPlan = purchasePlanSlug
      ? plansFor(selectedCourse).find((item) => item.name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") === purchasePlanSlug)
      : undefined;
    open(selectedCourse);
    if (selectedPlan) setPlan(selectedPlan);
  }, [purchaseOnlySlug, autoOpenPurchase, purchasePlanSlug]);

  useEffect(() => {
    const purchasableClasses =
      course?.family === "Clases Online" &&
      course.name !== "Solicitud de clases · Otras asignaturas";

    if (!purchasableClasses) {
      setClassHoldReady(false);
      return;
    }

    const checkHold = () => {
      try {
        const raw =
          window.sessionStorage.getItem(
            "b12_class_booking_hold"
          );

        if (!raw) {
          setClassHoldReady(false);
          return;
        }

        const parsed = JSON.parse(raw) as {
          holdId?: unknown;
          holdToken?: unknown;
          expiresAt?: unknown;
        };

        const valid =
          typeof parsed.holdId === "string" &&
          parsed.holdId.length > 0 &&
          typeof parsed.holdToken === "string" &&
          parsed.holdToken.length > 0 &&
          typeof parsed.expiresAt === "string" &&
          Date.parse(parsed.expiresAt) > Date.now();

        setClassHoldReady(valid);

        if (!valid) {
          window.sessionStorage.removeItem(
            "b12_class_booking_hold"
          );
        }
      } catch {
        setClassHoldReady(false);
        window.sessionStorage.removeItem(
          "b12_class_booking_hold"
        );
      }
    };

    checkHold();

    const timer =
      window.setInterval(checkHold, 500);

    return () => {
      window.clearInterval(timer);
    };
  }, [course]);

  function open(item: Course, requestedBono = "") {
    const availablePlans = plansFor(item);
    const requestedHours = requestedBono.replace(/h$/i, "");
    const requestedPlan = requestedHours
      ? availablePlans.find((itemPlan) => itemPlan.name.startsWith(`${requestedHours} `))
      : undefined;

    setCourse(item);
    setPlan(requestedPlan ?? availablePlans[0]);
    setTerms(false);
    setPrivacy(false);
    setMarketing(false);
    setImmediateAccess(false);
    setWithdrawalAcknowledged(false);
  }

  async function checkout() {
    if (!course || !plan) return;

    const purchasableOpposition = course.family === "Oposiciones" && PURCHASABLE_OPPOSITION_NAMES.has(course.name);
    const purchasableClasses =
      course.family === "Clases Online" &&
      course.name !== "Solicitud de clases · Otras asignaturas";
    if (
      course.name !== "Competencias y Productividad Digital, Ofimática e IA" &&
      !purchasableOpposition &&
      !purchasableClasses &&
      !purchasableBachillerato
    ) {
      setCheckoutError("La matrícula online de este curso todavía no está disponible.");
      return;
    }

    if (!terms || !privacy || (immediateAccess && !withdrawalAcknowledged)) {
      setCheckoutError("Acepta primero los consentimientos obligatorios.");
      return;
    }

    const slugByPlan: Record<string, string> = {
      "Competencias digitales": "ofimatica-esencial",
      "Ofimática": "ofimatica-estandar",
      "Productividad Digital e IA": "ofimatica-premium",
    };

    const oppositionPrefix = purchasableOpposition ? (COURSE_ACCESS[course.name]?.slug ?? "") : "";
    const oppositionPlan = ({ Esencial: "esencial", "Estándar": "estandar", Premium: "premium" } as Record<string, string>)[plan.name];

    const bachilleratoPrefix = course.name === "Historia de España"
      ? "historia-espana"
      : course.name === "Historia de la Filosofía"
        ? "historia-filosofia"
        : course.name === "Matemáticas II"
          ? "matematicas-ii"
          : course.name === "Matemáticas Aplicadas a las CCSS"
            ? "matematicas-aplicadas-ccss"
            : "";
    const bachilleratoPlan = ({ Esencial: "esencial", "Estándar": "estandar", Premium: "premium", PAU: "pau" } as Record<string, string>)[plan.name];

    const classHours =
      purchasableClasses
        ? plan.name.match(/\d+/)?.[0] ?? ""
        : "";

    const classCourseSlug =
      purchasableClasses && classHours
        ? course.name.includes("Universidad")
          ? `clases-online-universidad-${classHours}h`
          : `clases-online-eso-bach-${classHours}h`
        : "";

    const courseSlug =
      slugByPlan[plan.name] ||
      (oppositionPrefix && oppositionPlan
        ? `${oppositionPrefix}-${oppositionPlan}`
        : "") ||
      (bachilleratoPrefix && bachilleratoPlan
        ? `${bachilleratoPrefix}-${bachilleratoPlan}`
        : "") ||
      classCourseSlug;

    if (!courseSlug) {
      setCheckoutError("No se ha podido identificar la modalidad seleccionada.");
      return;
    }

    let classHold:
      | {
          holdId: string;
          holdToken: string;
        }
      | null = null;

    if (purchasableClasses) {
      try {
        const raw =
          window.sessionStorage.getItem(
            "b12_class_booking_hold"
          );

        if (!raw) {
          setCheckoutError(
            "Selecciona primero una hora disponible para tu primera clase."
          );
          return;
        }

        const parsed = JSON.parse(raw) as {
          holdId?: unknown;
          holdToken?: unknown;
          expiresAt?: unknown;
        };

        if (
          typeof parsed.holdId !== "string" ||
          !parsed.holdId ||
          typeof parsed.holdToken !== "string" ||
          !parsed.holdToken ||
          typeof parsed.expiresAt !== "string" ||
          Date.parse(parsed.expiresAt) <= Date.now()
        ) {
          window.sessionStorage.removeItem(
            "b12_class_booking_hold"
          );
          setClassHoldReady(false);
          setCheckoutError(
            "La reserva provisional ha caducado. Selecciona de nuevo una hora."
          );
          return;
        }

        classHold = {
          holdId: parsed.holdId,
          holdToken: parsed.holdToken,
        };
      } catch {
        window.sessionStorage.removeItem(
          "b12_class_booking_hold"
        );
        setClassHoldReady(false);
        setCheckoutError(
          "No se ha podido recuperar la hora seleccionada. Elige de nuevo una hora."
        );
        return;
      }
    }

    setCheckoutLoading(true);
    setCheckoutError("");

    try {
      const response = await fetch("/api/redsys", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courseSlug,
          termsAccepted: terms,
          privacyAcknowledged: privacy,
          immediateAccess,
          withdrawalAcknowledged,
          marketingConsent: marketing,
          ...(classHold
            ? {
                holdId: classHold.holdId,
                holdToken: classHold.holdToken,
              }
            : {}),
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "No se pudo preparar el pago.");
      }

      if (
        !data.redsysUrl ||
        !data.dsSignatureVersion ||
        !data.dsMerchantParameters ||
        !data.signature
      ) {
        throw new Error("La pasarela de pago no ha respondido correctamente.");
      }

      const form = document.createElement("form");
      form.method = "POST";
      form.action = data.redsysUrl;

      const fields = {
        Ds_SignatureVersion: data.dsSignatureVersion,
        Ds_MerchantParameters: data.dsMerchantParameters,
        Ds_Signature: data.signature,
      };

      Object.entries(fields).forEach(([name, value]) => {
        const input = document.createElement("input");
        input.type = "hidden";
        input.name = name;
        input.value = String(value);
        form.appendChild(input);
      });

      document.body.appendChild(form);
      form.submit();
    } catch (error) {
      setCheckoutError(
        error instanceof Error ? error.message : "No se pudo iniciar el pago."
      );
      setCheckoutLoading(false);
    }
  }
  return (
    <section id={purchaseOnlySlug ? "matricula" : "catalogo"} className={purchaseOnlySlug ? "original-purchase-shell" : "original-catalog"} tabIndex={-1}>
      {!purchaseOnlySlug && <>
      <div className="original-catalog-heading">
        <p>Tipos de cursos, paquetes y precios</p>
        <h2>Elige el aula que corresponde a tu objetivo</h2>
        <span>Consulta cada curso, compara lo que incluye cada modalidad y revisa el precio antes de matricularte.</span>
      </div>

      <div className="original-tabs" role="tablist" aria-label="Tipos de cursos">
        {(["Oposiciones", "Bachillerato y PAU", "Clases Online", "Cursos Online"] as Family[]).map((item) => (
          <button key={item} role="tab" aria-selected={family === item} className={family === item ? "active" : ""} onClick={() => { setFamily(item); setSearch(""); }}>
            {familyLabels[item]}
          </button>
        ))}
      </div>

      <label className="original-search">
        <span>Buscar</span>
        <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Escribe el nombre del curso" />
      </label>

      {family === "Bachillerato y PAU" && (
        <div className="original-discounts">
          <b>Descuento automático por varias asignaturas</b>
          <span>2 asignaturas: <strong>10%</strong></span>
          <span>3 asignaturas: <strong>15%</strong></span>
          <span>4 o más: <strong>20%</strong></span>
        </div>
      )}

      {family === "Cursos Online" && (
        <div className="certificate-note">
          <div className="certificate-icon">✓</div>
          <div>
            <b>Certificado Base12 al superar el curso</b>
            <p>Se emitirá a nombre del alumno cuando haya cumplido los requisitos académicos y no tenga pagos pendientes. El PDF se enviará automáticamente a su correo y contará con código de verificación.</p>
          </div>
        </div>
      )}

      <div className="original-course-grid">
        {family === "Oposiciones" && (
          <article className={tehaloStyles.card}>
            <div className={tehaloStyles.brandStack}>
              <a href="https://eclibros.es/tehalo" target="_blank" rel="noreferrer" aria-label="Visitar Tehalo Pruebas">
                <Image
                  src="/images/tehalo/tehalo-pruebas-opositores.png"
                  alt="Tehalo Pruebas"
                  width={2048}
                  height={768}
                  className={tehaloStyles.logo}
                />
              </a>
              <a href="https://eclibros.es/base12-academy/" target="_blank" rel="noreferrer" aria-label="Visitar EC Libros">
                <Image
                  src="/images/tehalo/ec-libros.png"
                  alt="EC Libros"
                  width={1254}
                  height={1254}
                  className={tehaloStyles.publisherLogo}
                />
              </a>
            </div>
            <div>
              <small>Preparación personalizada</small>
              <h3>¿No encuentras tu oposición?</h3>
              <p className={tehaloStyles.lead}>Tehalo la personaliza para ti.</p>
              <p>Adaptamos temario, explicaciones, test y simulacros a tu convocatoria.</p>
            </div>
            <button type="button" onClick={() => { setTehaloStage(1); setTehaloOpen(true); }}>Ver Tehalo Pruebas Opositores</button>
          </article>
        )}

        {family === "Oposiciones" && (
          <article className={testStyles.banner}>
            <div><h3>TEST OPO12</h3><p>Practica test por temas y simulacros de tu oposición.</p></div>
            <div><strong>{TEST_PRICE}</strong><Link href="/test-opo12">Ver cursos de TEST OPO12</Link></div>
          </article>
        )}
        {filtered.map((item) => (
          <article key={item.name}>
            <div>
              <small>
                {item.region || familyLabels[item.family]}
                {bachilleratoUpdating.has(item.name) && " · En actualización"}
              </small>
              <h3>{item.name}</h3>
              <p>
                {item.family === "Tropa y Marinería"
                  ? <><del>179 €</del> Desde <b>139 €</b></>
                  : item.name === "Solicitud de clases · Otras asignaturas"
                  ? <b>Consultar disponibilidad</b>
                  : item.name === "Historia · Universidad"
                  ? <>Desde <b>20 €/hora</b> · Mínimo <b>125 €</b></>
                  : item.name === "Historia y Filosofía · ESO y Bachillerato"
                  ? <>Desde <b>17 €/hora</b> · Mínimo <b>100 €</b></>
                  : item.family === "Bachillerato y PAU"
                  ? <>Desde <b>199 €</b></>
                  : <>Desde <b>{plansFor(item)[0].price}</b></>}
              </p>
            </div>
            {(item.family === "Oposiciones" || item.family === "Tropa y Marinería") ? (
              <Link href={`/oposiciones/${publicSlugFor(item)}`}>Ver ficha y modalidades</Link>
            ) : (
              <button onClick={() => open(item)}>Ver modalidades</button>
            )}
          </article>
        ))}
      </div>

      </>}

      {course && plan && (
        <div className="original-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setCourse(null)}>
          <section className="original-modal" role="dialog" aria-modal="true" aria-labelledby="modal-course-title">
            <button className="original-modal-close" onClick={() => setCourse(null)} aria-label="Cerrar">×</button>
            {course.name === "Competencias y Productividad Digital, Ofimática e IA" ? (
              <div className="commercial-course-hero">
                <div className="commercial-course-copy">
                  <small>{familyLabels[course.family]}</small>
                  <h2 id="modal-course-title">{plan.name}</h2>
                  <p>{plan.detail}</p>
                  <div className="commercial-course-value">
                    <span>Acceso online</span>
                    <span>Certificado Base12</span>
                  </div>
                  <strong className="commercial-course-price">{plan.price}</strong>
                  <CourseUpdateDate slug={publicSlugFor(course)} />
                  <div className="commercial-course-actions">
                    <a href="#course-checkout">Matricularme</a>
                    <a className="secondary" href="/dashboard/ofimatica?contenido=G01_V01">Probar la Unidad 1 gratis</a>
                  </div>
                </div>
                <div className="commercial-course-video">
                  <video
                    controls
                    preload="metadata"
                    playsInline
                    poster={officePresentationMedia[plan.name].videoPoster}
                    aria-label={`Vídeo de presentación de ${plan.name}`}
                  >
                    <source src={officePresentationMedia[plan.name].videoUrl} type="video/mp4" />
                    Tu navegador no permite reproducir este vídeo.
                  </video>
                </div>
              </div>
            ) : (
              <>
                <small>
                  {familyLabels[course.family]}
                  {bachilleratoUpdating.has(course.name) && " · En actualización"}
                </small>
                <h2 id="modal-course-title">{course.name}</h2>
                <p>{course.name === celadorChguv
                  ? "Preparación para la convocatoria CO/32/24 del Consorcio. El programa consta de 28 temas. El ejercicio consta de 40 preguntas en 50 minutos."
                  : "Selecciona una modalidad y revisa la información antes de continuar."}</p>
                {(course.region === "Haciendas Locales" || course.region === "Universidades") && (
                  <p>La matrícula incluye el bloque común y un módulo autonómico. Elige la comunidad al entrar en el aula.</p>
                )}
                {course.region === "Haciendas Locales" && plan.name === "Premium" && (
                  <p>La tutoría se reserva desde el aula. El calendario está pendiente de publicar nuevas franjas.</p>
                )}
              </>
            )}
            {recentOppositionSlugs[course.name] && <p><Link href={`/dashboard/${recentOppositionSlugs[course.name]}?tema=T01`}>Probar gratis el tema 1</Link></p>}
            {healthCourses.some(([, item]) => item.title === course.name) && <p><Link href={COURSE_ACCESS[course.name].href + "?tema=T01"}>Probar gratis el tema 1</Link></p>}
            {course.name === "Administrativo del Sistema Valenciano de Salud" && <p><Link href="/dashboard/administrativo-sanidad-valenciana?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Administrativo del SERMAS" && <p><Link href="/dashboard/administrativo-sermas?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Auxiliar Administrativo del SERMAS" && <p><Link href="/dashboard/auxiliar-administrativo-sermas?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Administrativo de la Generalitat Valenciana" && <p><Link href="/dashboard/administrativo-generalitat-valenciana?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Auxiliar Administrativo de la Generalitat Valenciana" && <p><Link href="/dashboard/auxiliar-administrativo-generalitat-valenciana?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Técnico Auxiliar de Informática del Estado" && <p><Link href="/dashboard/tecnico-auxiliar-informatica-estado?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Ayudantes de Instituciones Penitenciarias" && <p><Link href="/dashboard/ayudantes-instituciones-penitenciarias?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Celador del Servicio Andaluz de Salud" && <p><Link href="/dashboard/celador-sas?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Administrativo del Servicio Andaluz de Salud" && <p><Link href="/dashboard/administrativo-sas?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Auxiliar Administrativo del Servicio Andaluz de Salud" && <p><Link href="/dashboard/auxiliar-administrativo-sas?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Administrativo de la Seguridad Social" && <p><Link href="/dashboard/administrativo-seguridad-social?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Auxiliar Administrativo de la Seguridad Social" && <p><Link href="/dashboard/auxiliar-administrativo-seguridad-social?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Administrativo de la Comunidad de Madrid" && <p><Link href="/dashboard/administrativo-comunidad-madrid?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Auxiliar Administrativo de la Comunidad de Madrid" && <p><Link href="/dashboard/auxiliar-administrativo-comunidad-madrid?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Administrativo del Estado" && <p><Link href="/dashboard/administrativo-estado?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Auxiliar Administrativo del Estado" && <p><Link href="/dashboard/auxiliar-administrativo-estado?tema=T01">Probar gratis el tema 1</Link></p>}
            {course.name === "Administrativo de la Junta de Andalucía" && (
              <p><a href="/dashboard/administrativo-ja?tema=T01" style={{ display: "inline-block", padding: "10px 14px", borderRadius: 999, background: "#e5f0e1", color: "#285b35", textDecoration: "none", fontWeight: 800 }}>Probar gratis el Tema 1</a></p>
            )}

            <div className={"original-plan-grid" + (course.family === "Oposiciones" ? " " + testStyles.fourPlans : "")}>
              {plansFor(course).map((item) => {
                const recommended = isRecommendedPlan(course, item);

                return (
                  <div key={item.name} className={`original-plan-option ${plan.name === item.name ? "active" : ""} ${recommended ? "recommended" : ""}`}>
                    <button className="original-plan-select" onClick={() => setPlan(item)}>
                      <span><b>{item.name}</b><small>{item.detail}</small></span>
                    </button>
                    <div className="original-plan-meta">
                      {recommended && <RecommendedBadge />}
                      <strong>{item.price}</strong>
                    </div>
                  </div>
                );
              })}
              {course.family === "Oposiciones" && COURSE_ACCESS[course.name] && (
                <Link className={testStyles.plan} href={testCoursePath(COURSE_ACCESS[course.name].slug)}>
                  <b>TEST OPO12</b><small>Test por temas y simulacros</small><strong>{TEST_PRICE}</strong>
                </Link>
              )}
            </div>

            {course.name === "Química" && (
              <aside className="chemistry-periodic-inclusion" aria-label="Tabla Periódica incluida en Química">
                <Image
                  src="/images/tabla-periodica-interactiva.png"
                  alt="B12 Tabla Periódica Interactiva"
                  width={72}
                  height={72}
                  className="chemistry-periodic-logo"
                />
                <div>
                  <small>Aplicación Base12 incluida</small>
                  <h3>Tabla Periódica Interactiva</h3>
                  <p>
                    Incluida gratuitamente en los paquetes <strong>Esencial</strong> y <strong>Estándar</strong> de Química. También puede adquirirse por separado por 9,99 €, con la misma aplicación y acceso permanente.
                  </p>
                </div>
                <div className="chemistry-periodic-actions">
                  <Link href="/apps/tabla-periodica">Ver aplicación</Link>
                  <Link href="/apps/tabla-periodica/licencia" className="secondary">Comprar por separado</Link>
                </div>
              </aside>
            )}

            <div className="original-plan-includes" aria-live="polite">
              <div className="original-plan-includes-heading">
                <div>
                  <small>Modalidad seleccionada</small>
                  <h3>Qué incluye {plan.name}</h3>
                </div>
                <strong>{plan.price}</strong>
              </div>
              {course.family !== "Clases Online" && course.name !== "Competencias y Productividad Digital, Ofimática e IA" && (
                <CourseUpdateDate slug={publicSlugFor(course)} />
              )}
              <ul>
                {plan.includes.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>

            {course.family === "Clases Online" && course.name !== "Solicitud de clases · Otras asignaturas" && (
              <ClassBookingCalendar />
            )}

            {course.name === "Solicitud de clases · Otras asignaturas" && (
              <ClassAvailabilityRequestForm />
            )}

            {course.name === "Competencias y Productividad Digital, Ofimática e IA" && (
              <div className="commercial-course-details">
                <section>
                  <small>Programa completo</small>
                  <h3>Del entorno digital al proyecto integrado</h3>
                  <div className="commercial-course-program">
                    {officeProgram.groups.map((group) => (
                      <details key={group.id}>
                        <summary><span>{group.id}</span>{group.title}<b>{group.lessons.length} contenidos</b></summary>
                        <ul>{group.lessons.map((lesson) => <li key={lesson.id}>{lesson.title}</li>)}</ul>
                      </details>
                    ))}
                  </div>
                </section>

                <section>
                  <small>Competencias que adquirirás</small>
                  <h3>Un itinerario práctico y acumulativo</h3>
                  <ul className="commercial-course-competencies">
                    {officeProgram.groups.map((group) => <li key={group.id}>{group.title}</li>)}
                  </ul>
                </section>

                <section className="commercial-course-ai">
                  <div><span aria-hidden="true">R</span><p><b>Rocío · Profesora IA</b>Enseña y resuelve dudas académicas durante el itinerario.</p></div>
                  <div><span aria-hidden="true">F</span><p><b>Fernando · Tutor IA</b>Realiza seguimiento, recuperación y orientación del progreso.</p></div>
                </section>

                <section className="commercial-course-certificate">
                  <span aria-hidden="true">✓</span>
                  <div><small>Certificado</small><h3>Certificado Base12 de {plan.name}</h3><p>Se emite al completar el itinerario y demostrar las competencias exigidas, sin pagos pendientes.</p></div>
                </section>
              </div>
            )}

            {course.family !== "Tropa y Marinería" && course.family !== "Clases Online" && (<>
            <div className="original-legal">
              <h3>Información contractual</h3>
              <details>
                <summary>Condiciones de contratación</summary>
                <p>La matrícula da acceso personal y no transferible a {course.name} — paquete {plan.name}, por {plan.price}, durante el periodo indicado. El precio, los impuestos, el contenido incluido, los requisitos y la fecha de activación se mostrarán antes del pago. Ofimática incluye Competencias digitales y Productividad Digital e IA incluye Ofimática.</p>
                <p>El acompañamiento ordinario es virtual: Rocío enseña y resuelve dudas académicas; Fernando realiza seguimiento y recuperación; Jefatura organiza el itinerario; Secretaría atiende pagos y facturas; y Comercial informa sobre modalidades y contratación. La tutoría humana síncrona no está incluida en Esencial ni Estándar. En el paquete Premium de Administrativo de la Seguridad Social se incluye una tutoría humana individual de 30 minutos semanales, con calendario de reserva modificable; en los demás cursos prevalecerán las prestaciones expresamente indicadas en su oferta. Las dudas que los asistentes no resuelvan, o cuya revisión solicite expresamente el alumno, podrán escalarse por correo diferido a Dirección académica.</p>
                <p><a href="/terminos-contratacion" target="_blank" rel="noreferrer">Consultar las condiciones generales completas</a>.</p>
              </details>
              <details>
                <summary>Privacidad y tratamiento de datos</summary>
                <p>Imagen Digital Ménace, S. L. U. tratará los datos necesarios para atender la solicitud, gestionar matrícula, pago y factura, crear el acceso, prestar el servicio, habilitar los asistentes IA, registrar progreso y evidencias, emitir certificados, atender incidencias y cumplir obligaciones legales. Las comunicaciones comerciales requieren una base jurídica separada.</p>
                <p><a href="/privacidad" target="_blank" rel="noreferrer">Consultar la política de privacidad completa</a>.</p>
              </details>
              <details>
                <summary>Aviso legal y normas de uso</summary>
                <p>Las credenciales y los materiales son personales. No se permite compartir el acceso, reproducir, distribuir, revender o comunicar públicamente los contenidos sin autorización. Las convocatorias, normas y requisitos deben contrastarse con la publicación oficial vigente.</p>
                <p><a href="/aviso-legal" target="_blank" rel="noreferrer">Consultar el aviso legal completo</a>.</p>
              </details>
              {course.family === "Cursos Online" && (
                <details>
                  <summary>Condiciones del certificado</summary>
                  <p>El certificado se genera únicamente tras finalizar el itinerario y demostrar las competencias y evidencias exigidas para la modalidad, sin pagos pendientes. No equivale por sí mismo a una titulación oficial ni a una certificación profesional regulada.</p>
                </details>
              )}
              {course.name === "Competencias y Productividad Digital, Ofimática e IA" && (
                <details>
                  <summary>Desistimiento e inicio inmediato</summary>
                  <p>Con carácter general, el consumidor dispone de 14 días naturales para desistir de un contrato a distancia, salvo excepción legal. Si solicita que un servicio comience durante ese plazo y desiste antes de su ejecución completa, podrá corresponder el pago proporcional de la parte efectivamente prestada. En contenido digital sin soporte material, la pérdida del derecho desde el inicio solo operará si concurren todos los consentimientos y confirmaciones exigidos por la ley.</p>
                  <p>La solicitud de inicio inmediato y el conocimiento de sus consecuencias se recogerán de manera expresa, separada y trazable, sin casillas premarcadas. La confirmación contractual se facilitará en soporte duradero.</p>
                </details>
              )}
              <details>
                <summary>Quejas, reclamaciones y contacto</summary>
                <p>Las incidencias técnicas se atienden en base12academy+soporte@gmail.com; pagos y facturas, en base12academy+facturacion@gmail.com; y desistimientos o reclamaciones, en base12academy+administracion@gmail.com. Las hojas oficiales de la Junta de Andalucía pueden solicitarse gratuitamente, <a href="https://www.juntadeandalucia.es/salud/hoja/" target="_blank" rel="noreferrer">presentarse mediante Hoj@</a> o <a href="https://www.juntadeandalucia.es/temas/vivienda-consumo/consumo/reclamaciones.html" target="_blank" rel="noreferrer">descargarse desde Consumo</a>.</p>
                <p><a href="https://www.juntadeandalucia.es/salud/hoja/" target="_blank" rel="noreferrer"><img src="/legal/hoja-qr-base12.png" width="120" height="120" alt="Código QR oficial de Hoj@ para Base12 Academy" /></a></p>
              </details>
            </div>

            <div className="original-consents">
              <label><input type="checkbox" checked={terms} onChange={(event) => setTerms(event.target.checked)} /> <span>He leído y acepto las condiciones de contratación y las normas de uso. <b>Obligatorio</b></span></label>
              <label><input type="checkbox" checked={privacy} onChange={(event) => setPrivacy(event.target.checked)} /> <span>He leído la política de privacidad y confirmo que los datos facilitados pueden tratarse para gestionar la matrícula y prestar el servicio. <b>Obligatorio</b></span></label>
              {(course.family === "Cursos Online" || course.family === "Bachillerato y PAU") && (
                <>
                  <label>
                    <input
                      type="checkbox"
                      checked={immediateAccess}
                      onChange={(event) => {
                        setImmediateAccess(event.target.checked);
                        if (!event.target.checked) setWithdrawalAcknowledged(false);
                      }}
                    />
                    <span>Solicito expresamente que el acceso al curso y la prestación comiencen antes de que finalice el plazo de desistimiento de 14 días. <em>Opcional; necesario para acceso inmediato</em></span>
                  </label>
                  {immediateAccess && (
                    <label>
                      <input type="checkbox" checked={withdrawalAcknowledged} onChange={(event) => setWithdrawalAcknowledged(event.target.checked)} />
                      <span>Declaro que comprendo las consecuencias de comenzar: si desisto de una prestación de servicios ya iniciada, podrá corresponder el importe proporcional efectivamente prestado; y, respecto del contenido digital sin soporte material, perderé el derecho de desistimiento desde que comience su ejecución cuando concurran los requisitos legales. <b>Obligatorio para acceso inmediato</b></span>
                    </label>
                  )}
                  {!immediateAccess && <p>Si no solicita el inicio inmediato, el acceso se activará una vez finalizado el plazo legal de desistimiento.</p>}
                </>
              )}
              <label><input type="checkbox" checked={marketing} onChange={(event) => setMarketing(event.target.checked)} /> <span>Quiero recibir novedades y ofertas. <em>Opcional</em></span></label>
            </div>

            </>)}

            {course.family === "Clases Online" &&
              course.name !== "Solicitud de clases · Otras asignaturas" && (
              <>
                <div className="original-legal">
                  <h3>Información contractual · Clases Online</h3>
                  <details>
                    <summary>Condiciones de contratación</summary>
                    <p>
                      La contratación corresponde a un bono de clases online de pago único.
                      El bono caduca a los dos meses desde la compra. La primera hora
                      seleccionada antes del pago queda incorporada al bono cuando Redsys
                      confirma correctamente la operación.
                    </p>
                    <p>
                      Las clases se imparten mediante Google Meet. La documentación y los
                      materiales de apoyo podrán facilitarse mediante Google Classroom.
                    </p>
                    <p>
                      <a href="/terminos-contratacion" target="_blank" rel="noreferrer">
                        Consultar las condiciones generales completas
                      </a>.
                    </p>
                  </details>

                  <details>
                    <summary>Reservas, cambios y ausencias</summary>
                    <p>
                      El alumno puede reprogramar una clase desde «Mis clases» hasta
                      30 minutos antes de su inicio. Una ausencia del alumno consume la
                      hora reservada. Si Base12 cancela una clase, esa hora vuelve a quedar
                      disponible en el bono.
                    </p>
                  </details>

                  <details>
                    <summary>Privacidad y tratamiento de datos</summary>
                    <p>
                      Imagen Digital Ménace, S. L. U. tratará los datos necesarios para
                      gestionar la contratación, el pago, la factura, las reservas, las
                      comunicaciones operativas y la prestación de las Clases Online.
                    </p>
                    <p>
                      <a href="/privacidad" target="_blank" rel="noreferrer">
                        Consultar la política de privacidad completa
                      </a>.
                    </p>
                  </details>
                </div>

                <div className="original-consents">
                  <label>
                    <input
                      type="checkbox"
                      checked={terms}
                      onChange={(event) => setTerms(event.target.checked)}
                    />
                    <span>
                      He leído y acepto las condiciones de contratación de Clases Online.
                      {" "}<b>Obligatorio</b>
                    </span>
                  </label>

                  <label>
                    <input
                      type="checkbox"
                      checked={privacy}
                      onChange={(event) => setPrivacy(event.target.checked)}
                    />
                    <span>
                      He leído la política de privacidad y autorizo el tratamiento de los
                      datos necesarios para gestionar la contratación y prestar el servicio.
                      {" "}<b>Obligatorio</b>
                    </span>
                  </label>

                  <label>
                    <input
                      type="checkbox"
                      checked={marketing}
                      onChange={(event) => setMarketing(event.target.checked)}
                    />
                    <span>
                      Quiero recibir novedades y ofertas. <em>Opcional</em>
                    </span>
                  </label>
                </div>
              </>
            )}

            {course.name !== "Solicitud de clases · Otras asignaturas" && (
            selectedEnrollment && selectedAccess ? (
              <div className="original-checkout" id="course-checkout">
                <span><b>Ya tienes acceso</b> · {selectedEnrollment.plan_slug === "estandar" ? "Estándar" : selectedEnrollment.plan_slug === "esencial" ? "Esencial" : selectedEnrollment.plan_slug.toUpperCase()}</span>
                <Link href={selectedAccess.href}>Entrar al aula</Link>
              </div>
            ) : (
              <div className="original-checkout" id="course-checkout">
                <span>
                  {plan.price === "Consultar"
                    ? <b>Precio tras confirmar disponibilidad</b>
                    : <>Total <b>{plan.price}</b></>}
                </span>
                {(course.name === "Competencias y Productividad Digital, Ofimática e IA" || (course.family === "Oposiciones" && PURCHASABLE_OPPOSITION_NAMES.has(course.name)) || purchasableBachillerato || (course.family === "Clases Online" && course.name !== "Solicitud de clases · Otras asignaturas")) ? (
                  <button
                    type="button"
                    onClick={checkout}
                    disabled={
                      checkoutLoading ||
                      !terms ||
                      !privacy ||
                      (immediateAccess && !withdrawalAcknowledged) ||
                      (
                        course.family === "Clases Online" &&
                        course.name !== "Solicitud de clases · Otras asignaturas" &&
                        !classHoldReady
                      )
                    }
                  >
                    {checkoutLoading
                      ? "Conectando con el banco…"
                      : course.family === "Clases Online"
                        ? classHoldReady
                          ? "Continuar con el pago del bono"
                          : "Selecciona primero una hora"
                        : course.name === "Historia de España" || course.name === "Historia de la Filosofía"
                          ? "Suscribirme"
                          : course.name === "Matemáticas II" || course.name === "Matemáticas Aplicadas a las CCSS"
                            ? "Continuar con el pago"
                            : "Continuar con la suscripción"}
                  </button>
                ) : (
                  <button disabled>
                    {course.family === "Tropa y Marinería"
                      ? "Contratación disponible próximamente"
                      : course.family === "Clases Online"
                        ? course.name === "Solicitud de clases · Otras asignaturas"
                          ? "Solicitud de disponibilidad próximamente"
                          : "Contratación del bono disponible próximamente"
                        : "Matriculación disponible próximamente"}
                  </button>
                )}
              </div>
            )
            )}
            {checkoutError && (
              <p className="original-checkout-error" role="alert">
                {checkoutError}
              </p>
            )}
          </section>

          {presentationVideo && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={`Vídeo de presentación de ${presentationVideo}`}
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) {
                  setPresentationVideo(null);
                }
              }}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 10000,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "24px",
                background: "rgba(3, 10, 25, 0.88)",
              }}
            >
              <div
                style={{
                  position: "relative",
                  width: "min(1100px, 96vw)",
                  background: "#000000",
                  borderRadius: "18px",
                  overflow: "hidden",
                  boxShadow: "0 30px 90px rgba(0,0,0,0.5)",
                }}
              >
                <button
                  type="button"
                  onClick={() => setPresentationVideo(null)}
                  aria-label="Cerrar vídeo"
                  style={{
                    position: "absolute",
                    top: "12px",
                    right: "12px",
                    zIndex: 2,
                    width: "42px",
                    height: "42px",
                    border: "none",
                    borderRadius: "50%",
                    background: "rgba(255,255,255,0.94)",
                    color: "#111827",
                    fontSize: "26px",
                    lineHeight: 1,
                    cursor: "pointer",
                    boxShadow: "0 6px 20px rgba(0,0,0,0.25)",
                  }}
                >
                  ×
                </button>

                <video
                  key={presentationVideo}
                  controls
                  autoPlay
                  preload="metadata"
                  playsInline
                  style={{
                    width: "100%",
                    display: "block",
                    maxHeight: "86vh",
                    background: "#000000",
                  }}
                >
                  <source
                    src={officePresentationMedia[presentationVideo].videoUrl}
                    type="video/mp4"
                  />
                  Tu navegador no permite reproducir este vídeo.
                </video>
              </div>
            </div>
          )}

        </div>
      )}

      {tehaloOpen && (
        <div className="original-modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && setTehaloOpen(false)}>
          <section className={`original-modal ${tehaloStyles.modal}`} role="dialog" aria-modal="true" aria-labelledby="tehalo-modal-title">
            <button className="original-modal-close" type="button" onClick={() => setTehaloOpen(false)} aria-label="Cerrar">×</button>
            <div className={tehaloStyles.detailBrandStack}>
              <a href="https://eclibros.es/tehalo" target="_blank" rel="noreferrer" aria-label="Visitar Tehalo Pruebas">
                <Image
                  src="/images/tehalo/tehalo-pruebas-opositores.png"
                  alt="Tehalo Pruebas"
                  width={2048}
                  height={768}
                  className={tehaloStyles.detailLogo}
                />
              </a>
              <a href="https://eclibros.es/base12-academy/" target="_blank" rel="noreferrer" aria-label="Visitar EC Libros">
                <Image
                  src="/images/tehalo/ec-libros.png"
                  alt="EC Libros"
                  width={1254}
                  height={1254}
                  className={tehaloStyles.detailPublisherLogo}
                />
              </a>
            </div>
            {tehaloStage === 1 ? (
              <>
                <p id="tehalo-modal-title" className={tehaloStyles.modalSubtitle}>Material adaptado a tu convocatoria, administración y territorio.</p>
                <p className={tehaloStyles.modalText}>Temario, explicaciones, test y simulacros personalizados para tu oposición.</p>
                <button type="button" className={tehaloStyles.discoverLink} onClick={() => setTehaloStage(2)}>
                  Descubrir cómo funciona
                </button>
                <p className={tehaloStyles.legalFoot}>Tehalo Pruebas Opositores · Una aplicación de Editorial EC Libros, S. L.</p>
              </>
            ) : (
              <>
                <h2 id="tehalo-modal-title" className={tehaloStyles.salesMessage}>En menos de 24 h diseñamos, personalizamos y adaptamos el curso a tu oposición.</h2>
                <TehaloConfigurator />
              </>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
