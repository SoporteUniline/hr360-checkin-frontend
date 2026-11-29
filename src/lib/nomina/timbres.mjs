// Venta de timbres de nómina (29/11/2026) · lógica de pantalla sin React (scripts/test-timbres.mjs). La autoridad es el
// backend (hr360-checkin-backend/docs/timbrado-nomina.md §6): el precio, el mínimo, el múltiplo y los paquetes los pone el
// administrador de ADAMIA y el TOTAL que se cobra lo calcula el servidor. Aquí solo se muestra la cuenta, se valida antes
// de mandar y se manda el total que vio la persona para que el servidor rechace si cambió (409 TOTAL_CAMBIO).

export const RUTA_TIMBRES = "/panel/nomina/timbres";
export const UMBRAL_BAJO = 50;
const PRECIO_POR_OMISION = 1.16;
const MAXIMO = 100000;

const FORMATO_MXN = new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN", minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const mxn = (v) => FORMATO_MXN.format(Number(v) || 0);
export const miles = (n) => Number(n || 0).toLocaleString("es-MX");
export const plural = (n, uno, varios) => `${miles(n)} ${Number(n) === 1 ? uno : varios}`;
export const textoFaltan = (n) => `Te faltan ${plural(n, "timbre", "timbres")}`;

// Configuración de venta que manda el servidor (GET /venta) con valores seguros si falta.
export function configVenta(d) {
  return {
    precio: Number(d?.precio_con_iva) > 0 ? Number(d.precio_con_iva) : PRECIO_POR_OMISION,
    minimo: Number(d?.minimo) > 0 ? Number(d.minimo) : 100,
    multiplo: Number(d?.multiplo) > 0 ? Number(d.multiplo) : 100,
    libre: d?.cantidad_libre !== false,
    atajos: Array.isArray(d?.atajos) ? d.atajos : [],
    paquetes: Array.isArray(d?.paquetes) ? d.paquetes : [],
  };
}

// Cantidad libre: entero, ≥ mínimo, múltiplo del múltiplo, ≤ 100,000. → { ok, cantidad } | { ok: false, error }
export function validarCantidad(valor, cfg = configVenta()) {
  const texto = String(valor ?? "").replace(/[,\s]/g, "");
  if (!/^\d+$/.test(texto)) return { ok: false, error: `Escribe cuántos timbres (de ${miles(cfg.multiplo)} en ${miles(cfg.multiplo)}).` };
  const n = Number(texto);
  if (n < cfg.minimo) return { ok: false, error: `El mínimo es de ${miles(cfg.minimo)} timbres.` };
  if (n % cfg.multiplo !== 0) return { ok: false, error: `Los timbres se compran de ${miles(cfg.multiplo)} en ${miles(cfg.multiplo)}.` };
  if (n > MAXIMO) return { ok: false, error: `El máximo por compra es de ${miles(MAXIMO)} timbres.` };
  return { ok: true, cantidad: n };
}

// + / − del selector: se mueve de múltiplo en múltiplo sin bajar del mínimo ni pasar del máximo.
export function pasoCantidad(actual, delta, cfg = configVenta()) {
  const base = Number(actual) || cfg.minimo;
  const n = Math.round((base + delta * cfg.multiplo) / cfg.multiplo) * cfg.multiplo;
  return Math.min(MAXIMO - (MAXIMO % cfg.multiplo), Math.max(cfg.minimo, n));
}

// Total con IVA incluido de una cantidad libre, en centavos enteros (la misma cuenta que el servidor).
export function totalCantidad(cantidad, cfg = configVenta()) {
  const precio = Math.round(cfg.precio * 100);
  const total = Math.round(Number(cantidad) || 0) * precio;
  const subtotal = Math.round((total * 100) / 116);
  return { total: total / 100, subtotal: subtotal / 100, iva: (total - subtotal) / 100 };
}

// Cuerpo exacto del POST /venta/comprar (el servidor recalcula; total_mxn solo sirve para detectar un cambio de precio).
export function cuerpoCompra({ empresa, paquete = null, cantidad = null, cfg = configVenta() }) {
  if (paquete) return { empresa, id_paquete: paquete.id, total_mxn: paquete.total_mxn };
  return { empresa, cantidad: Number(cantidad), total_mxn: totalCantidad(cantidad, cfg).total };
}

// Saldo: tono y aviso para la tarjeta grande. cobro_activo === false → «todavía no se cobra».
export function avisoSaldo(d) {
  if (!d?.disponible) return null;
  if (d.cobro_activo === false) return { tono: "azul", texto: "El cobro de timbres aún no está activo: tus recibos se timbran sin descontar. Puedes comprar desde ahora." };
  if (Number(d.saldo) <= 0) return { tono: "rojo", texto: "No tienes timbres: compra para poder timbrar tus recibos." };
  if (Number(d.saldo) < UMBRAL_BAJO) return { tono: "ambar", texto: `Te quedan menos de ${UMBRAL_BAJO} timbres. Compra para no quedarte sin timbrar.` };
  return null;
}

const TIPOS = {
  compra: { texto: "Compra", tono: "exito" },
  consumo: { texto: "Timbrado", tono: "info" },
  regalo: { texto: "Regalo", tono: "neutro" },
  ajuste: { texto: "Ajuste", tono: "aviso" },
  reembolso: { texto: "Reembolso", tono: "error" },
};
export const tipoMovimiento = (t) => TIPOS[t] ?? { texto: t, tono: "neutro" };
export const cantidadConSigno = (n) => `${Number(n) > 0 ? "+" : Number(n) < 0 ? "−" : ""}${miles(Math.abs(Number(n) || 0))}`;

// Al volver de Stripe (?compra=ok|cancelada&folio=N) según el estado que reporta el servidor.
export function mensajeRegreso({ compra, folio, simulada }, estado) {
  if (!compra) return null;
  if (compra === "cancelada") return { tono: "azul", texto: "Cancelaste el pago. No se hizo ningún cargo." };
  if (compra !== "ok") return null;
  const f = `folio TIM-${folio}`;
  if (estado === "pagada") return { tono: "verde", texto: `¡Listo! Tus timbres (${f}) ya están en tu saldo.${simulada ? " (Compra de prueba: no se cobró nada.)" : ""}` };
  if (estado === "revisar" || estado === "error") return { tono: "ambar", texto: `Tu pago (${f}) quedó en revisión. Escríbenos y lo resolvemos.` };
  if (estado === "fallida") return { tono: "ambar", texto: `Tu pago (${f}) no se completó: la ficha de OXXO o la transferencia venció. No se cobró nada; puedes comprar de nuevo.` };
  return { tono: "azul", texto: `Estamos confirmando tu pago con el banco (${f}). Tus timbres aparecen en cuanto llegue.` };
}
export const debeEsperar = (regreso, estado) => regreso?.compra === "ok" && !["pagada", "revisar", "error", "fallida"].includes(estado);

// Logo: PNG, JPG o WebP de hasta 2 MB (el servidor vuelve a revisar los bytes).
export function revisarLogo(archivo) {
  if (!archivo) return "Elige la imagen del logo.";
  if (!/^image\/(png|jpeg|webp)$/.test(archivo.type ?? "") && !/\.(png|jpe?g|webp)$/i.test(archivo.name ?? "")) return "El logo debe ser PNG, JPG o WebP.";
  if (archivo.size > 2 * 1024 * 1024) return "El logo pesa más de 2 MB: usa una imagen más ligera.";
  return null;
}
export const esWebp = (archivo) => /webp/i.test(archivo?.type ?? "") || /\.webp$/i.test(archivo?.name ?? "");

// ───────── Administrador ─────────
// Precio de venta: { precio, minimo, multiplo, libre } capturados → cuerpo del PUT o { error }.
export function validarPrecio({ precio, minimo, multiplo, libre }) {
  const p = Number(String(precio ?? "").replace(/[$,\s]/g, ""));
  if (!Number.isFinite(p) || p <= 0) return { error: "El precio por timbre debe ser mayor a $0." };
  if (Math.abs(Math.round(p * 100) - p * 100) > 1e-6) return { error: "El precio lleva máximo 2 decimales." };
  if (p > 1000) return { error: "El precio máximo es de $1,000 por timbre." };
  const mu = Number(multiplo);
  const mi = Number(minimo);
  if (!Number.isInteger(mu) || mu < 1) return { error: "El múltiplo debe ser un número entero de 1 en adelante." };
  if (!Number.isInteger(mi) || mi < 1) return { error: "El mínimo debe ser un número entero de 1 en adelante." };
  if (mi % mu !== 0) return { error: `El mínimo debe ser múltiplo de ${miles(mu)}.` };
  return { datos: { precio_con_iva: Math.round(p * 100) / 100, minimo: mi, multiplo: mu, cantidad_libre: Boolean(libre) } };
}

// Paquete capturado → cuerpo del POST/PUT o { error }; con la cuenta del precio por timbre y el ahorro para mostrar.
export function validarPaquete({ nombre, cantidad, total, etiqueta = "", activo = true, orden = 0 }) {
  const n = String(nombre ?? "").trim();
  if (n.length < 2 || n.length > 80) return { error: "El nombre lleva de 2 a 80 letras." };
  const c = Number(String(cantidad ?? "").replace(/[,\s]/g, ""));
  if (!Number.isInteger(c) || c < 1 || c > MAXIMO) return { error: `Los timbres del paquete van de 1 a ${miles(MAXIMO)}.` };
  const t = Number(String(total ?? "").replace(/[$,\s]/g, ""));
  if (!Number.isFinite(t) || t <= 0) return { error: "El precio del paquete debe ser mayor a $0." };
  if (Math.abs(Math.round(t * 100) - t * 100) > 1e-6) return { error: "El precio lleva máximo 2 decimales." };
  const e = String(etiqueta ?? "").trim();
  if (e.length > 40) return { error: "La etiqueta lleva máximo 40 letras." };
  return { datos: { nombre: n, cantidad: c, precio_total_mxn: Math.round(t * 100) / 100, etiqueta: e || null, activo: Boolean(activo), orden: Math.trunc(Number(orden) || 0) } };
}

// Vista previa del paquete en el formulario del admin (misma cuenta que el servidor).
export function cuentaPaquete({ cantidad, total, precio, costoFolio = null }) {
  const c = Number(cantidad);
  const t = Math.round(Number(total) * 100);
  if (!(c > 0) || !(t > 0)) return null;
  const normal = c * Math.round(Number(precio) * 100);
  const ahorro = Math.max(0, normal - t);
  const porTimbre = t / c / 100;
  return {
    porTimbre, ahorro: ahorro / 100, descuento: normal > 0 ? Math.round((ahorro * 1000) / normal) / 10 : 0,
    debajoDelCosto: costoFolio != null && porTimbre < Number(costoFolio),
  };
}

// Regalo, ajuste o reembolso del admin. → { datos } | { error }
export function validarMovimientoTimbres({ tipo, cantidad, motivo }) {
  const n = Number(String(cantidad ?? "").replace(/[,\s]/g, ""));
  if (!["regalo", "ajuste", "reembolso"].includes(tipo)) return { error: "Elige el tipo." };
  if (!Number.isInteger(n) || n === 0) return { error: "Escribe una cantidad entera distinta de cero." };
  if (Math.abs(n) > MAXIMO) return { error: `La cantidad máxima es ${miles(MAXIMO)}.` };
  if (tipo === "regalo" && n < 0) return { error: "Un regalo suma timbres: usa una cantidad positiva." };
  const m = String(motivo ?? "").trim();
  if (m.length < 5) return { error: "Escribe el motivo (lo ve el cliente en su historial)." };
  return { datos: { tipo, cantidad: tipo === "reembolso" ? -Math.abs(n) : n, motivo: m.slice(0, 300) } };
}
