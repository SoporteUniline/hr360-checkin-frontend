// Recursos RH del blog (05/12/2026, docs/marketing-rh.md): guías (artículos del blog), plantillas de Word y de Excel y
// «Hazlo con IA». Puro: lo usan /blog/recursos, cada página de recurso, el sitemap, el script que genera los archivos
// (scripts/generar-recursos.mjs) y las pruebas (scripts/test-recursos.mjs).
// La lista de plantillas y generadores debe coincidir con la del backend (modules/recursos/catalogo.js): el formulario de
// descarga manda origen { tipo: "recurso", slug } y el backend la valida.

import { EBOOKS } from "../ebooks/catalogo.mjs";
import OG_VERSIONES from "./og-versiones.json" with { type: "json" };

export const TIPOS = Object.freeze({
  ebook: { etiqueta: "Ebook", filtro: "Ebooks" },
  guia: { etiqueta: "Guía", filtro: "Guías" },
  word: { etiqueta: "Plantilla Word", filtro: "Plantillas Word" },
  excel: { etiqueta: "Plantilla Excel", filtro: "Plantillas Excel" },
  ia: { etiqueta: "Hazlo con IA", filtro: "Hazlo con IA" },
});
export const FILTROS = Object.freeze([
  { id: "todos", texto: "Todos" },
  ...Object.entries(TIPOS).map(([id, t]) => ({ id, texto: t.filtro })),
]);

// Lo que ADAMIA ya hace como módulo: ninguna plantilla de Excel compite con eso (pedido del dueño, 05/12/2026).
export const EXCLUIDOS_EXCEL = Object.freeze([
  "asistencia", "checada", "checador", "nomina", "isr", "imss", "vacaciones", "saldo", "aguinaldo", "finiquito", "reloj",
  "permiso", "clima", "nom-035", "nom035", "onboarding", "induccion",
]);

const G = (slug, titulo, descripcion, extra = {}) => ({ tipo: "guia", slug, titulo, descripcion, ruta: `/blog/${slug}`, ...extra });
const W = (slug, titulo, descripcion, extra = {}) => ({ tipo: "word", slug, titulo, descripcion, formato: "docx", ruta: `/blog/recursos/${slug}`, archivo: `/descargas/recursos/${slug}.docx`, ...extra });
const X = (slug, titulo, descripcion, extra = {}) => ({ tipo: "excel", slug, titulo, descripcion, formato: "xlsx", ruta: `/blog/recursos/${slug}`, archivo: `/descargas/recursos/${slug}.xlsx`, vista: `/recursos/vistas/${slug}.png`, ...extra });
const I = (slug, titulo, descripcion, extra = {}) => ({ tipo: "ia", slug, titulo, descripcion, ruta: `/blog/recursos/${slug}`, ...extra });

export const RECURSOS = Object.freeze([
  G("como-redactar-una-politica-de-empresa", "Cómo redactar una política de empresa", "Las 6 partes que toda política necesita, con ejemplos de asistencia, vacaciones y celular.", { plantilla: "plantilla-politica-de-empresa", generador: "ia-politica" }),
  W("plantilla-perfil-de-puesto", "Perfil de puesto", "Qué debe saber y saber hacer la persona: escolaridad, experiencia, conocimientos, competencias y requisitos.", {
    palabras_clave: ["perfil de puesto", "plantilla perfil de puesto word", "formato perfil de puesto"], guia: "perfil-de-puesto-vs-descripcion-de-puesto",
    incluye: ["Datos generales del puesto", "Escolaridad y experiencia", "Conocimientos técnicos y competencias con nivel requerido (1 a 4)", "Requisitos sin criterios discriminatorios (art. 133, fr. I LFT)", "Firmas de quien elabora y autoriza"],
  }),
  W("plantilla-descripcion-de-puesto", "Descripción de puesto", "Objetivo del puesto, funciones, a quién reporta, indicadores y condiciones de trabajo.", {
    palabras_clave: ["descripción de puesto", "formato descripción de puesto", "plantilla descripción de puestos word"], guia: "perfil-de-puesto-vs-descripcion-de-puesto", generador: "ia-descripcion-puesto",
    incluye: ["Identificación y objetivo del puesto", "Funciones con su frecuencia", "Responsabilidad y autoridad", "Indicadores de desempeño con meta", "Relaciones internas y externas", "Condiciones de trabajo y firmas"],
  }),
  G("perfil-de-puesto-vs-descripcion-de-puesto", "Perfil de puesto vs. descripción de puesto", "La diferencia en un ejemplo: el perfil describe a la persona; la descripción, el trabajo.", { plantilla: "plantilla-perfil-de-puesto", generador: "ia-descripcion-puesto" }),
  G("sistema-de-gestion-de-calidad-iso-9001", "¿Qué es un sistema de gestión de calidad?", "ISO 9001 explicado sin tecnicismos: procesos, registros, mejora continua y por qué le importa a RH.", { plantilla: "excel-matriz-de-competencias" }),
  X("excel-organigrama-plantilla-de-personal", "Organigrama y plantilla de personal", "Puestos, a quién reportan, vacantes y costo mensual estimado por área, con su organigrama listo para imprimir.", {
    palabras_clave: ["plantilla de personal excel", "organigrama excel", "headcount por área"],
    incluye: ["Plantilla de personal con estatus (ocupado, vacante, en reclutamiento)", "Resumen por área: puestos, ocupados, vacantes y costo mensual (fórmulas)", "Organigrama de 3 niveles que se llena solo con el ID del puesto", "Listas desplegables y filas de ejemplo marcadas"],
  }),
  X("excel-matriz-de-competencias", "Matriz de competencias por puesto", "Nivel requerido por puesto (1 a 4), nivel de cada persona y brechas en colores para planear la capacitación.", {
    palabras_clave: ["matriz de competencias excel", "matriz de habilidades", "brechas de competencias"],
    incluye: ["Catálogo de competencias técnicas y conductuales", "Nivel requerido por puesto (1 a 4)", "Brecha por persona con formato condicional", "% de competencias cumplidas por persona"],
  }),
  X("excel-dnc-plan-de-capacitacion", "Detección de necesidades y plan anual de capacitación", "DNC, calendario por mes con horas, costo y responsable, y los datos que pide la constancia DC-3 de la STPS.", {
    palabras_clave: ["dnc excel", "detección de necesidades de capacitación", "plan anual de capacitación excel", "dc-3"],
    incluye: ["Detección de necesidades (fuente, prioridad, curso, modalidad)", "Plan anual: calendario por mes con horas y costo (fórmulas)", "Totales por mes y por área", "Hoja con los datos para llenar la constancia DC-3 (art. 153-V LFT)"],
  }),
  X("excel-scorecard-de-entrevista", "Scorecard de entrevista", "Criterios ponderados, calificación de 1 a 5 por candidato, puntaje automático y recomendación.", {
    palabras_clave: ["scorecard de entrevista", "formato evaluación de entrevista excel", "comparar candidatos"],
    incluye: ["Criterios con peso (revisa que sumen 100 %)", "Calificación 1 a 5 para hasta 5 candidatos", "Puntaje de 0 a 100 y recomendación automática", "Ranking de candidatos"],
  }),
  X("excel-presupuesto-anual-de-rh", "Presupuesto anual de RH", "Rubros de RH por mes: presupuesto contra real y la variación en pesos y porcentaje, con colores.", {
    palabras_clave: ["presupuesto de recursos humanos excel", "presupuesto rh", "presupuesto vs real"],
    incluye: ["Presupuesto mensual por rubro", "Gasto real por rubro", "Variación en pesos y % con formato condicional", "Totales del año listos para presentar"],
  }),
  X("excel-encuesta-de-salida", "Encuesta y análisis de salida", "Cuestionario para quien se va y el análisis automático: conteos y % por motivo, área y antigüedad.", {
    palabras_clave: ["encuesta de salida excel", "entrevista de salida formato", "motivos de renuncia"],
    incluye: ["Cuestionario listo para imprimir", "Captura de respuestas con listas desplegables", "Conteo y % por motivo, área y antigüedad (fórmulas)", "Satisfacción promedio y % que recomendaría la empresa"],
  }),
  X("excel-indicadores-de-rh", "Indicadores de RH", "Rotación, ausentismo, tiempo y costo de contratación con tus datos del mes, y cada fórmula explicada.", {
    palabras_clave: ["indicadores de recursos humanos excel", "fórmula de rotación de personal", "kpi de rh"],
    incluye: ["Captura mensual de tus datos", "Rotación total y voluntaria, ausentismo, tiempo y costo por contratación", "Cada fórmula explicada", "Metas con formato condicional"],
  }),
  I("ia-politica", "Política de la empresa", "Elige el tema (asistencia, vacaciones, celular, home office o vestimenta) y genera el borrador en 1 minuto.", { plantilla: "plantilla-politica-de-empresa", guia: "como-redactar-una-politica-de-empresa" }),
  I("ia-descripcion-puesto", "Descripción de puesto", "Escribe el puesto y ADAMIA propone funciones, indicadores y condiciones de trabajo.", { plantilla: "plantilla-descripcion-de-puesto", guia: "perfil-de-puesto-vs-descripcion-de-puesto" }),
  W("plantilla-politica-de-empresa", "Política de empresa", "La estructura de 6 partes con control de versiones y acuse de recibo para cada colaborador.", {
    palabras_clave: ["formato de política de empresa", "plantilla política interna word"], guia: "como-redactar-una-politica-de-empresa", generador: "ia-politica",
    incluye: ["Objetivo, alcance y definiciones", "Qué hacemos y qué no está permitido", "Consecuencias y a quién acudir", "Control de versiones", "Acuse de recibo para firmar"],
  }),
  W("plantilla-reglamento-interior-de-trabajo", "Reglamento interior de trabajo", "La estructura que pide la LFT (arts. 422 a 425) con los temas mínimos, lista para completar con tu comisión mixta.", {
    palabras_clave: ["reglamento interior de trabajo formato", "reglamento interior de trabajo word", "artículo 423 lft"], guia: "reglamento-interior-de-trabajo-lft",
    incluye: ["Capítulos con los temas del art. 423 LFT", "Disposiciones disciplinarias (suspensión de máximo 8 días y derecho a ser oído)", "Hoja de firmas de la comisión mixta", "Pasos para depositarlo y difundirlo (arts. 424 y 425)"],
  }),
  G("reglamento-interior-de-trabajo-lft", "Cómo armar el reglamento interior de trabajo", "Qué es, qué temas debe tener según el artículo 423 de la LFT, quién lo hace y cómo se deposita.", { plantilla: "plantilla-reglamento-interior-de-trabajo" }),
  // (05/12/2026) Ebooks: su página corta para anuncios es /recursos/<slug> (src/lib/ebooks/catalogo.mjs).
  ...EBOOKS.map((e) => ({ tipo: "ebook", slug: e.slug, titulo: e.titulo, descripcion: e.descripcion, ruta: `/recursos/${e.slug}`, portada: e.imagenes.portada, palabras_clave: ["ebook", "guía gratis", ...e.bullets] })),
].map(Object.freeze));

// (09/12/2026) Imagen para compartir el enlace (og:image 1200×630, estilo de los posts de Facebook): la genera
// scripts/social/og.mjs en public/og/recursos/<slug>.jpg. En Facebook, tocar la vista previa abre la página.
// (16/12/2026, corrección) Con ?v= (8 hex del sha256 del .jpg, en og-versiones.json) para que Facebook y WhatsApp
// pidan la imagen nueva cuando se regenera; scripts/test-recursos.mjs comprueba que coincida con el archivo real.
export const ogDeRecurso = (slug) => `/og/recursos/${slug}.jpg${OG_VERSIONES[slug] ? `?v=${OG_VERSIONES[slug]}` : ""}`;

export const recursoPorSlug = (slug) => RECURSOS.find((r) => r.slug === slug) ?? null;
/** Recursos con página propia en /blog/recursos/<slug> (plantillas y generadores; las guías viven en /blog/<slug>). */
export const PAGINAS = RECURSOS.filter((r) => r.tipo !== "guia" && r.tipo !== "ebook");
export const DESCARGABLES = RECURSOS.filter((r) => r.archivo);

const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Filtro por tipo y búsqueda sin acentos (título, descripción y palabras clave). */
export function filtrarRecursos(lista, { filtro = "todos", buscar = "" } = {}) {
  const palabras = sinAcentos(buscar).split(/\s+/).filter((p) => p.length > 1);
  return lista.filter((r) => {
    if (filtro !== "todos" && r.tipo !== filtro) return false;
    if (!palabras.length) return true;
    const texto = sinAcentos([r.titulo, r.descripcion, ...(r.palabras_clave ?? []), TIPOS[r.tipo].etiqueta].join(" "));
    return palabras.every((p) => texto.includes(p));
  });
}

/** ¿El texto toca algo que ADAMIA ya hace como módulo? (para las plantillas de Excel). → palabra encontrada | null */
export function tocaExcluido(texto) {
  const t = sinAcentos(texto);
  return EXCLUIDOS_EXCEL.find((p) => new RegExp(`(^|[^a-z0-9])${p.replace(/-/g, "[- ]?")}`).test(t)) ?? null;
}

/** Texto del botón de cada tarjeta. */
export const accionDe = (r) => (r.tipo === "guia" ? "Leer la guía" : r.tipo === "ia" ? "Generar" : r.tipo === "ebook" ? "Descargar el ebook" : "Descargar");
