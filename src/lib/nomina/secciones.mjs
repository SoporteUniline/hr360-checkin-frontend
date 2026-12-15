// Secciones del módulo Nómina (01/12/2026, pedido del dueño: «no quiero tabs cuando tienen vista»). Cada sección es su
// página y se llega a ella desde el menú lateral (Sidebar/nav-main.jsx), en este mismo orden; el encabezado del módulo
// (ModuloNomina) toma de aquí el título y el subtítulo de la sección actual.
// (02/12/2026, menú ordenado) `enConfiguracion`: la sección vive en Configuración › Nómina con ese nombre, no en el
// grupo Nómina.
const RAIZ = "/panel/nomina";
// Primer segmento después de /panel/nomina que es una sección (o una dirección vieja); cualquier otro es el detalle de
// una nómina (/panel/nomina/<id> y /panel/nomina/<id>/timbrado), que pertenece a «Nóminas».
const PROPIAS = new Set(["nominas", "bonos", "prestamos", "configuracion", "timbrado", "timbres", "ajustes"]);
const bajo = (path, href) => path === href || path.startsWith(`${href}/`);
const segmento = (path) => (path.startsWith(`${RAIZ}/`) ? path.slice(RAIZ.length + 1).split(/[/?#]/)[0] : "");

export const SECCIONES_NOMINA = [
  // (29/11/2026) Dashboard de nómina: la pantalla de entrada del módulo (docs/nomina/dashboard.md).
  {
    clave: "resumen", href: RAIZ, texto: "Resumen", titulo: "Nómina",
    subtitulo: "Cuánto cuesta la nómina, a dónde se va el dinero y qué revisar antes de autorizar.",
    activa: (path) => path === RAIZ,
  },
  {
    clave: "nominas", href: `${RAIZ}/nominas`, texto: "Nóminas", titulo: "Nóminas",
    subtitulo: "Calcula, revisa y autoriza el pago de tu equipo. Recibos sin timbrar.",
    activa: (path) => bajo(path, `${RAIZ}/nominas`) || (!!segmento(path) && !PROPIAS.has(segmento(path))),
  },
  {
    clave: "bonos", href: `${RAIZ}/bonos`, texto: "Bonos y descuentos", titulo: "Bonos y descuentos",
    subtitulo: "Catálogo de bonos y descuentos y a quién se le aplican.",
    activa: (path) => bajo(path, `${RAIZ}/bonos`) || bajo(path, `${RAIZ}/ajustes`),
  },
  {
    clave: "prestamos", href: `${RAIZ}/prestamos`, texto: "Préstamos", titulo: "Préstamos",
    subtitulo: "Sin intereses. Se descuentan en la nómina cuando la persona firma su acuerdo.",
    activa: (path) => bajo(path, `${RAIZ}/prestamos`),
  },
  // (27/11/2026) Nómina formal: el interruptor, datos fiscales de la empresa y de cada persona, y lo que falta.
  {
    clave: "configuracion", href: `${RAIZ}/configuracion`, texto: "Configuración", titulo: "Configuración de nómina", enConfiguracion: "Configuración de nómina",
    subtitulo: "Nómina formal (ISR e IMSS), datos fiscales y lo que falta para calcularla.",
    activa: (path) => bajo(path, `${RAIZ}/configuracion`),
  },
  // (28/11/2026) Timbrado CFDI de nómina: sello digital, datos para timbrar y timbres del mes.
  {
    clave: "timbrado", href: `${RAIZ}/timbrado`, texto: "Timbrado", titulo: "Timbrado", enConfiguracion: "Timbrado",
    subtitulo: "Sello digital (CSD), datos para timbrar los recibos ante el SAT, logo del recibo y timbres del mes.",
    activa: (path) => bajo(path, `${RAIZ}/timbrado`),
  },
  // (29/11/2026) Venta de timbres: saldo, compra con Stripe e historial (página propia, estilo ADAMIA).
  {
    clave: "timbres", href: `${RAIZ}/timbres`, texto: "Mis timbres", titulo: "Mis timbres", enConfiguracion: "Mis timbres",
    subtitulo: "Saldo, compra e historial de tus timbres de nómina.",
    activa: (path) => bajo(path, `${RAIZ}/timbres`),
  },
];

/** Sección de nómina de una ruta (la primera si ninguna coincide). */
export function seccionNomina(pathname) {
  const path = String(pathname ?? "").split(/[?#]/)[0].replace(/(.)\/+$/, "$1");
  return SECCIONES_NOMINA.find((s) => s.activa(path)) ?? SECCIONES_NOMINA[0];
}
