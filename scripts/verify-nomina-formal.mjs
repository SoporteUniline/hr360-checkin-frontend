// Verificación en navegador de la nómina formal (R3+R4) con el backend simulado en memoria, a 1440 y 390 px:
//  1) Nómina › Configuración (dueño): pestaña nueva, «Apagada», por qué no se enciende (tablas por confirmar y datos de
//     la empresa), guardar datos fiscales (solo lo que cambió) y «Lo que falta» por persona → su página de datos.
//  2) Datos fiscales de una persona: SDI calculado por ley, sugerencia del tipo de contrato y guardar.
//  3) /dashboard/tablas-fiscales (admin de ADAMIA): cada valor con vigencia, fuente y estado; «Confirmar» manda la huella.
//  4) Encender (confirmación en la página, no ventana) y el detalle de una nómina formal: totales de ISR e IMSS, quién
//     quedó sin calcular y el desglose del recibo (ISR e IMSS no se editan a mano; «Pre-nómina, no timbrada»).
// En cada pantalla: letra ≥ 16 px, títulos en 700, botones ≥ 48 px, sin degradados ni desborde horizontal. (01/12/2026)
// Nómina › Configuración ya es del estándar (docs/homologacion.md): 13 px, botones y campos de 36 px, avisos en AvisoFicha
// y las personas en una tabla con «Completar datos» en la columna de acciones (scripts/lib/estandarNomina.mjs).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-nomina-formal.mjs
import assert from "node:assert/strict";
import { revisarEstandarNomina } from "./lib/estandarNomina.mjs";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo) => { const c = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, exp: Math.floor(Date.now() / 1000) + 3600 })}`; return `${c}.${crypto.createHmac("sha256", secreto).update(c).digest("base64url")}`; };
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const captura = (pg, nombre) => (process.env.CAPTURAS ? pg.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png`, fullPage: true }) : null);

// ── Backend simulado ───────────────────────────────────────────────────────────────────────────────────────────────
const VALORES = [
  { clave: "uma.2026", grupo: "UMA", nombre: "UMA 2026", texto: "$117.31 diaria · $3,566.22 mensual", desde: "2026-02-01", hasta: "2027-01-31", huella: "a1".repeat(8),
    fuente: { tipo: "INEGI / DOF", referencia: "UMA 2026, DOF 09/01/2026", url: "https://www.inegi.org.mx/", secundarias: ["https://www.imss.gob.mx/"] } },
  { clave: "isr.mensual.2026", grupo: "ISR (art. 96)", nombre: "Tarifa mensual 2026", texto: "1) desde $0.01: cuota $0.00 + 1.92 % · 2) desde $844.60: cuota $16.22 + 6.4 %", desde: "2026-01-01", hasta: "2026-12-31", huella: "b2".repeat(8),
    fuente: { tipo: "SAT", referencia: "Anexo 8 de la RMF 2026", url: "https://www.sat.gob.mx/", secundarias: [] }, nota: "Los límites de algunos tramos varían por centavos entre fuentes." },
  { clave: "ceav.2026.2_00", grupo: "IMSS · cesantía y vejez patronal", nombre: "1.51 a 2.00 UMA (2026)", texto: "4.851 %", desde: "2026-01-01", hasta: "2026-12-31", huella: "c3".repeat(8),
    fuente: { tipo: "DOF / IMSS", referencia: "Transitorio LSS, DOF 16/12/2020", url: null, secundarias: [] }, nota: "No se encontró en fuentes públicas: cotejar contra el transitorio." },
];
const estado = {
  cfg: { nomina_formal: 0, registro_patronal: null, rfc: null, regimen_fiscal: null, cp_expedicion: null, prima_riesgo: null, zona_salario_minimo: "general", base_exenciones: "uma", base_exenciones_disponible: true, disponible: true },
  confirmadas: new Set(), puts: [], formal: [], confirmaciones: [], putsPersona: [], conceptos: [],
};
// (28/11/2026, revisión de la contadora) Un valor confirmado desde el código y un año futuro cargado por confirmar.
const VALORES_EXTRA = [
  { clave: "subsidio.2026", grupo: "Subsidio para el empleo", nombre: "Subsidio 2026-02-01 a 2026-12-31", texto: "15.02 % de $3,566.22 = $535.65 al mes", desde: "2026-02-01", hasta: "2026-12-31", huella: "d4".repeat(8),
    fuente: { tipo: "DOF", referencia: "Decreto DOF 31/12/2025", url: null, secundarias: [] }, estado_origen: "por_confirmar", estado: "confirmado",
    confirmacion: { origen: "codigo", por: "Contadora de Uniline (revisión técnica de nómina 2026)", en: "2026-11-28", fuente: "Revisión técnica de nómina 2026, contadora de Uniline, 28/11/2026", nota: "Se controla por mes." } },
  { clave: "ceav.2027.4_01", grupo: "IMSS · cesantía y vejez patronal 2027", nombre: "4.01 UMA en adelante (2027)", texto: "8.603 %", desde: "2027-01-01", hasta: "2027-12-31", huella: "e5".repeat(8),
    fuente: { tipo: "DOF / LSS", referencia: "Transitorio segundo, DOF 16/12/2020", url: null, secundarias: [] }, estado_origen: "por_confirmar", estado: "por_confirmar", confirmacion: null },
];
const VENCIMIENTOS = [
  { serie: "salario_minimo", nombre: "Salario mínimo", estado: "por_vencer", vigente_hasta: "2026-12-31", falta_desde: "2027-01-01", dias_restantes: 34, por_confirmar: [],
    cambia: "Cada 1 de enero", publica: "CONASAMI lo publica en el DOF en diciembre del año anterior", carga: "services/calculosLft.js → SALARIOS_MINIMOS", mensaje: "Vence el 31/12/2026 (faltan 34 días): carga el valor desde el 01/01/2027." },
  { serie: "ceav", nombre: "Cesantía y vejez patronal", estado: "cargada_por_confirmar", vigente_hasta: "2030-12-31", falta_desde: "2031-01-01", dias_restantes: 1495, por_confirmar: ["ceav.2027.4_01"],
    cambia: "Cada 1 de enero hasta 2030", publica: "Ya publicada: transitorio segundo del decreto DOF 16/12/2020", carga: "services/tablasFiscales.js → TRANSITORIO_CEAV", mensaje: "Cargada hasta el 31/12/2030, pero hay valores por confirmar." },
  { serie: "imss", nombre: "Cuotas del IMSS por ramo", estado: "ok", vigente_hasta: "2026-12-31", falta_desde: "2027-01-01", por_confirmar: [], cambia: "Cada ejercicio", publica: "Ley del Seguro Social", carga: "services/tablasFiscales.js → IMSS", mensaje: "Cargada y confirmada." },
];
const SAT = { percepciones: [{ clave: "010", texto: "Premios por puntualidad" }, { clave: "029", texto: "Vales de despensa" }, { clave: "038", texto: "Otros ingresos por salarios" }],
  deducciones: [{ clave: "004", texto: "Otros" }], por_omision: { percepcion: "038", descuento: "004" }, disponible: true };
const pendientes = () => VALORES.filter((v) => !estado.confirmadas.has(v.clave));
const faltaEmpresa = () => [...(!(Number(estado.cfg.prima_riesgo) > 0) ? ["Prima de riesgo de trabajo"] : []), ...(!estado.cfg.registro_patronal ? ["Registro patronal"] : [])];
const configuracion = (rol) => ({
  ok: true, configuracion: estado.cfg,
  tablas: { anio: 2026, pendientes: pendientes().map((v) => ({ clave: v.clave, grupo: v.grupo, nombre: v.nombre })), completas: pendientes().length === 0, vencimientos: VENCIMIENTOS.filter((v) => v.estado !== "ok") },
  faltantes: { empresa: { bloquea: faltaEmpresa(), avisos: ["Código postal de expedición"] }, total_personas: 2, personas_bloqueadas: 1,
    empleados: [{ id_empleado: 16, nombre: "Beto Ruiz Salinas de la Garza", puesto: "Almacenista", bloquea: ["Número de seguridad social (NSS de 11 dígitos)"], avisos: ["RFC", "CURP", "Código postal fiscal", "Tipo de contrato (catálogo SAT)"] }] },
  catalogos: { regimen_fiscal: [{ clave: "601", texto: "General de Ley Personas Morales" }, { clave: "626", texto: "Régimen Simplificado de Confianza" }],
    tipo_contrato: [{ clave: "01", texto: "Contrato de trabajo por tiempo indeterminado" }, { clave: "03", texto: "Contrato de trabajo por tiempo determinado" }],
    tipo_regimen: [{ clave: "02", texto: "Sueldos (incluye ingresos del art. 94 LISR)" }], tipo_jornada: [{ clave: "01", texto: "Diurna" }, { clave: "02", texto: "Nocturna" }] },
  puede_cambiar_formal: rol === "dueno", es_admin: false, puede_encender: pendientes().length === 0 && faltaEmpresa().length === 0,
});
const fiscalAna = {
  formal: true, calculado: true, faltantes: [], gravado: 6000, exento: 0, isr_tarifa: 475.67, isr_retenido: 475.67,
  tarifa: { texto: "Tarifa de 15 días derivada de la mensual (÷ 30.4 × 15)", origen: "derivada", dias: 15 }, subsidio: { elegible: false, aplicado: 0, monto_periodo: 264.3, limite_periodo: 5670.72 },
  sbc: { diario: 420.84, origen: "calculado", factor: 1.0521, formula: "$400.00 × 1.0521 (1 + 15 días de aguinaldo/365 + 16 días de vacaciones × 25 %/365, año 3 de servicio)" }, dias_cotizados: 15,
  imss: { obrero: 154.05, obrero_causado: 154.05, obrero_a_cargo_patron: 0, patronal: 1232.42, ramos: [] },
  conceptos: [{ clave: "sueldo", concepto: "Sueldo (días pagados)", importe: 6000, gravado: 6000, exento: 0, regla: "Gravado", sat: { catalogo: "c_TipoPercepcion", clave: "001", texto: "Sueldos, Salarios Rayas y Jornales" } }], avisos: [],
  exenciones_base: { tipo: "uma", texto: "UMA (por omisión)", valor_pago: 117.31 },
  semanas_tiempo_extra: [{ lunes: "2026-11-30", importe: 600, tope: 586.55, exento_previo: 0, exento: 300 }],
  deducciones: [{ clave: "isr", concepto: "ISR retenido", importe: 475.67, sat: { clave: "002" } }, { clave: "imss_obrero", concepto: "IMSS (cuota del trabajador)", importe: 154.05, sat: { clave: "001" } }], otros_pagos: [],
};
const dias = ["2026-12-01", "2026-12-02"].map((fecha) => ({ fecha, estado: "trabajado", min: 480, extra: 0, programado: 480, entrada: "09:00", salida: "17:00", retardo: false }));
const recibos = () => [
  { id: 21, id_empleado: 15, estado: "vigente", envio_estado: null, total_percepciones: 6000, total_descuentos: 629.72, neto: 5370.28, transferencia: 5370.28, efectivo: 0,
    datos: { empleado: { nombre: "Ana Torres", puesto: "Empacadora", periodo_pago: "Quincenal", medio_pago: "Transferencia" }, resumen: { diasPagados: 15, diasRango: 15, diasTrabajados: 13, faltas: 0, retardos: 0, minDobles: 0, minTriples: 0, diario: 40000 }, alertas: [], dias, fiscal: fiscalAna },
    lineas: [
      { clave: "sueldo", concepto: "Sueldo (días pagados)", tipo: "percepcion", cantidad: 15, importe: 6000, importe_sugerido: 6000, editado: 0, origen: "calculo" },
      { clave: "isr", concepto: "ISR retenido", tipo: "descuento", cantidad: null, importe: 475.67, importe_sugerido: 475.67, editado: 0, origen: "calculo", nota: "ISR según tarifa sobre $6,000.00 gravados" },
      { clave: "imss_obrero", concepto: "IMSS (cuota del trabajador)", tipo: "descuento", cantidad: 15, importe: 154.05, importe_sugerido: 154.05, editado: 0, origen: "calculo", nota: "SBC $420.84 × 15 días" },
    ] },
  { id: 22, id_empleado: 16, estado: "vigente", envio_estado: null, total_percepciones: 6000, total_descuentos: 0, neto: 6000, transferencia: 0, efectivo: 6000,
    datos: { empleado: { nombre: "Beto Ruiz", periodo_pago: "Quincenal", medio_pago: "Efectivo" }, resumen: { diasPagados: 15, diasRango: 15, diario: 40000 }, dias,
      alertas: ["Nómina formal: no se calculó el ISR ni el IMSS de esta persona. Falta: Número de seguridad social (NSS de 11 dígitos)."],
      fiscal: { formal: true, calculado: false, faltantes: ["Falta: Número de seguridad social (NSS de 11 dígitos)."] } },
    lineas: [{ clave: "sueldo", concepto: "Sueldo (días pagados)", tipo: "percepcion", cantidad: 15, importe: 6000, importe_sugerido: 6000, editado: 0, origen: "calculo" }] },
];
let rol = "dueno";
async function rutas(ctx, usuario) {
  const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS" };
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace("/api", "");
    if (p.endsWith("/users/verify/token")) return ok({ user: usuario() });
    if (p === "/checador/nomina/fiscal/configuracion") { assert.equal(url.searchParams.get("empresa"), "7"); return ok(configuracion(rol)); }
    if (p === "/checador/nomina/fiscal/configuracion/7" && req.method() === "PUT") {
      const b = req.postDataJSON();
      estado.puts.push(b);
      Object.assign(estado.cfg, b, b.prima_riesgo != null ? { prima_riesgo: Number(b.prima_riesgo) } : {});
      return ok({ ok: true, configuracion: estado.cfg });
    }
    if (p === "/checador/nomina/fiscal/configuracion/7/formal") {
      const b = req.postDataJSON();
      estado.formal.push(b);
      if (b.encender && pendientes().length) return ok({ ok: false, error: "Las tablas fiscales de 2026 tienen valores por confirmar.", codigo: "TABLAS_POR_CONFIRMAR" }, 409);
      estado.cfg.nomina_formal = b.encender ? 1 : 0;
      return ok({ ok: true, nomina_formal: b.encender });
    }
    if (p === "/checador/nomina/fiscal/empleados/16" && req.method() === "GET") {
      return ok({ ok: true, empleado: { id_empleado: 16, id_empresa: 7, nombre: "Beto Ruiz", puesto: "Almacenista", nss: null, rfc: null, curp: null, fecha_ingreso: "2024-01-01", tipo_contrato_texto: "Indeterminado", tipo_jornada_texto: null },
        fiscal: { sdi_manual: null, cp_fiscal: null, tipo_contrato_sat: null, tipo_regimen_sat: null, tipo_jornada_sat: null },
        sugerencias: { tipo_contrato_sat: "01", tipo_jornada_sat: null, tipo_regimen_sat: "02" },
        sdi_ley: { salario_diario: 400, sdi: 420.84, factor: 1.0521, formula: "$400.00 × 1.0521 (1 + 15 días de aguinaldo/365 + 16 días de vacaciones × 25 %/365, año 3 de servicio)" },
        faltantes: { bloquea: ["Número de seguridad social (NSS de 11 dígitos)"], avisos: ["RFC", "CURP", "Código postal fiscal"] }, catalogos: configuracion(rol).catalogos });
    }
    if (p === "/checador/nomina/fiscal/empleados/16" && req.method() === "PUT") { estado.putsPersona.push(req.postDataJSON()); return ok({ ok: true }); }
    if (p === "/checador/nomina/tablas-fiscales" && req.method() === "GET") {
      return ok({ ok: true, anio: 2026, pendientes_anio: pendientes().length, puede_confirmar: usuario().tipo_usuario === "Admin", disponible: true, vencimientos: VENCIMIENTOS,
        revision: { por: "Contadora de Uniline (revisión técnica de nómina 2026)", fuente: "Revisión técnica de nómina 2026, contadora de Uniline, 28/11/2026", fecha: "2026-11-28" },
        valores: [...VALORES.map((v) => ({ ...v, estado_origen: "por_confirmar", estado: estado.confirmadas.has(v.clave) ? "confirmado" : "por_confirmar", confirmacion: estado.confirmadas.has(v.clave) ? { origen: "panel", por: "Equipo ADAMIA", nota: "Cotejado" } : null })), ...VALORES_EXTRA] });
    }
    if (p === "/checador/nomina/tablas-fiscales/confirmar") {
      const b = req.postDataJSON();
      estado.confirmaciones.push(b);
      assert.equal(b.huella, VALORES.find((v) => v.clave === b.clave).huella, "manda la huella que vio");
      estado.confirmadas.add(b.clave);
      return ok({ ok: true });
    }
    if (p === "/checador/nomina/periodos/5") {
      return ok({ ok: true, puede_autorizar: rol === "dueno", sueldos_por_revisar: [], formal_empresa: Boolean(estado.cfg.nomina_formal),
        periodo: { id: 5, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-12-01", fecha_fin: "2026-12-15", estado: "borrador", version: 3, formal: 1, total_neto: 11370.28, total_transferencia: 5370.28, total_efectivo: 6000, creado_por_nombre: "RH" },
        recibos: recibos(),
        fiscal: { isr_tarifa: 475.67, subsidio: 0, isr: 475.67, imss_obrero: 154.05, imss_patronal: 1232.42, obrero_a_cargo_patron: 0, gravado: 6000, exento: 0, sin_calcular: [{ id_empleado: 16, nombre: "Beto Ruiz", faltantes: [] }] } });
    }
    if (p === "/checador/nomina/conceptos" && req.method() === "POST") { estado.conceptos.push(req.postDataJSON()); return ok({ ok: true, id: 9 }, 201); }
    if (p === "/checador/nomina/conceptos") return ok({ ok: true, conceptos: [{ id: 1, nombre: "Despensa", tipo: "percepcion", forma: "fijo", valor: 200, activo: 1, para_todos: 0, asignados: 2, clave_sat: "029", trato_isr: "exento" }], para_todos_disponible: true, sat: SAT });
    if (p === "/checador/nomina/conceptos/9") return ok({ ok: true, concepto: { id: 9, id_empresa: 7, nombre: "Premio de puntualidad", tipo: "percepcion", forma: "fijo", valor: 300, activo: 1, para_todos: 0, clave_sat: "010", trato_isr: "gravado" }, para_todos_disponible: true, sat: SAT, personas: [] });
    return ok([]);
  });
}

// Letra, títulos, botones, degradados y desborde dentro de `raiz` (mismo criterio que verify-prospectos).
async function legible(pagina, raiz, { ancho, nombre, minLetra = 16 }) {
  const r = await pagina.evaluate(({ raiz, minLetra }) => {
    const el = document.querySelector(raiz);
    if (!el) return { falta: true };
    const visibles = [...el.querySelectorAll("*")].filter((n) => n.getClientRects().length && getComputedStyle(n).visibility !== "hidden");
    const textos = visibles.filter((n) => [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) && !n.closest("[data-chico]") && !n.closest(".sr-only"));
    return {
      chicos: textos.filter((n) => parseFloat(getComputedStyle(n).fontSize) < minLetra - 0.01).map((n) => `${n.tagName}:${n.textContent.trim().slice(0, 30)}:${getComputedStyle(n).fontSize}`),
      titulos: [...el.querySelectorAll("h1,h2,h3")].map((h) => getComputedStyle(h).fontWeight),
      botones: [...el.querySelectorAll("button, a[class*='min-h'], input:not([type=checkbox]), select")].filter((b) => b.getClientRects().length).map((b) => [b.textContent.trim().slice(0, 30) || b.id, Math.round(b.getBoundingClientRect().height)]).filter(([, h]) => h < 48),
      degradados: visibles.filter((n) => getComputedStyle(n).backgroundImage.includes("gradient")).length,
      ancho: document.documentElement.scrollWidth,
    };
  }, { raiz, minLetra });
  assert.ok(!r.falta, `${nombre}: no apareció ${raiz}`);
  assert.deepEqual(r.chicos, [], `${nombre}: letra de ${minLetra} px o más`);
  assert.ok(r.titulos.length && r.titulos.every((w) => w === "700"), `${nombre}: títulos en 700 (${r.titulos})`);
  assert.deepEqual(r.botones, [], `${nombre}: botones y campos de 48 px o más`);
  assert.equal(r.degradados, 0, `${nombre}: sin degradados`);
  assert.ok(r.ancho <= ancho, `${nombre}: sin desborde horizontal (${r.ancho} > ${ancho})`);
}

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch { /* arrancando */ } if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const dueno = () => ({ id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Dueño", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Empacadora" }] });
  const admin = () => ({ id_usuario: 2, tipo_usuario: "Admin", nombre: "Equipo ADAMIA", empresas: [], empresas_detalle: [] });

  for (const [ancho, alto] of [[1440, 900], [390, 844]]) {
    const sufijo = ancho === 390 ? "-390" : "";
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX" });
    await ctx.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
    await rutas(ctx, dueno);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errores.push(e.message));

    // 1) Configuración apagada: pestaña, por qué no se enciende y «Lo que falta».
    await page.goto(base + "/panel/nomina/configuracion", { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { name: "Manejar nómina formal" }).waitFor({ timeout: 20000 });
    // (01/12/2026) Sin pestañas: «Configuración» (grupo Nómina) es la entrada activa del menú lateral.
    if (ancho >= 1024) assert.equal((await page.locator('[data-sidebar="menu-button"][aria-current="page"]').innerText()).trim(), "Configuración de nómina", "entrada Configuración › Nómina › Configuración de nómina activa");
    const raiz = page.locator("[data-pagina=configuracion-nomina]");
    if (ancho === 1440) {
      await raiz.getByText("Apagada", { exact: true }).waitFor();
      await raiz.getByText("Todavía no se puede encender").waitFor();
      await raiz.getByText(/tienen 3 valores por confirmar/).waitFor();
      await raiz.getByText("Falta en la empresa: Registro patronal.").waitFor();
      assert.equal(await page.getByRole("button", { name: "Encender nómina formal" }).isDisabled(), true, "no se enciende con pendientes");
    }
    // (01/12/2026, homologación: docs/homologacion.md) La configuración ya no son tarjetas azul-gris de 16–17 px: secciones
    // planas a todo el ancho, 13 px, botones y campos de 36 px (scripts/lib/estandarNomina.mjs).
    await revisarEstandarNomina(page, `configuración ${ancho}`, "[data-pagina=configuracion-nomina]");
    await captura(page, `nomina-formal-configuracion${sufijo}`);
    if (ancho === 1440) {
      assert.equal(await page.getByRole("button", { name: "Guardar datos de la empresa" }).isDisabled(), true, "sin cambios no guarda");
      await page.getByLabel("Registro patronal (IMSS)").fill("Y5412345101");
      await page.getByLabel("Prima de riesgo de trabajo (%)").fill("0.54355");
      await page.getByLabel("Régimen fiscal").selectOption("601");
      await page.getByRole("button", { name: "Guardar datos de la empresa" }).click();
      await page.getByText("Datos fiscales guardados.").waitFor();
      assert.deepEqual(estado.puts[0], { registro_patronal: "Y5412345101", prima_riesgo: "0.54355", regimen_fiscal: "601" }, "solo lo que cambió");
      await raiz.getByText("Falta en la empresa: Registro patronal.").waitFor({ state: "detached" });
      // (28/11/2026) «Exenciones con»: UMA por omisión, se cambia a salario mínimo y se guarda sola.
      const exenciones = raiz.locator("[data-exenciones]");
      assert.equal(await exenciones.getByLabel("Exenciones con").inputValue(), "uma");
      await exenciones.locator("[data-postura=salario_minimo]").getByText(/art\. 93 de la LISR/).waitFor();
      assert.equal(await exenciones.getByRole("button", { name: "Guardar exenciones" }).isDisabled(), true, "sin cambios no guarda");
      await exenciones.getByLabel("Exenciones con").selectOption("salario_minimo");
      await exenciones.getByRole("button", { name: "Guardar exenciones" }).click();
      await page.getByText(/Base de las exenciones guardada/).waitFor();
      assert.deepEqual(estado.puts.at(-1), { base_exenciones: "salario_minimo" });
      await raiz.locator("[data-vencimientos]").getByText(/Salario mínimo: falta desde el 01\/01\/2027/).waitFor();
      estado.cfg.base_exenciones = "uma";
    }
    // «Lo que falta»: la persona y su página.
    // (01/12/2026) Las personas van en una tabla del estándar: lo que bloquea en su columna y «Completar datos» a la derecha.
    const persona = raiz.locator("[data-persona='16']");
    await persona.getByText(/Número de seguridad social/).first().waitFor();
    await raiz.getByRole("columnheader", { name: "Bloquea el cálculo" }).waitFor();
    await persona.getByRole("link", { name: "Completar datos" }).click();
    await page.waitForURL("**/panel/nomina/configuracion/personas/16");

    // 2) Datos fiscales de la persona.
    await page.getByRole("heading", { name: "Beto Ruiz" }).waitFor({ timeout: 20000 });
    await page.getByText("Sin esto no se le puede calcular el ISR ni el IMSS").waitFor();
    assert.match(await page.locator("[data-sdi-ley]").innerText(), /\$420\.84/);
    // (01/12/2026, homologación) Ya es un formulario a página completa del estándar (docs/estandar-editar.md): 13 px,
    // campos y botones de 36 px, la barra de Guardar pegada abajo.
    await revisarEstandarNomina(page, `persona ${ancho}`, "[data-pagina=datos-fiscales-persona]");
    await page.locator("[data-pagina=datos-fiscales-persona] [data-barra-formulario]").waitFor();
    await captura(page, `nomina-formal-persona${sufijo}`);
    if (ancho === 1440) {
      await page.getByRole("button", { name: "Usar la sugerida: 01" }).click();
      assert.equal(await page.getByLabel("Tipo de contrato").inputValue(), "01");
      await page.getByLabel("Código postal fiscal").fill("06600");
      await page.getByRole("button", { name: "Guardar datos fiscales" }).click();
      await page.getByText(/Datos fiscales guardados\. Recalcula/).waitFor();
      assert.deepEqual(estado.putsPersona[0], { cp_fiscal: "06600", tipo_contrato_sat: "01" });
    }
    await ctx.close();

    // 3) Tablas fiscales: el admin ve vigencia, fuente y estado, y confirma.
    const ca = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX" });
    await ca.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    await rutas(ca, admin);
    const pa = await ca.newPage();
    pa.on("pageerror", (e) => errores.push(e.message));
    await pa.goto(base + "/dashboard/tablas-fiscales", { waitUntil: "domcontentloaded" });
    await pa.getByRole("heading", { name: "Tablas fiscales de la nómina" }).waitFor({ timeout: 20000 });
    const uma = pa.locator("[data-valor='uma.2026']");
    await uma.getByText("Vigencia: 01/02/2026 al 31/01/2027").waitFor();
    await uma.getByText(/Fuente \(INEGI \/ DOF\)/).waitFor();
    if (ancho === 1440) {
      await pa.getByText("3 valores de 2026 por confirmar").waitFor();
      await pa.locator("[data-valor='ceav.2026.2_00']").getByText(/No se encontró en fuentes públicas/).waitFor();
      // Revisión de la contadora: confirmado desde el código, avisos de vencimiento, años futuros y procedimiento anual.
      await pa.locator("[data-valor='subsidio.2026'] [data-confirmacion=codigo]").getByText("Confirmado por Contadora de Uniline (revisión técnica de nómina 2026) el 28/11/2026 · Revisión técnica de nómina 2026, contadora de Uniline, 28/11/2026").waitFor();
      const venc = pa.locator("[data-vencimiento=salario_minimo]");
      await venc.getByText("Por vencer", { exact: true }).waitFor();
      await venc.getByText(/Falta desde el 01\/01\/2027/).waitFor();
      await pa.locator("[data-vencimiento=ceav]").getByText("Cargada, por confirmar", { exact: true }).waitFor();
      assert.equal(await pa.locator("[data-vencimiento=imss]").count(), 0, "lo que está al día no se avisa");
      const futuros = pa.locator("[data-futuros]");
      await futuros.getByText("Años futuros ya cargados (1 tabla, 1 por confirmar)").waitFor();
      assert.equal(await pa.locator("[data-valor='ceav.2027.4_01']").isVisible(), false, "los años futuros van plegados");
      await futuros.getByText(/Años futuros ya cargados/).click();
      await pa.locator("[data-valor='ceav.2027.4_01']").getByText("8.603 %").waitFor();
      await pa.locator("[data-procedimiento]").getByText(/Salario mínimo · Cada 1 de enero/).waitFor();
    }
    // (01/12/2026) Sus secciones (TarjetaAdamia, pieza compartida ya homologada) llevan título de 15 px y subtítulo de 13 px
    // del estándar: aquí basta con 13 px o más.
    await legible(pa, "[data-pagina=tablas-fiscales]", { ancho, nombre: `tablas ${ancho}`, minLetra: 13 });
    await captura(pa, `nomina-formal-tablas${sufijo}`);
    if (ancho === 1440) {
      await uma.getByLabel("Nota (opcional)").fill("Cotejado contra el DOF");
      for (const v of VALORES) {
        await pa.getByRole("button", { name: `Confirmar ${v.nombre}` }).click();
        await pa.locator(`[data-valor='${v.clave}']`).getByText("Confirmado", { exact: true }).waitFor();
      }
      assert.deepEqual(estado.confirmaciones[0], { clave: "uma.2026", huella: VALORES[0].huella, nota: "Cotejado contra el DOF" });
      await pa.getByText("Las tablas de 2026 están confirmadas").waitFor();
    }
    await ca.close();

    // 4) Encender (confirmación en la página) y una nómina formal.
    const cd = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX" });
    await cd.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
    await rutas(cd, dueno);
    const pd = await cd.newPage();
    pd.on("pageerror", (e) => errores.push(e.message));
    if (ancho === 1440) {
      await pd.goto(base + "/panel/nomina/configuracion", { waitUntil: "domcontentloaded" });
      await pd.getByRole("button", { name: "Encender nómina formal" }).click();
      await pd.getByText("¿Encender la nómina formal?").waitFor();
      assert.equal(await pd.getByRole("dialog").count(), 0, "se confirma en la página, no en una ventana");
      await pd.getByRole("button", { name: "Sí, encender" }).click();
      await pd.getByText("Encendida", { exact: true }).waitFor();
      assert.deepEqual(estado.formal.at(-1), { encender: true });
    }
    await pd.goto(base + "/panel/nomina/5", { waitUntil: "domcontentloaded" });
    const formal = pd.locator("[data-nomina-formal]");
    await formal.getByText("Nómina formal: lleva ISR e IMSS").waitFor({ timeout: 20000 });
    for (const t of ["ISR retenido", "$475.67", "IMSS a cargo del patrón", "$1,232.42", "Pre-nómina, no timbrada"]) await formal.getByText(t, { exact: true }).first().waitFor();
    await formal.getByText(/Sin ISR ni IMSS .*Beto Ruiz/).waitFor();
    await captura(pd, `nomina-formal-detalle${sufijo}`);
    // El recibo de Ana: ISR e IMSS de solo lectura y el desglose. (29/11/2026) La tabla de asistencia y pago quedó en su
    // pestaña; la vista principal del detalle es la prenómina.
    await pd.getByRole("tab", { name: "Asistencia y pago" }).click();
    await pd.getByRole("button", { name: "Ver asistencia de Ana Torres" }).click();
    await pd.getByRole("button", { name: "Revisar recibo y ajustar importes" }).click();
    const desglose = pd.locator("[data-desglose-fiscal=calculado]");
    await desglose.waitFor();
    assert.equal(await pd.getByLabel("Importe de ISR retenido").count(), 0, "el ISR no se edita a mano");
    assert.equal(await pd.getByLabel("Importe de IMSS (cuota del trabajador)").count(), 0, "el IMSS no se edita a mano");
    assert.equal(await pd.getByLabel("Importe de Sueldo (días pagados)").count(), 1, "el sueldo sí");
    await pd.getByText("Se calcula solo con la nómina formal: cambia los renglones de los que sale.").first().waitFor();
    for (const [k, v] of [["isr", "$475.67"], ["imss", "$154.05"], ["patronal", "$1,232.42"], ["gravado", "$6,000.00"]]) {
      assert.ok((await desglose.locator(`[data-fila-fiscal=${k}]`).innerText()).includes(v), `${k} = ${v}`);
    }
    await desglose.getByText("Pre-nómina, no timbrada").waitFor();
    // (28/11/2026) Base de las exenciones, clave SAT por concepto, tope por semana y claves de las deducciones.
    assert.match(await desglose.locator("[data-base-exenciones]").innerText(), /UMA \(por omisión\), \$117\.31 diarios/);
    assert.match(await desglose.locator("[data-concepto-fiscal=sueldo]").innerText(), /^001/);
    await desglose.locator("[data-semanas-extra]").getByText("Semana del 30/11/2026").waitFor();
    assert.match(await desglose.locator("[data-claves-sat]").innerText(), /ISR retenido 002 · IMSS \(cuota del trabajador\) 001/);
    await dormir(300);
    await legible(pd, "[data-desglose-fiscal=calculado]", { ancho, nombre: `desglose ${ancho}` });
    await captura(pd, `nomina-formal-recibo${sufijo}`);
    // Sin desborde del documento en celular con el recibo abierto.
    assert.ok(await pd.evaluate((w) => document.documentElement.scrollWidth <= w, ancho), `sin desborde ${ancho}`);
    // (28/11/2026, H-06) Bonos: la clave SAT en la lista y en el formulario (lista con buscador) con «Para el ISR».
    await pd.goto(base + "/panel/nomina/bonos", { waitUntil: "domcontentloaded" });
    await pd.locator("[data-clave-sat='1']").getByText("029 · Vales de despensa · Exento según la ley").waitFor({ timeout: 20000 });
    if (ancho === 1440) {
      await pd.getByRole("button", { name: "Nuevo bono o descuento" }).click();
      const dlg = pd.getByRole("dialog", { name: "Nuevo bono o descuento" });
      await dlg.getByLabel("Nombre").fill("Premio de puntualidad");
      await dlg.getByRole("combobox", { name: /Clave SAT/ }).click();
      // La lista con buscador dentro de la ventana: se puede ESCRIBIR en el buscador (el menú vive dentro de la ventana).
      await pd.keyboard.type("puntual");
      const menu = pd.locator("[data-lista-buscador-menu]");
      assert.equal(await menu.getByRole("searchbox").inputValue(), "puntual", "el buscador recibe lo que se escribe");
      assert.deepEqual(await menu.locator("[role=option]").allInnerTexts(), ["010 · Premios por puntualidad"]);
      await menu.locator("[role=option]").first().click();
      await menu.waitFor({ state: "detached" });
      await dlg.getByLabel("Para el ISR").selectOption("exento");
      await dlg.getByText(/Márcalo exento solo si tu contador lo confirma/).waitFor();
      await dlg.getByRole("button", { name: "Guardar" }).click();
      await pd.waitForURL("**/panel/nomina/bonos/9");
      assert.deepEqual([estado.conceptos[0].clave_sat, estado.conceptos[0].trato_isr], ["010", "exento"]);
      await pd.locator("[data-clave-sat-detalle]").getByText(/010 · Premios por puntualidad · Gravado/).waitFor();
    }
    await captura(pd, `nomina-formal-bonos${sufijo}`);
    await cd.close();
  }

  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK nómina formal: configuración (apagada, motivos, datos de la empresa, «Exenciones con», lo que falta, tablas por actualizar), datos fiscales de la persona, tablas fiscales con fuente, confirmación por huella y desde el código, avisos de vencimiento y años futuros, encender en la página, desglose del recibo (base, claves SAT, semanas) y clave SAT de los bonos a 1440 y 390");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
