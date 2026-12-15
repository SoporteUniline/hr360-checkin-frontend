// Contrato · condiciones que se llenan o se revisan solas (28/11/2026, pedido del dueño con el «estilo ADAMIA»). Puro:
// sin React ni red; lo prueba scripts/test-formulario-contrato.mjs (con la copia del motor LFT del servidor).
//
//   1. JORNADA DESDE LA FICHA. La jornada de la persona vive en su ficha: `horarios_empleado` (el horario semanal, una
//      fila por día: entrada, salida a comer, regreso y salida) y, si tiene turno, `empleado_turno` → `turnos` (al
//      asignar o editar un turno el servidor copia sus días a `horarios_empleado`: turnoModel.js,
//      sincronizarHorarioEmpleadosDelTurno). GET /checador/empleados/:id manda los dos: `horarios` y `turno`.
//      Al elegir a la persona se llenan entrada, salida y comida con el horario que más se repite en la semana, con la
//      nota «Tomado de su turno «X»»; si RH ya escribió alguna hora a mano, esa no se toca. Si las horas del contrato no
//      son las de la ficha: aviso ámbar «Diferente al turno asignado (09:00–18:00)», para conciliar.
//   2. VACACIONES DE LEY. Los días los calcula el SERVIDOR (services/calculosLft.js: antiguedad + diasVacacionesLey, art.
//      76 vigente desde 2023), en GET /calculos-lft/publico/vacaciones-ley; aquí NO se repite la tabla. Lo que se decide
//      aquí es CON QUÉ FECHAS se pide (`fechasAntiguedad`) y cómo se dice. Menos días que la ley: «Revisar» en ámbar
//      (se puede guardar; el dueño lo pidió así); más, está bien.
//   3. SUELDO MENOR AL SALARIO MÍNIMO. La tabla de salarios mínimos es la del servidor (GET
//      /calculos-lft/publico/salarios-minimos, la misma de finiquitos y nómina). El sueldo se pasa a diario con los mismos
//      divisores de la nómina (art. 89: mensual ÷ 30, quincenal ÷ 15, catorcenal ÷ 14, semanal ÷ 7).

const texto = (v) => (v == null ? "" : String(v));
const fecha10 = (v) => (/^\d{4}-\d{2}-\d{2}/.test(texto(v)) ? texto(v).slice(0, 10) : "");
const hhmm = (v) => {
  const m = /^(\d{1,2}):(\d{2})/.exec(texto(v).trim());
  return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? `${m[1].padStart(2, "0")}:${m[2]}` : "";
};
const pesos = (n) => `$${Number(n).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// ——— 1. Jornada desde la ficha ———
const ORDEN_DIAS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
export const CAMPOS_JORNADA = ["hora_entrada", "hora_salida", "hora_comida_inicio", "hora_comida_fin"];

/**
 * La jornada de la ficha (GET /checador/empleados/:id → { horarios: [{ dia, entrada, salida_comida, regreso_comida,
 * salida }], turno: { turno_nombre } | null }) → { hora_entrada, hora_salida, hora_comida_inicio, hora_comida_fin,
 * nombre, origen: "turno" | "horario" } o null si no tiene horario con entrada y salida. Con días distintos se toma el
 * horario que más se repite (a empate, el del día más temprano de la semana).
 */
export function jornadaDeFicha(empleado) {
  const dias = (Array.isArray(empleado?.horarios) ? empleado.horarios : [])
    .map((d) => ({ dia: d.dia, entrada: hhmm(d.entrada), salida: hhmm(d.salida), comida: hhmm(d.salida_comida), regreso: hhmm(d.regreso_comida) }))
    .filter((d) => d.entrada && d.salida);
  if (!dias.length) return null;
  const grupos = new Map();
  for (const d of dias) {
    const clave = [d.entrada, d.salida, d.comida && d.regreso ? d.comida : "", d.comida && d.regreso ? d.regreso : ""].join("|");
    const orden = ORDEN_DIAS.indexOf(d.dia) < 0 ? 99 : ORDEN_DIAS.indexOf(d.dia);
    const g = grupos.get(clave) ?? { clave, veces: 0, orden };
    g.veces += 1;
    g.orden = Math.min(g.orden, orden);
    grupos.set(clave, g);
  }
  const [mejor] = [...grupos.values()].sort((a, b) => b.veces - a.veces || a.orden - b.orden);
  const [hora_entrada, hora_salida, hora_comida_inicio, hora_comida_fin] = mejor.clave.split("|");
  const nombre = texto(empleado?.turno?.turno_nombre).trim() || null;
  return { hora_entrada, hora_salida, hora_comida_inicio, hora_comida_fin, nombre, origen: nombre ? "turno" : "horario" };
}

/** «09:00–18:00» (y la comida aparte, si hay). */
export const rangoJornada = (j) => (j ? `${j.hora_entrada}–${j.hora_salida}` : "");

/** La nota debajo del horario cuando se llenó desde la ficha. */
export const notaJornada = (j) => (!j ? null : j.origen === "turno" ? `Tomado de su turno «${j.nombre}»` : "Tomado de su horario en la ficha");

/** ¿Las horas del contrato son otras que las de la ficha? (vacío = sin comida). */
export const difiereDeJornada = (form, j) => Boolean(j) && CAMPOS_JORNADA.some((c) => texto(form?.[c]) !== texto(j[c]));

/** Aviso ámbar para conciliar: «Diferente al turno asignado (09:00–18:00)». null si coinciden o no hay jornada. */
export function avisoJornada(form, j) {
  if (!difiereDeJornada(form, j)) return null;
  const comida = j.hora_comida_inicio ? `, comida ${j.hora_comida_inicio}–${j.hora_comida_fin}` : ", sin comida";
  return `${j.origen === "turno" ? "Diferente al turno asignado" : "Diferente al horario de su ficha"} (${rangoJornada(j)}${comida}).`;
}

/**
 * Llena entrada, salida y comida con la jornada de la ficha, SIN tocar las horas que RH ya escribió a mano
 * (`tocadas`: Set con los campos que RH cambió). → el formulario nuevo (o el mismo si no hay jornada).
 */
export function aplicarJornada(form, j, tocadas = new Set()) {
  if (!j || !form) return form;
  const nuevo = { ...form };
  for (const c of CAMPOS_JORNADA) if (!tocadas.has(c)) nuevo[c] = j[c];
  return nuevo;
}

// ——— 2. Vacaciones de ley ———
/**
 * Con qué fechas se calcula la antigüedad: desde la FECHA DE INGRESO de la ficha hasta el INICIO del contrato (o hoy si
 * todavía no hay inicio). → { desde, hasta, sinIngreso, ingresoDespues }
 *   - sin fecha de ingreso en la ficha: se calcula como primer año (desde = hasta) y se avisa.
 *   - el contrato empieza antes del ingreso (p. ej. un periodo de prueba anterior al alta): primer año.
 */
export function fechasAntiguedad({ ingreso = null, inicio = null, hoy }) {
  const hasta = fecha10(inicio) || fecha10(hoy);
  const desde = fecha10(ingreso);
  if (!hasta) return null;
  if (!desde) return { desde: hasta, hasta, sinIngreso: true, ingresoDespues: false };
  if (desde > hasta) return { desde: hasta, hasta, sinIngreso: false, ingresoDespues: true };
  return { desde, hasta, sinIngreso: false, ingresoDespues: false };
}

/** La respuesta del servidor ({ dias, anio_servicio }) → { dias, anio } o null. */
export const leyDeRespuesta = (r) => (Number(r?.dias) > 0 ? { dias: Number(r.dias), anio: Number(r.anio_servicio) || 1 } : null);

/** «Por ley le tocan 12 días (año 1 de antigüedad).» */
export function textoVacacionesLey(ley, fechas = null) {
  if (!ley) return "La ley pide 12 días el primer año, 14 el segundo… (art. 76).";
  const base = `Por ley le tocan ${ley.dias} días (año ${ley.anio} de antigüedad).`;
  if (fechas?.sinIngreso) return `${base} Su ficha no tiene fecha de ingreso: se contó como primer año.`;
  return base;
}

/** Menos días que la ley → mensaje ámbar de «Revisar»; igual o más (o sin dato) → null. */
export function revisarVacaciones(dias, ley) {
  if (!ley || texto(dias).trim() === "" || !Number.isFinite(Number(dias))) return null;
  return Number(dias) < ley.dias ? `Revisar: la ley pide al menos ${ley.dias} días (año ${ley.anio} de antigüedad). Puedes dar más, no menos.` : null;
}

// ——— 3. Salario mínimo ———
export const DIVISOR_DIARIO = { Mensual: 30, Quincenal: 15, Catorcenal: 14, Semanal: 7, Diario: 1 };
const PERIODO = { Mensual: "al mes", Quincenal: "a la quincena", Catorcenal: "a la catorcena", Semanal: "a la semana", Diario: "al día" };
const ZONA = { general: "general", zlfn: "de la Zona Libre de la Frontera Norte" };

/**
 * El salario mínimo diario de la tabla del servidor ([{ anio, general, zlfn }]) para la fecha: el de su año o, si no
 * está cargado, el último anterior (igual que el servidor). → { anio, monto, zona } o null.
 */
export function minimoDelAnio(tabla, fecha, zona = "general") {
  const filas = (Array.isArray(tabla) ? tabla : []).filter((f) => Number(f?.anio) > 0).sort((a, b) => a.anio - b.anio);
  const anio = Number(fecha10(fecha).slice(0, 4));
  if (!filas.length || !anio) return null;
  const z = zona === "zlfn" ? "zlfn" : "general";
  const fila = filas.find((f) => Number(f.anio) === anio) ?? [...filas].reverse().find((f) => Number(f.anio) < anio) ?? filas[0];
  return Number(fila[z]) > 0 ? { anio: Number(fila.anio), monto: Number(fila[z]), zona: z } : null;
}

/**
 * ¿El sueldo es menor al salario mínimo? salario (por periodo), periodicidad («Quincenal»…), minimo (minimoDelAnio).
 * → null o { diario, minimoPeriodo, mensaje }. Sin periodicidad conocida no se compara (no se adivina).
 */
export function revisarSalarioMinimo({ salario, periodicidad, minimo }) {
  const divisor = DIVISOR_DIARIO[periodicidad];
  const s = Number(salario);
  if (!minimo || !divisor || !(s > 0)) return null;
  const diario = Math.round((s / divisor) * 100) / 100;
  if (diario >= minimo.monto) return null;
  const minimoPeriodo = Math.round(minimo.monto * divisor * 100) / 100;
  return {
    diario, minimoPeriodo,
    mensaje: `Menor al salario mínimo ${ZONA[minimo.zona] ?? "general"} de ${minimo.anio}: ${pesos(minimoPeriodo)} ${PERIODO[periodicidad]} (${pesos(minimo.monto)} diarios).`,
  };
}
