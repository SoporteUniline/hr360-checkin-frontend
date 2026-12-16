// (16/12/2026, incidente «ChunkLoadError»: docs/incidentes/INC-descargas-cortadas-app.md) Registro EN MEMORIA de lo que
// la persona escribe en el panel, por ENCIMA de las pantallas que pueden fallar (lo alimenta
// components/cambios/RegistroCapturas.jsx con los eventos input/change del documento). Sirve para dos cosas:
//   1. Saber si hay cambios sin guardar cuando una pantalla se cae por un archivo de código que no llegó
//      (app/panel/error.jsx): con cambios —o si no se sabe— NO se recarga.
//   2. Recuperar lo escrito al reintentar o al regresar a la misma pantalla, SOLO con el mismo usuario y la misma
//      empresa, y solo lo que no se había guardado.
// Nada va a localStorage ni a sessionStorage: al recargar o cerrar la pestaña se pierde (a propósito, son datos de
// personal). Sin contraseñas, archivos, tarjetas, códigos de un solo uso ni buscadores.
// Lógica pura (sin React ni DOM): la prueban scripts/test-carga-segura.mjs.

export const LIMITES = Object.freeze({ rutas: 6, camposPorRuta: 200, largoValor: 5000, vigenciaRescateMs: 30 * 60 * 1000, esperaOlvidoMs: 3000 });
const TIPOS_FUERA = new Set(["password", "file", "hidden", "submit", "button", "reset", "image", "search"]);

/** ¿Este campo se anota? d: { tag, tipo, rol, autocompletar, sinBorrador, enBuscador } (lo arma el componente). */
export function seAnota(d) {
  if (!d || !["input", "textarea", "select"].includes(d.tag)) return false;
  if (d.sinBorrador || d.enBuscador) return false;
  if (d.tag === "input" && TIPOS_FUERA.has(String(d.tipo || "text").toLowerCase())) return false;
  if (d.rol === "combobox" || d.rol === "searchbox") return false; // texto de búsqueda de un desplegable, no un dato
  const ac = String(d.autocompletar || "").toLowerCase();
  if (ac.startsWith("cc-") || ac === "one-time-code" || ac.includes("password")) return false;
  return true;
}

// Los id que pone React (useId: «:r5:» o ««r5»») cambian entre montajes: no sirven para reconocer el campo.
const ID_REACT = /^(:r|«r|_r_|radix-)/;

/** Clave estable del campo: etiqueta + nombre (o id propio, aria-label, texto del <label>, placeholder) + n.º de repetición. */
export function claveCampo(d) {
  const ident = d.nombre || (d.id && !ID_REACT.test(d.id) ? `#${d.id}` : "") || d.aria || d.etiqueta || d.placeholder || "";
  if (!ident) return null;
  const tipo = d.tag === "input" ? String(d.tipo || "text").toLowerCase() : d.tag;
  const valorRadio = tipo === "radio" ? `=${d.valorOpcion ?? ""}` : "";
  return `${tipo}|${String(ident).trim().slice(0, 120)}${valorRadio}|${d.repeticion ?? 0}`;
}

export function crearRegistro() {
  return { listo: false, usuario: null, rutas: new Map(), rescate: null, ultimaEscritura: 0, ultimoError: 0, guardiaConCambios: false };
}

const recortar = (v) => (typeof v === "string" ? v.slice(0, LIMITES.largoValor) : v);

/** Anota un valor. Si cambió el usuario, se borra todo lo anterior (nunca se cruza lo de una persona con otra). */
export function anotar(reg, { usuario = null, ruta, empresa = null, clave, valor, ahora = Date.now() }) {
  if (!clave || !ruta) return;
  cambiarUsuario(reg, usuario);
  let r = reg.rutas.get(ruta);
  if (!r) {
    r = { campos: new Map(), cambiado: ahora };
    reg.rutas.set(ruta, r);
    while (reg.rutas.size > LIMITES.rutas) reg.rutas.delete(reg.rutas.keys().next().value);
  }
  if (!r.campos.has(clave) && r.campos.size >= LIMITES.camposPorRuta) return;
  r.campos.set(clave, { valor: recortar(valor), empresa: empresa == null ? null : String(empresa), cambiado: ahora });
  r.cambiado = ahora;
}

/** Al entrar otro usuario (o cerrar sesión: usuario null tras uno conocido) se borra todo. */
export function cambiarUsuario(reg, usuario) {
  const u = usuario == null ? null : String(usuario);
  if (reg.usuario !== null && u !== reg.usuario) vaciar(reg);
  if (u !== null) reg.usuario = u;
}

export function vaciar(reg) {
  reg.rutas.clear();
  reg.rescate = null;
  reg.guardiaConCambios = false;
  reg.usuario = null;
}

/** Un guardado confirmado (POST/PUT/PATCH/DELETE con respuesta 2xx) en esta ruta: lo escrito ahí ya no es «sin guardar». */
export function marcarGuardado(reg, ruta, ahora = Date.now()) {
  reg.ultimaEscritura = ahora;
  reg.rutas.delete(ruta);
  reg.guardiaConCambios = false;
  if (reg.rescate?.ruta === ruta) reg.rescate = null;
}

/** Se salió con éxito de una ruta (sin error de carga en la espera): lo que quedó ahí se abandonó. */
export function olvidarRuta(reg, ruta, ahora = Date.now()) {
  if (ahora - reg.ultimoError < LIMITES.esperaOlvidoMs) return false;
  if (reg.rescate?.ruta === ruta) return false;
  return reg.rutas.delete(ruta);
}

/** 'si' | 'no' | 'desconocido' (el registro no está montado: no se sabe, y entonces no se recarga). */
export function estadoCambios(reg) {
  if (!reg?.listo) return "desconocido";
  if (reg.guardiaConCambios || reg.rescate) return "si";
  for (const r of reg.rutas.values()) if (r.campos.size) return "si";
  return "no";
}

/**
 * Una pantalla se cayó: se aparta lo escrito en la ruta donde estaba la persona (rutaAnterior) o en la actual, para
 * recuperarlo al reintentar o al regresar. → true si había algo que apartar.
 */
export function rescatar(reg, { rutaActual, rutaAnterior = null, ahora = Date.now() }) {
  reg.ultimoError = ahora;
  if (reg.rescate) return true;
  for (const ruta of [rutaAnterior, rutaActual]) {
    const r = ruta ? reg.rutas.get(ruta) : null;
    if (r?.campos.size) {
      reg.rescate = { ruta, usuario: reg.usuario, campos: new Map(r.campos), desde: ahora };
      return true;
    }
  }
  return false;
}

/**
 * Qué se puede recuperar en esta ruta con este usuario. empresaDe(clave) → la empresa del campo en pantalla ahora
 * (o null si no se sabe): un campo de otra empresa NO se toca. → [{ clave, valor }]
 */
export function paraRecuperar(reg, { usuario, ruta, ahora = Date.now() }) {
  const res = reg.rescate;
  if (!res || res.ruta !== ruta) return [];
  if (ahora - res.desde > LIMITES.vigenciaRescateMs || String(usuario ?? "") !== String(res.usuario ?? "")) {
    reg.rescate = null;
    return [];
  }
  return [...res.campos].map(([clave, c]) => ({ clave, valor: c.valor, empresa: c.empresa }));
}

/** ¿Se puede poner el valor en este campo? Solo si es de la misma empresa y el campo sigue vacío (no se pisa nada). */
export function puedeRecuperarCampo({ empresaGuardada, empresaAhora, valorAhora, tipo }) {
  if ((empresaGuardada ?? null) !== (empresaAhora == null ? null : String(empresaAhora))) return false;
  if (tipo === "checkbox" || tipo === "radio") return true;
  return valorAhora === "" || valorAhora == null;
}

/** Ya se recuperó (o la persona lo descartó): no se vuelve a poner. */
export function terminarRescate(reg) {
  reg.rescate = null;
}

/**
 * ¿Recargar sola la página tras un fallo? Solo si es un fallo de carga de código, hay internet, se SABE que no hay
 * cambios y no se recargó hace menos de `ventanaMs` (candado contra ciclos). → { recargar, motivo }
 */
export function decidirRecarga({ esCarga, enLinea, cambios, ultimaRecarga = 0, ahora = Date.now(), ventanaMs = 30000 }) {
  if (!esCarga) return { recargar: false, motivo: "no_es_carga" };
  if (!enLinea) return { recargar: false, motivo: "sin_red" };
  if (cambios === "si") return { recargar: false, motivo: "hay_cambios" };
  if (cambios !== "no") return { recargar: false, motivo: "cambios_desconocidos" };
  if (ultimaRecarga && ahora - ultimaRecarga < ventanaMs) return { recargar: false, motivo: "candado" };
  return { recargar: true, motivo: "sin_cambios" };
}

// El registro de la pestaña (uno solo, en memoria).
export const registroCapturas = crearRegistro();
