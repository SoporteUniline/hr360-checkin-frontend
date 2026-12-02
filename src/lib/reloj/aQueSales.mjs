// «¿A qué sales?» en el reloj ADAMIA (maqueta aprobada por el dueño 02/12/2026). Lógica pura; la regla de cuándo
// preguntar la decide el servidor (backend: services/salidaPermiso.js): solo a quien tiene un permiso «Sale y regresa»
// aprobado ese día y checa una salida a media jornada. El servidor responde `pregunta: "a_que_sales"`, `opciones` y
// `permiso_sale_regresa_hoy { id, hora_inicio, hora_fin, motivo, tratamiento }`; el reloj manda la elección como
// `motivo_salida` ("permiso" | "comida" | "fin"). Al regresar, la entrada trae `regreso_permiso`.
// Probado en scripts/test-reloj-en-linea.mjs.
import { hora12 } from "../hora12.mjs";

export const PREGUNTA_PERMISO = "a_que_sales";
export const ACCION_PERMISO = "salida_permiso";
// Si no elige, a los 10 s se guarda como «Salgo con mi permiso».
export const SEGUNDOS_A_QUE_SALES = 10;

export function esPreguntaPermiso(data) {
  return data?.pregunta === PREGUNTA_PERMISO && Array.isArray(data?.opciones) && data.opciones.includes(ACCION_PERMISO);
}

// motivo_salida que se manda por cada opción (la salida temporal del cierre manual va como `accion`).
const MOTIVO = { salida_permiso: "permiso", salida_comida: "comida", salida: "fin", cerrar_turno: "fin" };
export function cuerpoEleccion(opcion) {
  return MOTIVO[opcion] ? { motivo_salida: MOTIVO[opcion] } : { accion: opcion };
}

// Duración corta: «1 h», «45 min», «1 h 05 min» (como la maqueta).
export function duracionCorta(minutos) {
  const m = Math.max(0, Math.round(Number(minutos) || 0));
  const h = Math.floor(m / 60), r = m % 60;
  if (h && r) return `${h} h ${String(r).padStart(2, "0")} min`;
  return h ? `${h} h` : `${r} min`;
}
const minutosEntre = (a, b) => {
  const x = /^(\d{1,2}):(\d{2})/.exec(String(a ?? "")), y = /^(\d{1,2}):(\d{2})/.exec(String(b ?? ""));
  if (!x || !y) return null;
  const d = (Number(y[1]) * 60 + Number(y[2])) - (Number(x[1]) * 60 + Number(x[2]));
  return d > 0 ? d : d + 1440;
};

// «Sale y regresa de 10:00 a.m. a 11:00 a.m. · Trámite en el banco»
export function textoPermiso(p) {
  if (!p) return "";
  const horas = p.hora_inicio && p.hora_fin ? `Sale y regresa de ${hora12(p.hora_inicio)} a ${hora12(p.hora_fin)}` : "Sale y regresa";
  return [horas, p.motivo].filter(Boolean).join(" · ");
}

// Opciones de la tarjeta, en el orden del servidor: { opcion, titulo, detalle, sugerida, tono }.
export function opcionesAQueSales(opciones = [], { minutosComida = null } = {}) {
  const textos = {
    salida_permiso: { titulo: "Salgo con mi permiso", detalle: "Al regresar checa entrada; contamos lo que estés fuera", tono: "permiso" },
    salida_comida: { titulo: "Voy a comer", detalle: minutosComida > 0 ? `Tu comida de ${duracionCorta(minutosComida)}` : "Tu salida a comer", tono: "comida" },
    salida: { titulo: "Ya me voy", detalle: "Termina tu jornada", tono: "fin" },
    cerrar_turno: { titulo: "Ya me voy", detalle: "Cierra tu turno", tono: "fin" },
    salida_temporal: { titulo: "Salida temporal", detalle: "Tu turno sigue abierto", tono: "temporal" },
  };
  return (opciones ?? []).filter((o) => textos[o]).map((o) => ({ opcion: o, ...textos[o], sugerida: o === ACCION_PERMISO }));
}

const TRATAMIENTO = { repone: "se reponen", rebaja: "se rebajan" };

// Regreso de permiso (campo `regreso_permiso` de la entrada):
// { saliste, regresaste, fuera, nota, excedente } con las horas en 12 h y la nota de lo pedido.
export function resumenRegreso(r) {
  if (!r || typeof r !== "object" || !r.salio || !r.regreso) return null;
  const fuera = Number.isFinite(Number(r.minutos_fuera)) ? Number(r.minutos_fuera) : minutosEntre(r.salio, r.regreso);
  const pedidos = Number(r.minutos_pedidos) > 0 ? Number(r.minutos_pedidos) : null;
  const excedente = Math.max(0, Number(r.excedente) || 0);
  const trato = TRATAMIENTO[r.tratamiento] ?? null;
  let nota = null;
  if (pedidos && excedente > 0) {
    nota = `Pediste ${duracionCorta(pedidos)} · los ${duracionCorta(excedente)} de más también van a tu permiso${trato ? ` (${trato})` : ""}.`;
  } else if (pedidos) {
    nota = `Pediste ${duracionCorta(pedidos)} · estuviste dentro de lo pedido.`;
  }
  return { saliste: hora12(r.salio), regresaste: hora12(r.regreso), fuera: duracionCorta(fuera), nota, excedente };
}

// «Últimos» del kiosco: tipo de la última checada de una persona. `anterior` = su checada de antes (la lista llega del
// más reciente al más antiguo). → "entrada" | "salida" | "comida" | "permiso" | "regreso_permiso".
export function tipoChecada(mov, anterior = null) {
  const salida = mov?.salida_corregida || mov?.salida;
  if (salida) return mov.tipo_cierre === "comida" ? "comida" : mov.tipo_cierre === "permiso" ? "permiso" : "salida";
  return anterior?.tipo_cierre === "permiso" && (anterior.salida_corregida || anterior.salida) ? "regreso_permiso" : "entrada";
}
