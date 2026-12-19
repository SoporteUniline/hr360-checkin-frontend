// Verificación en navegador de los cálculos LFT (27/11/2026, docs del backend: docs/calculos-lft.md), con el backend
// SIMULADO (la copia del motor del servidor en scripts/lib/calculos-lft-servidor.cjs) y datos de demostración. 1440 y 390:
//   1. Calculadora pública: pide el cálculo al servidor (no calcula en el navegador) y muestra su fórmula y total.
//   2. Finiquito: despido injustificado con la casilla «Incluir 20 días por año (art. 50)» activada por omisión; al
//      quitarla cambia el total; cada concepto muestra su fórmula, la nota «bruto; ISR aparte» y la razón del tope de la
//      prima de antigüedad; al guardar se mandan las ENTRADAS (el servidor recalcula) y el detalle muestra lo mismo.
//   3. Un finiquito de la versión anterior se ve tal cual, marcado, con «Recalcular como borrador».
//   4. Aguinaldos: fecha de corte por omisión el 31 de diciembre y fórmula por persona.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-calculos-lft.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";

const require = createRequire(import.meta.url);
const L = require("./lib/calculos-lft-servidor.cjs");
const OUT = process.env.CAPTURAS || null;
const captura = async (page, nombre, completa = false) => { if (OUT) await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: completa }); };
const ZONA = "America/Mexico_City";
const EMPRESA = [{ id_empresa: 7, nombre: "Uniline", zona_horaria: ZONA }];
const RH = { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Laura Ríos", correo: "laura.rios@uniline.mx", id_empresa: 7, empresas: [7], empresas_detalle: EMPRESA, zona_horaria: ZONA };

const INGRESO = "2022-01-10";
const BAJA = "2025-06-15";
const EMPLEADO = {
  id: 14, id_empleado: 14, id_empresa: 7, nombre_completo: "Héctor León Ruiz", fecha_ingreso: INGRESO, puesto: "Almacenista", departamento: "Almacén",
  periodicidad_pago: "Mensual", salario_diario: 500, salario_origen: "contrato", salario_texto: "Contrato activo: $15,000.00 mensual ÷ 30 = $500.00 diarios",
  aguinaldo_dias: 15, prima_vacacional_porcentaje: 25,
};
const pick = (b, ...k) => k.map((x) => b[x]).find((v) => v !== undefined && v !== null && v !== "");
const entradasMotor = (b) => ({
  fecha_ingreso: INGRESO, fecha_baja: b.fecha_baja, tipo_terminacion: b.tipo_terminacion, salario_diario: pick(b, "salario_diario_manual", "salario_diario"),
  dias_salario_pendiente: b.dias_salario_pendiente, faltas_aguinaldo: b.dias_no_trabajados, dias_aguinaldo: b.dias_aguinaldo_manual,
  prima_vacacional_porcentaje: b.prima_vacacional_porcentaje_manual, dias_vacaciones_anio_empresa: b.dias_vacaciones_ley_año_actual,
  dias_vacaciones_pendientes_anteriores: b.dias_vacaciones_años_anteriores, dias_vacaciones_gozadas_anio_actual: b.dias_vacaciones_año_actual_ya_gozadas,
  zona_salario_minimo: b.zona_salario_minimo, incluir_20_dias: b.incluir_20_dias, gratificacion_adicional: b.gratificacion_adicional,
});
// (19/12/2026) Préstamo vigente P-2 con saldo de $1,000: como el servidor (finiquitoPrestamo.aplicarAlCalculo), se
// descuenta del total salvo que llegue descontar_prestamo: false.
const SALDO_PRESTAMO = 1000;
const conPrestamo = (calculo, b) => {
  const descontar = b.descontar_prestamo !== false;
  const descuento = descontar ? Math.min(SALDO_PRESTAMO, calculo.total) : 0;
  const totalAPagar = Math.round((calculo.total - descuento) * 100) / 100;
  calculo.prestamo = { id: 2, folios: "P-2", saldo: SALDO_PRESTAMO, descuento, queda: SALDO_PRESTAMO - descuento, descontar, listo: true, por_prestamo: descontar ? [{ id: 2, importe: descuento }] : [], total_bruto: calculo.total, total_a_pagar: totalAPagar };
  calculo.avisos = [...(calculo.avisos ?? []), descontar ? "Tiene el préstamo P-2 con saldo de $1,000.00. Se descuenta del finiquito." : "Tiene el préstamo P-2 con saldo de $1,000.00. No se descontará del finiquito: resuélvelo en Préstamos (por ejemplo, cancélalo con motivo)."];
  return totalAPagar;
};
const respuestaFiniquito = (b) => {
  const calculo = L.calcularFiniquito(entradasMotor(b));
  const neto = conPrestamo(calculo, b);
  return { ...L.aColumnasFiniquito(calculo), total_pagar: neto.toFixed(2), id_empleado: 14, id_empresa: 7, nombre_completo: EMPLEADO.nombre_completo, puesto: EMPLEADO.puesto, departamento: EMPLEADO.departamento, periodicidad_pago: "Mensual", calculo, avisos: calculo.avisos, salario_empleado: { texto: EMPLEADO.salario_texto } };
};
// Esperado (C2 de las pruebas del backend: resuelto a mano).
const ESPERADO_CON_20 = 114866.29;
const ESPERADO_SIN_20 = 78733.62; // 114,866.29 − 36,132.67
const VIEJO = { id_finiquito: 6, id_empleado: 17, id_empresa: 7, nombre_completo: "Mario Ochoa Rivas", puesto: "Chofer", fecha_ingreso: "2025-01-15", fecha_baja: "2026-09-15", años_trabajados: "1.67", tipo_terminacion: "Fin de Contrato", es_liquidacion: 0, salario_diario: "300.00", monto_salario_pendiente: "0.00", monto_aguinaldo_proporcional: "2650.10", monto_vacaciones_no_gozadas: "3816.00", monto_prima_vacacional: "954.00", subtotal_finiquito: "7420.10", total_pagar: "7420.10", estado: "Pendiente", nombre_empresa: "Uniline", fecha_calculo: "2026-09-15", version_calculo: null, calculado_version_anterior: true, calculo: null };

let guardado = null;
// (19/12/2026, regla de trazabilidad) Finiquito PAGADO: sin «Eliminar», corregirlo pide motivo y el detalle muestra su historial.
const PAGADO = { ...VIEJO, id_finiquito: 8, nombre_completo: "Paula Pagada Soto", estado: "Pagado", historial: [
  { id: 1, accion: "pagado", registrado_por: "rh@demo.mx", registrado_en: "2026-12-10 10:00:00", motivo: null, total_antes: "7420.10", total_despues: "7420.10" },
  { id: 2, accion: "correccion", registrado_por: "rh@demo.mx", registrado_en: "2026-12-12 09:30:00", motivo: "Faltaban 3 días de salario", total_antes: "7420.10", total_despues: "8920.10" },
] };
const correcciones = [];
const histInicial = () => ({ 41: [{ id: 1, estado_antes: "Pendiente", estado_despues: "Pagado", motivo: null, registrado_por: "rh@demo.mx", registrado_en: "2026-12-15 10:00:00" }], 42: [] });
const agu = { lista: false, duplicado: false, estadoCalculo: [], individual: [], cambios: {}, hist: histInicial() };
const renglonAgu = (id, nombre, estado) => ({ id_aguinaldo: id, id_empleado: id, nombre_completo: nombre, puesto: "Cajera", departamento: "", fecha_ingreso: "2020-01-10", fecha_corte: "2026-12-15", dias_trabajados: 349, años_trabajados: 6.9, años_completos: 6, salario_diario: 300, salario_mensual: 9000, periodicidad_pago: "Mensual", dias_aguinaldo_ley: 15, dias_aguinaldo_calculado: 15, monto_aguinaldo: 4500, es_proporcional: false, dias_no_trabajados: 0, estado, fecha_pago: estado === "Pagado" ? "2026-12-15 10:00:00" : null, formula: "15 días × $300.00 = $4,500.00 (año completo)", version_calculo: "lft-2026.1", calculado_version_anterior: false });
// (19/12/2026, regla de trazabilidad) El detalle se vuelve a leer tras cada cambio: el simulado recuerda estado e historial.
const detalleAgu = () => ({ ...DETALLE_AGU, aguinaldos: DETALLE_AGU.aguinaldos.map((a) => ({ ...a, ...(agu.cambios[a.id_aguinaldo] || {}), historial: agu.hist[a.id_aguinaldo] })) });
const DETALLE_AGU = { maestro: { id_calculo: 5, año_fiscal: 2026, fecha_calculo: "2026-12-15", fecha_corte: "2026-12-15", total_empleados: 2, total_general: 9000, observaciones: "", calculado_por: "rh@demo.mx", estado: "Pendiente" }, aguinaldos: [renglonAgu(41, "Ana Pagada", "Pagado"), renglonAgu(42, "Beto Pendiente", "Pendiente")], version_vigente: "lft-2026.1", nota_bruto: "Importes brutos." };
const pedidos = { calculadora: [], calcular: [] };
function manejar({ ruta, metodo, cuerpo, json, url }) {
  if (ruta === "/checador/calculos-lft/publico/aguinaldo" && metodo === "POST") {
    pedidos.calculadora.push(cuerpo);
    const sd = L.salarioDiarioDe({ salario: cuerpo.salario, periodicidad: { diario: "Diario", semanal: "Semanal", quincenal: "Quincenal", mensual: "Mensual" }[cuerpo.tipo_salario] });
    const r = L.calcularAguinaldo({ salario_diario: sd, fecha_ingreso: cuerpo.fecha_ingreso, fecha_corte: cuerpo.fecha_corte, dias_aguinaldo: cuerpo.dias_aguinaldo, faltas: cuerpo.dias_no_laborados });
    return json({ ...r, salario_diario_texto: L.textoSalarioDiario({ salario: cuerpo.salario, periodicidad: "Mensual" }) });
  }
  if (ruta === "/checador/calculos-lft/publico/vacaciones-ley") return json({ dias: 12, anio_servicio: 1, tabla: L.tablaVacacionesLey(35) });
  if (ruta.startsWith("/checador/sucursales")) return json({ sucursales: [{ id_sucursal: 1, nombre: "Matriz Colima", id_empresa: 7, empresa_nombre: "Uniline" }] });
  if (/^\/empresas\/\d+$/.test(ruta)) return json({ id_empresa: 7, nombre_empresa: "Uniline", url_imagen: null });
  if (ruta === "/checador/finiquitos" && metodo === "GET") return json({ data: [VIEJO, PAGADO, ...(guardado ? [{ ...guardado, id_finiquito: 9 }] : [])], total: guardado ? 3 : 2 });
  if (ruta === "/checador/finiquitos/empleados-activos") return json({ data: [EMPLEADO] });
  if (/\/checador\/finiquitos\/empleado\/\d+\/dias-no-trabajados$/.test(ruta)) return json({ dias_no_trabajados: 0 });
  if (/\/checador\/finiquitos\/empleado\/\d+\/vacaciones-datos$/.test(ruta)) {
    return json({ diasPendientes: 0, diasGozadosAdelantados: 0, diasLeyAñoActual: L.diasVacacionesALaFecha(INGRESO, url.searchParams.get("fechaBaja") || BAJA), primaVacacional: 25, diasAguinaldo: 15 });
  }
  if (ruta === "/checador/finiquitos/calcular" && metodo === "POST") {
    pedidos.calcular.push(cuerpo);
    return json(respuestaFiniquito(cuerpo));
  }
  if (ruta === "/checador/finiquitos" && metodo === "POST") {
    // Como el servidor: recalcula con las entradas; los importes del navegador no cuentan.
    assert.ok(cuerpo.entradas, "al guardar se mandan las entradas");
    const r = respuestaFiniquito({ ...cuerpo.entradas, fecha_baja: cuerpo.fecha_baja });
    guardado = { ...r, entradasRecibidas: cuerpo.entradas, estado: "Pendiente", motivo_baja: cuerpo.motivo_baja, calculado_version_anterior: false, version_calculo: L.VERSION_CALCULO };
    return json({ success: true, id_finiquito: 9, total_pagar: r.total_pagar });
  }
  if (ruta === "/checador/finiquitos/9") return json({ ...guardado, id_finiquito: 9 });
  if (ruta === "/checador/finiquitos/6") return json(VIEJO);
  if (ruta === "/checador/finiquitos/8" && metodo === "GET") return json(PAGADO);
  if (ruta === "/checador/finiquitos/8" && metodo === "PUT") { correcciones.push(cuerpo); return json({ success: true, total_pagar: PAGADO.total_pagar }); }
  if (ruta.startsWith("/checador/firma-digital")) return json({ success: true, solicitud: null });
  // (19/12/2026) Cálculo 5 con Ana pagada y Beto pendiente: no se elimina, el estado del cálculo respeta a Ana y
  // regresar a Ana pide motivo y confirmación (como el servidor: aguinaldosController).
  if (ruta === "/checador/aguinaldos" && metodo === "GET") return json(agu.lista ? { data: [{ id_calculo: 5, año_fiscal: 2026, fecha_calculo: "2026-12-15", fecha_corte: "2026-12-15", total_empleados: 2, total_general: "9000.00", estado: "Pendiente", id_empresa: 7, nombre_empresa: "Uniline" }], total: 1 } : { data: [], total: 0 });
  if (ruta === "/checador/aguinaldos" && metodo === "POST") return json({ error: `${EMPLEADO.nombre_completo} ya tiene aguinaldo 2026 en el cálculo #5. Cancélalo o elimina ese cálculo antes de guardar otro.` }, 409);
  if (ruta === "/checador/aguinaldos/5" && metodo === "DELETE") return json({ error: "Tiene 1 aguinaldo pagado: no se puede eliminar. Si fue un error, regrésalos a Pendiente desde el detalle (con motivo) primero.", pagados: 1 }, 409);
  if (ruta === "/checador/aguinaldos/5/estado" && metodo === "PATCH") { agu.estadoCalculo.push(cuerpo); return json({ success: true, aviso: "1 aguinaldo ya pagado se queda como pagado. Para regresar uno, ábrelo en el detalle (con motivo).", nuevos_pagados: 0 }); }
  if (ruta === "/checador/aguinaldos/5" && metodo === "GET") return json(detalleAgu());
  if (/^\/checador\/aguinaldos\/individual\/\d+\/estado$/.test(ruta) && metodo === "PATCH") {
    agu.individual.push(cuerpo);
    const idAg = Number(ruta.split("/")[4]);
    const antes = agu.cambios[idAg]?.estado || DETALLE_AGU.aguinaldos.find((a) => a.id_aguinaldo === idAg).estado;
    agu.cambios[idAg] = { estado: cuerpo.estado, ...(cuerpo.motivo ? { motivo_cambio: cuerpo.motivo, cambiado_por: "rh@demo.mx" } : {}) };
    agu.hist[idAg].push({ id: 100 + agu.individual.length, estado_antes: antes, estado_despues: cuerpo.estado, motivo: cuerpo.motivo || null, registrado_por: "rh@demo.mx", registrado_en: "2026-12-19 12:00:00" });
    return json({ success: true, nuevos_pagados: 0 });
  }
  if (ruta === "/checador/aguinaldos/empleados-activos") return json({ data: [{ ...EMPLEADO, fecha_ingreso: "2025-03-10", salario_diario: 400 }] });
  if (/\/checador\/aguinaldos\/empleado\/\d+\/dias-no-trabajados$/.test(ruta)) return json({ dias_no_trabajados: 0 });
  if (ruta === "/checador/aguinaldos/calcular" && metodo === "POST") {
    const resultados = cuerpo.empleados_ids.map((x) => {
      const r = L.calcularAguinaldo({ salario_diario: x.salario_diario, fecha_ingreso: "2025-03-10", fecha_corte: cuerpo.fecha_corte, dias_aguinaldo: x.dias_aguinaldo, faltas: x.dias_no_trabajados });
      return { ...(agu.duplicado ? { aviso_duplicado: "Ya tiene aguinaldo 2026 en el cálculo #5 (Pendiente). Cancélalo o elimina ese cálculo antes de guardar otro." } : {}), id_empleado: 14, id_empresa: 7, nombre_completo: EMPLEADO.nombre_completo, puesto: EMPLEADO.puesto, fecha_ingreso: "2025-03-10", fecha_corte: cuerpo.fecha_corte, dias_trabajados: r.dias_trabajados, años_trabajados: "0.81", años_completos: 0, salario_diario: r.salario_diario.toFixed(2), salario_mensual: "12000.00", periodicidad_pago: "Mensual", dias_aguinaldo_ley: "15.00", dias_aguinaldo_calculado: r.dias_proporcionales.toFixed(4), monto_aguinaldo: r.monto.toFixed(2), es_proporcional: r.es_proporcional, dias_no_trabajados: "0.00", formula: r.formula, version: r.version };
    });
    return json({ resultados, errores: [], total_empleados: resultados.length, total_general: resultados.reduce((t, x) => t + Number(x.monto_aguinaldo), 0).toFixed(2), año_fiscal: Number(cuerpo.año_fiscal), fecha_corte: cuerpo.fecha_corte, observaciones: "" });
  }
  if (metodo === "GET") return json([]);
  return undefined;
}

async function sinDesborde(page) {
  const r = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, ventana: window.innerWidth }));
  assert.ok(r.doc <= r.ventana + 1, `scroll horizontal (${r.doc} > ${r.ventana}) en ${page.url()}`);
}
const dinero = (n) => `$${Number(n).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const ignorar = (m) => /ResizeObserver|Failed to load resource|hydrat/i.test(m);

const { base, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
let ok = false;
try {
  for (const [ancho, alto, sufijo] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    // ——— 1. Calculadora pública ———
    {
      const { ctx, page } = await contexto(browser, { base, ancho, alto, usuario: () => null, manejar });
      const errores = [];
      page.on("pageerror", (e) => errores.push(e.message));
      await page.goto(base + "/calculadora-aguinaldos", { waitUntil: "domcontentloaded" });
      await page.getByText("Calcula aguinaldo proporcional").waitFor({ timeout: 60000 });
      // El select puede cambiarse antes de que React termine de hidratar: se reintenta hasta ver el campo mensual.
      for (let i = 0; i < 10; i++) {
        await page.getByLabel("Tipo de salario").selectOption("mensual");
        if (await page.getByLabel("Salario mensual (MXN)").isVisible()) break;
        await dormir(500);
      }
      await page.getByLabel("Salario mensual (MXN)").fill("12000");
      await page.getByLabel("Fecha de ingreso").fill("2025-03-10");
      await page.getByLabel("Fecha de corte").fill("2025-12-31");
      await page.locator("[data-total]").waitFor({ timeout: 20000 });
      assert.equal((await page.locator("[data-total]").innerText()).replace(/\s/g, ""), "$4,882.19");
      assert.equal(await page.locator("[data-formula]").innerText(), "15 días × 297/365 días trabajados × $400.00 = $4,882.19");
      await page.getByText("Importes brutos; el ISR y las retenciones se calculan aparte.").first().waitFor();
      const ultimo = pedidos.calculadora.at(-1);
      assert.deepEqual([ultimo.tipo_salario, ultimo.salario, ultimo.fecha_corte], ["mensual", 12000, "2025-12-31"], "la calculadora le pide el cálculo al servidor");
      await sinDesborde(page);
      await captura(page, `calculadora-publica-${sufijo}`, true);
      assert.deepEqual(errores.filter((m) => !ignorar(m)), [], `errores: ${errores.join(" | ")}`);
      await ctx.close();
      console.log(`✔ ${sufijo}: calculadora pública = servidor`);
    }

    // ——— 2 y 3. Finiquitos ———
    {
      guardado = null;
      correcciones.length = 0;
      const { ctx, page } = await contexto(browser, { base, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar });
      const errores = [];
      page.on("pageerror", (e) => errores.push(e.message));
      await page.goto(base + "/panel/finiquitos-y-liquidaciones", { waitUntil: "domcontentloaded" });
      await page.getByText("Mario Ochoa Rivas").first().waitFor({ timeout: 60000 });
      assert.ok(await page.getByText("Versión anterior").first().isVisible(), "la lista marca el finiquito de la versión anterior");
      await page.getByRole("button", { name: "Nuevo Finiquito" }).click();
      await page.getByRole("combobox").first().click();
      await page.getByRole("option", { name: "Matriz Colima" }).click();
      await page.locator("#finiquito-empleado").fill("Héctor");
      await page.getByRole("button", { name: "Héctor León Ruiz" }).click({ timeout: 15000 });
      await page.getByLabel("Salario diario").waitFor({ timeout: 15000 });
      assert.equal(await page.getByLabel("Salario diario").inputValue(), "500.00", "usa el salario del empleado");
      await page.getByText("Contrato activo: $15,000.00 mensual ÷ 30 = $500.00 diarios").first().waitFor();
      await page.getByLabel("Fecha de baja").fill(BAJA);
      await dormir(600);
      await page.getByLabel("Días de salario pendientes").fill("5");
      await page.getByLabel("Tipo de terminación").selectOption("Despido Injustificado");
      const casilla = page.getByLabel("Incluir 20 días por año (art. 50)");
      assert.equal(await casilla.isChecked(), true, "20 días activado por omisión");
      await page.getByRole("button", { name: "Calcular finiquito" }).click();
      const resumen = page.getByRole("complementary", { name: "Resumen del finiquito" });
      await resumen.getByText("Subtotal indemnización").waitFor({ timeout: 15000 });
      // Préstamo vigente: casilla marcada, renglón de descuento y total ya neto (el bruto se ve aparte).
      const casillaPrestamo = resumen.locator("[data-casilla-prestamo] input");
      assert.equal(await casillaPrestamo.isChecked(), true, "«Descontar del finiquito» marcada por omisión");
      assert.equal(pedidos.calcular.at(-1).descontar_prestamo, true, "el cálculo pide descontar");
      assert.equal((await resumen.locator("[data-total-bruto]").innerText()).replace(/\s/g, "").includes(dinero(ESPERADO_CON_20).replace(/\s/g, "")), true, "se ve el total del cálculo");
      assert.match(await resumen.locator("[data-descuento-prestamo]").innerText(), /P-2/);
      assert.equal((await resumen.locator("[data-total]").innerText()).replace(/\s/g, ""), dinero(ESPERADO_CON_20 - SALDO_PRESTAMO).replace(/\s/g, ""), "el total baja con el préstamo");
      await captura(page, `finiquito-con-prestamo-${sufijo}`, true);
      // Desmarcar recalcula sin descuento (y avisa); volver a marcar lo regresa.
      await casillaPrestamo.uncheck();
      await page.waitForFunction(() => !document.querySelector("[data-descuento-prestamo]"), null, { timeout: 15000 });
      assert.equal(pedidos.calcular.at(-1).descontar_prestamo, false, "desmarcar recalcula sin descontar");
      assert.equal((await resumen.locator("[data-total]").innerText()).replace(/\s/g, ""), dinero(ESPERADO_CON_20).replace(/\s/g, ""));
      await page.getByText(/No se descontará del finiquito/).first().waitFor();
      await casillaPrestamo.check();
      await resumen.locator("[data-descuento-prestamo]").waitFor({ timeout: 15000 });
      await resumen.getByText("12 días × $500.00 × 3.4301 años = $20,580.60").waitFor();
      await resumen.getByText("20 días × $526.70 (SDI) × 3.4301 años = $36,132.67").waitFor();
      await resumen.getByText("Importes brutos; el ISR y las retenciones se calculan aparte.").first().waitFor();
      await resumen.getByText(/no pasa del tope de ley de 2 salarios mínimos/).first().waitFor();
      await sinDesborde(page);
      await captura(page, `finiquito-con-20-dias-${sufijo}`, true);
      // Quitar los 20 días → recalcular → otro total.
      await casilla.uncheck();
      await page.getByRole("button", { name: "Calcular finiquito" }).click();
      await resumen.getByText("No incluido").waitFor({ timeout: 15000 }).catch(() => {});
      await page.getByRole("button", { name: "Guardar y continuar" }).waitFor({ timeout: 15000 });
      assert.equal((await resumen.locator("[data-total]").innerText()).replace(/\s/g, ""), dinero(ESPERADO_SIN_20 - SALDO_PRESTAMO).replace(/\s/g, ""));
      assert.equal(pedidos.calcular.at(-1).incluir_20_dias, false);
      assert.equal(pedidos.calcular.at(-1).descontar_prestamo, true, "recalcular conserva la casilla");
      await page.getByRole("button", { name: "Guardar y continuar" }).click();
      const dlg = page.getByRole("dialog");
      await dlg.getByText("Firma del documento").first().waitFor({ timeout: 30000 }).catch(() => {});
      await dlg.locator("[data-total]").first().waitFor({ timeout: 30000 });
      assert.equal(guardado.entradasRecibidas.incluir_20_dias, false, "el servidor recibe la casilla");
      assert.equal(guardado.entradasRecibidas.tipo_terminacion, "Despido Injustificado");
      assert.equal(guardado.entradasRecibidas.descontar_prestamo, true, "el servidor recibe «Descontar del finiquito»");
      assert.equal((await dlg.locator("[data-total]").first().innerText()).replace(/\s/g, ""), dinero(ESPERADO_SIN_20 - SALDO_PRESTAMO).replace(/\s/g, ""), "el detalle (fuente del PDF) muestra lo calculado, ya con el préstamo");
      assert.match(await dlg.locator("[data-descuento-prestamo]").first().innerText(), /P-2/, "el detalle muestra el descuento del préstamo");
      await dlg.getByText("12 días × $500.00 × 3.4301 años = $20,580.60").first().waitFor();
      await captura(page, `finiquito-detalle-${sufijo}`);
      await page.keyboard.press("Escape");
      await dormir(400);
      // 3. Versión anterior: tal cual, marcado, con «Recalcular como borrador».
      await page.getByRole("button", { name: "Ver", exact: true }).first().click();
      const dlg2 = page.getByRole("dialog");
      await dlg2.getByText(/Calculado con la versión anterior/).first().waitFor({ timeout: 30000 });
      assert.equal((await dlg2.locator("[data-total]").first().innerText()).replace(/\s/g, ""), "$7,420.10", "lo guardado no se recalcula al abrirlo");
      assert.ok(await dlg2.getByRole("button", { name: "Recalcular como borrador" }).isVisible());
      await sinDesborde(page);
      await captura(page, `finiquito-version-anterior-${sufijo}`);
      await page.keyboard.press("Escape");
      await dormir(400);
      // Pagado: sin «Eliminar» (el pendiente sí lo tiene), historial en el detalle y corrección con motivo.
      const filaPagado = page.locator("tr", { hasText: "Paula Pagada Soto" });
      const filaViejo = page.locator("tr", { hasText: "Mario Ochoa Rivas" });
      assert.equal(await filaPagado.getByRole("button", { name: "Eliminar" }).count(), 0, "un pagado no ofrece Eliminar");
      assert.equal(await filaViejo.getByRole("button", { name: "Eliminar" }).count(), 1, "un pendiente sí");
      await filaPagado.getByRole("button", { name: "Ver", exact: true }).click();
      const hist = page.getByRole("dialog").locator("[data-historial-finiquito]");
      await hist.getByText("Motivo: Faltaban 3 días de salario").waitFor({ timeout: 30000 });
      await hist.getByText(/Se marcó como pagado/).waitFor();
      await sinDesborde(page);
      await captura(page, `finiquito-pagado-historial-${sufijo}`);
      await page.keyboard.press("Escape");
      await dormir(400);
      await filaPagado.getByRole("button", { name: "Editar" }).click();
      const caja = page.locator("[data-correccion-pagado]");
      await caja.waitFor({ timeout: 30000 });
      const guardarBtn = page.getByRole("button", { name: "Guardar y continuar" });
      assert.equal(await guardarBtn.isDisabled(), true, "sin motivo no se guarda");
      await page.locator("#motivo-correccion").fill("Se capturó mal la fecha de baja");
      assert.equal(await guardarBtn.isDisabled(), true, "sin confirmar no se guarda");
      await page.locator("#confirmar-correccion").check();
      await sinDesborde(page);
      await captura(page, `finiquito-pagado-correccion-${sufijo}`, true);
      await guardarBtn.click();
      await page.waitForFunction(() => true);
      for (let i = 0; i < 50 && !correcciones.length; i++) await dormir(200);
      assert.equal(correcciones.at(-1)?.motivo_correccion, "Se capturó mal la fecha de baja");
      assert.equal(correcciones.at(-1)?.confirmar_correccion, true);
      assert.deepEqual(errores.filter((m) => !ignorar(m)), [], `errores: ${errores.join(" | ")}`);
      await ctx.close();
      console.log(`✔ ${sufijo}: finiquito con fórmulas, 20 días opcional, guardado = detalle, versión anterior marcada, pagado sin Eliminar y corrección con motivo`);
    }

    // ——— 4. Aguinaldos ———
    {
      const { ctx, page } = await contexto(browser, { base, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar });
      await page.goto(base + "/panel/aguinaldos", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Nuevo Cálculo" }).click({ timeout: 60000 });
      const corte = page.locator("input[type=date]").first();
      await corte.waitFor({ timeout: 15000 });
      assert.match(await corte.inputValue(), /^\d{4}-12-31$/, "corte por omisión: 31 de diciembre");
      // (19/12/2026) Ya tiene aguinaldo de ese año: aviso al calcular y el guardado se bloquea con el motivo.
      agu.duplicado = true;
      await page.getByRole("combobox").filter({ hasText: "Selecciona unidad para cálculo" }).click();
      await page.getByRole("option", { name: "Matriz Colima" }).click();
      await page.getByRole("checkbox", { name: "Seleccionar todos", exact: true }).check({ timeout: 30000 });
      await page.locator("[data-accion='calcular']").click();
      await page.locator("[data-aviso-duplicado]").getByText(/Ya tiene aguinaldo 2026 en el cálculo #5/).waitFor({ timeout: 15000 });
      await page.locator("[data-accion='guardar']").click();
      await page.getByText(/No se pudo guardar: .* ya tiene aguinaldo 2026 en el cálculo #5/).first().waitFor({ timeout: 15000 });
      await captura(page, `aguinaldo-duplicado-${sufijo}`);
      agu.duplicado = false;
      await ctx.close();
      console.log(`✔ ${sufijo}: aguinaldos con corte al 31/12`);

      // (19/12/2026) Pagos de aguinaldo que no se pierden.
      Object.assign(agu, { lista: true, estadoCalculo: [], individual: [], cambios: {}, hist: histInicial() });
      const c2 = await contexto(browser, { base, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar });
      const p2 = c2.page;
      const err2 = [];
      p2.on("pageerror", (e) => err2.push(e.message));
      await p2.goto(base + "/panel/aguinaldos", { waitUntil: "domcontentloaded" });
      const fila5 = p2.getByRole("row").filter({ hasText: "9,000.00" }).first();
      await fila5.waitFor({ timeout: 60000 });
      // Eliminar con pagados: el mensaje del servidor se ve y la ventana sigue abierta.
      await fila5.getByRole("button", { name: /Eliminar/ }).click();
      const dlgDel = p2.getByRole("alertdialog");
      await dlgDel.getByText(/Si ya tiene aguinaldos pagados, no se puede eliminar/).waitFor();
      await dlgDel.getByRole("button", { name: "Eliminar" }).click();
      await dlgDel.locator("[data-error-eliminar]").getByText(/Tiene 1 aguinaldo pagado: no se puede eliminar/).waitFor({ timeout: 15000 });
      await captura(p2, `aguinaldo-no-eliminar-${sufijo}`);
      await dlgDel.getByRole("button", { name: "Cancelar" }).click();
      // Cambiar el estado del cálculo: avisa que los pagados se quedan.
      await fila5.getByRole("button", { name: /Editar/ }).click();
      const dlgEst = p2.getByRole("dialog");
      await dlgEst.getByText(/Los aguinaldos que ya están\s+pagados se quedan como pagados/).waitFor();
      await dlgEst.getByRole("combobox").click();
      await p2.getByRole("option", { name: "Cancelado" }).click();
      await dlgEst.getByRole("button", { name: "Confirmar Cambio" }).click();
      await p2.locator("[data-aviso-lista]").getByText(/1 aguinaldo ya pagado se queda como pagado/).waitFor({ timeout: 15000 });
      assert.deepEqual(agu.estadoCalculo, [{ estado: "Cancelado" }]);
      // Detalle: regresar a Ana (Pagado) pide motivo y casilla.
      await fila5.getByRole("button", { name: /^Ver/ }).click();
      const filaAna = p2.getByRole("row").filter({ hasText: "Ana Pagada" });
      await filaAna.waitFor({ timeout: 30000 });
      await filaAna.getByRole("combobox").click();
      await p2.getByRole("option", { name: "Pendiente" }).click();
      const dlgReg = p2.locator("[data-regresar-pagado]");
      await dlgReg.getByText(/Ana Pagada está como Pagado. Pasará a Pendiente/).waitFor();
      const botonReg = dlgReg.getByRole("button", { name: "Regresar a Pendiente" });
      assert.equal(await botonReg.isDisabled(), true, "sin motivo ni casilla no se puede");
      await dlgReg.getByLabel("Motivo").fill("Se marcó por error");
      assert.equal(await botonReg.isDisabled(), true, "falta la casilla");
      await dlgReg.locator("[data-confirmar-regreso]").check();
      await captura(p2, `aguinaldo-regresar-pagado-${sufijo}`);
      await botonReg.click();
      await dlgReg.waitFor({ state: "detached", timeout: 15000 });
      assert.deepEqual(agu.individual, [{ estado: "Pendiente", motivo: "Se marcó por error", confirmar: true }]);
      await filaAna.locator("[data-motivo-cambio]").getByText(/Regresado de Pagado.*Se marcó por error/).waitFor();
      // Historial: el pago y el regreso, con su motivo (ninguno se sobrescribe).
      const histAna = filaAna.locator("[data-historial-aguinaldo]");
      await histAna.getByText("Historial (2)").click();
      await histAna.getByText("Motivo: Se marcó por error").waitFor({ timeout: 15000 });
      await histAna.getByText(/Pendiente → Pagado/).waitFor();
      await sinDesborde(p2);
      await captura(p2, `aguinaldo-historial-${sufijo}`);
      // Beto (no pagado) cambia directo, sin ventana.
      const filaBeto = p2.getByRole("row").filter({ hasText: "Beto Pendiente" });
      await filaBeto.getByRole("combobox").click();
      await p2.getByRole("option", { name: "Pagado" }).click();
      await p2.waitForFunction(() => true);
      await dormir(500);
      assert.deepEqual(agu.individual.at(-1), { estado: "Pagado" });
      assert.equal(await p2.locator("[data-regresar-pagado]").count(), 0);
      assert.deepEqual(err2.filter((m) => !ignorar(m)), [], `errores: ${err2.join(" | ")}`);
      await c2.ctx.close();
      agu.lista = false;
      console.log(`✔ ${sufijo}: aguinaldos pagados no se eliminan; regresar uno pide motivo y casilla`);
    }
  }
  ok = true;
  console.log("verify-calculos-lft: todo bien");
} finally {
  await browser.close();
  cerrar();
  await dormir(100);
  if (!ok) process.exitCode = 1;
}
