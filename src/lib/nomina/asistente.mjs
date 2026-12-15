// (05/12/2026) Asistente «Nueva nómina» en tres pasos (maqueta aprobada «Nómina en 3 pasos»): 1 Fechas, 2 Revisar
// asistencia (solo lo pendiente del periodo), 3 Generar. El estado vive en la URL (/panel/nomina/nueva?paso=&periodicidad=
// &desde=&hasta=) para que recargar, «Atrás» y «← Volver a la nómina» regresen exactamente al mismo lugar.
// Puras, sin React: scripts/test-nomina-asistente.mjs. Quién entra, qué está pendiente y cuánto se pagaría lo decide el
// backend (GET /checador/nomina/periodos/previa y /pendientes); aquí solo se lee, se valida y se pone en palabras.
import { PERIODICIDADES, periodoSugerido, fechaCorta, dinero } from "./nomina.mjs";
import { duracion } from "./extraPorAutorizar.mjs";
import { conVolver } from "./volver.mjs";

export const RUTA_ASISTENTE = "/panel/nomina/nueva";
export const PASOS = [
  { n: 1, titulo: "Fechas" },
  { n: 2, titulo: "Revisar asistencia" },
  { n: 3, titulo: "Generar" },
];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DIAS = 31;
const fechaValida = (f) => FECHA.test(String(f ?? "")) && !Number.isNaN(Date.parse(`${f}T00:00:00Z`))
  && new Date(`${f}T00:00:00Z`).toISOString().slice(0, 10) === f;

/** Estado del asistente desde la URL; lo que falte o no sirva toma lo sugerido (Quincenal, periodo de hoy). */
export function leerEstado(params, hoy) {
  const get = (k) => (typeof params?.get === "function" ? params.get(k) : params?.[k]) ?? "";
  const periodicidad = PERIODICIDADES.includes(get("periodicidad")) ? get("periodicidad") : "Quincenal";
  const sugerido = periodoSugerido(periodicidad, hoy);
  const desde = fechaValida(get("desde")) ? get("desde") : sugerido.inicio;
  const hasta = fechaValida(get("hasta")) ? get("hasta") : sugerido.fin;
  const n = Number(get("paso"));
  const paso = [1, 2, 3].includes(n) ? n : 1;
  // La empresa (si el usuario tiene varias) también va en la URL.
  const empresa = Number(get("empresa"));
  return { paso, periodicidad, desde, hasta, ...(Number.isInteger(empresa) && empresa > 0 ? { empresa } : {}) };
}

/** URL del asistente con su estado (el orden de los parámetros es fijo para poder compararla). */
export function urlAsistente({ paso = 1, periodicidad, desde, hasta, empresa = null }) {
  const q = new URLSearchParams();
  q.set("paso", String(paso));
  if (periodicidad) q.set("periodicidad", periodicidad);
  if (desde) q.set("desde", desde);
  if (hasta) q.set("hasta", hasta);
  if (empresa) q.set("empresa", String(empresa));
  return `${RUTA_ASISTENTE}?${q.toString()}`;
}

/** Las mismas validaciones que el backend al crear (fin ≥ inicio, máximo 31 días). → mensaje o "". */
export function errorFechas({ periodicidad, desde, hasta }) {
  if (!PERIODICIDADES.includes(periodicidad)) return "Elige cada cuándo se paga.";
  if (!fechaValida(desde) || !fechaValida(hasta)) return "Revisa las fechas del periodo.";
  if (hasta < desde) return "«Hasta» no puede ser antes de «Desde».";
  const dias = (Date.parse(hasta) - Date.parse(desde)) / 86400000 + 1;
  if (dias > MAX_DIAS) return `Un periodo no puede pasar de ${MAX_DIAS} días.`;
  return "";
}

/** «Quincenal · 16 al 30/11/2026». */
export function textoPeriodo({ periodicidad, desde, hasta }) {
  const a = fechaCorta(desde), b = fechaCorta(hasta);
  const mismoAnio = a.slice(6) === b.slice(6);
  return `${periodicidad} · ${mismoAnio ? a.slice(0, 5) : a} al ${b}`;
}

/** «Entran 7 personas con pago quincenal.» */
export function textoEntran(n, periodicidad) {
  const pago = String(periodicidad ?? "").toLowerCase();
  if (!n) return `Nadie tiene pago ${pago} en estas fechas: revisa quién no entraría y por qué.`;
  return `${n === 1 ? "Entra 1 persona" : `Entran ${n} personas`} con pago ${pago}.`;
}

// ——— Paso 2: pendientes ———
export const FILTROS = [
  { id: "todos", texto: "Todos" },
  { id: "extra", texto: "Horas extra" },
  { id: "sin_salida", texto: "Sin salida" },
  { id: "falta", texto: "Faltas" },
  { id: "retardo", texto: "Retardos" },
];
export const TIPO = {
  extra: { texto: "Horas extra", tono: "info" },
  sin_salida: { texto: "Sin salida", tono: "aviso" },
  falta: { texto: "Falta", tono: "error" },
  retardo: { texto: "Retardo", tono: "aviso" },
};
export const filtrar = (lista = [], filtro = "todos") => (filtro === "todos" ? lista : lista.filter((p) => p.tipo === filtro));

const DIAS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
/** «Lun 23/11». */
export function diaTexto(fecha) {
  const d = new Date(`${String(fecha).slice(0, 10)}T12:00:00Z`);
  return Number.isNaN(d.getTime()) ? String(fecha) : `${DIAS[d.getUTCDay()]} ${fechaCorta(fecha).slice(0, 5)}`;
}
/** «09:42» o «2026-11-20 09:42:00» → «9:42 a.m.». */
export function hora12(v) {
  const m = /(\d{1,2}):(\d{2})/.exec(String(v ?? "").slice(-8));
  if (!m) return "";
  const h = Number(m[1]);
  return `${h % 12 || 12}:${m[2]} ${h < 12 ? "a.m." : "p.m."}`;
}

/** Qué pasó y qué pasa si no se decide, en palabras. → { detalle, efecto } */
export function textoPendiente(p) {
  switch (p?.tipo) {
    case "extra":
      return {
        detalle: `${p.salida ? `Salió ${hora12(p.salida)}${p.hora_salida ? `, su horario termina ${hora12(p.hora_salida)}` : ""}: ` : "Trabajó de más: "}${duracion(p.minutos)} de más`,
        efecto: "Si no se autoriza, no se paga.",
      };
    case "sin_salida":
      return {
        detalle: `${p.entrada ? `Entró ${hora12(p.entrada)} y no` : "No"} marcó salida`,
        efecto: "Sin salida se cuenta solo hasta la última checada.",
      };
    case "falta":
      return { detalle: "Sin checadas ni permiso", efecto: "Se descuenta el día." };
    case "retardo":
      return {
        detalle: `Entró ${hora12(p.entrada) || "tarde"}${p.hora_entrada ? ` (horario ${hora12(p.hora_entrada)})` : ""}`,
        efecto: "No descuenta sueldo; quita los bonos de puntualidad.",
      };
    default:
      return { detalle: "", efecto: "" };
  }
}

/** Asistencias de ese día y esa persona, con el regreso al asistente. */
export function enlaceDia(p, volver) {
  const q = new URLSearchParams({ desde: p.fecha, hasta: p.fecha });
  if (p.nombre) q.set("empleado", p.nombre);
  return conVolver(`/panel/registro-asistencia?${q.toString()}`, volver);
}
/** Asistencias con las fechas del periodo, con el regreso al asistente. */
export function enlaceAsistencias({ desde, hasta }, volver) {
  return conVolver(`/panel/registro-asistencia?${new URLSearchParams({ desde, hasta }).toString()}`, volver);
}

/** «3 pendientes · nada bloquea» / «Todo revisado». */
export function textoPendientes(n) {
  if (!n) return "Todo revisado";
  return `${n} ${n === 1 ? "pendiente" : "pendientes"} · nada bloquea`;
}

/** Qué pasa con lo que no se resolvió (nota junto a «Continuar»). */
export function notaSinResolver(conteo = {}) {
  const partes = [];
  if (conteo.extra) partes.push("las horas extra sin autorizar no se pagan");
  if (conteo.falta) partes.push("las faltas se descuentan");
  if (conteo.sin_salida) partes.push("los días sin salida cuentan hasta la última checada");
  if (conteo.retardo) partes.push("los retardos quitan los bonos de puntualidad");
  if (!partes.length) return "No hay nada pendiente: la nómina se calcula con la asistencia como está.";
  const lista = partes.length > 1 ? `${partes.slice(0, -1).join(", ")} y ${partes.at(-1)}` : partes[0];
  return `Si continúas con pendientes: ${lista}. Puedes corregir después y recalcular.`;
}

/** Cifras de «Así se pagaría hoy». */
export function cifrasPago(asi = {}, pendientes = 0) {
  return [
    { clave: "personas", etiqueta: "Personas", valor: String(asi.personas ?? 0) },
    { clave: "pendientes", etiqueta: "Pendientes", valor: String(pendientes) },
    { clave: "extra", etiqueta: "Horas extra a pagar", valor: asi.minutos_extra ? duracion(asi.minutos_extra) : "0 h" },
    { clave: "faltas", etiqueta: "Faltas a descontar", valor: String(asi.faltas ?? 0) },
    { clave: "neto", etiqueta: "Neto estimado", valor: dinero(asi.neto ?? 0), grande: true },
  ];
}

/** Cuerpo del PUT de horas extra para autorizar la propuesta del reloj de ese día (el de Asistencias). */
export function cuerpoAutorizarExtra(propuesta, { autoriza, forma }) {
  return {
    registros: [{ fecha: propuesta.fecha, desde: propuesta.desde, hasta: propuesta.hasta, motivo: "Autorizada al revisar la nómina", origen: "reloj" }],
    quitar: [], id_autoriza: Number(autoriza), forma_pago: forma,
  };
}
