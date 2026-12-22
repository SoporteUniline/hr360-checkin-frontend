// WhatsApp propio por empresa (OT-006): textos de la pantalla según el estado que da GET /conexion y lectura del regreso
// del enlace de Hades (?conectar=1&conexion_id=…). Sin React para probarlo con node --test.

// estado: sin_conectar | conectado | desconectado | error | pausado (ver conexionPropia.publico en el API).
export function textoConexion(c) {
  const estado = c?.estado ?? "sin_conectar";
  if (estado === "pausado") {
    return { tono: "ambar", titulo: "ADAMIA pausó el WhatsApp de tu empresa", texto: "Escríbenos para reactivarlo. Tus chats y tu número siguen guardados.", puedeConectar: false };
  }
  if (estado === "error") {
    return {
      tono: "rojo", titulo: "Tu WhatsApp se desconectó",
      texto: `${c?.error ? `Meta avisó: «${c.error}». ` : ""}Vuelve a conectarlo para que el asistente siga contestando.`, puedeConectar: true, boton: "Volver a conectar",
    };
  }
  if (estado === "desconectado") {
    return { tono: "gris", titulo: "Tu WhatsApp está desconectado", texto: "Conéctalo de nuevo cuando quieras; tus chats anteriores siguen aquí.", puedeConectar: true, boton: "Conectar mi WhatsApp" };
  }
  if (estado === "conectado") return { tono: "verde", titulo: "WhatsApp conectado", texto: "", puedeConectar: false };
  return {
    tono: "verde", titulo: "Conecta el WhatsApp de tu empresa",
    texto: "Tus candidatos te escribirán a TU número y el asistente contestará en nombre de tu empresa. Entras con tu cuenta de Facebook y eliges el número; puedes seguir usando la app de WhatsApp Business.",
    puedeConectar: true, boton: "Conectar mi WhatsApp",
  };
}

// Regreso del enlace: Hades agrega conexion_id. → { conexionId } o null. Solo letras, números y guiones (es un id).
export function leerRegreso(params) {
  if (!params || params.get("conectar") !== "1") return null;
  const id = String(params.get("conexion_id") ?? "").trim();
  return /^[A-Za-z0-9-]{8,64}$/.test(id) ? { conexionId: id } : { conexionId: null };
}

// La URL sin los parámetros del regreso (para no confirmar dos veces al recargar).
export function sinRegreso(pathname, params) {
  const q = new URLSearchParams(params?.toString() ?? "");
  ["conectar", "conexion_id", "empresa"].forEach((k) => q.delete(k));
  const t = q.toString();
  return t ? `${pathname}?${t}` : pathname;
}
