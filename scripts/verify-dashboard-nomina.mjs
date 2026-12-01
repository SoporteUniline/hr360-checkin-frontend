// Verificación en navegador del dashboard de nómina y la prenómina (docs/nomina/dashboard.md) con el backend simulado,
// a 1920, 1366 y 390 px (estilo ADAMIA, reglas de scripts/lib/reglasDiseno.mjs):
//  1) /panel/nomina es el Resumen: 5 tarjetas (costo con variación, neto con personas, ISR, IMSS, timbrados «de N» con
//     saldo «—»), la gráfica de 12 periodos con valor al pasar el mouse y con el teclado y «Ver como tabla».
//  2) Picar un departamento vuelve a pedir el resumen con ?departamento= y filtra TODO; aparece «Filtrado: X · Ver todos»;
//     «Ver todos» lo quita. Mes y Año piden su vista.
//  3) «Antes de autorizar»: lo que bloquea (autorizar / timbrar) y lo que hay que revisar, cada uno con su enlace.
//  4) «Ver prenómina» → /panel/nomina/12: totales, buscador sin acentos, filtro por departamento, ?filtro= desde el
//     aviso, picar una persona abre su recibo; «Autorizar y timbrar» abre la confirmación de siempre (?paso=autorizar).
// (01/12/2026, homologación: docs/homologacion.md, «Tableros») Las 5 tarjetas son una fila compacta de cifras
// (FranjaCifras: una línea en escritorio, 2 columnas en celular), las secciones son planas y la prenómina usa la tabla del
// estándar con la BarraTabla arriba; las medidas se revisan con scripts/lib/estandarNomina.mjs (13 px, botones de 36 px).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-dashboard-nomina.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import { revisarEstandarNomina } from "./lib/estandarNomina.mjs";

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

// ── Backend simulado (como el mockup: 42 personas, 5 departamentos, 12 quincenas) ─────────────────────────────────────
const DEPTOS = [
  { nombre: "Producción", costo: 312000, personas: 18 }, { nombre: "Ventas", costo: 168000, personas: 9 }, { nombre: "Administración", costo: 121000, personas: 7 },
  { nombre: "Almacén", costo: 74000, personas: 5 }, { nombre: "Sistemas", costo: 66000, personas: 3 },
];
const TOTAL = 741000;
const VALORES = [690, 702, 698, 712, 705, 720, 731, 728, 735, 740, 726, 741];
const ETIQ = ["1ª jun", "2ª jun", "1ª jul", "2ª jul", "1ª ago", "2ª ago", "1ª sep", "2ª sep", "1ª oct", "2ª oct", "1ª nov", "2ª nov"];
let pedidos = [];
function resumen(url) {
  const vista = url.searchParams.get("vista") || "periodo";
  const depto = url.searchParams.get("departamento");
  pedidos.push({ vista, depto });
  const d = DEPTOS.find((x) => x.nombre === depto);
  const f = d ? d.costo / TOTAL : 1;
  const costo = Math.round(TOTAL * f);
  const personas = d ? d.personas : 42;
  const tendencia = VALORES.map((v, i) => ({ clave: String(i + 1), etiqueta: vista === "mes" ? ["dic 25", "ene 26", "feb 26", "mar 26", "abr 26", "may 26", "jun 26", "jul 26", "ago 26", "sep 26", "oct 26", "nov 26"][i] : ETIQ[i],
    texto: vista === "mes" ? `Mes ${i + 1}` : `Quincena ${ETIQ[i]}`, recibos: personas, neto: Math.round(v * 1000 * 0.78 * f), impuestos: Math.round(v * 1000 * 0.18 * f), costo: Math.round(v * 1000 * f), actual: i === 11 }));
  return {
    ok: true, vacio: false, vista, departamento: depto,
    referencia: { id: 12, periodicidad: "Quincenal", fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30", estado: "borrador", formal: 1, texto: "Quincena del 16 al 30 de noviembre" },
    alcance: { texto: vista === "mes" ? "Noviembre de 2026" : vista === "anio" ? "Año 2026" : "Quincena del 16 al 30 de noviembre", periodos: 1 },
    tarjetas: { costo, costo_base: "percepciones_e_imss_patronal", percepciones: Math.round(costo * 0.91), imss_patronal: Math.round(costo * 0.09), neto: Math.round(costo * 0.78), isr: Math.round(costo * 0.09), imss_obrero: Math.round(costo * 0.02), imss: Math.round(costo * 0.11), prestamos: 3250, otros_descuentos: 0,
      recibos: personas, recibos_formales: personas, personas,
      composicion: [{ clave: "neto", texto: "Neto a empleados", importe: costo * 0.78, porcentaje: 78 }, { clave: "isr", texto: "ISR", importe: costo * 0.09, porcentaje: 9 }, { clave: "imss", texto: "IMSS", importe: costo * 0.09, porcentaje: 9 }, { clave: "prestamos_otros", texto: "Préstamos y otros", importe: costo * 0.04, porcentaje: 4 }],
      horas_extra: { horas: 64, importe: 9840 }, variacion: { porcentaje: 2.1, contra: "quincena anterior", anterior: Math.round(costo / 1.021) },
      timbrado: { disponible: true, timbrados: 0, recibos: personas, saldo: null } },
    horas_extra: { horas: d ? 12 : 64, importe: d ? 1840 : 9840, personas: d ? 2 : 7 },
    prestamos: { activos: 5, saldo: 12000, descuento: 3250, personas: 5 },
    tendencia,
    departamentos: DEPTOS.map((x) => ({ nombre: x.nombre, costo: x.costo, neto: Math.round(x.costo * 0.78), personas: x.personas })),
    antes_de_autorizar: {
      periodo: { id: 12, estado: "borrador" }, anterior: { id: 11, texto: "Quincena del 1 al 15 de noviembre" },
      bloquea: [{ clave: "persona_rfc", nivel: "bloquea", bloquea: "timbrar", texto: "3 personas sin RFC válido", personas: [{ id_empleado: 1, nombre: "Persona Uno Demo" }], enlace: { href: "/panel/empleados", texto: "Abrir la ficha" } },
        { clave: "sin_isr_imss", nivel: "bloquea", bloquea: "autorizar", texto: "1 persona sin ISR ni IMSS (faltan datos fiscales)", personas: [{ id_empleado: 3, nombre: "Persona Tres Demo" }], enlace: { href: "/panel/nomina/configuracion", texto: "Completar datos fiscales" } }],
      revisar: [{ clave: "cambio_15", nivel: "revisar", texto: "2 sueldos cambiaron más de 15 % contra la nómina anterior", personas: [{ id_empleado: 2, nombre: "Persona Dos Demo" }], enlace: { href: "/panel/nomina/12?filtro=cambios", texto: "Ver en la prenómina" } }],
      listo: [{ clave: "incidencias_listo", nivel: "listo", texto: "Incidencias del periodo aplicadas", personas: [], enlace: { href: "/panel/incidencias", texto: "Centro de incidencias" } }],
      info: [],
    },
  };
}
const recibo = (id, idEmp, nombre, neto) => ({ id, id_empleado: idEmp, estado: "vigente", envio_estado: null, transferencia_editada: null, total_percepciones: neto, total_descuentos: 0, neto, transferencia: 0, efectivo: neto,
  datos: { empleado: { nombre, puesto: "Operador", medio_pago: "Efectivo" }, resumen: { diasPagados: 15, diasRango: 15, diasTrabajados: 13, faltas: 0, retardos: 0, minDobles: 0, minTriples: 0 }, alertas: [], dias: [] },
  lineas: [{ clave: "sueldo", concepto: "Sueldo (días pagados)", tipo: "percepcion", cantidad: 15, importe: neto, importe_sugerido: neto, editado: 0, origen: "calculo" }] });
const detalle = () => ({ ok: true, puede_autorizar: true, sueldos_por_revisar: [], formal_empresa: false, fiscal: null,
  periodo: { id: 12, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30", estado: "borrador", version: 3, formal: 0, total_neto: 17400, total_transferencia: 0, total_efectivo: 17400, creado_por_nombre: "RH" },
  recibos: [recibo(1021, 1, "José Ángel Núñez", 5300), recibo(1022, 2, "Persona Dos Demo", 7100), recibo(1023, 3, "Persona Tres Demo", 5000)] });
const prenomina = () => ({ ok: true, periodo: { id: 12, estado: "borrador", texto: "Quincena del 16 al 30 de noviembre" }, anterior: { id: 11, texto: "Quincena del 1 al 15 de noviembre" },
  totales: { personas: 3, percepciones: 19000, deducciones: 150, isr: 1100, imss: 350, imss_patronal: 2700, neto: 17400, con_avisos: 2 },
  departamentos: ["Producción", "Ventas"],
  filas: [
    { id_recibo: 1021, id_empleado: 1, nombre: "José Ángel Núñez", puesto: "Operador", departamento: "Producción", percepciones: 6000, deducciones: 150, isr: 400, imss: 150, imss_patronal: 1200, neto: 5300, anterior_neto: 5350, diferencia: -50, cambio: 0, cambio_grande: false, nuevo: false, avisos: [] },
    { id_recibo: 1022, id_empleado: 2, nombre: "Persona Dos Demo", puesto: "Supervisor", departamento: "Producción", percepciones: 8000, deducciones: 0, isr: 700, imss: 200, imss_patronal: 1500, neto: 7100, anterior_neto: 5500, diferencia: 1600, cambio: 33.3, cambio_grande: true, nuevo: false, avisos: ["Sus percepciones cambiaron +33.3 % contra la nómina anterior."] },
    { id_recibo: 1023, id_empleado: 3, nombre: "Persona Tres Demo", puesto: "Vendedora", departamento: "Ventas", percepciones: 5000, deducciones: 0, isr: 0, imss: 0, imss_patronal: 0, neto: 5000, anterior_neto: null, diferencia: null, cambio: null, cambio_grande: false, nuevo: true, avisos: ["Sin ISR ni IMSS: le faltan datos fiscales.", "No estaba en la nómina anterior (persona nueva o cambió de periodo)."] },
  ] });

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
    if (p === "/checador/nomina/resumen") { assert.equal(url.searchParams.get("empresa"), "7"); await dormir(120); return ok(resumen(url)); }
    if (p === "/checador/nomina/periodos/12") return ok(detalle());
    if (p === "/checador/nomina/periodos/12/prenomina") return ok(prenomina());
    if (p === "/checador/nomina/conceptos") return ok({ ok: true, conceptos: [] });
    return ok([]);
  });
}

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch { /* arrancando */ } if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const rh = () => ({ id_usuario: 1, tipo_usuario: "Recruiter", nombre: "RH Prueba", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Empacadora" }] });
  for (const [ancho, alto] of [[1920, 1400], [1366, 900], [390, 844]]) {
    const movil = ancho < 1024;
    const sufijo = `-${ancho}`;
    pedidos = [];
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX", hasTouch: movil });
    await ctx.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
    await rutas(ctx, rh);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));

    // 1) Resumen: la entrada del módulo, pestaña «Resumen» primero.
    await page.goto(base + "/panel/nomina", { waitUntil: "domcontentloaded" });
    const vista = page.locator("[data-dashboard-cargado]");
    await vista.waitFor({ timeout: 60000 });
    // (01/12/2026) Sin pestañas: las secciones de Nómina están en el menú lateral y «Resumen» es la entrada activa.
    assert.equal(await page.locator("[data-seccion-nomina]").getAttribute("data-seccion-nomina"), "resumen");
    assert.equal(await page.getByRole("navigation", { name: "Secciones de nómina" }).count(), 0, "sin barra de pestañas");
    if (!movil) {
      const activa = page.locator('[data-sidebar="menu-button"][aria-current="page"]');
      await activa.first().waitFor();
      assert.deepEqual((await activa.allInnerTexts()).map((t) => t.trim()), ["Resumen"]);
    }
    await page.getByRole("heading", { level: 1, name: "Nómina" }).waitFor();
    await page.getByText("Quincena del 16 al 30 de noviembre · 42 personas · Todos los departamentos").waitFor();
    const tarjeta = (k) => page.locator(`[data-tarjeta-resumen=${k}]`);
    assert.equal(await page.locator("[data-tarjeta-resumen]").count(), 5);
    assert.match(await tarjeta("costo").innerText(), /\$741,000[\s\S]*▲ 2\.1 % vs\. quincena anterior/);
    assert.match(await tarjeta("neto").innerText(), /\$577,980[\s\S]*A 42 personas/);
    assert.match(await tarjeta("isr").innerText(), /ISR retenido[\s\S]*\$66,690/);
    assert.match(await tarjeta("imss").innerText(), /IMSS \(trabajador \+ patrón\)/);
    assert.match(await tarjeta("timbrados").innerText(), /0\s*de 42[\s\S]*Saldo: —/);
    // Celular: dos columnas; escritorio (≥ 1024): una sola línea (flex).
    const franja = await page.locator("[data-tarjetas]").evaluate((el) => ({ display: getComputedStyle(el).display, columnas: getComputedStyle(el).gridTemplateColumns.split(" ").length }));
    if (movil) assert.equal(franja.columnas, 2, `columnas de cifras a ${ancho}`);
    else assert.equal(franja.display, "flex", `cifras en una línea a ${ancho}`);

    // Gráfica: 12 barras, detalle al pasar el mouse (o tocar) y con el teclado, y la tabla.
    const grafica = page.locator("[data-grafica-costo]");
    assert.equal(await grafica.locator("[data-barra-periodo]").count(), 12);
    const ultima = grafica.locator("[data-barra-periodo='12']");
    await ultima.scrollIntoViewIfNeeded();
    if (movil) await ultima.tap(); else await ultima.hover();
    const tip = page.locator("[data-tooltip-costo]");
    await tip.waitFor();
    assert.match(await tip.innerText(), /Quincena 2ª nov[\s\S]*Neto: \$577,980[\s\S]*Impuestos y cuotas: \$133,380[\s\S]*Costo para la empresa: \$741,000/);
    await page.mouse.move(0, 0);
    await grafica.locator("[data-barra-periodo='1']").focus();
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("data-barra-periodo")), "2", "las flechas pasan de barra");
    assert.match(await page.locator("[data-tooltip-costo]").innerText(), /2ª jun/);
    assert.match(await grafica.locator("[data-barra-periodo='2']").getAttribute("aria-label"), /neto \$547,560/);
    await grafica.getByText("Ver como tabla").click();
    assert.equal(await grafica.locator("details tbody tr").count(), 12);
    await grafica.getByText("Ver como tabla").click();
    if (movil) {
      const scroll = await grafica.locator("[data-desplazable]").evaluate((el) => el.scrollWidth > el.clientWidth);
      assert.ok(scroll, "en celular la gráfica se desplaza a lo ancho");
    }

    // «Antes de autorizar»: cada aviso con su enlace a dónde se arregla.
    const antes = page.locator("[data-seccion=antes]");
    assert.equal(await antes.locator("[data-aviso]").count(), 4);
    assert.match(await antes.locator("[data-aviso]").first().innerText(), /3 personas sin RFC válido[\s\S]*Bloquea timbrar/);
    await antes.getByText("Bloquea autorizar").waitFor();
    await antes.getByText("Revisar", { exact: true }).waitFor();
    await antes.getByText("Listo", { exact: true }).waitFor();
    const hrefs = await antes.locator("[data-enlace-aviso]").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
    assert.deepEqual(hrefs, ["/panel/empleados", "/panel/nomina/configuracion", "/panel/nomina/12?filtro=cambios", "/panel/incidencias"]);
    assert.equal(await page.locator("[data-ver-prenomina]").getAttribute("href"), "/panel/nomina/12");
    assert.equal(await page.locator("[data-autorizar-timbrar]").getAttribute("href"), "/panel/nomina/12?paso=autorizar");
    await revisarEstandarNomina(page, `dashboard ${ancho}`, "[data-vista=dashboard-nomina]");
    await captura(page, `dashboard${sufijo}`);

    // 2) Picar un departamento filtra todo; «Filtrado: X · Ver todos».
    await page.locator("[data-depto='Ventas']").click();
    await page.locator("[data-filtrado]").getByText("Filtrado:").waitFor();
    assert.match(await page.locator("[data-filtrado]").innerText(), /Filtrado: Ventas\s*·\s*Ver todos/);
    await page.waitForFunction(() => /\$168,000/.test(document.querySelector("[data-tarjeta-resumen=costo]")?.innerText ?? ""));
    assert.deepEqual(pedidos.at(-1), { vista: "periodo", depto: "Ventas" }, "se pide el resumen del departamento");
    assert.equal(await page.locator("[data-depto='Ventas']").getAttribute("aria-pressed"), "true");
    assert.match(await tarjeta("neto").innerText(), /A 9 personas/);
    await page.getByText("Quincena del 16 al 30 de noviembre · 9 personas · Filtrado: Ventas").waitFor();
    assert.match(await page.locator("[data-horas-extra]").innerText(), /12 h[\s\S]*2 personas/);
    assert.match(await grafica.locator("[data-barra-periodo='12']").getAttribute("aria-label"), /costo \$168,000/, "la gráfica también se filtra");
    await captura(page, `dashboard-filtrado${sufijo}`);
    await page.locator("[data-ver-todos]").click();
    await page.waitForFunction(() => !document.querySelector("[data-filtrado]") && /\$741,000/.test(document.querySelector("[data-tarjeta-resumen=costo]")?.innerText ?? ""));
    // (sin filtro, SWR muestra el resumen que ya tenía: no hace falta pedirlo de nuevo)
    // Picar el mismo otra vez también lo quita.
    await page.locator("[data-depto='Almacén']").click();
    await page.locator("[data-filtrado]").waitFor();
    await page.locator("[data-depto='Almacén']").click();
    await page.waitForFunction(() => !document.querySelector("[data-filtrado]"));
    // Mes y Año.
    await page.getByRole("tab", { name: "Mes" }).click();
    await grafica.getByText("Costo de nómina · últimos 12 meses").waitFor();
    await page.getByText(/^Noviembre de 2026 · 42 personas/).waitFor();
    await page.getByRole("tab", { name: "Año" }).click();
    await page.getByText(/^Año 2026 · 42 personas/).waitFor();
    assert.deepEqual(pedidos.slice(-2).map((x) => x.vista), ["mes", "anio"]);

    // 3) Ver prenómina: totales, buscador, departamento y abrir el recibo.
    await page.locator("[data-ver-prenomina]").click();
    await page.waitForURL("**/panel/nomina/12");
    const pre = page.locator("[data-prenomina]");
    await pre.waitFor({ timeout: 30000 });
    assert.equal(await page.getByRole("tab", { name: "Prenómina" }).getAttribute("aria-selected"), "true", "la prenómina es la vista principal");
    assert.match(await pre.locator("[data-total=neto]").innerText(), /\$17,400\.00/);
    assert.match(await pre.locator("[data-total=isr]").innerText(), /\$1,100\.00/);
    const filas = () => pre.locator(movil ? "[data-lista-prenomina] [data-fila-prenomina]" : "[data-tabla-prenomina] [data-fila-prenomina]");
    assert.equal(await filas().count(), 3);
    if (!movil) {
      const beto = await pre.locator("[data-tabla-prenomina] [data-fila-prenomina='2']").innerText();
      assert.match(beto, /\$8,000\.00[\s\S]*\$700\.00[\s\S]*\$200\.00[\s\S]*\$7,100\.00[\s\S]*\+\$1,600\.00[\s\S]*\+33\.3 %[\s\S]*cambiaron/);
      assert.match(await pre.locator("[data-tabla-prenomina] [data-fila-prenomina='3']").innerText(), /Nueva/);
    }
    await pre.locator("[data-buscar-prenomina]").fill("jose angel");
    assert.equal(await filas().count(), 1, "el buscador no distingue acentos");
    await pre.locator("[data-buscar-prenomina]").fill("");
    await pre.locator("[data-depto-prenomina]").selectOption("Ventas");
    assert.equal(await filas().count(), 1);
    assert.match(await pre.locator("[data-total=personas]").innerText(), /1/);
    await pre.locator("[data-depto-prenomina]").selectOption("");
    await revisarEstandarNomina(page, `prenómina ${ancho}`, "[data-prenomina]");
    if (!movil) await pre.locator("[data-barra-tabla] [data-rango]").getByText("1–3 de 3").waitFor();
    await captura(page, `prenomina${sufijo}`);
    await filas().first().click();
    await page.getByRole("dialog").getByText("José Ángel Núñez").first().waitFor({ timeout: 15000 });
    await page.keyboard.press("Escape");

    // 4) Desde «Antes de autorizar»: ?filtro=cambios; y «Autorizar y timbrar» abre la confirmación de siempre.
    await page.goto(base + "/panel/nomina/12?filtro=cambios", { waitUntil: "domcontentloaded" });
    await pre.waitFor({ timeout: 30000 });
    await pre.locator("[data-filtro-activo=cambios]").waitFor();
    assert.equal(await filas().count(), 1);
    await pre.locator("[data-filtro-activo=cambios]").click();
    assert.equal(await filas().count(), 3);
    await page.goto(base + "/panel/nomina/12?paso=autorizar", { waitUntil: "domcontentloaded" });
    await page.getByRole("dialog").getByText("Enviar a autorizar").first().waitFor({ timeout: 30000 });
    await captura(page, `autorizar${sufijo}`);
    await ctx.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("verify-dashboard-nomina: OK (1920, 1366 y 390)");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { /* ya terminó */ }
  if (!exito) process.exitCode = 1;
}
