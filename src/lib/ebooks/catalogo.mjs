// Ebooks de ADAMIA para anuncios (05/12/2026, docs/marketing-rh.md): cada uno con su página corta
// https://adamia.com.mx/recursos/<slug> y sus archivos en public/descargas/ebooks/<slug>/ (adamia-<slug>.pdf, portada.webp
// 495×640, og-1200x630.png, social-1080x1350.png y a veces un .xlsx o .docx). Puro (sin fs): lo usan la página, /blog/recursos,
// el sitemap y las pruebas (scripts/test-ebooks.mjs revisa que los archivos existan y que páginas y peso sean los reales).
// La lista de slugs debe coincidir con modules/recursos/ebooks.js del backend (valida el formulario).
//
// AGREGAR UN EBOOK: 1) su carpeta en public/descargas/ebooks/<slug>/ (sin el seo.md)  2) su seo.md en
// src/content/recursos/<slug>.md (formato: src/lib/ebooks/seo.mjs)  3) un objeto en DATOS (páginas, peso y v_img: la
// prueba dice los reales si no coinciden)  4) el slug y título en el backend (modules/recursos/ebooks.js). La página
// /recursos/<slug> (con artículo, FAQ y JSON-LD), la tarjeta en /blog/recursos, el sitemap y el formulario salen solos.
const carpeta = (slug) => `/descargas/ebooks/${slug}`;

// UN DATO POR EBOOK. Los archivos salen solos de la carpeta: adamia-<slug>.pdf, portada.webp, og-1200x630.png y
// social-1080x1350.png. Descargas extra (06/12/2026): `extras: [{ archivo, texto }]` con .xlsx o .docx (van como botones
// en la misma página; se sigue aceptando el `excel: { archivo, texto }` de antes). `titulo_seo` es opcional (por omisión
// «Ebook gratis: <título>»; la página usa el Title de su seo.md si lo hay). paginas y peso_bytes: los reales (la prueba
// los revisa). v_img: 8 primeros hex del sha256 de portada + og + social (la prueba da el real si cambian las imágenes):
// va como ?v=… en sus URL para que redes y navegadores no se queden con la portada vieja (mismo nombre de archivo).
const DATOS = [
  {
    slug: "ley-2027", titulo: "Ley 2027 sin sustos", titulo_seo: "Ebook gratis: Ley 2027 sin sustos (registro de jornada y 46 horas)",
    descripcion: "Guía gratis sobre la reforma laboral: registro electrónico de la jornada obligatorio desde el 1 de enero de 2027, jornada de 46 horas y horas extra. Con checklist para revisar con tu contador.",
    bullets: ["Qué cambió y desde cuándo (2027–2030)", "Qué debe tener un buen registro de jornada", "3 ejemplos de horario para pasar de 48 a 46 h", "Horas extra con la reforma", "Checklist de 15 puntos para revisar con tu contador"],
    paginas: 17, peso_bytes: 1054034, v_img: "270873fa", publicado: "2026-12-05",
  },
  {
    slug: "vacaciones-dignas", titulo: "Vacaciones dignas", titulo_seo: "Ebook gratis: Vacaciones dignas, tabla por antigüedad y calculadora",
    descripcion: "Desde 2023 son 12 días el primer año. Guía gratis con la tabla de vacaciones por antigüedad, cómo se toman, la prima vacacional con ejemplo y una calculadora en Excel.",
    bullets: ["Tabla de vacaciones por antigüedad (1 a 35 años)", "Cómo y cuándo se toman", "Prima vacacional con ejemplo", "Errores comunes y checklist", "Calculadora en Excel incluida"],
    paginas: 10, peso_bytes: 935612, v_img: "696e0b3e", publicado: "2026-12-05", extras: [{ archivo: "calculadora-vacaciones.xlsx", texto: "Calculadora de vacaciones (Excel)" }],
  },
  {
    slug: "aguinaldo-ptu", titulo: "Aguinaldo y PTU", titulo_seo: "Ebook gratis: Aguinaldo y PTU, cálculo y calculadora en Excel",
    descripcion: "Aguinaldo antes del 20 de diciembre y PTU en mayo o junio. Guía gratis con quién, cuánto y cuándo, la parte exenta de ISR, el tope de la PTU y una calculadora en Excel.",
    bullets: ["Aguinaldo: quién, cuánto, cuándo y la parte exenta de ISR", "PTU: quién participa, cómo se reparte y el tope de 3 meses", "Ejemplos con números", "Calculadora en Excel incluida"],
    paginas: 10, peso_bytes: 912879, v_img: "52a34be8", publicado: "2026-12-05", extras: [{ archivo: "calculadora-aguinaldo-ptu.xlsx", texto: "Calculadora de aguinaldo y PTU (Excel)" }],
  },
  {
    slug: "nom-035", titulo: "NOM-035 en pymes", titulo_seo: "Ebook gratis: NOM-035 en pymes, qué te toca según tu tamaño",
    descripcion: "Lo que te pide la NOM-035 depende de cuántas personas trabajan en tu centro de trabajo. Guía gratis con tabla de obligaciones por tamaño, plan de 90 días y checklist.",
    bullets: ["Hasta 15 personas: política, acontecimientos traumáticos y difusión", "16 a 50: además, la Guía II para todos", "Más de 50: además, la Guía III y la evaluación del entorno", "Plan de 90 días y checklist"],
    paginas: 17, peso_bytes: 965225, v_img: "5c67e0bf", publicado: "2026-12-05",
  },
  {
    slug: "horas-extra-2027", titulo: "Horas extra sin sorpresas 2027", titulo_seo: "Ebook gratis: Horas extra 2027, dobles, triples y calculadora",
    descripcion: "Con la jornada de 46 horas en 2027, horas que antes eran normales pueden volverse tiempo extra. Guía gratis con topes 2026–2030, dobles y triples, ejemplos y calculadora en Excel.",
    bullets: ["Topes de horas extra 2026–2030", "Cómo se pagan: dobles y triples", "Cálculo paso a paso con ejemplos", "Horas extra e ISR", "Checklist de 12 puntos y calculadora en Excel"],
    paginas: 14, peso_bytes: 958897, v_img: "d8dffa59", publicado: "2026-12-05", extras: [{ archivo: "calculadora-horas-extra-2027.xlsx", texto: "Calculadora de horas extra 2027 (Excel)" }],
  },
  {
    slug: "calendario-2027", titulo: "Calendario laboral y de nómina 2027", titulo_seo: "Ebook gratis: Calendario laboral y de nómina 2027 con Excel",
    descripcion: "Todas las obligaciones laborales y de nómina de 2027, mes por mes: IMSS, INFONAVIT, PTU, aguinaldo y días de descanso obligatorio, con un Excel de recordatorios. Ideal para contadores.",
    bullets: ["Cuotas IMSS, RCV e INFONAVIT", "Declaraciones anuales y PTU", "Días de descanso obligatorio 2027", "Aguinaldo y lo nuevo de la Ley 2027", "Excel con recordatorios y días que faltan"],
    paginas: 13, peso_bytes: 904508, v_img: "88bbf65e", publicado: "2026-12-05", extras: [{ archivo: "calendario-2027.xlsx", texto: "Calendario 2027 con recordatorios (Excel)" }],
  },
  {
    slug: "ley-silla", titulo: "Ley Silla", titulo_seo: "Ebook gratis: Ley Silla, qué pide y cómo cumplir en una semana",
    descripcion: "¿Tu equipo trabaja de pie? La reforma a la LFT (DOF 19/12/2024) ya lo exige y la STPS publicó nuevas reglas el 03/12/2026 para 2027. Guía gratis con lo que pide la ley y un plan de una semana.",
    bullets: ["Asientos con respaldo suficientes", "Dejar que tu gente se siente periódicamente", "Nuevas reglas 2027: tiempo máximo de pie y pausas", "Evaluar el riesgo y ponerlo en tu reglamento interior", "Plan de una semana para cumplir"],
    paginas: 10, peso_bytes: 1125827, v_img: "94eea607", publicado: "2026-12-05",
  },
  {
    slug: "contratar-sin-errores", titulo: "Contratar sin errores", titulo_seo: "Ebook gratis: Contratar sin errores, de la vacante al alta en el IMSS",
    descripcion: "Contratar mal sale caro: demandas, multas y rotación. Guía gratis para dueños de pyme: vacante sin discriminar, documentos, contrato, periodo de prueba y alta en el IMSS, en 10 pasos.",
    bullets: ["Cómo redactar una vacante que no discrimine", "Qué documentos pedir antes del primer día", "Qué debe llevar el contrato (arts. 24 y 25 LFT)", "Periodo de prueba: lo que sí y lo que no", "Alta en el IMSS y la ruta completa en 10 pasos"],
    paginas: 17, peso_bytes: 1151969, v_img: "e0108b3d", publicado: "2026-12-05",
  },
  {
    slug: "despidos-y-bajas", titulo: "Despidos y bajas", titulo_seo: "Ebook gratis: Despidos y bajas, finiquito, liquidación y aviso",
    descripcion: "Un despido sin aviso por escrito se presume injustificado. Guía gratis para dueños de pyme: formas de terminar la relación, finiquito vs. liquidación, causas de rescisión y conciliación.",
    bullets: ["Las formas en que termina una relación de trabajo", "Finiquito vs. liquidación", "Causas de rescisión más comunes", "Cómo hacer y entregar el aviso de rescisión", "Qué pasa en la conciliación prejudicial"],
    paginas: 15, peso_bytes: 1000723, v_img: "89666399", publicado: "2026-12-05",
  },
  {
    slug: "expediente-laboral", titulo: "Expediente laboral completo", titulo_seo: "Ebook gratis: Expediente laboral completo con checklist en Excel",
    descripcion: "En un juicio laboral el patrón tiene que probar casi todo. Guía gratis con los documentos de ingreso, durante la relación y de salida, cuánto tiempo guardarlos y un checklist en Excel.",
    bullets: ["Documentos de ingreso, durante la relación y de salida", "Cuáles son obligatorios y cuáles recomendados", "Cuánto tiempo guardarlos (LFT, IMSS y SAT)", "Checklist en Excel incluido"],
    paginas: 12, peso_bytes: 865329, v_img: "b7eedff8", publicado: "2026-12-05", extras: [{ archivo: "checklist-expediente.xlsx", texto: "Checklist del expediente (Excel)" }],
  },
  {
    slug: "primer-ano-en-rh", titulo: "Tu primer año en RH", titulo_seo: "Ebook gratis: Tu primer año en RH, manual de supervivencia",
    descripcion: "¿Empiezas en RH en una pyme? Manual gratis con las leyes que debes conocer, el calendario de obligaciones, nómina básica, vacaciones, indicadores de RH y un plan de 90 días.",
    bullets: ["Las leyes que debes conocer y dónde buscarlas", "Calendario de obligaciones del año", "Nómina básica explicada fácil", "Tabla de vacaciones vigente", "5 indicadores de RH y un plan de 90 días"],
    paginas: 22, peso_bytes: 1072766, v_img: "73ab4184", publicado: "2026-12-05",
  },
  // (06/12/2026) Seis más. Su texto para buscadores (title, H1, artículo, FAQ) está en src/content/recursos/<slug>.md.
  {
    slug: "reglamento-interior", titulo: "Reglamento interior de trabajo", titulo_seo: "Ebook gratis: Reglamento interior de trabajo con plantilla en Word",
    descripcion: "Sin reglamento depositado, aplicar una suspensión se vuelve tu palabra contra la del trabajador. Guía gratis con las 11 fracciones del art. 423 LFT, cómo depositarlo y una plantilla en Word.",
    bullets: ["Qué es y quién lo hace: la comisión mixta", "Las 11 fracciones del art. 423, una por una", "Cómo y dónde depositarlo", "Sanciones permitidas y lo que no puede incluir", "Plantilla en Word lista para editar"],
    paginas: 16, peso_bytes: 1123815, v_img: "77a16b5f", publicado: "2026-12-06", extras: [{ archivo: "plantilla-reglamento-interior.docx", texto: "Plantilla de reglamento interior (Word)" }],
  },
  {
    // Sin cifra 2027: al 06/12/2026 la CONASAMI no la había publicado en el DOF. No poner un monto aquí.
    slug: "salario-minimo-2027", titulo: "Salario mínimo 2027 y tu empresa", titulo_seo: "Ebook gratis: Salario mínimo 2027, impacto en tu empresa y calculadora",
    descripcion: "El 1 de enero sube el salario mínimo y mueve nómina, SDI, cuotas IMSS, INFONAVIT e ISR. Guía gratis para presupuestarlo con escenarios mientras sale la cifra oficial, con calculadora en Excel.",
    bullets: ["Cómo y cuándo se fija el salario mínimo 2027", "Histórico del salario mínimo 2019–2026", "Impacto en IMSS, INFONAVIT e ISR", "UMA vs. salario mínimo: no son lo mismo", "Calculadora en Excel y checklist de enero"],
    paginas: 14, peso_bytes: 1055913, v_img: "604fd6b1", publicado: "2026-12-06", extras: [{ archivo: "calculadora-impacto-salario-minimo.xlsx", texto: "Calculadora de impacto del salario mínimo (Excel)" }],
  },
  {
    slug: "finiquito-y-liquidacion", titulo: "Finiquito y liquidación", titulo_seo: "Ebook gratis: Finiquito y liquidación, cálculo paso a paso y calculadora",
    descripcion: "El finiquito se paga en toda salida; la liquidación, cuando el despido es injustificado. Guía gratis con qué incluye cada uno, prima de antigüedad, indemnización, ejemplos en pesos y calculadora en Excel.",
    bullets: ["Diferencia entre finiquito y liquidación", "Aguinaldo, vacaciones y prima vacacional proporcionales", "Prima de antigüedad y su tope", "Indemnización de 3 meses y 20 días por año", "Calculadora en Excel incluida"],
    paginas: 14, peso_bytes: 980843, v_img: "3c5fd203", publicado: "2026-12-06", extras: [{ archivo: "calculadora-finiquito-liquidacion.xlsx", texto: "Calculadora de finiquito y liquidación (Excel)" }],
  },
  {
    slug: "salario-diario-integrado", titulo: "Salario diario integrado (SDI)", titulo_seo: "Ebook gratis: Salario diario integrado (SDI) y factor de integración",
    descripcion: "El SDI no es el sueldo: suma aguinaldo, prima vacacional y otras prestaciones. Guía gratis con la tabla de factores por antigüedad, un ejemplo paso a paso, topes y avisos al IMSS, con calculadora en Excel.",
    bullets: ["Qué es el SDI y qué integra según la Ley del Seguro Social", "Tabla de factores de integración por antigüedad", "Ejemplo paso a paso con partes variables", "Qué no integra y el tope de 25 UMA", "Calculadora en Excel incluida"],
    paginas: 14, peso_bytes: 1133204, v_img: "f8d5ef27", publicado: "2026-12-06", extras: [{ archivo: "calculadora-sdi.xlsx", texto: "Calculadora de SDI (Excel)" }],
  },
  {
    slug: "incapacidades-imss", titulo: "Incapacidades IMSS", titulo_seo: "Ebook gratis: Incapacidades IMSS, guía para patrones con checklist",
    descripcion: "¿Pagas los 3 primeros días? ¿Pagas cuotas? ¿Qué hago con el ST-7? Guía gratis para patrones: enfermedad general, riesgo de trabajo y maternidad, nómina, cuotas IMSS y un checklist de 8 pasos.",
    bullets: ["Enfermedad general, riesgo de trabajo y maternidad: quién paga y cuánto", "Formatos ST-7 y ST-2", "Incapacidad digital y consulta del patrón", "Qué pasa con la nómina y las cuotas IMSS", "Checklist de 8 pasos para cada incapacidad"],
    paginas: 14, peso_bytes: 1023124, v_img: "14b05983", publicado: "2026-12-06",
  },
  {
    slug: "teletrabajo-nom-037", titulo: "Teletrabajo y NOM-037", titulo_seo: "Ebook gratis: Teletrabajo y NOM-037, obligaciones y política en Word",
    descripcion: "Si tu equipo trabaja desde casa más del 40 % del tiempo, ya es teletrabajo según la LFT. Guía gratis con contrato, equipo, internet y luz, desconexión, checklist NOM-037 y plantilla de política en Word.",
    bullets: ["Cuándo aplica el Capítulo XII Bis de la LFT", "Contrato, equipo, internet y luz", "Derecho a la desconexión", "NOM-037: política y checklist del lugar de trabajo", "Plantilla de política de teletrabajo en Word"],
    paginas: 14, peso_bytes: 1000251, v_img: "946d756f", publicado: "2026-12-06", extras: [{ archivo: "politica-teletrabajo.docx", texto: "Política de teletrabajo (Word)" }],
  },
];

const tipoDe = (archivo) => (/\.docx$/i.test(archivo) ? "docx" : /\.xlsx$/i.test(archivo) ? "xlsx" : null);
const ETIQUETA_TIPO = Object.freeze({ xlsx: "Excel", docx: "Word" });

export const EBOOKS = Object.freeze(DATOS.map((d) => {
  const extras = Object.freeze([...(d.excel ? [d.excel] : []), ...(d.extras ?? [])].map((x) => Object.freeze({
    archivo: x.archivo, texto: x.texto, tipo: tipoDe(x.archivo), ruta: `${carpeta(d.slug)}/${x.archivo}`,
  })));
  const excel = extras.find((x) => x.tipo === "xlsx");
  const docx = extras.find((x) => x.tipo === "docx");
  const archivos = Object.freeze({
    pdf: `${carpeta(d.slug)}/adamia-${d.slug}.pdf`,
    portada: `${carpeta(d.slug)}/portada.webp`,
    og: `${carpeta(d.slug)}/og-1200x630.png`,
    social: `${carpeta(d.slug)}/social-1080x1350.png`,
    ...(excel ? { xlsx: excel.ruta } : {}),
    ...(docx ? { docx: docx.ruta } : {}),
  });
  const v = d.v_img ? `?v=${d.v_img}` : "";
  return Object.freeze({
    ...d,
    titulo_seo: d.titulo_seo ?? `Ebook gratis: ${d.titulo}`,
    extras,
    ...(excel ? { excel: Object.freeze({ archivo: excel.archivo, texto: excel.texto }) } : {}),
    archivos,
    // Lo que se pinta o se comparte, con la versión de las imágenes. `archivos` = rutas en disco, sin «?v=».
    imagenes: Object.freeze({ portada: `${archivos.portada}${v}`, og: `${archivos.og}${v}`, social: `${archivos.social}${v}` }),
  });
}));

/** «incluye Calculadora de SDI (Excel) y Política de teletrabajo (Word)», o "" si no trae descargas extra. */
export function textoExtras(e) {
  const t = (e?.extras ?? []).map((x) => x.texto);
  return t.length ? `incluye ${t.length > 1 ? `${t.slice(0, -1).join(", ")} y ${t.at(-1)}` : t[0]}` : "";
}
export const etiquetaTipo = (tipo) => ETIQUETA_TIPO[tipo] ?? "archivo";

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
