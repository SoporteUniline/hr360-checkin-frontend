// (29/11/2026) % de asistencia, opción A del dueño: días que TRABAJÓ ÷ días que TENÍA QUE VENIR.
// Misma regla que el backend (modules/attendance/services/asistenciaPorcentaje.js + relojDia.claseTipo): el descanso y el
// festivo se pagan (asistencia = 1) pero no son días laborables; vacaciones, incapacidades y permisos se ven aparte y no
// bajan el porcentaje. Aquí se usa con las filas de la tabla (para el % de cada grupo); los totales del periodo los da
// el servidor (porcentaje_asistencia).

const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Fila de asistencia ({ asistencia, entrada, tipo_registro_clave, tipo_registro_nombre }) → grupo. */
export function grupoDelDia(fila) {
  const nombre = fila?.tipo_registro_nombre ?? null;
  const tieneTipo = fila?.tipo_registro_clave != null || nombre != null;
  const t = sinAcentos(`${fila?.tipo_registro_clave ?? ""} ${nombre ?? ""}`);
  let clase = null;
  if (tieneTipo) {
    if (t.includes("vacacion")) clase = "justificada";
    else if (t.includes("descanso") || t.includes("festivo")) clase = "descanso";
    else if (t.includes("injustificada") || t.includes("sin checar") || /^\s*falta\s*$/.test(sinAcentos(nombre))
      || /^[^a-z0-9]*inasistencia\s*$/.test(sinAcentos(nombre))) clase = "falta";
    else clase = "justificada";
  }
  if (clase === "descanso") return "descanso";
  if (fila?.entrada || (Number(fila?.asistencia) === 1 && !clase)) return "trabajaron";
  if (clase === "justificada") return "justificadas";
  return "faltas";
}

/** Filas → { trabajaron, descanso, justificadas, faltas, porcentaje } (porcentaje null si no había que venir). */
export function porcentajeDeFilas(filas = []) {
  const t = { trabajaron: 0, descanso: 0, justificadas: 0, faltas: 0 };
  for (const f of filas) t[grupoDelDia(f)] += 1;
  const debia = t.trabajaron + t.faltas;
  return { ...t, porcentaje: debia ? Math.round((t.trabajaron / debia) * 100) : null };
}
