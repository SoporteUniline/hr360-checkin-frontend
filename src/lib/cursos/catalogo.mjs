// Cursos gratis en video para captar prospectos (14/12/2026, pedido de Diego): /cursos y /cursos/<slug>.
// Puro: lo usan las páginas, el sitemap y las pruebas (scripts/test-cursos.mjs). El envío del registro está aparte, en
// ./registro.js (la única pieza que habla con el backend).
//
// VIDEOS Y PORTADAS: los archivos NO van en el repo. Cada capítulo apunta a `${BASE_MEDIOS}/capN.mp4` y `capN.jpg`.
// Mientras `listo` sea false, la página muestra «Próximamente» en ese capítulo (y también si el video no carga).
// Al subir un video: pon su `listo: true` (y su duración). Si se alojan fuera del sitio (S3/CDN), cambia BASE_MEDIOS
// por la URL completa (https://…/cursos/ley-2027); las rutas de abajo se arman solas.

export const SLUG_LEY_2027 = "ley-2027";
const BASE_MEDIOS = "/cursos/ley-2027";

// WhatsApp de ventas de ADAMIA (el mismo de /contacto).
export const WHATSAPP_VENTAS = "523171288029";
export const enlaceWhatsapp = (texto) => `https://wa.me/${WHATSAPP_VENTAS}?text=${encodeURIComponent(texto)}`;

const capitulo = (n, titulo, resumen, extra = {}) => ({
  n,
  titulo,
  resumen,
  video: `${BASE_MEDIOS}/cap${n}.mp4`,
  portada: `${BASE_MEDIOS}/cap${n}.jpg`,
  // FALTA el archivo mientras sea false (cap1.mp4 … cap5.mp4 y sus portadas .jpg todavía no existen).
  listo: false,
  duracion: null, // «4 min» cuando exista el video
  ...extra,
});

export const CURSOS = Object.freeze([
  {
    slug: SLUG_LEY_2027,
    ruta: `/cursos/${SLUG_LEY_2027}`,
    publicado: "2026-12-14",
    eyebrow: "Curso gratis",
    titulo: "Ley 2027 en tu empresa",
    subtitulo: "5 videos cortos para tener tu horario y tu registro listos antes del 1 de enero",
    titulo_seo: "Curso gratis Ley 2027: jornada de 46 horas y registro electrónico",
    descripcion: "Curso gratis en 5 videos cortos: qué cambia el 1 de enero con la reforma a la LFT, cómo rehacer tus horarios a 46 horas, horas extra dobles y triples, registro electrónico y checklist final.",
    og: "/og/recursos/ley-2027.jpg",
    capitulos: [
      capitulo(1, "Qué cambia el 1 de enero", "Lo que la reforma a la LFT cambia en tu empresa y desde cuándo."),
      capitulo(2, "La jornada baja a 46 horas: rehaz tus horarios", "Cómo acomodar turnos y descansos sin que se te descuadre la semana."),
      capitulo(3, "Horas extra: dobles y triples", "Cuándo se pagan dobles, cuándo triples y cómo llevar la cuenta."),
      capitulo(4, "El registro electrónico", "Qué debe guardar tu registro de entradas y salidas, y cómo tenerlo al día."),
      capitulo(5, "Checklist final", "La lista para revisar antes del 1 de enero y no dejar nada fuera."),
    ],
    leyenda: "Contenido educativo creado con IA con base en la LFT. No sustituye asesoría legal.",
    fuentes: [
      "Decreto de reforma a la Ley Federal del Trabajo (DOF 01/05/2026)",
      "Arts. 67, 68 y 132 fr. XXXIV de la Ley Federal del Trabajo",
    ],
    venta: {
      texto: "Tu gente checa, tú ves la nómina lista. ADAMIA, $60 por empleado al mes.",
      demo: { texto: "Pide tu demo por WhatsApp", href: enlaceWhatsapp("Hola, vi el curso Ley 2027 y quiero una demo de ADAMIA") },
      precios: { texto: "Ver precios", href: "/precios" },
    },
  },
]);

export const cursoPorSlug = (slug) => CURSOS.find((c) => c.slug === slug) ?? null;
/** ¿Se puede reproducir? Solo si su archivo ya se subió (listo) y tiene URL. */
export const capituloDisponible = (c) => c?.listo === true && Boolean(c.video);
export const capitulosFaltantes = (curso) => curso.capitulos.filter((c) => !capituloDisponible(c)).map((c) => c.n);

// ── Registro ────────────────────────────────────────────────────────────────────────────────────────────────────
// Mismos rangos que acepta el backend para la ficha de venta (ventas_prospectos.empleados_rango; RANGOS de ventas).
export const RANGOS_EMPLEADOS = Object.freeze([
  { clave: "1-25", nombre: "1 a 25" },
  { clave: "26-50", nombre: "26 a 50" },
  { clave: "51-100", nombre: "51 a 100" },
  { clave: "100+", nombre: "Más de 100" },
]);

const CORREO = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

/** WhatsApp de México a 10 dígitos (acepta espacios, guiones y +52 / 52 delante) → «+52XXXXXXXXXX» o null. */
export function whatsappMx(v) {
  let d = String(v ?? "").replace(/\D/g, "");
  if (d.length === 12 && d.startsWith("52")) d = d.slice(2);
  else if (d.length === 13 && d.startsWith("521")) d = d.slice(3);
  return /^[1-9]\d{9}$/.test(d) ? `+52${d}` : null;
}

/** Errores del formulario → { campo: mensaje } (vacío = se puede enviar). El correo es opcional. */
export function erroresRegistro(f = {}) {
  const e = {};
  if (String(f.nombre ?? "").trim().length < 2) e.nombre = "Escribe tu nombre.";
  if (String(f.empresa ?? "").trim().length < 2) e.empresa = "Escribe el nombre de tu empresa.";
  if (!whatsappMx(f.whatsapp)) e.whatsapp = "Escribe tu WhatsApp a 10 dígitos.";
  if (!RANGOS_EMPLEADOS.some((r) => r.clave === f.empleados)) e.empleados = "Elige cuántas personas trabajan en tu empresa.";
  const correo = String(f.correo ?? "").trim();
  if (correo && !CORREO.test(correo.toLowerCase())) e.correo = "Revisa tu correo (ejemplo: nombre@empresa.com) o déjalo vacío.";
  if (f.aviso !== true) e.aviso = "Para registrarte acepta el Aviso de privacidad.";
  return e;
}

// Origen del prospecto. El backend (modules/attendance/services/prospectos.js, ORIGENES) hoy solo acepta
// popup | contacto | recurso | ebook | partner: un tipo nuevo («curso») respondería 400 «Origen no válido.».
// Por eso, mientras el backend no agregue «curso», va como «contacto» y el curso se distingue en la ficha de venta por
// sus UTM (utm_campaign = «curso-ley2027»). Cuando el backend acepte «curso», cambia ORIGEN_TIPO a "curso".
export const ORIGEN_CURSO = "curso-ley2027";
export const ORIGEN_TIPO = "contacto";

/** UTM que se guardan: las del anuncio si llegó por uno; la campaña siempre es la del curso. */
export function utmCurso(deUrl) {
  return {
    source: deUrl?.source || ORIGEN_CURSO,
    medium: deUrl?.medium || "curso",
    campaign: deUrl?.campaign && deUrl.campaign !== ORIGEN_CURSO ? `${ORIGEN_CURSO}/${deUrl.campaign}`.slice(0, 150) : ORIGEN_CURSO,
  };
}

/** Cuerpo de POST /checador/prospectos/publico (mismo endpoint que /contacto, ebooks y partners). */
export function cuerpoRegistroCurso(f, { slug, avisoVersion, utm = null, partner = null }) {
  const correo = String(f.correo ?? "").trim().toLowerCase();
  return {
    nombre: String(f.nombre ?? "").trim(),
    celular: whatsappMx(f.whatsapp),
    correo: correo && CORREO.test(correo) ? correo : null,
    empresa: String(f.empresa ?? "").trim() || null,
    empleados: f.empleados || null,
    origen: { tipo: ORIGEN_TIPO, curso: ORIGEN_CURSO, slug },
    aviso_version: avisoVersion,
    acepta_noticias: false,
    utm: utmCurso(utm),
    ...(partner ? { partner } : {}),
    ...(f.sitio_web ? { sitio_web: f.sitio_web } : {}),
  };
}

// Lo que se recuerda en este navegador para no volver a pedir el registro (localStorage; nunca datos personales).
export const claveRegistro = (slug) => `adamia-curso-${slug}`;
export const marcaRegistro = (ahora = new Date()) => JSON.stringify({ registrado: true, en: ahora.toISOString() });
export function yaRegistrado(texto) {
  try {
    return JSON.parse(String(texto ?? "null"))?.registrado === true;
  } catch {
    return false;
  }
}
