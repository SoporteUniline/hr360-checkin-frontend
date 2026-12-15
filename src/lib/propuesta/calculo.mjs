// «Propuesta ADAMIA» (15/12/2026, maqueta aprobada; docs/propuesta-adamia.md): reglas PURAS de la pantalla. El cálculo
// es el MISMO que el del servidor (backend modules/cotizaciones/services/propuesta.js, con calcularTotales = calculo.js)
// para mostrarlo en vivo y armar los PDF; el servidor lo vuelve a hacer y, si su total no coincide con el que se vio
// (total_visto), no manda nada (409). Los precios salen de la lista VIGENTE (GET /cotizaciones/propuesta/config).
import { calcularTotales } from "../cotizaciones/totales.mjs";
import { correoValido } from "../correosReuniones/reglas.mjs";

export { correoValido };

export const IVA = 0.16;
export const TOPE_EMPLEADOS = 100000;
/** Documentos extra además de los tres automáticos (el servidor admite 10 archivos y 20 MB en total). */
export const TOPE_EXTRAS = 7;
export const TOPE_BYTES = 20 * 1024 * 1024;
export const BOTON = "Quiero empezar con ADAMIA";
export const LO_QUE_TIENES = Object.freeze([
  "Asistencias con reloj checador o desde el celular",
  "Nómina con recibos timbrados ante el SAT",
  "Expediente digital, contratos, permisos y vacaciones",
  "Registro de jornada como lo pide la ley 2027",
]);
const COBROS = new Set(["por_empleado", "fijo_mensual"]);

const n2 = (v) => Math.round((Number(v) || 0) * 100) / 100;
/** $1,774.80 · sin decimales cuando es entero y se pide (precios unitarios: $60). */
export function dinero(n, { decimales = true } = {}) {
  const v = Number(n || 0);
  const d = decimales || !Number.isInteger(v) ? 2 : 0;
  return `$${v.toLocaleString("es-MX", { minimumFractionDigits: d, maximumFractionDigits: d })}`;
}
const unaLinea = (v, max = 200) => String(v ?? "").replace(/\p{Cc}/gu, " ").replace(/\s+/g, " ").trim().slice(0, max);
export function entero(v, min, max, omision) {
  const n = Number(v);
  if (v === null || v === undefined || v === "" || !Number.isFinite(n)) return omision;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

// ── Empresa ─────────────────────────────────────────────────────────────────────────────────────────────────────
const FORMA_JURIDICA = /[\s,]+(?:s\.?\s?a\.?\s?p\.?\s?i\.?|s\.?\s?a\.?\s?b\.?|s\.?\s?a\.?\s?s\.?|s\.?\s?a\.?|s\.?\s?de\s?r\.?\s?l\.?|s\.?\s?c\.?|a\.?\s?c\.?)(?:\s+de\s+c\.?\s?v\.?)?\.?\s*$/i;
/** «Empresa Demo S.A. de C.V.» → «Empresa Demo» (solo la forma jurídica del final; igual que el servidor). */
export function empresaCorta(empresa) {
  const completa = unaLinea(empresa, 160);
  const sin = completa.replace(FORMA_JURIDICA, "");
  if (sin === completa) return completa;
  return sin.replace(/[\s,.-]+$/, "").trim() || completa;
}
/** Los nombres que el servidor les pone a los adjuntos automáticos. */
export function nombresAdjuntos(empresa) {
  const corta = empresaCorta(empresa).replace(/[\\/:*?"<>|]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 60) || "tu empresa";
  return {
    cotizacion: `Cotización ADAMIA — ${corta}.pdf`,
    presentacion: `Presentación ADAMIA — ${corta}.pdf`,
    presentacion_pptx: `Presentación ADAMIA — ${corta}.pptx`,
  };
}

// ── Cupón de la web (como la página /precios) ───────────────────────────────────────────────────────────────────
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
function textoBeneficio(c = {}, nombreModulo = null) {
  const tipo = c.tipo || "precio_por_empleado";
  const valor = Number(c.valor ?? c.precio_por_empleado);
  const sobre = c.aplica_a === "modulo" ? ` en ${nombreModulo || c.modulo || "un módulo"}` : "";
  if (tipo === "porcentaje") return `${valor} % de descuento${sobre}`;
  if (tipo === "monto_fijo") return `${dinero(valor, { decimales: false })} de descuento${sobre}`;
  if (tipo === "meses_gratis") {
    if (c.aplica_a === "modulo") return `${nombreModulo || c.modulo || "Módulo"} gratis`;
    return `${plural(Number(c.meses ?? c.meses_duracion) || 1, "mes", "meses")} gratis`;
  }
  return `${dinero(valor, { decimales: false })} por empleado`;
}
export function describirCupon(c, nombreModulo = null) {
  if (!c) return "";
  const beneficio = textoBeneficio(c, nombreModulo);
  if (c.tipo === "meses_gratis" && c.aplica_a !== "modulo") return beneficio;
  if (c.duracion === "siempre") return `${beneficio} para siempre`;
  if (c.duracion === "una_factura") return `${beneficio} en tu primera factura`;
  const meses = Number(c.meses ?? c.meses_duracion) || 1;
  return `${beneficio} ${meses === 1 ? "el primer mes" : `los primeros ${meses} meses`}`;
}
/** Lo que descuenta el cupón en un mes completo (sin IVA). Misma regla que la facturación (billingAdamia). */
function descuentoCupon(cupon, { activos, precioActivo, base, renglones }) {
  const valor = Number(cupon.valor ?? cupon.precio_por_empleado);
  const tipo = cupon.tipo || "precio_por_empleado";
  if (tipo === "precio_por_empleado") return Number.isFinite(valor) && valor >= 0 ? n2(Math.max(0, precioActivo - valor) * activos) : 0;
  if (!["porcentaje", "meses_gratis", "monto_fijo"].includes(tipo)) return 0;
  const modulos = renglones.filter((r) => r.clave.startsWith("modulo:"));
  let sujeto = base;
  if (cupon.aplica_a === "modulo") sujeto = Number(modulos.find((r) => r.clave === `modulo:${cupon.modulo}`)?.importe || 0);
  else if (cupon.aplica_a === "base_modulos") sujeto = base + modulos.reduce((s, r) => s + r.importe, 0);
  sujeto = n2(sujeto);
  if (sujeto <= 0) return 0;
  let monto;
  if (tipo === "porcentaje") monto = sujeto * Math.min(100, Math.max(0, valor || 0)) / 100;
  else if (tipo === "meses_gratis") monto = sujeto;
  else monto = Math.max(0, valor || 0);
  return n2(Math.min(sujeto, monto));
}

// ── Cálculo ─────────────────────────────────────────────────────────────────────────────────────────────────────
export function preciosSeguros(p = {}) {
  const num = (v) => (v !== null && v !== "" && v !== undefined && Number.isFinite(Number(v)) && Number(v) >= 0 ? Number(v) : null);
  const modulos = (Array.isArray(p?.modulos) ? p.modulos : [])
    .filter((m) => m && m.clave && COBROS.has(m.cobro) && Number(m.precio) > 0)
    .map((m) => ({ clave: String(m.clave), nombre: unaLinea(m.nombre ?? m.clave, 80), cobro: m.cobro, precio: Number(m.precio) }));
  return {
    precio_activo: num(p?.precio_activo),
    precio_archivado: num(p?.precio_archivado),
    vigente_desde: p?.vigente_desde ?? null,
    modulos,
    cupon: p?.cupon && p.cupon.codigo ? p.cupon : null,
  };
}

/**
 * { activos, archivados, conIva, modulos (claves elegidas o null = todos los que tienen costo) } + precios (config.precios)
 * → { activos, archivados, precio_activo, precio_archivado, conIva, renglones, modulos, subtotal, iva, total, cupon } |
 *   null mientras no llegan los precios (no se inventan).
 */
export function calcularPropuesta(entrada = {}, precios = null) {
  const p = preciosSeguros(precios);
  if (p.precio_activo === null || p.precio_archivado === null) return null;
  const activos = entero(entrada.activos, 1, TOPE_EMPLEADOS, 1);
  const archivados = entero(entrada.archivados, 0, TOPE_EMPLEADOS, 0);
  const conIva = entrada.conIva !== false;
  const elegidos = Array.isArray(entrada.modulos) ? new Set(entrada.modulos.map(String)) : null;
  const base = [
    { clave: "activos", concepto: "Empleados activos", descripcion: "Precio por empleado activo al mes.", cantidad: activos, precio: p.precio_activo },
    { clave: "archivados", concepto: "Empleados archivados", descripcion: "Inactivos o de baja: conservan su historial.", cantidad: archivados, precio: p.precio_archivado },
  ];
  const modulos = p.modulos.map((m) => ({ ...m, elegido: elegidos ? elegidos.has(m.clave) : true }));
  for (const m of modulos.filter((x) => x.elegido)) {
    base.push({
      clave: `modulo:${m.clave}`, concepto: `Módulo ${m.nombre}`,
      descripcion: m.cobro === "por_empleado" ? `${dinero(m.precio)} por empleado activo al mes.` : `${dinero(m.precio)} al mes.`,
      cantidad: m.cobro === "por_empleado" ? activos : 1, precio: m.precio,
    });
  }
  const t = calcularTotales(base, { conIva, ivaTasa: IVA });
  const renglones = t.items.map((c, i) => ({ clave: base[i].clave, concepto: c.concepto, descripcion: c.descripcion, cantidad: c.cantidad, precio: c.precio, importe: c.importe }));
  const importeBase = n2(renglones.filter((r) => r.clave === "activos" || r.clave === "archivados").reduce((s, r) => s + r.importe, 0));
  let cupon = null;
  if (p.cupon) {
    const descuento = Math.min(t.subtotal, descuentoCupon(p.cupon, { activos, precioActivo: p.precio_activo, base: importeBase, renglones }));
    if (descuento > 0) {
      const sinIva = n2(t.subtotal - descuento);
      const nombreModulo = p.cupon.aplica_a === "modulo" ? (p.modulos.find((m) => m.clave === p.cupon.modulo)?.nombre ?? null) : null;
      cupon = { codigo: unaLinea(p.cupon.codigo, 40), texto: describirCupon(p.cupon, nombreModulo), descuento: n2(descuento), total: n2(sinIva + (conIva ? n2(sinIva * IVA) : 0)) };
    }
  }
  return {
    activos, archivados, precio_activo: p.precio_activo, precio_archivado: p.precio_archivado, vigente_desde: p.vigente_desde, conIva,
    renglones, modulos, subtotal: t.subtotal, iva: t.iva, total: t.total, cupon,
  };
}

export const textoIva = (conIva) => (conIva ? "IVA incluido" : "más IVA");

// ── Textos iniciales (de la maqueta) ────────────────────────────────────────────────────────────────────────────
export const primerNombre = (nombre) => unaLinea(nombre, 150).split(" ")[0] || "";
export const ASUNTO = "Gracias por la reunión: la propuesta de ADAMIA para {empresa}";
export function asuntoInicial(empresa) {
  return ASUNTO.replace("{empresa}", empresaCorta(empresa) || "tu empresa");
}
export function mensajeInicial(firma = "") {
  const nombre = primerNombre(firma);
  return [
    "Hola {nombre},",
    "",
    "Muchas gracias por el tiempo que nos diste en la presentación de ADAMIA. Como quedamos, te envío la información: la cotización según tus empleados y una presentación con todo lo que incluye, para que la compartas con tu equipo.",
    "",
    "Cualquier duda, responde a este correo y con gusto te ayudo.",
    "",
    nombre ? `Saludos,\n${nombre}` : "Saludos,",
  ].join("\n");
}

// ── Estado de la pantalla ───────────────────────────────────────────────────────────────────────────────────────
export function estadoInicial(firma = "") {
  return {
    nombre: "", empresa: "", correo: "", prospecto_id: null, prospecto: null,
    activos: 1, archivados: 0, conIva: true, modulos: null,
    asunto: asuntoInicial(""), asuntoEditado: false,
    mensaje: mensajeInicial(firma), mensajeEditado: false,
    archivos: [],
  };
}

/** El JSON que esperan /vista-previa, /prueba y /enviar (los dos últimos en el campo «datos» del multipart). */
export function cuerpoPropuesta(e, calculo) {
  return {
    para: { nombre: e.nombre, empresa: e.empresa, correo: e.correo, prospecto_id: e.prospecto_id || null },
    activos: entero(e.activos, 1, TOPE_EMPLEADOS, 1),
    archivados: entero(e.archivados, 0, TOPE_EMPLEADOS, 0),
    con_iva: e.conIva !== false,
    ...(Array.isArray(e.modulos) ? { modulos: e.modulos } : {}),
    asunto: e.asunto,
    mensaje: e.mensaje,
    ...(calculo ? { total_visto: calculo.total } : {}),
  };
}

/** Vista previa: el mismo cuerpo, con los documentos extra por nombre (el servidor agrega los tres automáticos). */
export const cuerpoVistaPrevia = (e) => ({ ...cuerpoPropuesta(e, null), adjuntos: e.archivos.map((a) => ({ nombre: a.name, tamano: a.size })) });

/**
 * Prueba y envío: multipart con «datos» (JSON con total_visto), los tres automáticos (cotizacion, presentacion,
 * presentacion_pptx: el servidor les pone el nombre) y los documentos extra («archivos»).
 */
export function formularioPropuesta(e, calculo, generados, Formulario = globalThis.FormData) {
  const f = new Formulario();
  f.append("datos", JSON.stringify(cuerpoPropuesta(e, calculo)));
  f.append("cotizacion", generados.cotizacion, "cotizacion.pdf");
  f.append("presentacion", generados.presentacion, "presentacion.pdf");
  f.append("presentacion_pptx", generados.pptx, "presentacion.pptx");
  for (const a of e.archivos) f.append("archivos", a, a.name);
  return f;
}

/** { campo: mensaje } con lo que falta. conCorreo: al enviar al cliente (la prueba va a ti). */
export function erroresPropuesta(e, { conCorreo = true } = {}) {
  const err = {};
  if (!unaLinea(e.nombre)) err.nombre = "Escribe el nombre de la persona.";
  if (!unaLinea(e.empresa)) err.empresa = "Escribe el nombre de la empresa.";
  if (conCorreo && !correoValido(e.correo)) err.correo = e.correo ? "Ese correo no es válido." : "Escribe el correo de la persona.";
  else if (e.correo && !correoValido(e.correo)) err.correo = "Ese correo no es válido.";
  if (!Number.isInteger(Number(e.activos)) || Number(e.activos) < 1) err.activos = "Los empleados activos van de 1 en adelante.";
  if (!Number.isInteger(Number(e.archivados)) || Number(e.archivados) < 0) err.archivados = "Los archivados van de 0 en adelante.";
  if (!unaLinea(e.asunto)) err.asunto = "Escribe el asunto.";
  if (!String(e.mensaje ?? "").trim()) err.mensaje = "Escribe el mensaje.";
  return err;
}

/** «1 destinatario · 3 adjuntos automáticos · total $1,774.80 al mes» */
export function resumenBarra(e, calculo) {
  const extras = e.archivos.length;
  const partes = [e.correo ? "1 destinatario" : "Sin destinatario", `3 adjuntos automáticos${extras ? ` + ${extras === 1 ? "1 documento" : `${extras} documentos`}` : ""}`];
  if (calculo) partes.push(`total ${dinero(calculo.total)} al mes`);
  return partes.join(" · ");
}

// ── Lo que muestran la cotización y la presentación ──────────────────────────────────────────────────────────────
const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
/** «Diciembre 2026» en la Ciudad de México. */
export function fechaPortada(ahora = new Date()) {
  const [a, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City", year: "numeric", month: "2-digit" }).format(ahora).split("-");
  return `${MESES[Number(m) - 1]} ${a}`;
}

/** Datos de las 11 láminas. */
export function datosPresentacion({ e, calculo, vendedor, correo, ahora = new Date() }) {
  const corta = empresaCorta(e.empresa) || "tu empresa";
  return {
    empresa: corta,
    empresaMayus: corta.toLocaleUpperCase("es-MX"),
    activos: calculo.activos,
    archivados: calculo.archivados,
    precioActivo: dinero(calculo.precio_activo, { decimales: false }),
    precioArchivado: dinero(calculo.precio_archivado, { decimales: false }),
    total: dinero(calculo.total),
    iva: textoIva(calculo.conIva),
    conModulos: calculo.renglones.some((r) => r.clave.startsWith("modulo:")),
    vendedor: primerNombre(vendedor) || "ADAMIA",
    correo: correo || "sistema@adamia.com.mx",
    fecha: fechaPortada(ahora),
  };
}

/** La cotización (PDF de src/lib/cotizaciones/pdf.mjs) con los renglones del cálculo. */
export function cotizacionParaPdf({ e, calculo, asesor, ahora = new Date() }) {
  return {
    folio: "", fecha: ahora.toISOString(), vence: null, pago_titulo: "Cotización", asesor: asesor || "",
    cliente: { nombre: e.nombre, empresa: e.empresa, correo: e.correo, telefono: "" },
    conceptos: calculo.renglones.map((r) => ({ concepto: r.concepto, descripcion: r.descripcion, cantidad: r.cantidad, precio: r.precio, descuento: 0, importe: r.importe })),
    subtotal: calculo.subtotal, descuento: 0, iva: calculo.iva, total: calculo.total, moneda: "MXN",
  };
}
