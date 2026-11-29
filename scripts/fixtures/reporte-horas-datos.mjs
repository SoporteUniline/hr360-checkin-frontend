// (29/11/2026) Datos simulados del Reporte de horas (GET /checador/reportes/horas-ley y catálogos) que comparten
// scripts/verify-reporte-horas.mjs y la captura de las exportaciones de ANTES del rediseño
// (scripts/fixtures/reporte-horas-excel-antes.xls y reporte-horas-pdf-antes.json). Nombres ficticios.
// Cubren: comida de más, extra autorizada y por autorizar, alertas de ley, varias checadas en un día, horas extra
// registradas con su horario, motivo con emoji, notas, ausencia, estado «cerrado» (Completo) y días sin historial.

export const HORA_FIJA = "2027-01-25T10:00:00-06:00"; // reloj fijo del navegador: «Generado el …» igual siempre

export const empresa = { id_empresa: 10, nombre: "Uniline", estado: "Activo", zona_horaria: "America/Mexico_City" };
export const usuario = { id_usuario: -1, tipo_usuario: "Recruiter", id_empresa: 10, nombre: "Persona Admin Demo", empresas: [10], empresas_detalle: [empresa], zona_horaria: "America/Mexico_City" };

export const empleados = [
  { id_empleado: 200, nombre: "Persona", apellido_paterno: "Uno", apellido_materno: "Demo", puesto: "Almacenista", departamento: "Producción", unidad_negocio: "Uniline", nombre_empresa: "Uniline", periodo_pago: "Semanal" },
  { id_empleado: 201, nombre: "Persona", apellido_paterno: "Dos", apellido_materno: "Demo", puesto: "Vendedora", departamento: "Ventas", unidad_negocio: "Uniline", nombre_empresa: "Uniline", periodo_pago: "Quincenal" },
  { id_empleado: 202, nombre: "Persona", apellido_paterno: "Tres", apellido_materno: "Demo", puesto: "Almacenista", departamento: "Producción", unidad_negocio: "Uniline", nombre_empresa: "Uniline", periodo_pago: "Semanal" },
];
export const puestos = [{ nombre_puesto: "Almacenista" }, { nombre_puesto: "Vendedora" }];
export const sucursales = [{ id_sucursal: 1, nombre: "Uniline", id_empresa: 10 }];

const semana = { inicio: "2027-01-18", fin: "2027-01-24", limite: 2760, topeDoble: 540, trabajado: 3180, programado: 2880, autorizadas: 660, porAutorizar: 0,
  diasConExtra: 5, dobles: 540, triples: 120, alertas: ["Su horario (48 h) pasa el límite legal (46 h)", "Más de 9 h extra: 2 h al triple"] };

const dia = (fecha, min, ley, extra = {}) => ({ fecha, entrada: `${fecha} 08:00:00`, salida: `${fecha} 17:00:00`, horasHM: `${Math.floor(min / 60)}:00`, minutosDia: min,
  hrsExtra: ley.estadoExtra === "autorizada", estado: min ? "Presente" : "Descanso", motivo: null, notas: null, movimientos: [], ley: { programado: 480, alertas: [], ...ley }, ...extra });
const comidaDe = (fecha, minutos, programados) => ({ salida: `${fecha} 14:00:00`, regreso: `${fecha} 15:${String(minutos - 60).padStart(2, "0")}:00`,
  minutos, minutos_programados: programados, excedente: Math.max(0, minutos - programados) });
const nombre = (e) => [e.nombre, e.apellido_paterno, e.apellido_materno].join(" ");
const empleadoDe = (e) => ({ id_empleado: e.id_empleado, nombre_empleado: nombre(e), nombre_empresa: e.nombre_empresa, id_empresa: 10, puesto: e.puesto, departamento: e.departamento });
const periodo = { inicio: "2027-01-18", fin: "2027-01-24" };

const uno = {
  empleado: empleadoDe(empleados[0]), periodo,
  dias: [
    dia("2027-01-18", 600, { extraMin: 120, estadoExtra: "autorizada" }, { comida: comidaDe("2027-01-18", 70, 60) }),
    dia("2027-01-19", 660, { extraMin: 300, estadoExtra: "autorizada", alertas: ["Más de 4 h extra"] }),
    dia("2027-01-20", 600, { extraMin: 60, estadoExtra: "autorizada", horasExtra: [{ desde: "2027-01-20 18:00:00", hasta: "2027-01-20 19:00:00", minutos: 60, motivo: "Inventario", forma_pago: "Pago de horas extras", origen: "manual_rh" }] }, {
      estado: "Tarde", motivo: "Retardo 🚗", notas: "Llegó tarde por tráfico", horasHM: "10:00",
      movimientos: [{ entrada: "2027-01-20 08:00:00", salida: "2027-01-20 12:00:00", horasHM: "4:00" }, { entrada: "2027-01-20 13:00:00", salida: "2027-01-20 18:00:00", horasHM: "5:00" }] }),
    dia("2027-01-21", 0, { extraMin: 0, estadoExtra: "sin" }, { entrada: null, salida: null, horasHM: "0:00", estado: "Ausente", motivo: "Falta injustificada" }),
  ],
  resumen: { totalHoras: "53:00", horasExtrasLaboradas: "11:00", diasTrabajados: 6, promedioHoras: "8:50", comida: { minutos: 70, dias: 1, veces_excedio: 1, minutos_excedidos: 10 } },
  ley: { dias_sin_historial: 2, trabajado: 3180, programado: 2880, autorizadas: 660, dobles: 540, triples: 120, porAutorizar: 0, alertas: [...semana.alertas, "Más de 4 h extra"], semanas: [semana] },
};

const dos = {
  empleado: empleadoDe(empleados[1]), periodo,
  dias: [
    dia("2027-01-18", 600, { extraMin: 0, estadoExtra: "sin" }, { comida: comidaDe("2027-01-18", 70, 60) }),
    dia("2027-01-19", 660, { extraMin: 60, estadoExtra: "pendiente" }),
  ],
  resumen: { totalHoras: "41:00", horasExtrasLaboradas: "0:00", diasTrabajados: 6, promedioHoras: "6:50", comida: { minutos: 70, dias: 1, veces_excedio: 1, minutos_excedidos: 10 } },
  ley: { trabajado: 2460, programado: 2400, autorizadas: 0, dobles: 0, triples: 0, porAutorizar: 60, alertas: [],
    semanas: [{ ...semana, trabajado: 2460, programado: 2400, autorizadas: 0, dobles: 0, triples: 0, porAutorizar: 60, alertas: [] }] },
};

const tres = {
  empleado: empleadoDe(empleados[2]), periodo,
  dias: [
    dia("2027-01-18", 480, { extraMin: 0, estadoExtra: "sin" }, { comida: comidaDe("2027-01-18", 60, 60) }),
    dia("2027-01-19", 480, { extraMin: 0, estadoExtra: "sin" }, { estado: "cerrado", comida: comidaDe("2027-01-19", 60, 60) }),
  ],
  resumen: { totalHoras: "16:00", horasExtrasLaboradas: "0:00", diasTrabajados: 2, promedioHoras: "8:00", comida: { minutos: 120, dias: 2, veces_excedio: 0, minutos_excedidos: 0 } },
  ley: { trabajado: 960, programado: 960, autorizadas: 0, dobles: 0, triples: 0, porAutorizar: 0, alertas: [],
    semanas: [{ ...semana, trabajado: 960, programado: 960, autorizadas: 0, dobles: 0, triples: 0, porAutorizar: 0, alertas: [] }] },
};

export const reportes = [uno, dos, tres];

/** Respuesta de /horas-ley para `?empleados=200,201` (solo los pedidos, en el orden del catálogo). */
export function respuestaHorasLey(params) {
  const ids = String(new URLSearchParams(params).get("empleados") ?? "").split(",").filter(Boolean).map(Number);
  const lista = ids.length ? reportes.filter((r) => ids.includes(r.empleado.id_empleado)) : reportes;
  return { ok: true, data: { reglas: [], reportes: lista } };
}
