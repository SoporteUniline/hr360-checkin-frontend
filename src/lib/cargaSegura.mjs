// (16/12/2026, incidente «ChunkLoadError» en Checklists: docs/incidentes/INC-descargas-cortadas-app.md) Carga segura de
// CÓDIGO: los `import()` de librerías pesadas (ExcelJS, jsPDF, html2canvas, pptxgenjs) y de sus envoltorios se piden al
// pulsar Exportar / Descargar PDF / Importar, con 3 reintentos y espera creciente. SOLO para descargar código (lectura):
// nunca envuelvas aquí una escritura, una aprobación ni una petición al servidor.
//
// Tipos de fallo (los distingue clasificarErrorCarga / diagnosticarCarga):
//   · sin_red          → el navegador está sin conexión (o la sonda del archivo no llegó a ningún lado).
//   · archivo_cortado  → el archivo llegó incompleto o la descarga se cortó (HTTP/2 INTERNAL_ERROR, «missing», timeout).
//   · version_distinta → el archivo ya no existe (404/410): se publicó una versión nueva con la página abierta.
//   · otro             → no es un fallo de carga de código: no se reintenta y se deja pasar tal cual.
// Lógica pura y sin React (la prueban scripts/test-carga-segura.mjs).

export const ESPERAS_REINTENTO = Object.freeze([500, 1500, 4000]);
export const TIPOS_CARGA = Object.freeze({ SIN_RED: "sin_red", CORTADO: "archivo_cortado", VERSION: "version_distinta", OTRO: "otro" });

const PATRON_CARGA = /ChunkLoadError|Loading (CSS )?chunk [^\s]+ failed|dynamically imported module|Importing a module script failed|error loading dynamically imported module|CSS_CHUNK_LOAD_FAILED/i;

/** ¿El error viene de no poder descargar código (chunk de webpack, import() de módulo o CSS de un chunk)? */
export function esErrorDeCarga(error) {
  if (!error) return false;
  if (error instanceof ErrorCarga) return true;
  if (error.name === "ChunkLoadError" || error.code === "CSS_CHUNK_LOAD_FAILED") return true;
  return PATRON_CARGA.test(`${error.name ?? ""} ${error.message ?? ""}`);
}

/**
 * Clasificación inmediata (sin red). enLinea: navigator.onLine. estado: código HTTP del archivo si ya se conoce.
 * webpack pone en error.type «error» (no se pudo descargar: red, corte o 404), «missing» (el archivo llegó pero no traía
 * el código completo: cortado o con otro contenido) o «timeout».
 */
export function clasificarErrorCarga(error, { enLinea = true, estado = null } = {}) {
  if (error instanceof ErrorCarga) return error.tipo;
  if (!esErrorDeCarga(error)) return TIPOS_CARGA.OTRO;
  if (enLinea === false) return TIPOS_CARGA.SIN_RED;
  if (estado === 404 || estado === 410) return TIPOS_CARGA.VERSION;
  return TIPOS_CARGA.CORTADO;
}

/** Dirección del archivo que falló (webpack la pone en error.request o en el mensaje). */
export function archivoDelError(error) {
  if (!error) return null;
  if (typeof error.request === "string" && error.request) return error.request;
  const m = /\((?:error|missing|timeout|[a-z]+): ([^)\s]+)\)/i.exec(String(error.message ?? "")) || /(https?:\/\/[^\s)]+\.(?:m?js|css))/i.exec(String(error.message ?? ""));
  return m ? m[1] : null;
}

/**
 * Clasificación con una sonda de LECTURA al archivo (HEAD, sin caché) para separar «404/versión nueva» de «se cortó».
 * fetchImpl y enLinea se inyectan para las pruebas. Nunca lanza.
 */
export async function diagnosticarCarga(error, { fetchImpl = globalThis.fetch, enLinea = true } = {}) {
  const tipo = clasificarErrorCarga(error, { enLinea });
  if (tipo !== TIPOS_CARGA.CORTADO) return tipo;
  const archivo = archivoDelError(error);
  if (!archivo || typeof fetchImpl !== "function") return tipo;
  try {
    const r = await fetchImpl(archivo, { method: "HEAD", cache: "no-store", credentials: "same-origin" });
    return clasificarErrorCarga(error, { enLinea, estado: r?.status ?? null });
  } catch {
    return enLinea === false ? TIPOS_CARGA.SIN_RED : TIPOS_CARGA.CORTADO;
  }
}

/** Mensaje para la persona, en el lugar de la acción. que: «el Excel», «el PDF», «la presentación»… */
export function mensajeCarga(tipo, que = "el archivo") {
  if (tipo === TIPOS_CARGA.VERSION) return `Hay una versión nueva de ADAMIA. Guarda lo que estés capturando y actualiza la página para preparar ${que}.`;
  if (tipo === TIPOS_CARGA.SIN_RED) return `No se pudo preparar ${que}: no hay conexión. Revisa tu internet y vuelve a intentarlo.`;
  return `No se pudo preparar ${que}. Revisa tu conexión y vuelve a intentarlo.`;
}

/** Error de carga ya clasificado, con el mensaje para mostrar. causa: el error original (para soporte). */
export class ErrorCarga extends Error {
  constructor(tipo, que, causa) {
    super(mensajeCarga(tipo, que));
    this.name = "ErrorCarga";
    this.tipo = tipo;
    this.que = que;
    this.causa = causa ?? null;
  }
}

const dormirReal = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Ejecuta cargar() (una función que devuelve un import()) con reintentos SOLO si falla la descarga del código:
 * primer intento + un reintento por cada espera (0.5 s, 1.5 s, 4 s). Un error que no es de carga sale al instante.
 * alReintentar({ intento, espera, error }) sirve para registrar. → lo que devuelva cargar().
 */
export async function cargarConReintento(cargar, { esperas = ESPERAS_REINTENTO, dormir = dormirReal, alReintentar = null } = {}) {
  let ultimo;
  for (let intento = 0; intento <= esperas.length; intento++) {
    try {
      return await cargar();
    } catch (error) {
      ultimo = error;
      if (!esErrorDeCarga(error) || intento === esperas.length) break;
      alReintentar?.({ intento: intento + 1, espera: esperas[intento], error });
      await dormir(esperas[intento]);
    }
  }
  throw ultimo;
}

/**
 * Ruta sin datos: sin ?consulta ni #, números → :id y segmentos tipo token (≥ 16 letras/números, o con guiones de UUID)
 * → :token. Así el registro de soporte no lleva folios, tokens de firma ni correos.
 */
export function rutaLimpia(ruta = "") {
  const sola = String(ruta).split(/[?#]/)[0] || "/";
  return sola.split("/").map((s) => {
    if (!s) return s;
    if (/^\d+$/.test(s)) return ":id";
    if (/@/.test(s) || /^[0-9a-f]{8}-[0-9a-f]{4}-/i.test(s) || (/^[A-Za-z0-9_.-]{16,}$/.test(s) && /\d/.test(s))) return ":token";
    return s;
  }).join("/");
}

/** Renglón para soporte: versión, ruta limpia, tipo y resultado. Nada de tokens, nombres ni respuestas del servidor. */
export function registroSoporte({ version = null, ruta = "", tipo, resultado, intentos = null, archivo = null }) {
  const nombreArchivo = archivo ? String(archivo).split(/[?#]/)[0].split("/").pop() : null;
  return {
    evento: "carga_codigo",
    version: version || "desconocida",
    ruta: rutaLimpia(ruta),
    tipo,
    resultado,
    ...(intentos != null ? { intentos } : {}),
    ...(nombreArchivo ? { archivo: nombreArchivo } : {}),
    hora: new Date().toISOString(),
  };
}

/**
 * Reintento de TODO el código que webpack descarga (pantallas al navegar, diálogos, librerías): envuelve
 * __webpack_require__.e (lo usan import() y el cliente de React para las pantallas) con cargarConReintento. Hace falta
 * en esta capa porque React guarda para siempre el fallo de un archivo de una pantalla: si no se reintenta aquí, esa
 * pantalla ya no abre hasta recargar. webpack olvida el fallo de un chunk, así que volver a llamar .e lo vuelve a pedir.
 * → true si quedó instalado (una sola vez).
 */
export function instalarReintentoDeChunks(req, { esperas = ESPERAS_REINTENTO, dormir, alResultado = null } = {}) {
  if (!req || typeof req.e !== "function" || req.e.__adamiaReintento) return false;
  const original = req.e;
  const envuelta = async (id) => {
    let reintentos = 0;
    try {
      const r = await cargarConReintento(() => original.call(req, id), { esperas, dormir, alReintentar: () => { reintentos += 1; } });
      if (reintentos) alResultado?.({ resultado: "cargado_tras_reintento", intentos: reintentos + 1 });
      return r;
    } catch (error) {
      if (reintentos) alResultado?.({ resultado: "fallo_tras_reintentos", intentos: reintentos + 1, error });
      throw error;
    }
  };
  envuelta.__adamiaReintento = true;
  req.e = envuelta;
  return true;
}

// ── En el navegador ──────────────────────────────────────────────────────────────────────────────────────────────────
// Versión publicada: NEXT_PUBLIC_ADAMIA_VERSION (SHA del commit) si el despliegue la pasa al compilar.
export const VERSION_APP = (typeof process !== "undefined" && process.env?.NEXT_PUBLIC_ADAMIA_VERSION) || null;
const MAX_REGISTRO = 20;

/** Guarda el renglón en memoria (window.__adamiaRegistroCarga, últimos 20) y en la consola. Sin almacenamiento. */
export function registrarCarga(datos) {
  const renglon = registroSoporte({ version: VERSION_APP, ruta: typeof window !== "undefined" ? window.location.pathname : "", ...datos });
  if (typeof window !== "undefined") {
    const lista = (window.__adamiaRegistroCarga ||= []);
    lista.push(renglon);
    if (lista.length > MAX_REGISTRO) lista.splice(0, lista.length - MAX_REGISTRO);
  }
  console.warn("[adamia-carga]", JSON.stringify(renglon));
  return renglon;
}

const enLineaAhora = () => (typeof navigator === "undefined" ? true : navigator.onLine !== false && globalThis.__adamiaOffline !== true);

/**
 * La utilidad que usan las pantallas: cargarCodigo(() => import("exceljs"), { que: "el Excel" }).
 * Reintenta la descarga del código y, si no se puede, lanza ErrorCarga con el mensaje para mostrar en el lugar.
 * Un error que no es de carga (p. ej. dentro de la librería) sale tal cual.
 */
export async function cargarCodigo(cargar, { que = "el archivo", esperas, dormir } = {}) {
  // Con el reintento instalado en webpack (components/carga/AvisoCargaFallida) aquí se intenta una vez: los reintentos
  // ya los hace esa capa con la misma regla (no se multiplican: 4 × 4 descargas).
  if (!esperas) esperas = globalThis.__adamiaReintentoChunks ? [] : ESPERAS_REINTENTO;
  let reintentos = 0;
  try {
    const modulo = await cargarConReintento(cargar, { esperas, dormir, alReintentar: () => { reintentos += 1; } });
    if (reintentos) registrarCarga({ tipo: TIPOS_CARGA.CORTADO, resultado: "cargado_tras_reintento", intentos: reintentos + 1 });
    return modulo;
  } catch (error) {
    if (!esErrorDeCarga(error)) throw error;
    const tipo = await diagnosticarCarga(error, { enLinea: enLineaAhora() });
    registrarCarga({ tipo, resultado: "accion_fallida", intentos: globalThis.__adamiaReintentoChunks ? ESPERAS_REINTENTO.length + 1 : reintentos + 1, archivo: archivoDelError(error) });
    throw new ErrorCarga(tipo, que, error);
  }
}

/** Texto para mostrar de cualquier error de una acción de descarga: el de ErrorCarga o el genérico. */
export function mensajeDeAccion(error, porDefecto = "No se pudo completar la acción.") {
  if (error instanceof ErrorCarga) return error.message;
  if (esErrorDeCarga(error)) return mensajeCarga(clasificarErrorCarga(error, { enLinea: enLineaAhora() }), "el archivo");
  return porDefecto;
}
