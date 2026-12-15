// Autenticador obligatorio del Super Admin (14/01/2027, maqueta «Super Admin ordenado»): reglas puras de la pantalla
// (sin React ni red). Las prueba scripts/test-autenticador.mjs. El servidor decide todo (services/autenticadorAdmin.js
// del backend); aquí solo se leen sus respuestas y se arma el texto de los códigos de respaldo.

export const MINUTOS_BLOQUEO = 15;

/** ¿La respuesta del login pide el autenticador? (solo el Super Admin) */
export function pideAutenticador(datos) {
  return Boolean(datos && datos.requiere_autenticador === true && typeof datos.reto === "string" && datos.reto);
}

/** Solo dígitos, máximo 6. */
export const soloDigitos = (texto) => String(texto ?? "").replace(/\D/g, "").slice(0, 6);

/** «abcd efgh» → «ABCD-EFGH» mientras se escribe (máximo 8 caracteres sin contar el guion). */
export function formatoRespaldo(texto) {
  const limpio = String(texto ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "").slice(0, 8);
  return limpio.length > 4 ? `${limpio.slice(0, 4)}-${limpio.slice(4)}` : limpio;
}
export const respaldoCompleto = (texto) => /^[0-9A-Z]{4}-[0-9A-Z]{4}$/.test(formatoRespaldo(texto));

const minutos = (segundos) => Math.max(1, Math.ceil(Number(segundos || 0) / 60));

/**
 * Lee el error del servidor. → { tipo, texto, intentosRestantes, minutos }
 * tipo: "codigo" (código incorrecto o ya usado) | "bloqueado" | "reto" (pasaron los 5 minutos) | "otro".
 */
export function leerFalla(error) {
  const status = Number(error?.response?.status ?? error?.estado ?? 0);
  const datos = error?.response?.data ?? error?.datos ?? {};
  const code = datos?.code;
  if (code === "AUTENTICADOR_BLOQUEADO" || status === 429) {
    const m = minutos(datos?.segundos_restantes ?? MINUTOS_BLOQUEO * 60);
    return {
      tipo: "bloqueado",
      texto: `Por seguridad bloqueamos el autenticador. Vuelve a intentarlo en ${m} ${m === 1 ? "minuto" : "minutos"}.`,
      intentosRestantes: 0,
      minutos: m,
    };
  }
  if (code === "RETO_INVALIDO") {
    return { tipo: "reto", texto: "Pasaron más de 5 minutos. Vuelve a escribir tu contraseña.", intentosRestantes: null, minutos: null };
  }
  if (["CODIGO_INCORRECTO", "CODIGO_USADO", "RESPALDO_INCORRECTO", "CODIGO_FORMATO"].includes(code)) {
    const n = Number.isFinite(Number(datos?.intentos_restantes)) ? Number(datos.intentos_restantes) : null;
    return { tipo: "codigo", texto: datos?.error || "El código no coincide.", intentosRestantes: n, minutos: null };
  }
  if (!status) return { tipo: "otro", texto: "No hay conexión. Revisa tu internet e intenta de nuevo.", intentosRestantes: null, minutos: null };
  return { tipo: "otro", texto: datos?.error || "No se pudo completar. Intenta de nuevo.", intentosRestantes: null, minutos: null };
}

/** Texto del archivo .txt con los códigos de respaldo. */
export function textoCodigos(codigos, { cuenta = "", fecha = new Date() } = {}) {
  const dia = fecha.toLocaleDateString("es-MX", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "America/Mexico_City" });
  return [
    "ADAMIA · Códigos de respaldo del autenticador",
    cuenta ? `Cuenta: ${cuenta}` : null,
    `Generados el ${dia}`,
    "",
    "Si pierdes tu celular, cada código sirve UNA sola vez para entrar.",
    "Guárdalos en un lugar seguro (no en el mismo celular).",
    "",
    ...codigos.map((c, i) => `${String(i + 1).padStart(2, " ")}. ${c}`),
    "",
  ].filter((l) => l !== null).join("\n");
}

export const nombreArchivoCodigos = (fecha = new Date()) => {
  const f = fecha.toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
  return `adamia-codigos-respaldo-${f}.txt`;
};

/** «2027-01-14 10:00:00» → «14/01/2027» */
export function fechaCorta(valor) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(valor ?? ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}
