// Formulario del contrato (27/11/2026, INC-CONTRATO-EDITAR-001): editar no borra ni cambia lo que la persona no tocó.
// Uso: node --test scripts/test-formulario-contrato.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  formularioDesdeContrato, cambiosDeEdicion, hayCambios, partirHorario, armarHorario, opcionDe, estaEnLista, JORNADAS, MODALIDADES, TIPOS_OPCIONES,
  validarFormulario, cuerpoDeAlta, formularioParaDuplicar, formularioDesdeFicha, formularioVacio, queSePuedeEditar, pestanaDe, pideFechaFin,
} from "../src/lib/contratos/formularioContrato.mjs";
import { faltanTextos, faltanPorPaso, primerError, resumenSueldo, jornadaTexto, resumenContrato, etiquetaPago } from "../src/lib/contratos/resumenContrato.mjs";

// Un contrato como lo manda GET /contratos/:id/detalle (SELECT * con DECIMAL en texto), con valores como los escriben
// el convenio, la renovación o la ficha («Quincenal», «Diurna», «Presencial»).
const CONTRATO = {
  id: 7, folio: "CT-2026-0007", id_empresa: 7, id_empleado: 15, tipo_contrato: "Temporal", fecha_inicio: "2026-11-01", fecha_fin: "2027-01-31",
  puesto: "Cajera", departamento: "Ventas", jefe_inmediato_id: 16, salario_base: "5000.00", periodicidad_pago: "Quincenal", moneda: "MXN",
  tipo_jornada: "Diurna", horas_semanales: 48, horario: "Entrada: 08:00 | Salida: 16:00 | Comida: 12:00 - 12:30", dias_vacaciones: 14, aguinaldo_dias: 20,
  prima_vacacional_porcentaje: "30.00", prima_vacacional: "30.00", prestaciones_superiores: "Vales de despensa", lugar_trabajo: "Sucursal Centro",
  modalidad_trabajo: "Presencial", estatus: "activo", notas: "Temporada navideña", congelado: false, firmado_empleado: 0, firmado_empresa: 0,
};

test("RED del incidente: los campos de lista guardados con otras mayúsculas se ven llenos, no en blanco", () => {
  const f = formularioDesdeContrato(CONTRATO);
  assert.equal(f.tipo_contrato, "temporal");
  assert.equal(f.tipo_jornada, "diurna");
  assert.equal(f.modalidad_trabajo, "presencial");
  for (const [valor, lista] of [[f.tipo_contrato, TIPOS_OPCIONES], [f.tipo_jornada, JORNADAS], [f.modalidad_trabajo, MODALIDADES]]) {
    assert.ok(estaEnLista(valor, lista), `${valor} aparece seleccionado en su lista`);
  }
  assert.deepEqual([f.hora_entrada, f.hora_salida, f.hora_comida_inicio, f.hora_comida_fin], ["08:00", "16:00", "12:00", "12:30"]);
  assert.deepEqual([f.salario_base, f.prima_vacacional, f.dias_vacaciones, f.aguinaldo_dias, f.jefe_inmediato_id], ["5000", "30", "14", "20", "16"]);
  // Un valor que no está en la lista se conserva tal cual (la pantalla lo muestra como «guardado»).
  assert.equal(opcionDe("Matutina", JORNADAS), "Matutina");
  assert.equal(estaEnLista("Matutina", JORNADAS), false);
});

test("RED del incidente: abrir y guardar sin tocar nada no manda nada (ni el horario de otro formato)", () => {
  for (const horario of [CONTRATO.horario, "Turno matutino de lunes a sábado", "9:00 a 18:00", null]) {
    const original = formularioDesdeContrato({ ...CONTRATO, horario });
    assert.deepEqual(cambiosDeEdicion(original, { ...original }), {}, `sin cambios con horario ${JSON.stringify(horario)}`);
    assert.equal(hayCambios(original, { ...original }), false);
  }
  const libre = formularioDesdeContrato({ ...CONTRATO, horario: "Turno matutino de lunes a sábado" });
  assert.equal(libre.horario_reconocido, false, "un horario de otro formato se muestra tal cual");
  assert.equal(libre.horario_original, "Turno matutino de lunes a sábado");
  assert.deepEqual([libre.hora_entrada, libre.hora_salida], ["", ""], "y no se inventan 09:00–18:00");
});

test("editar: solo va lo que cambió; el sueldo, la persona y la empresa nunca", () => {
  const original = formularioDesdeContrato(CONTRATO);
  const cambiado = { ...original, puesto: "Cajera principal", salario_base: "9999", periodicidad_pago: "Mensual", id_empleado: "99", id_empresa: "9" };
  assert.deepEqual(cambiosDeEdicion(original, cambiado), { puesto: "Cajera principal" });
  assert.deepEqual(cambiosDeEdicion(original, { ...original, hora_salida: "17:00" }), { horario: "Entrada: 08:00 | Salida: 17:00 | Comida: 12:00 - 12:30" });
  assert.deepEqual(cambiosDeEdicion(original, { ...original, hora_comida_inicio: "", hora_comida_fin: "" }), { horario: "Entrada: 08:00 | Salida: 16:00" });
  assert.deepEqual(cambiosDeEdicion(original, { ...original, notas: "  ", jefe_inmediato_id: "" }), { notas: null, jefe_inmediato_id: null });
  assert.deepEqual(cambiosDeEdicion(original, { ...original, dias_vacaciones: "18", horas_semanales: "40" }), { dias_vacaciones: 18, horas_semanales: 40 });
  // Cambiar a indefinido: se manda el tipo y la fecha de término que quedó (el servidor revisa con lo guardado).
  assert.deepEqual(cambiosDeEdicion(original, { ...original, tipo_contrato: "indefinido" }), { tipo_contrato: "indefinido", fecha_fin: "2027-01-31" });
  assert.equal(hayCambios(original, cambiado), true);
});

test("horario: solo se reconoce el formato de ADAMIA; se arma igual", () => {
  assert.deepEqual(partirHorario("Entrada: 9:00 | Salida: 18:00"), { reconocido: true, original: "Entrada: 9:00 | Salida: 18:00", hora_entrada: "09:00", hora_salida: "18:00", hora_comida_inicio: "", hora_comida_fin: "" });
  assert.equal(partirHorario("De 9:00 a 18:00").reconocido, false);
  assert.equal(partirHorario("Entrada: 25:00 | Salida: 18:00").reconocido, false);
  assert.equal(armarHorario({ hora_entrada: "08:00", hora_salida: "16:00", hora_comida_inicio: "12:00", hora_comida_fin: "12:30" }), "Entrada: 08:00 | Salida: 16:00 | Comida: 12:00 - 12:30");
  assert.equal(armarHorario({ hora_entrada: "", hora_salida: "16:00" }), null);
});

test("validación: lo que pide el servidor y los mínimos de ley, con la pestaña de cada error", () => {
  const vacio = validarFormulario(formularioVacio(), { modo: "nuevo" });
  assert.deepEqual(vacio.map((e) => e.campo), ["id_empresa", "id_empleado", "salario_base", "periodicidad_pago", "puesto", "tipo_contrato", "fecha_inicio"]);
  assert.deepEqual([...new Set(vacio.map((e) => pestanaDe(e.campo)))], ["persona", "sueldo", "documento"]);
  const f = { ...formularioDesdeContrato(CONTRATO), fecha_fin: "" };
  assert.deepEqual(validarFormulario(f, { modo: "editar" }).map((e) => e.campo), ["fecha_fin"], "temporal sin fecha de término");
  assert.deepEqual(validarFormulario({ ...f, fecha_fin: "2026-10-01" }, { modo: "editar" }).map((e) => e.mensaje), ["La fecha de término no puede ser antes del inicio."]);
  const ley = validarFormulario({ ...f, fecha_fin: "2027-01-31", dias_vacaciones: "10", aguinaldo_dias: "12", prima_vacacional: "20" }, { modo: "editar", vacacionesLey: 12 });
  // (28/11/2026) Vacaciones bajo la ley ya no bloquean: se marcan «Revisar» en ámbar (revisarVacaciones, abajo).
  assert.deepEqual(ley.map((e) => e.campo), ["aguinaldo_dias", "prima_vacacional"]);
  // Un contrato de antes con menos días que la ley: se pueden corregir otros datos; el mínimo se pide al cambiar ese campo.
  const viejo = { ...f, fecha_fin: "2027-01-31", dias_vacaciones: "6" };
  assert.deepEqual(validarFormulario({ ...viejo, puesto: "Cajera principal" }, { modo: "editar", vacacionesLey: 12, original: viejo }), []);
  assert.deepEqual(validarFormulario({ ...viejo, dias_vacaciones: "8" }, { modo: "editar", vacacionesLey: 12, original: viejo }).map((e) => e.campo), []);
  assert.deepEqual(validarFormulario({ ...f, fecha_fin: "2027-01-31", hora_comida_fin: "" }, { modo: "editar" }).map((e) => e.campo), ["hora_comida_inicio"]);
  assert.equal(pideFechaFin("indefinido"), false);
  assert.equal(pideFechaFin("Temporal"), true);
});

test("alta, duplicar y desde la ficha", () => {
  const ficha = formularioDesdeFicha({ id_empresa: 7, id_empleado: 15, salario_base: "2500", periodicidad_pago: "quincenal" });
  assert.deepEqual([ficha.id_empresa, ficha.id_empleado, ficha.salario_base, ficha.periodicidad_pago], ["7", "15", "2500", "Quincenal"]);
  const cuerpo = cuerpoDeAlta({ ...ficha, tipo_contrato: "indefinido", fecha_inicio: "2026-12-01", fecha_fin: "2027-01-01" }, { elaboradoPor: 3 });
  assert.equal(cuerpo.fecha_fin, "2027-01-01");
  assert.equal(cuerpoDeAlta({ ...ficha, tipo_contrato: "indefinido", fecha_inicio: "2026-12-01" }).fecha_fin, null);
  assert.deepEqual([cuerpo.salario_base, cuerpo.periodicidad_pago, cuerpo.horario, cuerpo.es_renovacion, cuerpo.dias_vacaciones, cuerpo.elaborado_por_id],
    [2500, "Quincenal", "Entrada: 09:00 | Salida: 18:00 | Comida: 14:00 - 15:00", 0, null, 3]);

  const dup = formularioParaDuplicar(CONTRATO, { hoy: "2026-11-27" });
  assert.deepEqual([dup.tipo_contrato, dup.fecha_inicio, dup.fecha_fin, dup.periodicidad_pago, dup.periodicidadOrigen, dup.salario_base, dup.puesto, dup.notas],
    ["", "2027-02-01", "", "Quincenal", null, "5000", "Cajera", "Temporada navideña"]);
  assert.equal(cuerpoDeAlta({ ...dup, tipo_contrato: "indefinido" }, { duplicaDe: 7 }).contrato_anterior_id, 7);
  // «quincenal» en minúsculas: los cálculos la leen como mensual; no se copia en silencio como «Quincenal».
  const minus = formularioParaDuplicar({ ...CONTRATO, periodicidad_pago: "quincenal", fecha_fin: null }, { hoy: "2026-11-27" });
  assert.deepEqual([minus.periodicidad_pago, minus.periodicidadOrigen, minus.fecha_inicio], ["", "quincenal", "2026-11-28"]);
});

test("qué se puede editar según el estado (las reglas del servidor)", () => {
  assert.equal(queSePuedeEditar(CONTRATO).editable, true);
  assert.equal(queSePuedeEditar({ ...CONTRATO, estatus: "suspendido" }).editable, true);
  assert.match(queSePuedeEditar({ ...CONTRATO, congelado: true }).motivo, /mandó a firmar o está firmado/);
  assert.equal(queSePuedeEditar({ ...CONTRATO, firmado_empresa: 1 }).editable, false);
  assert.match(queSePuedeEditar({ ...CONTRATO, estatus: "terminado" }).motivo, /ya terminó/);
});

// (28/11/2026, mockup v3) Panel «Resumen» y pastillas «Falta»: solo ponen en palabras lo capturado o lo del servidor.
test("resumen: lo que falta, sin repetir y en el orden de los pasos", () => {
  const errores = validarFormulario(formularioVacio(), { modo: "nuevo" });
  assert.deepEqual(faltanTextos(errores), ["Empresa", "Persona", "Puesto", "Sueldo", "Cada cuándo se paga", "Tipo de contrato", "Fecha de inicio"]);
  assert.deepEqual(faltanPorPaso(errores), { persona: 3, sueldo: 2, documento: 2 });
  // Dos errores del mismo dato (horario) salen una sola vez.
  assert.deepEqual(faltanTextos([{ campo: "hora_entrada" }, { campo: "fecha_inicio" }, { campo: "hora_salida" }]), ["Horario", "Fecha de inicio"]);
  assert.deepEqual(faltanTextos([]), []);
});

test("una sola hoja: el primer error es el de más arriba en la hoja, no el primero de la revisión", () => {
  // La revisión marca el tipo de contrato (Documento) antes que el horario (Jornada); en la hoja, Jornada va antes.
  assert.deepEqual(primerError([{ campo: "tipo_contrato" }, { campo: "hora_entrada" }]), { campo: "hora_entrada", seccion: "jornada" });
  assert.deepEqual(primerError([{ campo: "fecha_inicio" }, { campo: "id_empleado" }]), { campo: "id_empleado", seccion: "persona" });
  assert.equal(primerError([]), null);
});

test("resumen del sueldo: al editar, las cifras del servidor; al crear, solo lo escrito (no se inventan cálculos)", () => {
  const servidor = { salario_base: 5250, periodicidad_pago: "Quincenal", salario_diario: 350, salario_mensual: 10500, pago: { periodicidad: "Quincenal", monto: 5250 } };
  assert.deepEqual(resumenSueldo({ editar: true, sueldoServidor: servidor }).filas.map((f) => [f.clave, f.etiqueta, f.valor]),
    [["mensual", "Al mes", "$10,500.00"], ["periodo", "Por quincena", "$5,250.00"], ["diario", "Diario", "$350.00"]]);
  // «quincenal» en minúsculas sin `pago`: los cálculos lo leen como mensual; no se pone una quincena inventada.
  assert.deepEqual(resumenSueldo({ editar: true, sueldoServidor: { salario_base: 5000, periodicidad_pago: "quincenal", salario_diario: 166.67, salario_mensual: 5000 } }).filas.map((f) => f.clave), ["mensual", "diario"]);
  assert.equal(resumenSueldo({ editar: true, sueldoServidor: null }).nota, "Sin sueldo registrado.");
  const nuevo = resumenSueldo({ form: { salario_base: "6000", periodicidad_pago: "Quincenal" } });
  assert.deepEqual(nuevo.filas.map((f) => [f.etiqueta, f.valor]), [["Por quincena", "$6,000.00"]]);
  assert.match(nuevo.nota, /calcula la nómina al guardar/);
  assert.deepEqual(resumenSueldo({ form: { salario_base: "12000", periodicidad_pago: "Mensual" } }).filas.map((f) => [f.etiqueta, f.valor]), [["Al mes", "$12,000.00"]]);
  assert.deepEqual(resumenSueldo({ form: { salario_base: "", periodicidad_pago: "Quincenal" } }).filas, []);
  assert.equal(etiquetaPago("Semanal"), "Por semana");
});

test("resumen: jornada, puesto e inicio en palabras", () => {
  assert.equal(jornadaTexto(formularioVacio()), "Diurna · 40 h a la semana · 09:00 a 18:00");
  assert.equal(jornadaTexto(formularioDesdeContrato({ ...CONTRATO, horario: "Lunes a viernes de 8 a 4" })), "Diurna · 48 h a la semana · Lunes a viernes de 8 a 4");
  const r = resumenContrato({ form: formularioDesdeContrato(CONTRATO), nombrePersona: "Persona Uno Demo", editar: false });
  const fila = (clave) => r.filas.find((f) => f.clave === clave)?.valor;
  assert.equal(fila("persona"), "Persona Uno Demo");
  assert.equal(fila("puesto"), "Cajera · Ventas");
  assert.equal(fila("inicio"), "1 nov 2026");
  assert.equal(fila("periodo"), "$5,000.00");
});

// ——— (28/11/2026, estilo ADAMIA) Condiciones que se llenan o revisan solas: src/lib/contratos/condicionesContrato.mjs ———
import { createRequire } from "node:module";
import {
  jornadaDeFicha, aplicarJornada, avisoJornada, notaJornada, difiereDeJornada, fechasAntiguedad, leyDeRespuesta, textoVacacionesLey, revisarVacaciones,
  minimoDelAnio, revisarSalarioMinimo,
} from "../src/lib/contratos/condicionesContrato.mjs";

// Los días de ley los calcula el SERVIDOR; para probar con fechas reales se usa la copia verificada (huella SHA-256) del
// motor del backend (scripts/lib/calculos-lft-servidor.cjs, la misma de test-calculos-lft): así no se repite la tabla.
const L = createRequire(import.meta.url)(new URL("./lib/calculos-lft-servidor.cjs", import.meta.url).pathname);
const servidor = ({ desde, hasta }) => {
  const a = L.antiguedad(desde, hasta);
  return { anio_servicio: a.anio_en_curso, dias: L.diasVacacionesLey(a.anio_en_curso) };
};
const ley = (ingreso, inicio, hoy = "2026-11-28") => leyDeRespuesta(servidor(fechasAntiguedad({ ingreso, inicio, hoy })));

test("vacaciones de ley (art. 76) con 0, 1, 4, 5, 6 y 11 años de antigüedad al inicio del contrato", () => {
  assert.deepEqual(ley("2026-03-01", "2026-11-01"), { dias: 12, anio: 1 }, "0 años cumplidos: primer año, 12");
  assert.deepEqual(ley("2025-11-01", "2026-11-01"), { dias: 14, anio: 2 }, "1 año cumplido: segundo año, 14");
  assert.deepEqual(ley("2022-11-01", "2026-11-01"), { dias: 20, anio: 5 }, "4 años cumplidos: quinto año, 20");
  assert.deepEqual(ley("2021-11-01", "2026-11-01"), { dias: 22, anio: 6 }, "5 años cumplidos: sexto año, 22");
  assert.deepEqual(ley("2020-11-01", "2026-11-01"), { dias: 22, anio: 7 }, "6 años cumplidos: séptimo año, sigue en 22");
  assert.deepEqual(ley("2015-11-01", "2026-11-01"), { dias: 24, anio: 12 }, "11 años cumplidos: año 12, 24 (+2 por cada 5)");
  // Los años de servicio 1 a 5 de la tabla: 12, 14, 16, 18, 20.
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => L.diasVacacionesLey(n)), [12, 14, 16, 18, 20]);
});

test("quien entró en abril de 2026 está en su PRIMER año (12 días), no en el segundo", () => {
  assert.deepEqual(ley("2026-04-15", "2026-11-28"), { dias: 12, anio: 1 });
  assert.deepEqual(ley("2026-04-15", null, "2026-11-28"), { dias: 12, anio: 1 }, "sin inicio: hasta hoy");
  assert.deepEqual(ley("2026-04-15", "2027-04-14"), { dias: 12, anio: 1 }, "el día antes del aniversario sigue en el primero");
  assert.deepEqual(ley("2026-04-15", "2027-04-15"), { dias: 14, anio: 2 }, "el aniversario empieza el segundo");
  assert.equal(textoVacacionesLey({ dias: 12, anio: 1 }), "Por ley le tocan 12 días (año 1 de antigüedad).");
});

test("fechas de la antigüedad: del ingreso al inicio del contrato; sin ingreso o con un contrato anterior al alta, primer año", () => {
  assert.deepEqual(fechasAntiguedad({ ingreso: "2024-03-01T06:00:00.000Z", inicio: "2026-01-10", hoy: "2026-11-28" }), { desde: "2024-03-01", hasta: "2026-01-10", sinIngreso: false, ingresoDespues: false });
  assert.deepEqual(fechasAntiguedad({ ingreso: null, inicio: "", hoy: "2026-11-28" }), { desde: "2026-11-28", hasta: "2026-11-28", sinIngreso: true, ingresoDespues: false });
  assert.equal(fechasAntiguedad({ ingreso: "2026-12-01", inicio: "2026-11-01", hoy: "2026-11-28" }).ingresoDespues, true);
  assert.match(textoVacacionesLey({ dias: 12, anio: 1 }, { sinIngreso: true }), /no tiene fecha de ingreso/);
});

test("vacaciones: menos que la ley es «Revisar» (ámbar), más está permitido", () => {
  assert.match(revisarVacaciones("6", { dias: 12, anio: 1 }), /^Revisar: la ley pide al menos 12 días \(año 1 de antigüedad\)/);
  assert.equal(revisarVacaciones("12", { dias: 12, anio: 1 }), null);
  assert.equal(revisarVacaciones("20", { dias: 12, anio: 1 }), null);
  assert.equal(revisarVacaciones("", { dias: 12, anio: 1 }), null);
  assert.equal(revisarVacaciones("6", null), null, "sin el dato de la ley no se marca nada");
});

// Ficha como la manda GET /checador/empleados/:id (horarios_empleado con TIME de MySQL y el turno vigente).
const FICHA = {
  fecha_ingreso: "2026-04-15",
  turno: { id_turno: 3, turno_nombre: "Matutino" },
  horarios: [
    { dia: "Lunes", entrada: "09:00:00", salida_comida: "14:00:00", regreso_comida: "15:00:00", salida: "18:00:00" },
    { dia: "Martes", entrada: "09:00:00", salida_comida: "14:00:00", regreso_comida: "15:00:00", salida: "18:00:00" },
    { dia: "Miércoles", entrada: "09:00:00", salida_comida: "14:00:00", regreso_comida: "15:00:00", salida: "18:00:00" },
    { dia: "Sábado", entrada: "09:00:00", salida_comida: null, regreso_comida: null, salida: "13:00:00" },
    { dia: "Domingo", entrada: null, salida_comida: null, regreso_comida: null, salida: null },
  ],
};

test("jornada desde la ficha: el horario que más se repite, con el nombre del turno", () => {
  const j = jornadaDeFicha(FICHA);
  assert.deepEqual(j, { hora_entrada: "09:00", hora_salida: "18:00", hora_comida_inicio: "14:00", hora_comida_fin: "15:00", nombre: "Matutino", origen: "turno" });
  assert.equal(notaJornada(j), "Tomado de su turno «Matutino»");
  const sinTurno = jornadaDeFicha({ ...FICHA, turno: null });
  assert.equal(sinTurno.origen, "horario");
  assert.equal(notaJornada(sinTurno), "Tomado de su horario en la ficha");
  assert.equal(jornadaDeFicha({ horarios: [{ dia: "Lunes", entrada: null, salida: null }] }), null, "sin horario no se inventa nada");
  assert.equal(jornadaDeFicha(null), null);
});

test("jornada: se llena sola sin pisar lo que RH escribió, y avisa cuando el contrato difiere del turno", () => {
  const j = jornadaDeFicha(FICHA);
  const vacio = formularioVacio(); // trae 09:00–18:00 / 14:00–15:00 por omisión (no los escribió RH)
  const lleno = aplicarJornada({ ...vacio, hora_entrada: "08:00", hora_salida: "16:00", hora_comida_inicio: "", hora_comida_fin: "" }, j);
  assert.deepEqual([lleno.hora_entrada, lleno.hora_salida, lleno.hora_comida_inicio, lleno.hora_comida_fin], ["09:00", "18:00", "14:00", "15:00"]);
  const aMano = aplicarJornada({ ...vacio, hora_entrada: "10:00" }, j, new Set(["hora_entrada"]));
  assert.equal(aMano.hora_entrada, "10:00", "lo escrito a mano se queda");
  assert.equal(aMano.hora_salida, "18:00");
  assert.equal(difiereDeJornada(lleno, j), false);
  assert.equal(avisoJornada(lleno, j), null);
  assert.equal(avisoJornada(aMano, j), "Diferente al turno asignado (09:00–18:00, comida 14:00–15:00).");
  assert.equal(avisoJornada({ ...lleno, hora_comida_inicio: "", hora_comida_fin: "" }, j), "Diferente al turno asignado (09:00–18:00, comida 14:00–15:00).");
  assert.equal(avisoJornada(lleno, null), null, "sin jornada en la ficha no hay aviso");
});

test("sueldo menor al salario mínimo (tabla del servidor, divisores de la nómina)", () => {
  const tabla = L.SALARIOS_MINIMOS;
  const m = minimoDelAnio(tabla, "2026-11-28", "general");
  assert.deepEqual(m, { anio: 2026, monto: 315.04, zona: "general" });
  assert.equal(minimoDelAnio(tabla, "2031-01-10").anio, 2026, "un año sin cargar usa el último anterior, como el servidor");
  assert.equal(minimoDelAnio(tabla, "2026-01-10", "zlfn").monto, 440.87);
  const r = revisarSalarioMinimo({ salario: 1000, periodicidad: "Mensual", minimo: m });
  assert.equal(r.diario, 33.33);
  assert.equal(r.mensaje, "Menor al salario mínimo general de 2026: $9,451.20 al mes ($315.04 diarios).");
  assert.equal(revisarSalarioMinimo({ salario: 4725.6, periodicidad: "Quincenal", minimo: m }), null, "justo el mínimo está bien");
  assert.match(revisarSalarioMinimo({ salario: 4700, periodicidad: "Quincenal", minimo: m }).mensaje, /\$4,725\.60 a la quincena/);
  assert.equal(revisarSalarioMinimo({ salario: 1000, periodicidad: "", minimo: m }), null, "sin periodicidad no se adivina");
});
