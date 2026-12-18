// Panel de empleado (Expediente 360°) — calendario compartido de Permisos y Vacaciones y filtro de Asistencias por tipo
// (pedido del dueño 18/12/2026). Reglas puras, probadas en scripts/test-calendario-solicitudes.mjs.
//  - Se pinta CADA día del rango fecha_inicio…fecha_fin (Vacaciones llega un registro por día; Permisos, por rango).
//  - Rechazadas y canceladas no se pintan. Si un día tiene una aprobada y una pendiente, gana «aprobado».
//  - Tope de 400 días por solicitud para que un dato raro no congele la pantalla.

const TOPE_DIAS = 400;
const NO_SE_PINTAN = new Set(["rechazado", "rechazada", "cancelado", "cancelada"]);

/** "2026-04-02T06:00:00.000Z" → "2026-04-02"; vacío → null. */
export const soloFecha = (valor) => (valor ? String(valor).slice(0, 10) : null);

const siguiente = (fecha) => {
  const d = new Date(`${fecha}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

const vigente = (s) => !NO_SE_PINTAN.has(String(s?.estado || "").trim().toLowerCase());
const tono = (s) => (String(s?.estado || "").trim().toLowerCase().startsWith("aprob") ? "aprobado" : "pendiente");

function rango(s) {
  const inicio = soloFecha(s?.fecha_inicio);
  if (!inicio) return [];
  const fin = soloFecha(s?.fecha_fin) || inicio;
  const dias = [];
  for (let d = inicio; d <= fin && dias.length < TOPE_DIAS; d = siguiente(d)) dias.push(d);
  return dias;
}

/** Map fecha → "aprobado" | "pendiente" con cada día de las solicitudes vigentes. */
export function diasConSolicitudes(solicitudes = []) {
  const dias = new Map();
  for (const s of solicitudes) {
    if (!vigente(s)) continue;
    const t = tono(s);
    for (const d of rango(s)) if (dias.get(d) !== "aprobado") dias.set(d, t);
  }
  return dias;
}

/** Meses "AAAA-MM" del primero al último con solicitudes vigentes, sin huecos. */
export function mesesDelCalendario(solicitudes = []) {
  const fechas = [...diasConSolicitudes(solicitudes).keys()].sort();
  if (!fechas.length) return [];
  const meses = [];
  let [a, m] = fechas[0].slice(0, 7).split("-").map(Number);
  const ultimo = fechas.at(-1).slice(0, 7);
  for (;;) {
    const clave = `${a}-${String(m).padStart(2, "0")}`;
    meses.push(clave);
    if (clave >= ultimo) return meses;
    m += 1;
    if (m > 12) { m = 1; a += 1; }
  }
}

/** Solicitudes vigentes que tocan ese día. */
export function solicitudesDelDia(solicitudes = [], fecha) {
  return solicitudes.filter((s) => vigente(s) && rango(s).includes(fecha));
}

/** Registros de asistencia del tipo elegido en «Análisis por tipo de registro»; sin tipo, todos. */
export function filtrarAsistenciasPorTipo(registros = [], idTipo) {
  if (idTipo == null || idTipo === "") return registros;
  return registros.filter((r) => String(r.id_tipo_permiso) === String(idTipo));
}
