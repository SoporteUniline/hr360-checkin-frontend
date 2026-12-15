// (05/12/2026) Asistente «Nueva nómina» en 3 pasos: estado en la URL (recargar y «Volver» regresan al mismo paso y fechas),
// validaciones de fechas (las del backend), textos de los pendientes y el «← Volver a la nómina» sin redirecciones abiertas.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  cifrasPago, cuerpoAutorizarExtra, diaTexto, enlaceAsistencias, enlaceDia, errorFechas, filtrar, hora12, leerEstado, notaSinResolver, textoEntran,
  textoPendiente, textoPendientes, textoPeriodo, urlAsistente,
} from "../src/lib/nomina/asistente.mjs";
import { conVolver, seccionPanel, textoVolver, volverSeguro, volverVisible } from "../src/lib/nomina/volver.mjs";

const HOY = "2026-12-05";

test("estado del asistente desde la URL, con lo sugerido para lo que falte o no sirva", () => {
  assert.deepEqual(leerEstado(new URLSearchParams("paso=2&periodicidad=Quincenal&desde=2026-11-16&hasta=2026-11-30"), HOY),
    { paso: 2, periodicidad: "Quincenal", desde: "2026-11-16", hasta: "2026-11-30" });
  assert.deepEqual(leerEstado(new URLSearchParams(""), HOY), { paso: 1, periodicidad: "Quincenal", desde: "2026-12-01", hasta: "2026-12-15" });
  assert.deepEqual(leerEstado(new URLSearchParams("paso=9&periodicidad=Anual&desde=2026-02-30&hasta=x"), HOY), { paso: 1, periodicidad: "Quincenal", desde: "2026-12-01", hasta: "2026-12-15" });
  assert.deepEqual(leerEstado(new URLSearchParams("periodicidad=Semanal"), HOY), { paso: 1, periodicidad: "Semanal", desde: "2026-11-30", hasta: "2026-12-06" });
  assert.equal(leerEstado(new URLSearchParams("empresa=7"), HOY).empresa, 7);
  assert.equal(leerEstado(new URLSearchParams("empresa=x"), HOY).empresa, undefined);
});

test("URL del asistente: ida y vuelta sin perder nada", () => {
  const e = { paso: 3, periodicidad: "Por hora", desde: "2026-11-16", hasta: "2026-11-22" };
  const url = urlAsistente(e);
  assert.equal(url, "/panel/nomina/nueva?paso=3&periodicidad=Por+hora&desde=2026-11-16&hasta=2026-11-22");
  assert.deepEqual(leerEstado(new URL(url, "https://x").searchParams, HOY), e);
  assert.equal(urlAsistente({ ...e, empresa: 7 }), `${url}&empresa=7`);
});

test("fechas: las mismas reglas que al crear", () => {
  assert.equal(errorFechas({ periodicidad: "Quincenal", desde: "2026-11-16", hasta: "2026-11-30" }), "");
  assert.equal(errorFechas({ periodicidad: "Quincenal", desde: "2026-11-30", hasta: "2026-11-16" }), "«Hasta» no puede ser antes de «Desde».");
  assert.equal(errorFechas({ periodicidad: "Mensual", desde: "2026-11-01", hasta: "2026-12-02" }), "Un periodo no puede pasar de 31 días.");
  assert.equal(errorFechas({ periodicidad: "Mensual", desde: "2026-12-01", hasta: "2026-12-31" }), "");
  assert.equal(errorFechas({ periodicidad: "Anual", desde: "2026-12-01", hasta: "2026-12-31" }), "Elige cada cuándo se paga.");
  assert.equal(errorFechas({ periodicidad: "Semanal", desde: "", hasta: "2026-12-31" }), "Revisa las fechas del periodo.");
});

test("textos del paso 1 y de los pasos", () => {
  assert.equal(textoPeriodo({ periodicidad: "Quincenal", desde: "2026-11-16", hasta: "2026-11-30" }), "Quincenal · 16/11 al 30/11/2026");
  assert.equal(textoPeriodo({ periodicidad: "Semanal", desde: "2026-12-28", hasta: "2027-01-03" }), "Semanal · 28/12/2026 al 03/01/2027");
  assert.equal(textoEntran(7, "Quincenal"), "Entran 7 personas con pago quincenal.");
  assert.equal(textoEntran(1, "Semanal"), "Entra 1 persona con pago semanal.");
  assert.match(textoEntran(0, "Semanal"), /^Nadie tiene pago semanal/);
  assert.equal(textoPendientes(5), "5 pendientes · nada bloquea");
  assert.equal(textoPendientes(1), "1 pendiente · nada bloquea");
  assert.equal(textoPendientes(0), "Todo revisado");
});

const P = [
  { clave: "extra:1:2026-11-23", tipo: "extra", id_empleado: 1, nombre: "Luis Ángel García", fecha: "2026-11-23", minutos: 122, salida: "20:02", hora_salida: "18:00" },
  { clave: "sin_salida:2:2026-11-25", tipo: "sin_salida", id_empleado: 2, nombre: "Valeria Castillo", fecha: "2026-11-25", entrada: "09:01" },
  { clave: "falta:3:2026-11-17", tipo: "falta", id_empleado: 3, nombre: "Carlos Terriquez", fecha: "2026-11-17" },
  { clave: "retardo:4:2026-11-20", tipo: "retardo", id_empleado: 4, nombre: "Ana León", fecha: "2026-11-20", entrada: "09:42", hora_entrada: "09:00" },
];

test("pendientes: filtros y textos (qué pasó y qué pasa si no se decide)", () => {
  assert.equal(filtrar(P).length, 4);
  assert.deepEqual(filtrar(P, "falta").map((p) => p.id_empleado), [3]);
  assert.deepEqual(textoPendiente(P[0]), { detalle: "Salió 8:02 p.m., su horario termina 6:00 p.m.: 2 h 2 min de más", efecto: "Si no se autoriza, no se paga." });
  assert.equal(textoPendiente(P[1]).detalle, "Entró 9:01 a.m. y no marcó salida");
  assert.equal(textoPendiente(P[2]).efecto, "Se descuenta el día.");
  assert.equal(textoPendiente(P[3]).detalle, "Entró 9:42 a.m. (horario 9:00 a.m.)");
  assert.equal(diaTexto("2026-11-23"), "Lun 23/11");
  assert.equal(hora12("2026-11-20 13:05:00"), "1:05 p.m.");
  assert.equal(hora12("00:30"), "12:30 a.m.");
});

test("nota de lo que pasa con lo no resuelto y cifras de «Así se pagaría hoy»", () => {
  assert.equal(notaSinResolver({ extra: 1, falta: 2 }), "Si continúas con pendientes: las horas extra sin autorizar no se pagan y las faltas se descuentan. Puedes corregir después y recalcular.");
  assert.match(notaSinResolver({}), /No hay nada pendiente/);
  const c = cifrasPago({ personas: 7, minutos_extra: 122, faltas: 3, neto: 38427.77 }, 5);
  assert.deepEqual(c.map((x) => x.valor), ["7", "5", "2 h 2 min", "3", "$38,427.77"]);
});

test("autorizar horas extra: el mismo cuerpo que guarda Asistencias, con la propuesta del reloj", () => {
  const propuesta = { fecha: "2026-11-23", desde: "2026-11-23 18:00:00", hasta: "2026-11-23 20:02:00", minutos: 122, origen: "reloj" };
  assert.deepEqual(cuerpoAutorizarExtra(propuesta, { autoriza: "20", forma: "Pago de horas extras" }), {
    registros: [{ fecha: "2026-11-23", desde: "2026-11-23 18:00:00", hasta: "2026-11-23 20:02:00", motivo: "Autorizada al revisar la nómina", origen: "reloj" }],
    quitar: [], id_autoriza: 20, forma_pago: "Pago de horas extras",
  });
});

const VOLVER = "/panel/nomina/nueva?paso=2&periodicidad=Quincenal&desde=2026-11-16&hasta=2026-11-30";

test("«Volver a la nómina»: solo rutas internas de la nómina (sin redirección abierta)", () => {
  assert.equal(volverSeguro(VOLVER), VOLVER);
  assert.equal(volverSeguro("/panel/nomina/5"), "/panel/nomina/5");
  assert.equal(volverSeguro("/panel/nomina"), "/panel/nomina");
  for (const malo of ["https://malo.com/panel/nomina", "//malo.com/panel/nomina", "/\\malo.com", "/panel/nominas-falsas", "/panel/empleados/1",
    "javascript:alert(1)", "/panel/nomina/../../x", "/panel/nomina//malo.com", "/panel/nomina/%2f%2fmalo.com", " /panel/nomina", "/panel/nomina\n/x", "", null, 5,
    `/panel/nomina/${"x".repeat(700)}`]) {
    assert.equal(volverSeguro(malo), null, String(malo));
  }
  assert.equal(volverSeguro("/panel/nomina/5/../../../panel/empleados"), null, "con .. se normaliza fuera de la nómina");
});

test("enlaces con volver: codificado, se suma a lo que ya tiene el enlace y se ignora si no es seguro", () => {
  assert.equal(conVolver("/panel/empleados/3", "/panel/nomina/5"), "/panel/empleados/3?volver=%2Fpanel%2Fnomina%2F5");
  assert.equal(conVolver("/panel/empleados/3/editar?pestana=pago", "/panel/nomina/5"), "/panel/empleados/3/editar?pestana=pago&volver=%2Fpanel%2Fnomina%2F5");
  assert.equal(conVolver("/panel/empleados/3", "https://malo.com"), "/panel/empleados/3");
  const u = new URL(enlaceAsistencias({ desde: "2026-11-16", hasta: "2026-11-30" }, VOLVER), "https://x");
  assert.equal(u.pathname, "/panel/registro-asistencia");
  assert.equal(u.searchParams.get("desde"), "2026-11-16");
  assert.equal(u.searchParams.get("volver"), VOLVER, "regresa al mismo paso y fechas");
  const d = new URL(enlaceDia(P[3], VOLVER), "https://x");
  assert.deepEqual([d.searchParams.get("desde"), d.searchParams.get("hasta"), d.searchParams.get("empleado")], ["2026-11-20", "2026-11-20", "Ana León"]);
});

test("el botón se ve con ?volver= y sigue en la misma sección; nunca dentro de la nómina", () => {
  assert.deepEqual(volverVisible({ ruta: "/panel/registro-asistencia", volverUrl: VOLVER, guardado: null }), { volver: VOLVER, seccion: "registro-asistencia" });
  assert.equal(volverVisible({ ruta: "/panel/registro-asistencia", volverUrl: "https://malo.com", guardado: null }), null);
  assert.deepEqual(volverVisible({ ruta: "/panel/registro-asistencia", volverUrl: null, guardado: { volver: VOLVER, seccion: "registro-asistencia" } }), { volver: VOLVER, seccion: "registro-asistencia" });
  assert.equal(volverVisible({ ruta: "/panel/empleados/3", volverUrl: null, guardado: { volver: VOLVER, seccion: "registro-asistencia" } }), null, "otra sección: ya no");
  assert.equal(volverVisible({ ruta: "/panel/nomina/nueva", volverUrl: VOLVER, guardado: null }), null);
  assert.equal(seccionPanel("/panel/contratos/revisar-sueldos?x=1"), "contratos");
  assert.equal(textoVolver(VOLVER), "Volver a la nueva nómina");
  assert.equal(textoVolver("/panel/nomina/5"), "Volver a la nómina");
});

test("ajuste de una nómina pagada: opciones por día, textos y a dónde fue", async () => {
  const { opcionesAjuste, textoAjuste, textoDestinoAjuste } = await import("../src/lib/nomina/ajustes.mjs");
  assert.deepEqual(opcionesAjuste("falta").map((o) => o.cambio), ["con_goce", "con_goce", "con_goce", "sin_goce"]);
  assert.deepEqual(opcionesAjuste("permiso_con_goce").map((o) => o.cambio), ["falta"]);
  assert.deepEqual(opcionesAjuste("trabajado"), []);
  assert.equal(textoAjuste(333.33), "Se le devuelven $333.33");
  assert.equal(textoAjuste(-100), "Se le descuentan $100.00");
  assert.equal(textoAjuste(0), "El pago queda igual");
  const destino = { id: 9, fecha_inicio: "2026-12-01", fecha_fin: "2026-12-15", estado: "autorizado" };
  assert.equal(textoDestinoAjuste({ estado: "aplicado", importe: 333.33, importe_aplicado: 333.33, destino, aplicado_en: "2026-12-16 10:00" }),
    "Ajustada en la nómina 01/12–15/12/2026 (+$333.33) el 16/12/2026");
  assert.equal(textoDestinoAjuste({ estado: "pendiente", importe: 333.33, destino: { ...destino, estado: "borrador" } }), "Va en la nómina 01/12–15/12/2026 (aún sin autorizar)");
  assert.match(textoDestinoAjuste({ estado: "pendiente", importe: 1, destino: null }), /^Pendiente/);
});

test("Asistencias: un día de una nómina autorizada lleva al ajuste de ese día", async () => {
  const { enlaceAjuste } = await import("../src/lib/nomina/ajustes.mjs");
  assert.equal(enlaceAjuste({ codigo: "NOMINA_AUTORIZADA", id_periodo: 5 }, 3, "2026-11-17"), "/panel/nomina/5?ajuste=3:2026-11-17");
  assert.equal(enlaceAjuste({ codigo: "OTRO", id_periodo: 5 }, 3, "2026-11-17"), null);
  assert.equal(enlaceAjuste({ codigo: "NOMINA_AUTORIZADA" }, 3, "2026-11-17"), null);
  assert.equal(enlaceAjuste({ codigo: "NOMINA_AUTORIZADA", id_periodo: 5 }, 3, "x"), null);
});
