// Ebooks de ADAMIA para anuncios (05/12/2026, docs/marketing-rh.md): cada uno con su página corta
// https://adamia.com.mx/recursos/<slug> y sus archivos en public/descargas/ebooks/<slug>/ (adamia-<slug>.pdf, portada.webp
// 495×640, og-1200x630.png, social-1080x1350.png y a veces un .xlsx). Puro (sin fs): lo usan la página, /blog/recursos,
// el sitemap y las pruebas (scripts/test-ebooks.mjs revisa que los archivos existan y que páginas y peso sean los reales).
// La lista de slugs debe coincidir con modules/recursos/ebooks.js del backend (valida el formulario).
//
// AGREGAR UN EBOOK: 1) su carpeta en public/descargas/ebooks/<slug>/  2) un objeto en DATOS (páginas y peso: la prueba
// dice los reales si no coinciden)  3) el slug y título en el backend (modules/recursos/ebooks.js). La página
// /recursos/<slug>, la tarjeta en /blog/recursos, el sitemap y la validación del formulario salen solos.
const carpeta = (slug) => `/descargas/ebooks/${slug}`;

// UN DATO POR EBOOK. Los archivos salen solos de la carpeta: adamia-<slug>.pdf, portada.webp, og-1200x630.png y
// social-1080x1350.png; si trae Excel, `excel: { archivo, texto }` (va como descarga adicional en la misma página).
// `titulo_seo` es opcional (por omisión «Ebook gratis: <título>»). paginas y peso_bytes: los reales (la prueba los revisa).
const DATOS = [
  {
    slug: "ley-2027", titulo: "Ley 2027 sin sustos", titulo_seo: "Ebook gratis: Ley 2027 sin sustos (registro de jornada y 46 horas)",
    descripcion: "Guía gratis sobre la reforma laboral: registro electrónico de la jornada obligatorio desde el 1 de enero de 2027, jornada de 46 horas y horas extra. Con checklist para revisar con tu contador.",
    bullets: ["Qué cambió y desde cuándo (2027–2030)", "Qué debe tener un buen registro de jornada", "3 ejemplos de horario para pasar de 48 a 46 h", "Horas extra con la reforma", "Checklist de 15 puntos para revisar con tu contador"],
    paginas: 17, peso_bytes: 1040918, publicado: "2026-12-05",
  },
  {
    slug: "vacaciones-dignas", titulo: "Vacaciones dignas", titulo_seo: "Ebook gratis: Vacaciones dignas, tabla por antigüedad y calculadora",
    descripcion: "Desde 2023 son 12 días el primer año. Guía gratis con la tabla de vacaciones por antigüedad, cómo se toman, la prima vacacional con ejemplo y una calculadora en Excel.",
    bullets: ["Tabla de vacaciones por antigüedad (1 a 35 años)", "Cómo y cuándo se toman", "Prima vacacional con ejemplo", "Errores comunes y checklist", "Calculadora en Excel incluida"],
    paginas: 10, peso_bytes: 927092, publicado: "2026-12-05", excel: { archivo: "calculadora-vacaciones.xlsx", texto: "Calculadora de vacaciones (Excel)" },
  },
  {
    slug: "aguinaldo-ptu", titulo: "Aguinaldo y PTU", titulo_seo: "Ebook gratis: Aguinaldo y PTU, cálculo y calculadora en Excel",
    descripcion: "Aguinaldo antes del 20 de diciembre y PTU en mayo o junio. Guía gratis con quién, cuánto y cuándo, la parte exenta de ISR, el tope de la PTU y una calculadora en Excel.",
    bullets: ["Aguinaldo: quién, cuánto, cuándo y la parte exenta de ISR", "PTU: quién participa, cómo se reparte y el tope de 3 meses", "Ejemplos con números", "Calculadora en Excel incluida"],
    paginas: 10, peso_bytes: 951660, publicado: "2026-12-05", excel: { archivo: "calculadora-aguinaldo-ptu.xlsx", texto: "Calculadora de aguinaldo y PTU (Excel)" },
  },
  {
    slug: "nom-035", titulo: "NOM-035 en pymes", titulo_seo: "Ebook gratis: NOM-035 en pymes, qué te toca según tu tamaño",
    descripcion: "Lo que te pide la NOM-035 depende de cuántas personas trabajan en tu centro de trabajo. Guía gratis con tabla de obligaciones por tamaño, plan de 90 días y checklist.",
    bullets: ["Hasta 15 personas: política, acontecimientos traumáticos y difusión", "16 a 50: además, la Guía II para todos", "Más de 50: además, la Guía III y la evaluación del entorno", "Plan de 90 días y checklist"],
    paginas: 17, peso_bytes: 1012446, publicado: "2026-12-05",
  },
  {
    slug: "horas-extra-2027", titulo: "Horas extra sin sorpresas 2027", titulo_seo: "Ebook gratis: Horas extra 2027, dobles, triples y calculadora",
    descripcion: "Con la jornada de 46 horas en 2027, horas que antes eran normales pueden volverse tiempo extra. Guía gratis con topes 2026–2030, dobles y triples, ejemplos y calculadora en Excel.",
    bullets: ["Topes de horas extra 2026–2030", "Cómo se pagan: dobles y triples", "Cálculo paso a paso con ejemplos", "Horas extra e ISR", "Checklist de 12 puntos y calculadora en Excel"],
    paginas: 14, peso_bytes: 1005857, publicado: "2026-12-05", excel: { archivo: "calculadora-horas-extra-2027.xlsx", texto: "Calculadora de horas extra 2027 (Excel)" },
  },
  {
    slug: "calendario-2027", titulo: "Calendario laboral y de nómina 2027", titulo_seo: "Ebook gratis: Calendario laboral y de nómina 2027 con Excel",
    descripcion: "Todas las obligaciones laborales y de nómina de 2027, mes por mes: IMSS, INFONAVIT, PTU, aguinaldo y días de descanso obligatorio, con un Excel de recordatorios. Ideal para contadores.",
    bullets: ["Cuotas IMSS, RCV e INFONAVIT", "Declaraciones anuales y PTU", "Días de descanso obligatorio 2027", "Aguinaldo y lo nuevo de la Ley 2027", "Excel con recordatorios y días que faltan"],
    paginas: 13, peso_bytes: 959146, publicado: "2026-12-05", excel: { archivo: "calendario-2027.xlsx", texto: "Calendario 2027 con recordatorios (Excel)" },
  },
  {
    slug: "ley-silla", titulo: "Ley Silla", titulo_seo: "Ebook gratis: Ley Silla, qué pide y cómo cumplir en una semana",
    descripcion: "¿Tu equipo trabaja de pie? La reforma a la LFT (DOF 19/12/2024) y las reglas de la STPS (DOF 17/07/2025) ya lo exigen. Guía gratis con lo que pide la ley y un plan de una semana.",
    bullets: ["Asientos con respaldo suficientes", "Dejar que tu gente se siente periódicamente", "Evaluar el riesgo de los puestos de pie", "Ponerlo en tu reglamento interior", "Plan de una semana para cumplir"],
    paginas: 10, peso_bytes: 932281, publicado: "2026-12-05",
  },
  {
    slug: "contratar-sin-errores", titulo: "Contratar sin errores", titulo_seo: "Ebook gratis: Contratar sin errores, de la vacante al alta en el IMSS",
    descripcion: "Contratar mal sale caro: demandas, multas y rotación. Guía gratis para dueños de pyme: vacante sin discriminar, documentos, contrato, periodo de prueba y alta en el IMSS, en 10 pasos.",
    bullets: ["Cómo redactar una vacante que no discrimine", "Qué documentos pedir antes del primer día", "Qué debe llevar el contrato (arts. 24 y 25 LFT)", "Periodo de prueba: lo que sí y lo que no", "Alta en el IMSS y la ruta completa en 10 pasos"],
    paginas: 17, peso_bytes: 1030505, publicado: "2026-12-05",
  },
  {
    slug: "despidos-y-bajas", titulo: "Despidos y bajas", titulo_seo: "Ebook gratis: Despidos y bajas, finiquito, liquidación y aviso",
    descripcion: "Un despido sin aviso por escrito se presume injustificado. Guía gratis para dueños de pyme: formas de terminar la relación, finiquito vs. liquidación, causas de rescisión y conciliación.",
    bullets: ["Las formas en que termina una relación de trabajo", "Finiquito vs. liquidación", "Causas de rescisión más comunes", "Cómo hacer y entregar el aviso de rescisión", "Qué pasa en la conciliación prejudicial"],
    paginas: 15, peso_bytes: 988711, publicado: "2026-12-05",
  },
  {
    slug: "expediente-laboral", titulo: "Expediente laboral completo", titulo_seo: "Ebook gratis: Expediente laboral completo con checklist en Excel",
    descripcion: "En un juicio laboral el patrón tiene que probar casi todo. Guía gratis con los documentos de ingreso, durante la relación y de salida, cuánto tiempo guardarlos y un checklist en Excel.",
    bullets: ["Documentos de ingreso, durante la relación y de salida", "Cuáles son obligatorios y cuáles recomendados", "Cuánto tiempo guardarlos (LFT, IMSS y SAT)", "Checklist en Excel incluido"],
    paginas: 12, peso_bytes: 927475, publicado: "2026-12-05", excel: { archivo: "checklist-expediente.xlsx", texto: "Checklist del expediente (Excel)" },
  },
  {
    slug: "primer-ano-en-rh", titulo: "Tu primer año en RH", titulo_seo: "Ebook gratis: Tu primer año en RH, manual de supervivencia",
    descripcion: "¿Empiezas en RH en una pyme? Manual gratis con las leyes que debes conocer, el calendario de obligaciones, nómina básica, vacaciones, indicadores de RH y un plan de 90 días.",
    bullets: ["Las leyes que debes conocer y dónde buscarlas", "Calendario de obligaciones del año", "Nómina básica explicada fácil", "Tabla de vacaciones vigente", "5 indicadores de RH y un plan de 90 días"],
    paginas: 22, peso_bytes: 1062018, publicado: "2026-12-05",
  },
];

export const EBOOKS = Object.freeze(DATOS.map((d) => Object.freeze({
  ...d,
  titulo_seo: d.titulo_seo ?? `Ebook gratis: ${d.titulo}`,
  archivos: Object.freeze({
    pdf: `${carpeta(d.slug)}/adamia-${d.slug}.pdf`,
    portada: `${carpeta(d.slug)}/portada.webp`,
    og: `${carpeta(d.slug)}/og-1200x630.png`,
    social: `${carpeta(d.slug)}/social-1080x1350.png`,
    ...(d.excel ? { xlsx: `${carpeta(d.slug)}/${d.excel.archivo}` } : {}),
  }),
})));

export const ebookPorSlug = (slug) => EBOOKS.find((e) => e.slug === slug) ?? null;
export const rutaEbook = (e) => `/recursos/${e.slug}`;

/** 1040928 → «1.0 MB»; 350000 → «342 KB». */
export function pesoTexto(bytes) {
  const n = Number(bytes) || 0;
  return n >= 1000 * 1024 ? `${(n / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}

// ── UTM del anuncio ─────────────────────────────────────────────────────────────────────────────────────────────────
export const CLAVES_UTM = Object.freeze(["utm_source", "utm_medium", "utm_campaign", "utm_content"]);
const UTM = /^[A-Za-z0-9_.\-+ ]{1,100}$/;
/** «?utm_source=meta&utm_medium=paid…» → { utm_source: "meta", … } (solo valores válidos; igual que el backend). */
export function utmDe(busqueda) {
  const q = new URLSearchParams(busqueda ?? "");
  const r = {};
  for (const k of CLAVES_UTM) { const v = String(q.get(k) ?? "").trim(); if (UTM.test(v)) r[k] = v; }
  return r;
}
/** Las UTM de esta URL ganan; si no trae ninguna, las guardadas en la sesión (llegó por un anuncio y navegó). */
export const utmFinal = (deUrl, guardadas) => (Object.keys(deUrl).length ? deUrl : Object.fromEntries(Object.entries(guardadas ?? {}).filter(([k, v]) => CLAVES_UTM.includes(k) && UTM.test(String(v)))));

export const EMPLEADOS = Object.freeze(["1-10", "11-50", "51-200", "201+"]);

/** Cuerpo de POST /checador/prospectos/publico para un ebook. La casilla de noticias va aparte y opcional. */
export function cuerpoEbook({ nombre, correo, celular = null, empleados = "", noticias, slug, utm = {}, avisoVersion, noticiasVersion }) {
  const c = String(correo ?? "").trim().toLowerCase();
  return {
    nombre: String(nombre ?? "").trim(),
    celular: celular || null,
    correo: c,
    ...(EMPLEADOS.includes(empleados) ? { empleados } : {}),
    origen: { tipo: "ebook", slug, ...utm },
    aviso_version: avisoVersion,
    acepta_noticias: noticias === true,
    ...(noticias === true ? { noticias_version: noticiasVersion } : {}),
  };
}
