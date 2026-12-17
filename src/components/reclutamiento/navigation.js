import {
  LayoutDashboard,
  BriefcaseBusiness,
  Users,
  CalendarDays,
  Layers,
} from "lucide-react";

export const RECRUITMENT_BASE = "/panel/reclutamiento";
export const ENTREVISTAS_REAL = "/panel/whatsapp?vista=entrevistas";
// Entradas del menú que distinguen la vista por la consulta (?vista=…) además de la ruta.
const CON_CONSULTA = [ENTREVISTAS_REAL];
export const RECRUITMENT_NAV = [
  {
    key: "dashboard",
    // (F1 · OT-003) «Dashboard» → «Resumen».
    label: "Resumen",
    title: "Resumen de reclutamiento",
    description: "Lo que está pasando y lo que sigue para encontrar a tu próximo equipo.",
    href: RECRUITMENT_BASE,
    icon: LayoutDashboard,
  },
  {
    key: "vacancies",
    label: "Vacantes",
    title: "Tus vacantes",
    description: "Crea oportunidades, comparte el puesto y sigue cada proceso.",
    href: `${RECRUITMENT_BASE}/vacantes`,
    icon: BriefcaseBusiness,
    matchPrefix: true,
  },
  {
    key: "candidates",
    label: "Candidatos",
    title: "Candidatos",
    description: "Todas tus vacantes: en tabla o tablero, con filtros por etapa y origen.",
    href: `${RECRUITMENT_BASE}/candidatos`,
    icon: Users,
    matchPrefix: true,
  },
  // (F1 · OT-003) «Selección» y «Contrataciones» viven en Candidatos (vista Kanban y ?etapa=offer,hired); sus
  // direcciones de antes redirigen (app/panel/reclutamiento/seleccion y /contrataciones).
  {
    key: "interviews",
    label: "Entrevistas",
    title: "Agenda de entrevistas",
    description: "Organiza las conversaciones de tu equipo y registra su seguimiento.",
    // La agenda real (citas de WhatsApp), no la maqueta de /panel/reclutamiento/entrevistas.
    href: ENTREVISTAS_REAL,
    icon: CalendarDays,
  },
  {
    key: "catalogs",
    label: "Catálogos",
    title: "Catálogos de reclutamiento",
    description: "Sucursales y modalidades organizadas para crear vacantes más rápido.",
    href: `${RECRUITMENT_BASE}/catalogos`,
    icon: Layers,
    // (02/12/2026, menú ordenado) En el menú lateral vive en Configuración › Talento con este nombre.
    enConfiguracion: "Catálogos de reclutamiento",
  },
];
// `consulta`: la búsqueda actual sin «?» (p. ej. «vista=entrevistas»). Una entrada con consulta solo se activa con ella;
// la entrada de la misma ruta sin consulta (Conversaciones) no se activa cuando la consulta es de otra entrada.
// `activa(path)`: una entrada puede decidir sola cuándo se resalta (p. ej. Nómina › Nóminas también en /panel/nomina/<id>).
export const isRecruitmentNavActive = (path, item, consulta = "") => {
  if (typeof item.activa === "function") return !!item.activa(path ?? "");
  const url = item.href || item.url || "";
  const [base, q] = url.split("?");
  const actual = consulta ? `${path}?${consulta}` : path;
  if (q) return actual === url;
  if (path === base && CON_CONSULTA.includes(actual)) return false;
  return path === base || (!!item.matchPrefix && path.startsWith(`${base}/`));
};
// (F1 · OT-003) Pestañas de la vacante: Candidatos (abre primero) · Publicación · Configuración (Vacante, Formulario y
// WhatsApp juntos). Las secciones de antes llevan a su lugar nuevo (?seccion=form → Configuración).
export const VACANCY_TABS = ["candidates", "publication", "configuracion"];
const SECCION_ANTERIOR = { vacancy: "configuracion", form: "configuracion", whatsapp: "configuracion" };
export const vacancyTab = (seccion) =>
  VACANCY_TABS.includes(seccion) ? seccion : SECCION_ANTERIOR[seccion] || "candidates";
export const vacancyHref = (id, tab = "candidates") => {
  const pestana = vacancyTab(tab);
  return `${RECRUITMENT_BASE}/vacantes/${encodeURIComponent(id)}${pestana === "candidates" ? "" : `?seccion=${encodeURIComponent(pestana)}`}`;
};
export const candidateHref = (id, tab = "profile") =>
  `${RECRUITMENT_BASE}/candidatos/${encodeURIComponent(id)}${
    tab === "profile" ? "" : `?seccion=${encodeURIComponent(tab)}`
  }`;
