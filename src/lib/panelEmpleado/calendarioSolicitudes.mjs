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

// ── Un color por tipo de permiso (pedido del dueño 18/12/2026) ──
// Lleno = aprobado; solo el borde = pendiente. El color sale del id del tipo (id % 8) para que el mismo tipo tenga el mismo
// color en todos los empleados; si dos tipos del mismo calendario caen en el mismo, el segundo toma el siguiente libre.
export const PALETA_TIPOS = ["azul", "verde", "morado", "ambar", "rosa", "cian", "naranja", "fucsia"];

export const claveTipo = (s) => (s?.id_tipo_permiso != null && s.id_tipo_permiso !== "" ? String(s.id_tipo_permiso)
  : String(s?.tipo_permiso || s?.tipo || s?.motivo || "Solicitud"));
const nombreTipo = (s) => s?.tipo_permiso || s?.tipo || s?.motivo || "Solicitud";
const preferido = (clave) => {
  const n = Number(clave);
  if (Number.isInteger(n) && n >= 0) return n % PALETA_TIPOS.length;
  let h = 0;
  for (const c of clave) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % PALETA_TIPOS.length;
};

/** [{ clave, nombre, color }] de los tipos con solicitudes vigentes, en orden de clave; colores sin repetir (hasta 8). */
export function coloresDeTipos(solicitudes = []) {
  const tipos = new Map();
  for (const s of solicitudes) if (vigente(s) && !tipos.has(claveTipo(s))) tipos.set(claveTipo(s), nombreTipo(s));
  const claves = [...tipos.keys()].sort((a, b) => (Number(a) - Number(b)) || a.localeCompare(b));
  const usados = new Set();
  return claves.map((clave) => {
    let i = preferido(clave);
    for (let k = 0; k < PALETA_TIPOS.length && usados.has(i); k += 1) i = (i + 1) % PALETA_TIPOS.length;
    usados.add(i);
    return { clave, nombre: tipos.get(clave), color: PALETA_TIPOS[i] };
  });
}

/** Map fecha → { tono: "aprobado" | "pendiente", tipos: [clave] } (aprobados primero). El relleno del día es el del primero. */
export function diasPorTipo(solicitudes = []) {
  const dias = new Map();
  const vigentes = solicitudes.filter(vigente);
  const orden = [...vigentes.filter((s) => tono(s) === "aprobado"), ...vigentes.filter((s) => tono(s) !== "aprobado")];
  for (const s of orden) {
    const clave = claveTipo(s);
    for (const d of rango(s)) {
      const dia = dias.get(d) ?? { tono: tono(s), tipos: [] };
      if (!dia.tipos.includes(clave)) dia.tipos.push(clave);
      dias.set(d, dia);
    }
  }
  return dias;
}
