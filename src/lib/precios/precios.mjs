// Precios de ADAMIA (03/12/2026). Una sola lista de precios en el Dashboard (hr360-checkin-backend/docs/precios-adamia.md)
// que usan la facturación, Contratar plan, el cotizador, Mi suscripción y la página pública /precios.
// Reglas de presentación puras (se prueban sin navegador). Si el servidor no responde (o es una versión sin la lista),
// las páginas públicas usan los precios de hoy: $60 por empleado activo y $15 por archivado.

export const PRECIOS_OMISION = Object.freeze({
  moneda: "MXN",
  precio_activo: 60,
  precio_archivado: 15,
  vigente_desde: null,
  modulos: [],
  cupon: null,
});

export const RUTA_PUBLICA = "/checador/precios/publico";

const numero = (v, omision) => {
  const n = Number(v);
  return v !== null && v !== undefined && v !== "" && Number.isFinite(n) && n >= 0 ? n : omision;
};

/** Respuesta de /checador/precios/publico → datos seguros para pintar (con los de hoy si falta algo). */
export function normalizarPublico(datos) {
  if (!datos || typeof datos !== "object") return { ...PRECIOS_OMISION };
  return {
    moneda: "MXN",
    precio_activo: numero(datos.precio_activo, PRECIOS_OMISION.precio_activo),
    precio_archivado: numero(datos.precio_archivado, PRECIOS_OMISION.precio_archivado),
    vigente_desde: datos.vigente_desde ?? null,
    modulos: Array.isArray(datos.modulos)
      ? datos.modulos.filter((m) => m && m.clave).map((m) => ({
        clave: String(m.clave), nombre: String(m.nombre ?? m.clave), descripcion: m.descripcion ?? "", base: Boolean(m.base),
        cobro: ["por_empleado", "fijo_mensual"].includes(m.cobro) && Number(m.precio) > 0 ? m.cobro : "incluido",
        precio: ["por_empleado", "fijo_mensual"].includes(m.cobro) ? numero(m.precio, 0) : 0,
      }))
      : [],
    cupon: datos.cupon && datos.cupon.codigo ? datos.cupon : null,
  };
}

export const redondear = (n) => Math.round(Number(n || 0) * 100) / 100;

/** «$1,425.00» (o «$60» con decimales: false). */
export function dinero(valor, { decimales = true } = {}) {
  const n = Number(valor || 0);
  return new Intl.NumberFormat("es-MX", {
    style: "currency", currency: "MXN",
    minimumFractionDigits: decimales || !Number.isInteger(n) ? 2 : 0, maximumFractionDigits: 2,
  }).format(n);
}

/** «2027-01-01» → «01/01/2027». */
export const fechaCorta = (iso) => (iso ? String(iso).slice(0, 10).split("-").reverse().join("/") : "");

/** Texto del cobro de un módulo: «Incluido», «$20.00 / empleado», «$900.00 / mes». */
export function textoCobro(cobro, precio) {
  if (cobro === "por_empleado") return `${dinero(precio)} / empleado`;
  if (cobro === "fijo_mensual") return `${dinero(precio)} / mes`;
  return "Incluido";
}

/**
 * Calculadora (página /precios y cotizador): empleados activos y archivados × precio, más los módulos elegidos.
 * elegidos: claves de módulos con costo que la persona marcó. Regresa { lineas, total }.
 */
export function calcularMensual({ activos = 0, archivados = 0, elegidos = [], precios = PRECIOS_OMISION } = {}) {
  const a = Math.max(0, Math.floor(Number(activos) || 0));
  const r = Math.max(0, Math.floor(Number(archivados) || 0));
  const lineas = [
    { clave: "activos", concepto: "Empleados activos", cantidad: a, precio: precios.precio_activo, importe: redondear(a * precios.precio_activo) },
    { clave: "archivados", concepto: "Empleados archivados", cantidad: r, precio: precios.precio_archivado, importe: redondear(r * precios.precio_archivado) },
  ];
  const marcados = new Set(elegidos);
  for (const m of precios.modulos ?? []) {
    if (m.cobro === "incluido" || !marcados.has(m.clave)) continue;
    const cantidad = m.cobro === "por_empleado" ? a : 1;
    lineas.push({ clave: `modulo:${m.clave}`, concepto: m.nombre, cantidad, precio: m.precio, cobro: m.cobro, importe: redondear(cantidad * m.precio) });
  }
  return { lineas, total: redondear(lineas.reduce((s, l) => s + l.importe, 0)) };
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** «1 mes», «3 meses», «1 factura», «Para siempre». */
export function textoDuracion(c = {}) {
  if (c.duracion === "siempre") return "Para siempre";
  if (c.duracion === "una_factura") return "1 factura";
  return plural(Number(c.meses ?? c.meses_duracion) || 1, "mes", "meses");
}

/** Qué da un cupón, corto: «$10 por empleado», «30 % de descuento», «Nómina gratis», «1 mes gratis», «$500 de descuento». */
export function textoBeneficio(c = {}, nombreModulo = null) {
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

/** Frase para el banner público: «$10 por empleado los primeros 2 meses». */
export function describirCupon(c, nombreModulo = null) {
  if (!c) return "";
  const beneficio = textoBeneficio(c, nombreModulo);
  if (c.tipo === "meses_gratis" && c.aplica_a !== "modulo") return beneficio;
  if (c.duracion === "siempre") return `${beneficio} para siempre`;
  if (c.duracion === "una_factura") return `${beneficio} en tu primera factura`;
  const meses = Number(c.meses ?? c.meses_duracion) || 1;
  return `${beneficio} ${meses === 1 ? "el primer mes" : `los primeros ${meses} meses`}`;
}

/** «Para»: Empresas nuevas / Todas / Solo <empresa>. */
export function textoPara(c = {}) {
  if (c.para === "todas") return "Todas";
  if (c.para === "empresa") return c.empresa_nombre ? `Solo ${c.empresa_nombre}` : "Una empresa";
  return "Empresas nuevas";
}

export const TONO_ESTADO_CUPON = { activo: "exito", pausado: "neutro", vencido: "error", agotado: "aviso", usado: "info" };
export const TEXTO_ESTADO_CUPON = { activo: "Activo", pausado: "Pausado", vencido: "Vencido", agotado: "Agotado", usado: "Usado" };

/**
 * Ejemplo del formulario de cupón: «Con 22 empleados pagan $330.00 el primer mes en lugar de $1,320.00».
 * Solo empleados activos (sin módulos ni archivados), como en el mockup.
 */
export function ejemploCupon(form, { empleados = 22, precioActivo = 60 } = {}) {
  const normal = redondear(empleados * precioActivo);
  const valor = Number(form.valor);
  let paga = normal;
  if (form.tipo === "precio_por_empleado" && Number.isFinite(valor) && valor >= 0) paga = redondear(empleados * valor);
  else if (form.tipo === "porcentaje" && valor > 0) paga = redondear(normal * (1 - Math.min(100, valor) / 100));
  else if (form.tipo === "monto_fijo" && valor > 0) paga = redondear(Math.max(0, normal - valor));
  else if (form.tipo === "meses_gratis") paga = 0;
  const cuando = form.duracion === "siempre" ? "cada mes" : form.duracion === "una_factura" ? "en su primera factura"
    : Number(form.meses_duracion) > 1 ? `los primeros ${Number(form.meses_duracion)} meses` : "el primer mes";
  const despues = form.duracion === "siempre" ? "" : form.duracion === "una_factura" ? "Después, su precio normal."
    : `Desde el mes ${Number(form.meses_duracion || 1) + 1}, su precio normal.`;
  return { empleados, normal, paga, cuando, despues };
}

/** Validación del formulario de cupón en la pantalla (el servidor vuelve a validar). Regresa { error } o { datos }. */
export function validarCupon(f) {
  const codigo = String(f.codigo ?? "").trim().toUpperCase();
  if (!codigo) return { error: "Escribe el código del cupón." };
  if (!/^[A-Z0-9_-]+$/.test(codigo)) return { error: "El código solo lleva letras, números y guion, sin espacios." };
  const valor = Number(f.valor);
  if (f.tipo === "precio_por_empleado" && (f.valor === "" || !Number.isFinite(valor) || valor < 0)) return { error: "Escribe el precio por empleado activo." };
  if (f.tipo === "porcentaje" && (!(valor > 0) || valor > 100)) return { error: "El porcentaje va de 1 a 100." };
  if (f.tipo === "monto_fijo" && !(valor > 0)) return { error: "Escribe el monto del descuento." };
  const meses = Number(f.meses_duracion);
  if (f.duracion === "meses" && (!Number.isInteger(meses) || meses < 1)) return { error: "Escribe cuántos meses dura (1 o más)." };
  if (f.aplica_a === "modulo" && !f.modulo) return { error: "Elige el módulo." };
  if (f.para === "empresa" && !f.id_empresa) return { error: "Elige la empresa." };
  const usos = f.usos_maximos === "" || f.usos_maximos == null ? null : Number(f.usos_maximos);
  if (usos !== null && (!Number.isInteger(usos) || usos < 1)) return { error: "Usos máximos: un número entero (vacío = sin límite)." };
  return {
    datos: {
      codigo, tipo: f.tipo,
      precio_por_empleado: f.tipo === "precio_por_empleado" ? valor : 0,
      valor: f.tipo === "porcentaje" || f.tipo === "monto_fijo" ? valor : null,
      duracion: f.duracion, meses_duracion: f.duracion === "meses" ? meses : 1,
      aplica_a: f.tipo === "precio_por_empleado" ? "base" : f.aplica_a, modulo: f.aplica_a === "modulo" ? f.modulo : null,
      para: f.para, id_empresa: f.para === "empresa" ? Number(f.id_empresa) : null,
      usos_maximos: usos, fecha_limite: f.fecha_limite || null, mostrar_en_web: Boolean(f.mostrar_en_web) && f.para !== "empresa",
      descripcion: f.descripcion?.trim() || null, activo: f.activo !== false,
    },
  };
}

/** Enlace a Contratar con el cupón vigente de la web (Contratar ya lee ?cupon=). */
export function enlaceContratar(cupon) {
  return cupon?.codigo ? `/contratar-plan?cupon=${encodeURIComponent(cupon.codigo)}` : "/contratar-plan";
}
