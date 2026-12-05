// Límites del asistente público /api/bot (05/12/2026, auditoría de entradas). Puro; lo prueba scripts/test-seguridad-entradas.mjs.
// /api/bot no pide sesión y cada respuesta que no sale de las preguntas frecuentes gasta la llave de Gemini de ADAMIA.
// Antes no tenía límite de peticiones ni de tamaño: cualquiera podía usarlo como IA gratis (o mandarle textos enormes).
//   - Por IP: 30 mensajes cada 10 minutos (una conversación normal usa pocos).
//   - En total: 600 cada 10 minutos (tope de costo aunque cambien de IP).
//   - Mensaje: hasta 4,000 caracteres; historial: últimos 10, cada uno hasta 2,000.
// En memoria del proceso de Next (un solo proceso en producción): si se reinicia, los contadores empiezan de cero.

export const LIMITES_BOT = { porIp: 30, total: 600, ventanaMs: 10 * 60 * 1000, mensaje: 4000, historial: 10, textoHistorial: 2000 };

export function crearLimitador({ porIp = LIMITES_BOT.porIp, total = LIMITES_BOT.total, ventanaMs = LIMITES_BOT.ventanaMs } = {}) {
  const ips = new Map();
  let global = { desde: 0, n: 0 };
  return function permitir(ip, ahora = Date.now()) {
    if (ahora - global.desde >= ventanaMs) global = { desde: ahora, n: 0 };
    const clave = String(ip || "sin-ip");
    let c = ips.get(clave);
    if (!c || ahora - c.desde >= ventanaMs) c = { desde: ahora, n: 0 };
    if (c.n >= porIp || global.n >= total) {
      ips.set(clave, c);
      return false;
    }
    c.n += 1;
    global.n += 1;
    ips.set(clave, c);
    // Limpieza: que el mapa no crezca sin fin.
    if (ips.size > 10000) for (const [k, v] of ips) if (ahora - v.desde >= ventanaMs) ips.delete(k);
    return true;
  };
}

/** IP del visitante: X-Real-IP (la pone nginx) o la primera de X-Forwarded-For. */
export function ipDe(headers) {
  const real = headers?.get?.("x-real-ip")?.trim();
  if (real) return real;
  return headers?.get?.("x-forwarded-for")?.split(",")[0]?.trim() || "sin-ip";
}

/** Recorta lo que manda el navegador. → { message, history, context } */
export function recortarEntrada(cuerpo = {}) {
  const message = String(cuerpo?.message ?? "").trim().slice(0, LIMITES_BOT.mensaje);
  const history = (Array.isArray(cuerpo?.history) ? cuerpo.history : [])
    .slice(-LIMITES_BOT.historial)
    .filter((h) => h && typeof h === "object")
    .map((h) => ({ role: h.role === "assistant" || h.role === "bot" ? h.role : "user", text: String(h.text ?? "").slice(0, LIMITES_BOT.textoHistorial) }));
  const context = ["sales", "privacy", "template"].includes(cuerpo?.context) ? cuerpo.context : "sales";
  return { message, history, context };
}
