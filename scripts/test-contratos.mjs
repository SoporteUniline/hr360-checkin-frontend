// Contratos · vista de detalle (27/11/2026): reglas de presentación (estado, vigencia, «vence en N días», resumen de
// firmas, UNA acción principal, sueldo en palabras), HTML del contrato limpio, copia del catálogo de variables y las
// reglas de las vistas de detalle (docs/vistas-de-detalle.md): sin fondos degradados, letra y botones mínimos.
// Uso: node --test scripts/test-contratos.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import {
  estadoContrato, vigenciaTexto, alertaVence, firmaResumen, firmantes, accionPrimaria, ETIQUETA_ACCION, lineaDeTiempo, sueldoTarjeta,
  iniciales, dinero, fechaCorta, mensajeDeError, porPeriodo,
} from "../src/lib/contratos/detalleContrato.mjs";
import { limpiarHtmlContrato, resaltarVariables, variablesUsadas } from "../src/lib/contratos/htmlContrato.mjs";
import { VARIABLES_CONTRATO, RAPIDAS, CLAVES_CONTRATO } from "../src/lib/contratos/variablesContrato.mjs";
import { textoPeriodicidad, explicaDecision } from "../src/lib/contratos/periodicidadPorConfirmar.mjs";

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

test("estado, vigencia y aviso de vencimiento", () => {
  assert.deepEqual(estadoContrato("activo"), { texto: "Vigente", tono: "exito" });
  assert.equal(estadoContrato("Terminado").texto, "Terminado");
  assert.equal(vigenciaTexto({ fecha_inicio: "2025-01-10" }), "Desde 10 ene 2025 · sin fecha de término");
  assert.equal(vigenciaTexto({ fecha_inicio: "2025-01-10", fecha_fin: "2025-07-09" }), "Del 10 ene 2025 al 9 jul 2025");
  assert.equal(alertaVence(null), null);
  assert.equal(alertaVence(45), null);
  assert.deepEqual(alertaVence(12), { texto: "Vence en 12 días", tono: "aviso" });
  assert.deepEqual(alertaVence(1), { texto: "Vence en 1 día", tono: "error" });
  assert.equal(alertaVence(0).texto, "Vence hoy");
  assert.equal(alertaVence(-3).texto, "Venció hace 3 días");
  assert.equal(fechaCorta("2026-11-12 10:42"), "12 nov 2026 · 10:42");
});

test("firmas: resumen, tarjetas y una sola acción principal según el estado", () => {
  const sin = { empleado: { firmado: false }, empresa: { firmado: false }, solicitud: null };
  const empresa = { empleado: { firmado: false }, empresa: { firmado: true, fecha: "2026-11-12", nombre: "Laura Ríos" }, solicitud: null };
  const enviado = { ...empresa, solicitud: { estatus: "pendiente", vence: "2026-11-15 10:00" } };
  const ambos = { empleado: { firmado: true, fecha: "2026-11-13" }, empresa: { firmado: true, fecha: "2026-11-12", nombre: "Laura Ríos" }, solicitud: { estatus: "firmado" } };
  const vigente = { estatus: "activo" };
  assert.equal(firmaResumen(sin).texto, "Sin firmar");
  assert.equal(firmaResumen({ ...sin, empleado: { firmado: true } }).texto, "Falta firma de la empresa");
  assert.equal(firmaResumen(enviado).texto, "Esperando la firma de la persona");
  assert.equal(firmaResumen(ambos).tono, "exito");
  assert.deepEqual([sin, empresa, enviado, ambos].map((f) => accionPrimaria({ contrato: vigente, firma: f })), ["firmar_empresa", "mandar_firmar", "reenviar", "descargar"]);
  assert.equal(accionPrimaria({ contrato: { estatus: "terminado" }, firma: sin }), "descargar");
  assert.equal(ETIQUETA_ACCION.firmar_empresa, "Firmar como empresa");
  const t = firmantes(enviado, "Ana Torres");
  assert.deepEqual(t.map((x) => x.estado), ["enviado", "firmado"]);
  assert.match(t[1].detalle, /Firmó Laura Ríos el 12 nov 2026/);
  assert.match(t[0].detalle, /vence el 15 nov 2026/);
});

test("sueldo en palabras: al mes, el pago y el diario (lo que manda el servidor)", () => {
  assert.deepEqual(sueldoTarjeta({ salario_base: 5250, periodicidad_pago: "Quincenal", salario_diario: 350, salario_mensual: 10500 }),
    { principal: "$10,500", sufijo: "al mes", detalle: "Pago quincenal · $5,250.00 a la quincena · $350.00 diarios" });
  assert.equal(sueldoTarjeta({ salario_base: 10500, periodicidad_pago: "Mensual", salario_diario: 350, salario_mensual: 10500 }).detalle, "Pago mensual · $350.00 diarios");
  // (27/11/2026) CT-2026-0007: 5,000 con «quincenal» en minúsculas, que los cálculos leen como mensual ($166.67 diarios):
  // la quincena es $2,500 (el servidor la manda en `pago`); antes decía «Pago quincenal · $5,000.00».
  const ct7 = { salario_base: 5000, periodicidad_pago: "quincenal", salario_diario: 166.67, salario_mensual: 5000 };
  assert.deepEqual(sueldoTarjeta({ ...ct7, pago: { periodicidad: "Quincenal", monto: 2500 } }),
    { principal: "$5,000", sufijo: "al mes", detalle: "Pago quincenal · $2,500.00 a la quincena · $166.67 diarios" });
  assert.equal(sueldoTarjeta(ct7).detalle, "Pago quincenal · $166.67 diarios", "sin `pago`, no se inventa el monto");
  assert.equal(sueldoTarjeta({ salario_base: 10500, periodicidad_pago: "Mensual", salario_diario: 350, salario_mensual: 10500, pago: { periodicidad: "Quincenal", monto: 5250 } }).detalle,
    "Pago quincenal · $5,250.00 a la quincena · $350.00 diarios", "el vigente se paga en el periodo de la ficha");
  assert.equal(dinero(11142.86), "$11,142.86");
  assert.equal(porPeriodo("Semanal"), "a la semana");
  assert.equal(iniciales("Ana Torres Ruiz"), "AT");
});

test("historial y mensajes de error del servidor", () => {
  const l = lineaDeTiempo([{ id: 2, tipo: "convenio", titulo: "Convenio: sueldo $9,800.00 → $10,500.00", fecha: "2026-11-01 09:00", nombre_usuario: "Laura Ríos" }, { id: 1, tipo: "editado", titulo: "Datos editados", fecha: "2026-10-01 10:00" }]);
  assert.deepEqual(l.map((e) => [e.destacado, e.detalle]), [[true, "1 nov 2026 · 09:00 · Laura Ríos"], [false, "1 oct 2026 · 10:00"]]);
  assert.match(mensajeDeError({ response: { data: { codigo: "FALTAN_DATOS", faltantes: [{ etiqueta: "CURP" }, { etiqueta: "RFC" }] } } }), /Faltan datos para el contrato: CURP, RFC/);
  assert.equal(mensajeDeError({ response: { data: { error: "Ya firmó" } } }), "Ya firmó");
});

test("HTML del contrato: sin scripts ni manejadores; variables resaltadas con su nombre en palabras", () => {
  const limpio = limpiarHtmlContrato('<p onclick="x()">Hola</p><script>alert(1)</script><iframe src="x"></iframe><a href="javascript:alert(1)">y</a>');
  assert.doesNotMatch(limpio, /onclick|<script|<iframe|javascript:/i);
  const r = resaltarVariables("<p>Sueldo: {{contrato.sueldo_letra}} · {{ empleado.curp }} · {{otra.cosa}}</p>");
  assert.match(r, /data-variable="contrato\.sueldo_letra"[^>]*>Sueldo con letra</);
  assert.match(r, />CURP</);
  assert.match(r, />otra\.cosa</);
  assert.deepEqual(variablesUsadas("{{a.b}} {{ a.b }} {{c.d}}"), ["a.b", "c.d"]);
});

test("HTML del contrato y de documentos: sin las variantes conocidas para colar script (05/12/2026, auditoría de entradas)", () => {
  const casos = [
    "<img/onerror=alert(1) src=x>",
    '<div title="x"onmouseover="alert(1)">t</div>',
    '<a href="jav&#x61;script:alert(1)">a</a>',
    '<a href="&#106;avascript:alert(1)">a</a>',
    '<a href=" java\tscript:alert(1)">a</a>',
    "<a href=javascript:alert(1)>a</a>",
    '<a href="data:text/html,x">a</a>',
    '<svg onload="alert(1)"><circle/></svg>',
    "<math><mi xlink:href=\"javascript:alert(1)\">x</mi></math>",
    '<base href="https://mal.example/">',
    '<form action="javascript:alert(1)"><button>x</button></form>',
  ];
  for (const c of casos) assert.doesNotMatch(limpiarHtmlContrato(c), /\son[a-z]+=|[/"']on[a-z]+=|javascript|data:text|<svg|<math|<base|<form/i, c);
  // El formato del documento se queda igual.
  const doc = '<h2 style="text-align:center">CONTRATO</h2><p class="x">Sueldo: <b>$1,000</b></p><table><tr><td>1</td></tr></table><a href="https://adamia.com.mx">sitio</a><img src="data:image/png;base64,AAA" alt="">';
  assert.equal(limpiarHtmlContrato(doc), doc);
});

test("catálogo de variables (copia del backend): grupos, etiquetas y accesos rápidos válidos", () => {
  assert.deepEqual(VARIABLES_CONTRATO.map((g) => g.grupo), ["Contrato", "Persona", "Empresa", "Fecha"]);
  assert.equal(new Set(CLAVES_CONTRATO).size, CLAVES_CONTRATO.length);
  for (const g of VARIABLES_CONTRATO) for (const [clave, etiqueta] of g.claves) assert.ok(/^[a-z]+\.[a-z_]+$/.test(clave) && etiqueta, clave);
  for (const lista of Object.values(RAPIDAS)) for (const c of lista) assert.ok(CLAVES_CONTRATO.includes(c), c);
  // Lo que pidió el dueño en el editor.
  for (const c of ["contrato.puesto", "contrato.lugar_de_trabajo", "contrato.sueldo", "contrato.sueldo_letra", "contrato.periodicidad", "contrato.fecha_inicio", "contrato.fecha_fin", "contrato.tipo", "contrato.horario", "contrato.dia_descanso", "contrato.prestaciones", "contrato.vacaciones_ley", "contrato.prima_vacacional", "contrato.aguinaldo_dias", "empresa.razon_social", "empresa.representante", "empresa.domicilio_fiscal", "empleado.curp", "empleado.rfc", "empleado.domicilio"]) {
    assert.ok(CLAVES_CONTRATO.includes(c), c);
  }
});

const HOMOLOGADOS_13PX = ["src/app/panel/contratos/[id]/DetalleContrato.jsx", "src/components/documentos/PlantillasContratoBase.jsx"];
test("vistas de detalle: sin fondos degradados, títulos en 700 (nunca 800) y botones de 48 px", () => {
  const archivos = [
    ...readdirSync(path.join(RAIZ, "src/components/detalle")).map((f) => `src/components/detalle/${f}`),
    "src/app/panel/contratos/[id]/DetalleContrato.jsx", "src/app/panel/contratos/[id]/DialogosContrato.jsx",
    // (01/12/2026) revisar-sueldos salió de esta lista: se homologó a tablas estándar de 13 px (docs/homologacion.md).
    // (01/12/2026) AvisoSueldosPorRevisar (nómina) salió de esta lista: se homologó al trazo de AvisoFicha, 13 px.
    "src/components/documentos/EditorContrato.jsx", "src/components/documentos/PlantillasContratoBase.jsx",
  ];
  for (const f of archivos) {
    const t = readFileSync(path.join(RAIZ, f), "utf8");
    assert.doesNotMatch(t, /gradient/i, `${f}: el dueño no quiere fondos degradados`);
    assert.doesNotMatch(t, /font-extrabold|font-black|fontWeight:\s*[89]00/, `${f}: títulos en 700`);
    // (01/12/2026) La ficha del contrato y las plantillas base ya están homologadas al estándar de 13 px
    // (docs/estandar-fichas.md, docs/homologacion.md): la regla de ≥ 15 px queda para los demás.
    if (!HOMOLOGADOS_13PX.includes(f)) assert.doesNotMatch(t, /text-(xs|\[1[0-4]px\])/, `${f}: letra ≥ 15 px (cuerpo ≥ 16)`);
  }
  // (28/11/2026) 48 px con el token global del sistema de diseño (min-h-boton = --adamia-alto-boton).
  assert.match(readFileSync(path.join(RAIZ, "src/components/detalle/BarraAcciones.jsx"), "utf8"), /min-h-boton/);
  assert.match(readFileSync(path.join(RAIZ, "src/app/globals.css"), "utf8"), /--adamia-alto-boton:\s*48px;/);
});

test("horario corto para la tarjeta Jornada", async () => {
  const { horarioCorto } = await import("../src/lib/contratos/detalleContrato.mjs");
  assert.equal(horarioCorto("Entrada: 08:00 | Salida: 16:00 | Comida: 12:00 - 12:30"), "08:00 a 16:00 · comida 12:00 a 12:30");
  assert.equal(horarioCorto("L a S de 8 a 16"), "L a S de 8 a 16");
});

test("periodicidad por confirmar: cómo se paga hoy, cómo quedaría y las dos opciones", () => {
  // Lo que manda el servidor para CT-2026-0007 (5,000 «quincenal», ficha quincenal).
  const p = { folio: "CT-2026-0007", salario_contrato: 5000, periodicidad_guardada: "quincenal", periodicidad_como_dice: "Quincenal",
    hoy: { periodicidad: "Quincenal", mensual: 5000, monto: 2500 }, como_dice: { periodicidad: "Quincenal", mensual: 10000, monto: 5000 } };
  const t = textoPeriodicidad(p);
  assert.equal(t.guardado, "$5,000.00 «quincenal»");
  assert.equal(t.hoy, "Se paga como mensual: $5,000.00 al mes = $2,500.00 a la quincena");
  assert.equal(t.comoDice, "Si es por quincena (como dice): $10,000.00 al mes = $5,000.00 a la quincena");
  assert.deepEqual(t.opciones.map((o) => [o.decision, o.texto]), [["como_dice", "Es por quincena (como dice)"], ["mensual", "Era mensual"]]);
  assert.match(explicaDecision(p, "como_dice"), /queda en \$5,000\.00 quincenal \(\$10,000\.00 al mes = \$5,000\.00 a la quincena\)\. El monto no cambia/);
  assert.match(explicaDecision(p, "mensual"), /queda en \$5,000\.00 mensual \(\$5,000\.00 al mes = \$2,500\.00 a la quincena\)/);
  // Sin etiqueta reconocible solo se puede confirmar mensual.
  assert.deepEqual(textoPeriodicidad({ ...p, periodicidad_guardada: null, periodicidad_como_dice: null, como_dice: null }).opciones.map((o) => o.decision), ["mensual"]);
  assert.deepEqual(textoPeriodicidad({ ...p, periodicidad_guardada: "mensual", periodicidad_como_dice: "Mensual" }).opciones.map((o) => o.texto), ["Es mensual (confirmar)"]);
});

// (28/11/2026, estilo ADAMIA) Estado calculado con la fecha de fin y la franja de avisos del detalle.
import { estadoCalculado, avisosDetalle } from "../src/lib/contratos/detalleContrato.mjs";

test("estado calculado: Vigente, Por vencer (≤ 30 días), Vencido y Terminado", () => {
  const hoy = "2026-11-28";
  assert.deepEqual(estadoCalculado({ estatus: "activo", fecha_fin: null }, hoy), { clave: "vigente", texto: "Vigente", tono: "exito", dias: null });
  assert.equal(estadoCalculado({ estatus: "activo", fecha_fin: "2027-01-15" }, hoy).clave, "vigente", "48 días: vigente");
  assert.deepEqual(estadoCalculado({ estatus: "activo", fecha_fin: "2026-12-28" }, hoy), { clave: "por_vencer", texto: "Por vencer", tono: "aviso", dias: 30 });
  assert.equal(estadoCalculado({ estatus: "activo", fecha_fin: "2026-11-28" }, hoy).clave, "por_vencer", "vence hoy");
  assert.deepEqual(estadoCalculado({ estatus: "Activo", fecha_fin: "2026-04-30" }, hoy), { clave: "vencido", texto: "Vencido", tono: "error", dias: -212 });
  assert.equal(estadoCalculado({ estatus: "terminado", fecha_fin: "2026-04-30" }, hoy).texto, "Terminado", "terminado gana a vencido");
  assert.equal(estadoCalculado({ estatus: "cancelado" }, hoy).tono, "neutro");
  assert.equal(estadoCalculado({ estatus: "suspendido" }, hoy).texto, "Suspendido");
});

test("franja de avisos del detalle: solo lo que aplica", () => {
  const hoy = "2026-11-28";
  const vencido = { estatus: "activo", tipo_contrato: "prueba", fecha_fin: "2026-04-30" };
  const a = avisosDetalle({ contrato: vencido, estado: estadoCalculado(vencido, hoy), firma: null, minimo: { mensaje: "x" }, vacaciones: { dias: 6, ley: 12 } });
  assert.deepEqual(a.map((x) => [x.clave, x.tono, x.texto]), [
    ["vencido", "error", "Prueba vencida el 30/04/2026"], ["minimo", "error", "Sueldo menor al mínimo"], ["firma", "aviso", "Sin firmar"], ["vacaciones", "aviso", "Vacaciones menores a la ley"],
  ]);
  const firmado = { empleado: { firmado: true }, empresa: { firmado: true } };
  const vigente = { estatus: "activo", tipo_contrato: "indefinido", fecha_fin: null };
  assert.deepEqual(avisosDetalle({ contrato: vigente, estado: estadoCalculado(vigente, hoy), firma: firmado, vacaciones: { dias: 14, ley: 12 } }), []);
  const terminado = { estatus: "terminado", fecha_fin: "2026-04-30" };
  assert.deepEqual(avisosDetalle({ contrato: terminado, estado: estadoCalculado(terminado, hoy), firma: null, minimo: { mensaje: "x" } }), [], "un contrato terminado no pide atención");
});
