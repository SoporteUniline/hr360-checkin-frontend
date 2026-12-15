// Reglas de presentación del Reporte de horas (29/11/2026, rediseño ADAMIA): src/lib/reporte-horas/reporte.mjs.
// Uso: node --test scripts/test-reporte-horas.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  comidaDelDia, conteoFiltros, consolidarDia, diaCorto, estadoDia, filaPersona, filtrarFilas, horasCelda, humanDate,
  nombreArchivoReporte, rangoCorto, sinEmojis, textoAlcance, textoRango, textoSeleccionPersonas, totalesReporte,
} from "../src/lib/reporte-horas/reporte.mjs";
import { reportes } from "./fixtures/reporte-horas-datos.mjs";
import { diaParaCorregir, etiquetaCorregir } from "../src/lib/reporte-horas/corregirDia.mjs";

test("rango en palabras para el encabezado y corto para el filtro de fechas", () => {
  assert.equal(textoRango("2027-01-18", "2027-01-24"), "Del 18 al 24 de enero de 2027");
  assert.equal(textoRango("2027-01-28", "2027-02-03"), "Del 28 de enero al 3 de febrero de 2027");
  assert.equal(textoRango("2026-12-28", "2027-01-03"), "Del 28 de diciembre de 2026 al 3 de enero de 2027");
  assert.equal(textoRango("2027-01-18", "2027-01-18"), "El 18 de enero de 2027");
  assert.equal(textoRango("", "2027-01-18"), "");
  assert.equal(rangoCorto("2027-01-18", "2027-01-24"), "18 – 24 ene 2027");
  assert.equal(rangoCorto("2027-01-28", "2027-02-03"), "28 ene – 3 feb 2027");
  assert.equal(rangoCorto("2026-12-28", "2027-01-03"), "28 dic 2026 – 3 ene 2027");
  assert.equal(rangoCorto("2027-01-18", "2027-01-18"), "18 ene 2027");
});

test("alcance debajo del título y texto del filtro de personas", () => {
  assert.equal(textoAlcance({ fechaInicio: "2027-01-18", fechaFin: "2027-01-24", personas: 2 }), "Del 18 al 24 de enero de 2027 · 2 personas · Todas las unidades");
  assert.equal(textoAlcance({ fechaInicio: "2027-01-18", fechaFin: "2027-01-24", personas: 1, unidad: "Centro" }), "Del 18 al 24 de enero de 2027 · 1 persona · Centro");
  assert.equal(textoAlcance({ fechaInicio: "2027-01-18", fechaFin: "2027-01-24", personas: null }), "Del 18 al 24 de enero de 2027 · Todas las unidades");
  const emps = [{ id_empleado: 1, nombre_empleado: "Persona Uno Demo" }, { id_empleado: 2, nombre_empleado: "Persona Dos Demo" }];
  assert.equal(textoSeleccionPersonas([], emps, 2), "Todas (2)");
  assert.equal(textoSeleccionPersonas(["1"], emps, 2), "Persona Uno Demo");
  assert.equal(textoSeleccionPersonas(["1", "2"], emps, 2), "2 personas");
});

test("renglón por persona: diferencia, comida de más, alertas y puesto · departamento", () => {
  const [uno, dos, tres] = reportes.map(filaPersona);
  assert.deepEqual(
    { nombre: uno.nombre, detalle: uno.detalle, trabajado: uno.trabajado, programado: uno.programado, diferencia: uno.diferencia, dobles: uno.dobles, triples: uno.triples, porAutorizar: uno.porAutorizar, comidaDeMas: uno.comidaDeMas, alertas: uno.alertas.length, sinHistorial: uno.diasSinHistorial },
    { nombre: "Persona Uno Demo", detalle: "Almacenista · Producción", trabajado: 3180, programado: 2880, diferencia: 300, dobles: 540, triples: 120, porAutorizar: 0, comidaDeMas: 10, alertas: 3, sinHistorial: 2 },
  );
  assert.equal(dos.porAutorizar, 60);
  assert.equal(tres.diferencia, 0);
  assert.equal(tres.comidaDeMas, 0);
  // Sin el cálculo de la ley (servidor viejo): no truena, se ve con guiones.
  const sinLey = filaPersona({ empleado: { id_empleado: 9, nombre_empleado: "Persona Nueve Demo" }, resumen: {} });
  assert.equal(sinLey.conLey, false);
  assert.equal(sinLey.trabajado, 0);
  assert.deepEqual(sinLey.alertas, []);
});

test("totales de las tarjetas: suma de lo que mandó el servidor", () => {
  const t = totalesReporte(reportes);
  assert.deepEqual(
    { personas: t.personas, trabajado: t.trabajado, programado: t.programado, dobles: t.dobles, triples: t.triples, porAutorizar: t.porAutorizar, comidaDeMas: t.comidaDeMas, diasComidaDeMas: t.diasComidaDeMas, conAlertas: t.conAlertas, conSinHistorial: t.conSinHistorial, topeDoble: t.topeDoble },
    { personas: 3, trabajado: 6600, programado: 6240, dobles: 540, triples: 120, porAutorizar: 60, comidaDeMas: 20, diasComidaDeMas: 2, conAlertas: 1, conSinHistorial: 1, topeDoble: 540 },
  );
  assert.equal(totalesReporte([]).trabajado, 0);
  assert.equal(totalesReporte([]).topeDoble, null);
});

test("filtros rápidos y buscador (sin acentos ni mayúsculas, por palabras)", () => {
  const filas = reportes.map(filaPersona);
  const nombres = (l) => l.map((f) => f.nombre);
  assert.deepEqual(nombres(filtrarFilas(filas)), ["Persona Uno Demo", "Persona Dos Demo", "Persona Tres Demo"]);
  assert.deepEqual(nombres(filtrarFilas(filas, { rapido: "alertas" })), ["Persona Uno Demo"]);
  assert.deepEqual(nombres(filtrarFilas(filas, { rapido: "autorizar" })), ["Persona Dos Demo"]);
  assert.deepEqual(nombres(filtrarFilas(filas, { texto: "  TRES  " })), ["Persona Tres Demo"]);
  assert.deepEqual(nombres(filtrarFilas(filas, { texto: "demo almacenista" })), ["Persona Uno Demo", "Persona Tres Demo"]);
  assert.deepEqual(nombres(filtrarFilas(filas, { texto: "produccion uno" })), ["Persona Uno Demo"]);
  assert.deepEqual(nombres(filtrarFilas(filas, { rapido: "alertas", texto: "dos" })), []);
  assert.deepEqual(conteoFiltros(filas), { todas: 3, alertas: 1, autorizar: 1 });
});

test("celdas: horas, día, estado, comida y motivo", () => {
  assert.equal(horasCelda(0), "0");
  assert.equal(horasCelda(3180), "53 h");
  assert.equal(horasCelda(90), "1 h 30 min");
  assert.equal(diaCorto("2027-01-18"), "Lun 18 ene");
  assert.equal(diaCorto("2027-01-24"), "Dom 24 ene");
  assert.deepEqual(estadoDia("Presente"), { texto: "Presente", tono: "exito" });
  assert.deepEqual(estadoDia("cerrado"), { texto: "Completo", tono: "exito" });
  assert.deepEqual(estadoDia("Ausente"), { texto: "Ausente", tono: "error" });
  assert.deepEqual(estadoDia("Tarde"), { texto: "Tarde", tono: "aviso" });
  assert.deepEqual(estadoDia(""), { texto: "—", tono: "neutro" });
  assert.deepEqual(comidaDelDia(reportes[0].dias[0].comida), { rango: "2:00 p.m.–3:10 p.m.", excedente: 10, texto: "+10 min" });
  assert.deepEqual(comidaDelDia(reportes[2].dias[0].comida), { rango: "2:00 p.m.–3:00 p.m.", excedente: 0, texto: null });
  assert.equal(comidaDelDia(null), null);
  assert.equal(sinEmojis("Retardo 🚗"), "Retardo");
});

test("varias checadas en un día: primera entrada, última salida y suma de horas", () => {
  const d = consolidarDia(reportes[0].dias[2]);
  assert.equal(new Date(d.primeraEntrada).getTime(), new Date("2027-01-20 08:00:00").getTime());
  assert.equal(new Date(d.ultimaSalida).getTime(), new Date("2027-01-20 18:00:00").getTime());
  assert.equal(d.totalHorasTrabajadas, "9:00");
  const simple = consolidarDia(reportes[0].dias[0]);
  assert.equal(simple.primeraEntrada, "2027-01-18 08:00:00");
  assert.equal(simple.totalHorasTrabajadas, "10:00");
});

test("nombres de archivo y fecha de siempre (movidos de la página)", () => {
  assert.equal(humanDate("2027-01-18"), "18/01/2027");
  assert.equal(nombreArchivoReporte(reportes, "2027-01-01", "2027-01-25", "xls"), "Reporte-horas-2027-01-01-al-2027-01-25.xls");
  assert.equal(nombreArchivoReporte([reportes[0]], "2027-01-01", "2027-01-25", "pdf"), "Reporte-horas-Emp-200-2027-01-01-al-2027-01-25.pdf");
});

// (30/11/2026) Corregir un día desde la hoja «día por día»: src/lib/reporte-horas/corregirDia.mjs.

test("día para corregir: persona, empresa y fecha del reporte (o la empresa de la sesión)", () => {
  assert.deepEqual(diaParaCorregir(reportes[0], "2027-01-18"), { idEmpresa: 10, idEmpleado: 200, nombre: "Persona Uno Demo", fecha: "2027-01-18" });
  assert.deepEqual(diaParaCorregir(reportes[0], "2027-01-18 08:00:00", 3).fecha, "2027-01-18");
  const sinEmpresa = { empleado: { id_empleado: "7", nombre_empleado: " Ana Torres " } };
  assert.deepEqual(diaParaCorregir(sinEmpresa, "2027-01-20", "4"), { idEmpresa: 4, idEmpleado: 7, nombre: "Ana Torres", fecha: "2027-01-20" });
  assert.equal(diaParaCorregir(sinEmpresa, "2027-01-20"), null, "sin empresa no se puede buscar la asistencia");
  assert.equal(diaParaCorregir({ empleado: { id_empresa: 10 } }, "2027-01-20"), null, "sin persona");
  assert.equal(diaParaCorregir(reportes[0], ""), null, "sin fecha");
  assert.equal(diaParaCorregir(reportes[0], "ayer"), null, "fecha inválida");
  assert.equal(diaParaCorregir(null, "2027-01-20"), null);
});

test("etiqueta del botón accesible: «Corregir <día> de <persona>»", () => {
  assert.equal(etiquetaCorregir("2027-01-18", "Persona Uno Demo"), "Corregir Lun 18 ene de Persona Uno Demo");
  assert.equal(etiquetaCorregir("2027-01-24", ""), "Corregir Dom 24 ene");
});
