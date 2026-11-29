// Nómina formal: apoyos de las pantallas (src/lib/nomina/formal.mjs). Puras, sin navegador.
import { test } from "node:test";
import assert from "node:assert/strict";
import { agruparTablas, cambiosDe, conceptosGravados, esFiscal, filasDesglose, motivosParaNoEncender, tarjetasFormal, vigencia } from "../src/lib/nomina/formal.mjs";

const fiscal = {
  formal: true, calculado: true, gravado: 6000, exento: 0, isr_tarifa: 475.67, isr_retenido: 475.67, tarifa: { texto: "Tarifa de 15 días derivada de la mensual (÷ 30.4 × 15)" },
  subsidio: { elegible: false, aplicado: 0 }, sbc: { diario: 420.84, formula: "$400.00 × 1.0521" }, dias_cotizados: 15,
  imss: { obrero: 154.05, obrero_a_cargo_patron: 0, patronal: 1232.42 },
  conceptos: [{ clave: "sueldo", concepto: "Sueldo", importe: 6000, gravado: 6000, exento: 0 }, { clave: "concepto:2", concepto: "Puntualidad", importe: 0, gravado: 0, exento: 0 }],
};

test("ISR e IMSS son renglones fiscales (no se editan a mano)", () => {
  assert.equal(esFiscal("isr"), true);
  assert.equal(esFiscal("imss_obrero"), true);
  assert.equal(esFiscal("sueldo"), false);
});

test("desglose del recibo: gravado, exento, ISR, subsidio, SBC, IMSS y patronal en pesos", () => {
  const f = filasDesglose(fiscal);
  const de = (k) => f.find((x) => x.clave === k);
  assert.equal(de("isr").valor, "$475.67");
  assert.equal(de("isr").fuerte, true);
  assert.equal(de("imss").valor, "$154.05");
  assert.equal(de("patronal").valor, "$1,232.42");
  assert.match(de("subsidio").nota, /no aplica/i);
  assert.match(de("isr_tarifa").texto, /15 días/);
  assert.deepEqual(filasDesglose({ formal: true, calculado: false }), [], "sin calcular no hay desglose");
  assert.deepEqual(filasDesglose(null), []);
  const minimo = filasDesglose({ ...fiscal, imss: { obrero: 0, obrero_a_cargo_patron: 118.07, patronal: 1126.83 } });
  assert.match(minimo.find((x) => x.clave === "imss").nota, /paga el patrón \(\$118\.07\)/);
  const conSubsidio = filasDesglose({ ...fiscal, subsidio: { elegible: true, aplicado: 264.3 } });
  assert.equal(conSubsidio.find((x) => x.clave === "subsidio").valor, "− $264.30");
});

test("solo los conceptos con importe en la tabla gravado/exento", () => {
  assert.deepEqual(conceptosGravados(fiscal).map((c) => c.clave), ["sueldo"]);
});

test("por qué no se enciende: tablas por confirmar primero, luego datos de la empresa", () => {
  assert.deepEqual(motivosParaNoEncender({ tablas: { completas: true }, faltantes: { empresa: { bloquea: [] } } }), []);
  const m = motivosParaNoEncender({ tablas: { completas: false, anio: 2026, pendientes: [{}, {}] }, faltantes: { empresa: { bloquea: ["Registro patronal"] } } });
  assert.equal(m.length, 2);
  assert.match(m[0], /2026 tienen 2 valores por confirmar/);
  assert.equal(m[1], "Falta en la empresa: Registro patronal.");
});

test("tablas agrupadas en el orden del catálogo, con pendientes por grupo", () => {
  const g = agruparTablas([{ grupo: "UMA", estado: "confirmado" }, { grupo: "UMA", estado: "por_confirmar" }, { grupo: "ISR", estado: "por_confirmar" }]);
  assert.deepEqual(g.map((x) => [x.grupo, x.valores.length, x.pendientes]), [["UMA", 2, 1], ["ISR", 1, 1]]);
  assert.equal(vigencia({ desde: "2026-02-01", hasta: "2027-01-31" }), "01/02/2026 al 31/01/2027");
});

test("tarjetas del periodo formal y cambios del formulario (solo lo que cambió)", () => {
  assert.deepEqual(tarjetasFormal({ isr: 475.67, subsidio: 0, imss_obrero: 154.05, imss_patronal: 1232.42 }).map((t) => t.valor), ["$475.67", "$154.05", "$1,232.42"]);
  assert.deepEqual(tarjetasFormal(null), []);
  assert.deepEqual(cambiosDe({ rfc: "ABC", cp_expedicion: null, prima_riesgo: 0.54355 }, { rfc: "ABC", cp_expedicion: "06600", prima_riesgo: "" }), { cp_expedicion: "06600", prima_riesgo: null });
});

// ─── Revisión de la contadora (28/11/2026) ─────────────────────────────────────────────────────────────────────
import { BASES_EXENCIONES, ESTADO_VENCIMIENTO, avisosVencimiento, cuerpoConcepto, textoSatConcepto, filasSemanas, filasTramos, notaSubsidio, opcionesSat, separarFuturos, textoBaseExenciones, textoConfirmacion } from "../src/lib/nomina/formal.mjs";

test("base de las exenciones: el recibo dice cuál usó y la configuración explica las dos posturas", () => {
  assert.equal(textoBaseExenciones({ exenciones_base: { tipo: "uma", texto: "UMA (por omisión)", valor_pago: 117.31 } }), "UMA (por omisión), $117.31 diarios");
  assert.equal(textoBaseExenciones({}), null, "recibos viejos sin base: no se inventa");
  assert.deepEqual(BASES_EXENCIONES.map((b) => b.valor), ["uma", "salario_minimo"]);
  assert.match(BASES_EXENCIONES[0].texto, /por omisión/);
  assert.match(BASES_EXENCIONES[1].explicacion, /art\. 93/);
  assert.match(BASES_EXENCIONES[0].explicacion, /UMA/);
});

test("horas extra por semana de servicios y tramos de UMA/salario mínimo", () => {
  const f = { semanas_tiempo_extra: [{ lunes: "2026-11-30", importe: 6000, tope: 586.55, exento_previo: 300, exento: 286.55 }, { lunes: "2026-12-07", importe: 666.67, tope: 586.55, exento_previo: 0, exento: 333.34 }],
    segmentos: [{ desde: "2026-01-25", hasta: "2026-01-31", dias: 7, uma: 113.14, salario_minimo: 315.04, sbc: 1052.1 }, { desde: "2026-02-01", hasta: "2026-02-08", dias: 8, uma: 117.31, salario_minimo: 315.04, sbc: 1052.1 }] };
  assert.deepEqual(filasSemanas(f), [
    { clave: "2026-11-30", semana: "Semana del 30/11/2026", importe: "$6,000.00", tope: "$586.55", previo: "$300.00", exento: "$286.55" },
    { clave: "2026-12-07", semana: "Semana del 07/12/2026", importe: "$666.67", tope: "$586.55", previo: null, exento: "$333.34" },
  ]);
  assert.deepEqual(filasTramos(f).map((t) => t.texto), ["Del 25/01/2026 al 31/01/2026 (7 días): UMA $113.14 · salario mínimo $315.04", "Del 01/02/2026 al 08/02/2026 (8 días): UMA $117.31 · salario mínimo $315.04"]);
  assert.deepEqual(filasTramos({ segmentos: [f.segmentos[0]] }), [], "un solo tramo no se repite");
  assert.deepEqual(filasSemanas({}), []);
});

test("nota del subsidio por mes: límite del mes, tope del mes y ajuste", () => {
  assert.match(notaSubsidio({ subsidio: { elegible: false, limite_periodo: 2646.34, limite_mes: 11492.66, mes: { gravado_mes: 11500, subsidio_previo: 493.36 }, ajuste_mes_sugerido: 493.36 }, gravado: 2300 }), /mes.*\$11,500\.00.*\$11,492\.66.*\$493\.36/);
  assert.match(notaSubsidio({ subsidio: { elegible: false, limite_periodo: 5670.72, limite_mes: 11492.66, mes: { gravado_mes: 6000 } }, gravado: 6000 }), /periodo/);
  assert.match(notaSubsidio({ subsidio: { elegible: true, aplicado: 42.29, monto_periodo: 123.34, tope_mes_restante: 42.29, mes: { subsidio_previo: 493.36 } } }), /\$535\.65|no pasar/);
  assert.equal(notaSubsidio({ subsidio: { elegible: true, aplicado: 123.34, monto_periodo: 123.34, tope_mes_restante: 535.65, mes: { subsidio_previo: 0 } } }), null);
  // filasDesglose usa la misma nota.
  assert.match(filasDesglose({ ...fiscal, subsidio: { elegible: false, aplicado: 0, limite_periodo: 5670.72, limite_mes: 11492.66, mes: { gravado_mes: 6000 } } }).find((x) => x.clave === "subsidio").nota, /periodo/);
});

test("aviso de vencimiento: primero lo vencido, luego lo que vence y lo cargado por confirmar; lo «ok» no se muestra", () => {
  const lista = [
    { serie: "uma", nombre: "UMA", estado: "por_vencer", falta_desde: "2027-02-01", dias_restantes: 65 },
    { serie: "imss", nombre: "Cuotas", estado: "ok" },
    { serie: "ceav", nombre: "Cesantía", estado: "cargada_por_confirmar", falta_desde: "2031-01-01" },
    { serie: "salario_minimo", nombre: "Salario mínimo", estado: "vencida", falta_desde: "2027-01-01" },
    { serie: "isr_mensual", nombre: "ISR", estado: "por_vencer", falta_desde: "2027-01-01", dias_restantes: 34 },
  ];
  assert.deepEqual(avisosVencimiento(lista).map((v) => v.serie), ["salario_minimo", "isr_mensual", "uma", "ceav"]);
  assert.deepEqual(Object.keys(ESTADO_VENCIMIENTO), ["vencida", "por_vencer", "cargada_por_confirmar", "ok"]);
  assert.equal(ESTADO_VENCIMIENTO.vencida.tono, "error");
  assert.deepEqual(avisosVencimiento(undefined), []);
});

test("confirmación con quién, cuándo y fuente; años futuros aparte", () => {
  assert.equal(textoConfirmacion({ origen: "codigo", por: "Contadora de Uniline", en: "2026-11-28", fuente: "Revisión técnica de nómina 2026" }),
    "Confirmado por Contadora de Uniline el 28/11/2026 · Revisión técnica de nómina 2026");
  assert.equal(textoConfirmacion({ origen: "panel", por: "Equipo ADAMIA", en: "2026-11-29 10:00:00", nota: "Cotejado" }), "Confirmado por Equipo ADAMIA el 29/11/2026: Cotejado");
  assert.equal(textoConfirmacion({ por: "Equipo ADAMIA", nota: "Cotejado" }), "Confirmado por Equipo ADAMIA: Cotejado");
  const g = agruparTablas([{ grupo: "UMA", desde: "2026-02-01", estado: "confirmado" }, { grupo: "CEAV 2027", desde: "2027-01-01", estado: "por_confirmar" }, { grupo: "CEAV 2025", desde: "2025-01-01", estado: "por_confirmar" }]);
  const { actuales, futuros } = separarFuturos(g, 2026);
  assert.deepEqual([actuales.map((x) => x.grupo), futuros.map((x) => x.grupo)], [["UMA", "CEAV 2025"], ["CEAV 2027"]]);
});

test("clave SAT de los bonos: opciones con buscador y lo que se manda al guardar", () => {
  const sat = { percepciones: [{ clave: "038", texto: "Otros ingresos por salarios" }, { clave: "010", texto: "Premios por puntualidad" }], deducciones: [{ clave: "004", texto: "Otros" }], por_omision: { percepcion: "038", descuento: "004" }, disponible: true };
  assert.deepEqual(opcionesSat(sat, "percepcion")[1], { value: "010", label: "010 · Premios por puntualidad" });
  assert.equal(opcionesSat(sat, "descuento").length, 1);
  assert.deepEqual(opcionesSat(null, "percepcion"), []);
  const f = { nombre: "Puntualidad", tipo: "percepcion", forma: "fijo", condicion: "sin_faltas", valor: "300", activo: true, para_todos: false, clave_sat: "010", trato_isr: "exento" };
  assert.deepEqual(cuerpoConcepto(f, { idEmpresa: 7, paraTodos: true, sat }), { nombre: "Puntualidad", tipo: "percepcion", forma: "fijo", condicion: "sin_faltas", valor: 300, activo: true, id_empresa: 7, para_todos: false, clave_sat: "010", trato_isr: "exento" });
  // Sin la migración no se mandan; un descuento siempre va «gravado» (no aplica) y vacío = la de omisión.
  assert.equal("clave_sat" in cuerpoConcepto(f, { idEmpresa: 7, paraTodos: true, sat: { ...sat, disponible: false } }), false);
  assert.deepEqual([cuerpoConcepto({ ...f, tipo: "descuento", clave_sat: "" }, { idEmpresa: 7, sat }).clave_sat, cuerpoConcepto({ ...f, tipo: "descuento" }, { idEmpresa: 7, sat }).trato_isr], [null, "gravado"]);
  // Lo que se ve en la lista y en el detalle del bono.
  assert.equal(textoSatConcepto({ tipo: "percepcion", clave_sat: null, trato_isr: "gravado" }, sat), "038 · Otros ingresos por salarios (por omisión) · Gravado");
  assert.equal(textoSatConcepto({ tipo: "percepcion", clave_sat: "010", trato_isr: "exento" }, sat), "010 · Premios por puntualidad · Exento según la ley");
  assert.equal(textoSatConcepto({ tipo: "descuento", clave_sat: null }, sat), "004 · Otros (por omisión)");
  assert.equal(textoSatConcepto({ tipo: "percepcion" }, null), null);
});
