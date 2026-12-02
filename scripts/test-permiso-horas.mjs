import assert from "node:assert/strict";
import test from "node:test";
import { etiquetaPermisoHoras, franjaTiempoReal, horarioPermiso, lineaDiaPermiso, movimientosCuenta, rango12, rangoNomina, realSaleRegresa, textoNominaCierre } from "../src/lib/asistencia/permisoHoras.mjs";
import { cambiosAutorizar, cambiosQuitar, estadoHorasExtra, FORMA_REPOSICION, resumenHorasExtra } from "../src/lib/asistencia/horasExtra.mjs";

test("textos del permiso por horas en 12 h", () => {
  assert.equal(horarioPermiso({ tipo_horas: "llega_tarde", hora_fin: "11:00" }), "Llega tarde · hasta 11:00 a.m.");
  assert.equal(horarioPermiso({ tipo_horas: "sale_antes", hora_inicio: "15:00" }), "Sale antes · desde 3:00 p.m.");
  assert.equal(horarioPermiso({ tipo_horas: "sale_regresa", hora_inicio: "10:00", hora_fin: "12:30" }), "Sale y regresa · 10:00 a.m. a 12:30 p.m.");
  const p = { tipo_horas: "llega_tarde", hora_fin: "11:00", estado: "calculado" };
  assert.equal(etiquetaPermisoHoras({ ...p, tratamiento: "repone", minutos: 180 }).texto, "Permiso · por reponer 3 h");
  assert.equal(etiquetaPermisoHoras({ ...p, tratamiento: "rebaja", minutos: 90 }).texto, "Permiso · rebaja 1 h 30 min");
  assert.equal(etiquetaPermisoHoras({ ...p, tratamiento: "repone", minutos: 0 }).texto, "Permiso · cubierto");
  assert.match(etiquetaPermisoHoras({ ...p, estado: "sin_checadas" }).detalle, /aún sin checadas/);
  assert.equal(etiquetaPermisoHoras(null), null);
});

test("reposición: es autorizada con su forma, no cuenta como hora extra y se puede quitar", () => {
  const r = { fecha: "2026-11-20", hora_entrada_programada: "08:00:00", hora_salida_programada: "17:00:00", hrs_comida: 1,
    entrada: "2026-11-20 08:00:00", salida: "2026-11-20 19:00:00" };
  const cambios = cambiosAutorizar({ forma: FORMA_REPOSICION, idAutorizador: 4 });
  assert.deepEqual(cambios, { hrs_extra: 1, forma_pago_extras: FORMA_REPOSICION, extras_autorizadas_por: 4 });
  const repuesta = { ...r, ...cambios };
  assert.equal(estadoHorasExtra(repuesta).estado, "reposicion");
  assert.equal(estadoHorasExtra({ ...r, hrs_extra: 1, forma_pago_extras: "Pago de horas extras" }).estado, "autorizada");
  assert.deepEqual(cambiosQuitar(repuesta), { hrs_extra: 0 });
  assert.deepEqual(resumenHorasExtra([repuesta]), { total: 1, pendientes: 0, autorizadas: 0, noAutorizadas: 0, reposiciones: 1 });
});

test("movimientos de la cuenta: cargos suman, reposiciones y cierres restan, del más reciente al más antiguo", () => {
  const m = movimientosCuenta({
    cargos: [{ id_solicitud: 1, fecha: "2026-11-17", tipo_horas: "llega_tarde", hora_fin: "11:00", minutos: 180, estado: "calculado" }],
    reposiciones: [{ id_asistencia: 2, fecha: "2026-11-18", minutos: 60 }],
    cierres: [{ id: 3, tipo: "condonacion", minutos: 30, nota: "Buen trabajo", creado_por_nombre: "Laura", creado_en: "2026-11-19 10:00:00" }],
  });
  assert.deepEqual(m.map((x) => [x.fecha, x.texto, x.minutos]), [
    ["2026-11-19", "Condonado", -30], ["2026-11-18", "Reposición", -60], ["2026-11-17", "Llega tarde · hasta 11:00 a.m.", 180],
  ]);
  assert.equal(m[0].nota, "Buen trabajo · por Laura");
});

// (26/11/2026) «Rebajar en nómina» dice en qué nómina se descontó o que se descontará en la próxima.
test("cierre «Rebajar»: en qué nómina va y si ya no se puede deshacer", () => {
  const nom = (estado, bloqueado) => ({ id_periodo: 4, fecha_inicio: "2026-11-16", fecha_fin: "2026-11-22", estado, importe: 37.5, bloqueado });
  const rebaja = { id: 7, tipo: "rebaja", minutos: 60, creado_en: "2026-11-18 10:00:00" };
  const espacio = (t) => t.replace(/\s/g, " ");
  assert.equal(textoNominaCierre({ ...rebaja, nomina: null }), "Se descontará en la próxima nómina");
  assert.equal(espacio(textoNominaCierre({ ...rebaja, nomina: nom("borrador", false) })), "Va en la nómina del 16 al 22 nov 2026 (borrador) · $37.50");
  assert.equal(espacio(textoNominaCierre({ ...rebaja, nomina: nom("por_autorizar", true) })), "En la nómina del 16 al 22 nov 2026, por autorizar · $37.50");
  assert.equal(espacio(textoNominaCierre({ ...rebaja, nomina: nom("autorizado", true) })), "Descontado en la nómina del 16 al 22 nov 2026 · $37.50");
  assert.equal(textoNominaCierre({ ...rebaja, borrado_en: "2026-11-19 09:00:00", nomina: null }), null, "deshecho: sin texto de nómina");
  assert.equal(textoNominaCierre({ id: 8, tipo: "condonacion", minutos: 30 }), null, "solo «Rebajar»");
  assert.equal(rangoNomina("2026-11-30", "2026-12-06"), "30 nov al 6 dic 2026");
  assert.equal(rangoNomina("2026-12-28", "2027-01-03"), "28 dic 2026 al 3 ene 2027");
  const [m] = movimientosCuenta({ cargos: [], reposiciones: [], cierres: [{ ...rebaja, nomina: nom("autorizado", true) }] });
  assert.deepEqual([m.texto, m.bloqueado, espacio(m.nomina)], ["Rebajado", true, "Descontado en la nómina del 16 al 22 nov 2026 · $37.50"]);
  assert.equal(movimientosCuenta({ cierres: [{ ...rebaja, nomina: nom("borrador", false) }] })[0].bloqueado, false);
});

// (02/12/2026, maqueta «¿A qué sales?» · Lo que ve RH) «Sale y regresa» con lo que realmente estuvo fuera.
const saleRegresa = { tipo_horas: "sale_regresa", estado: "calculado", tratamiento: "repone", hora_inicio: "10:00", hora_fin: "11:00",
  minutos: 65, minutos_pedidos: 60, minutos_reales: 65, excedente: 5, salida_real: "11:15", regreso_real: "12:20",
  huecos: [{ salida: "11:15", regreso: "12:20", minutos: 65, parte: "medio", con_permiso: true }] };
test("Asistencias: Motivo con lo real y «+N min más de lo pedido» / «Dentro de lo pedido»", () => {
  const espacio = (t) => t.replace(/\s/g, " ");
  assert.equal(rango12("10:00", "11:00"), "10:00–11:00 a.m.");
  assert.equal(rango12("11:15", "12:20", " a "), "11:15 a.m. a 12:20 p.m.");
  const r = realSaleRegresa(saleRegresa);
  assert.equal(espacio(r.texto), "Permiso 10:00–11:00 a.m. · salió 11:15 a.m. a 12:20 p.m. (1 h 05 min)");
  assert.deepEqual(r.etiqueta, { texto: "+5 min más de lo pedido", tono: "ambar" });
  assert.equal(r.conMarca, true);
  const dentro = realSaleRegresa({ ...saleRegresa, hora_inicio: "12:00", hora_fin: "14:00", minutos_reales: 95, excedente: 0, salida_real: "12:05", regreso_real: "13:40",
    huecos: [{ parte: "medio", minutos: 95 }] });
  assert.equal(espacio(dentro.texto), "Permiso 12:00–2:00 p.m. · salió 12:05 p.m. a 1:40 p.m. (1 h 35 min)");
  assert.deepEqual(dentro.etiqueta, { texto: "Dentro de lo pedido", tono: "verde" });
  assert.match(realSaleRegresa({ ...saleRegresa, huecos: [{ parte: "medio" }, { parte: "medio" }] }).texto, /salió 2 veces \(1 h 05 min\)$/);
  assert.equal(realSaleRegresa({ ...saleRegresa, minutos_reales: 0, excedente: 0, huecos: [] }).etiqueta, null, "no salió: sin etiqueta");
  // Sin lo real (servidor viejo), sin checadas u otro tipo: la etiqueta de siempre.
  assert.equal(realSaleRegresa({ ...saleRegresa, minutos_reales: undefined }), null);
  assert.equal(realSaleRegresa({ ...saleRegresa, estado: "sin_checadas" }), null);
  assert.equal(realSaleRegresa({ ...saleRegresa, tipo_horas: "llega_tarde" }), null);
});

test("ficha del permiso: franja Pidió / Salió / Fuera / A su cuenta y la línea del día", () => {
  const espacio = (t) => String(t).replace(/\s/g, " ");
  const t = { ...saleRegresa, horario: { entrada: "09:00", salida: "18:00", salida_comida: "14:00", regreso_comida: "15:00" }, comida: { salida: "14:00", regreso: "15:00" } };
  const permiso = { hora_inicio: "10:00:00", hora_fin: "11:00:00", tratamiento: "repone" };
  assert.deepEqual(franjaTiempoReal(permiso, t).map((d) => [d.etiqueta, espacio(d.valor)]), [
    ["Pidió", "10:00 a 11:00 a.m. (1 h)"], ["Salió", "11:15 a.m. a 12:20 p.m."], ["Fuera", "1 h 05 min · +5 min"], ["A su cuenta de horas", "1 h 05 min"],
  ]);
  assert.equal(franjaTiempoReal({ ...permiso, tratamiento: "rebaja" }, t)[3].etiqueta, "Se rebaja");
  assert.equal(franjaTiempoReal(permiso, { ...t, estado: "sin_checadas" })[1].valor, "Aún sin checadas");
  assert.equal(franjaTiempoReal(permiso, null), null);
  const l = lineaDiaPermiso(permiso, t);
  assert.deepEqual(l.marcas.map((m) => m.texto), ["9:00", "10:00", "11:00", "12:00", "1:00", "2:00", "3:00", "4:00", "5:00", "6:00"]);
  assert.deepEqual(l.segmentos.map((s) => [s.tipo, s.izq, s.ancho, s.texto]), [
    ["comida", 55.56, 11.11, "Comida"], ["pedido", 11.11, 11.11, "Pidió 10:00–11:00"], ["real", 25, 12.04, "Fuera 1 h 05 min"],
  ]);
  assert.equal(espacio(l.segmentos[2].titulo), "Salió 11:15 a.m. a 12:20 p.m. (1 h 05 min)");
  assert.equal(lineaDiaPermiso(permiso, null), null);
});
