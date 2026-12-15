// Verificación en navegador del Reporte de horas (backend simulado, nada sale a internet).
// Uso: npm run build && node scripts/verify-reporte-horas.mjs   (CAPTURAS=<carpeta> guarda capturas)
// (29/11/2026) Rediseño ADAMIA (mockup «ReporteHoras»): sin «Generar reporte», el reporte se actualiza solo al cambiar un
// filtro (300 ms, una sola petición, la respuesta vieja no pisa a la nueva), seis tarjetas, resumen por persona con
// buscador, filtros rápidos y TOTAL, hoja día por día en acordeón, «PDF de su hoja», reglas de la LFT en un <details>,
// y el Excel y el PDF IGUALES a los de la pantalla anterior (scripts/fixtures/reporte-horas-*-antes.*). 1920, 1366 y 390.
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import * as D from "./fixtures/reporte-horas-datos.mjs";
import { textoPdf } from "./lib/textoPdf.mjs";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";

const REPO = process.cwd();
const OUT = process.env.CAPTURAS || null;
const require = createRequire(REPO + "/package.json");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const FIX = (n) => REPO + "/scripts/fixtures/" + n;
const antes = JSON.parse(readFileSync(FIX("reporte-horas-pdf-antes.json"), "utf8"));
const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, [REPO + "/node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
  { cwd: REPO, stdio: "ignore", env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
const payload = Buffer.from(JSON.stringify({ tipo_usuario: "Recruiter", id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
const token = `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;

const pedidos = []; // peticiones a /checador/reportes/*
let demora = () => 0; // ms de espera de la respuesta de /horas-ley según sus parámetros
const browser = await chromium.launch();
let exito = false;

async function abrir(viewport) {
  const ctx = await browser.newContext({ viewport, locale: "es-MX", timezoneId: "America/Mexico_City", acceptDownloads: true });
  await ctx.addCookies([{ name: "token", value: token, url: base }]);
  const page = await ctx.newPage();
  page.errores = [];
  page.on("pageerror", (e) => page.errores.push(e.message));
  await page.clock.setFixedTime(new Date(D.HORA_FIJA));
  await page.route("**/*", async (route) => {
    const req = route.request(); const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    const json = (data) => route.fulfill({ status: 200, contentType: "application/json", headers: { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type" }, body: JSON.stringify(data) });
    if (req.method() === "OPTIONS") return json({});
    const p = url.pathname;
    if (p.includes("/checador/reportes/")) pedidos.push({ ruta: p, params: Object.fromEntries(url.searchParams), token: req.headers().authorization || "" });
    if (p.endsWith("/users/verify/token")) return json({ user: D.usuario });
    if (p.endsWith("/checador/empleados")) return json({ data: D.empleados, total: D.empleados.length });
    if (p.endsWith("/checador/empleados/puestos")) return json(D.puestos);
    if (p.endsWith("/checador/sucursales")) return json({ sucursales: D.sucursales });
    if (p.endsWith("/checador/reportes/horas-ley")) {
      const ms = demora(Object.fromEntries(url.searchParams));
      if (ms) await dormir(ms);
      // Si la página ya canceló la petición (llegó otra), el fulfill falla: no importa.
      try { await json(D.respuestaHorasLey(url.search)); } catch { /* cancelada */ }
      return;
    }
    if (p.includes("eventos-checada")) return route.abort();
    return json({});
  });
  await page.goto(base + "/panel/reporte-horas", { waitUntil: "domcontentloaded" });
  await page.locator("[data-resumen-personas]").waitFor({ timeout: 30000 });
  return page;
}

const quieto = async (page) => {
  await page.waitForTimeout(450); // la espera de 300 ms de los filtros
  await page.waitForFunction(() => !document.querySelector("[data-cargando]"), null, { timeout: 15000 });
};
const personas = (page) => page.locator("[data-persona]").evaluateAll((l) => l.map((x) => (x.querySelector("a, .font-bold") ?? x.querySelector("td"))?.textContent.trim()));
const horasLey = () => pedidos.filter((x) => x.ruta.endsWith("/horas-ley"));
async function bajar(page, clic) {
  const [d] = await Promise.all([page.waitForEvent("download", { timeout: 30000 }), clic()]);
  const bytes = readFileSync(await d.path());
  await page.waitForFunction(() => !document.querySelector('[aria-label="Generando archivo"]'), null, { timeout: 15000 });
  return { nombre: d.suggestedFilename(), bytes };
}
const color = (loc) => loc.evaluate((el) => getComputedStyle(el).color);

try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }

  // ── 1920: carga sola «Este mes» con UNA llamada, encabezado, tarjetas y resumen ─────────────────────────────────
  const page = await abrir({ width: 1920, height: 1080 });
  await quieto(page);
  assert.equal(horasLey().length, 1, `una sola llamada al entrar: ${JSON.stringify(pedidos)}`);
  assert.ok(pedidos.every((x) => x.ruta.endsWith("/horas-ley")), JSON.stringify(pedidos));
  assert.deepEqual(horasLey()[0].params, { fechaInicio: "2027-01-01", fechaFin: "2027-01-25", empleados: "200,201,202" });
  assert.match(horasLey()[0].token, /^Bearer .+/);
  assert.equal(await page.getByRole("button", { name: /Generar reporte/ }).count(), 0, "ya no hay «Generar reporte»");
  assert.equal(await page.locator("h1").innerText(), "Reporte de horas trabajadas");
  assert.equal(await page.locator("[data-alcance]").innerText(), "Del 1 al 25 de enero de 2027 · 3 personas · Todas las unidades");
  assert.equal((await page.locator('[data-filtro="fechas"]').innerText()).trim(), "1 – 25 ene 2027");
  assert.equal((await page.locator('[data-filtro="personas"]').innerText()).trim(), "Todas (3)");
  for (const f of ["unidad", "puesto", "periodo", "personas", "fechas"]) {
    // (01/12/2026, propuesta de homologación) Fila de filtros del estándar: cajas de 36 px (antes «solo línea abajo»).
    assert.equal(await page.locator(`[data-filtro="${f}"]`).getAttribute("data-variante"), null, `filtro ${f} en caja`);
    assert.equal(await page.locator(`[data-filtro="${f}"]`).evaluate((b) => Math.round(b.getBoundingClientRect().height)), 36, `filtro ${f} de 36 px`);
  }
  const tarjeta = (c) => page.locator(`[data-tarjeta-total="${c}"]`);
  assert.match(await tarjeta("trabajadas").innerText(), /Horas trabajadas\s*110 h\s*de 104 h programadas/);
  assert.match(await tarjeta("doble").innerText(), /Extra al doble\s*9 h\s*autorizadas/);
  assert.match(await tarjeta("triple").innerText(), /Extra al triple\s*2 h\s*pasaron de 9 h en la semana/);
  assert.equal(await color(tarjeta("triple").locator("[data-valor]")), "rgb(185, 28, 28)", "triple en rojo");
  assert.match(await tarjeta("autorizar").innerText(), /Por autorizar\s*1 h\s*Ir a autorizar →/);
  assert.equal(await tarjeta("autorizar").locator("[data-ir-autorizar]").getAttribute("href"), "/panel/registro-asistencia?desde=2027-01-01&hasta=2027-01-25&aviso=horas-extra");
  assert.equal(await color(tarjeta("autorizar").locator("[data-valor]")), "rgb(146, 64, 14)", "por autorizar en ámbar");
  assert.match(await tarjeta("comida").innerText(), /Comida de más\s*20 min\s*en 2 días/);
  assert.match(await tarjeta("alertas").innerText(), /Personas con alertas de ley\s*1\s*de 3\s*Ver solo ellas →/);
  assert.match(await page.locator("[data-aviso-sin-historial]").innerText(), /1 persona tiene días medidos con el horario actual/);

  // Resumen por persona: columnas, números, alertas y TOTAL.
  const resumen = page.locator("[data-tabla-resumen]");
  assert.deepEqual((await resumen.locator("thead th").allInnerTexts()).map((t) => t.trim()).slice(0, 10),
    ["Persona", "Trabajadas", "Programadas", "Diferencia", "Extra doble", "Extra triple", "Por autorizar", "Comida de más", "Alertas de ley", "Puesto · Área"]);
  assert.deepEqual(await personas(page), ["Persona Uno Demo", "Persona Dos Demo", "Persona Tres Demo"]);
  const fila = (id) => page.locator(`tr[data-persona="${id}"]`);
  assert.match(await fila(200).innerText(), /Persona Uno Demo\s*53 h\s*48 h\s*\+5 h\s*9 h\s*2 h\s*0\s*10 min\s*Su horario \(48 h\) pasa el límite legal \(46 h\)[\s\S]*Almacenista · Producción/);
  assert.equal(await color(fila(200).locator("[data-diferencia]")), "rgb(146, 64, 14)", "diferencia positiva en ámbar");
  assert.match(await fila(201).innerText(), /Persona Dos Demo\s*41 h\s*40 h\s*\+1 h\s*0\s*0\s*1 h\s*10 min\s*Sin alertas\s*Vendedora · Ventas/);
  assert.match(await fila(202).innerText(), /Persona Tres Demo[\s\S]*16 h\s*16 h\s*0\s*0\s*0\s*0\s*0\s*Sin alertas/);
  assert.match(await page.locator("tr[data-total]").innerText(), /Total\s*110 h\s*104 h\s*\+6 h\s*9 h\s*2 h\s*1 h\s*20 min/);
  const alineado = await resumen.locator("tbody tr[data-persona] td:nth-child(2)").first().evaluate((td) => [getComputedStyle(td).textAlign, getComputedStyle(td).fontVariantNumeric]);
  assert.deepEqual(alineado, ["right", "tabular-nums"]);
  // (01/12/2026) Homologado (docs/homologacion.md): tabla estándar de 13 px, una línea por persona.
  assert.equal(await resumen.evaluate((t) => getComputedStyle(t).fontSize), "13px");
  assert.deepEqual([...new Set(await resumen.locator("tbody tr[data-persona] td").evaluateAll((l) => l.map((td) => getComputedStyle(td).fontSize)))], ["13px"]);
  // Ya no se muestran todas las hojas con firmas en la pantalla.
  assert.doesNotMatch(await page.locator("[data-vista]").innerText(), /FIRMA DEL EMPLEADO|Firma del empleado/i);
  assert.equal(await page.locator("[data-hoja-persona]").count(), 0, "ninguna hoja abierta al entrar");

  // La LFT: <details> cerrado con el mismo texto de antes.
  const reglas = page.locator("[data-reglas-ley]");
  assert.equal(await reglas.evaluate((d) => d.open), false, "cerrado por defecto");
  assert.match(await reglas.locator("summary").innerText(), /Cómo se calculan \(Ley Federal del Trabajo, reforma DOF 1\/may\/2026\)/);
  await reglas.locator("summary").click();
  const textoReglas = await reglas.innerText();
  assert.match(textoReglas, /ordinaria máx\.\s*46 h\/semana/);
  assert.match(textoReglas, /9 h\s*dobles\/semana/);
  assert.match(textoReglas, /Solo cuentan las horas extra autorizadas en Asistencias/);
  await reglas.locator("summary").click();

  // Filtros rápidos y buscador.
  const rapido = (c) => page.locator(`[data-filtro-rapido="${c}"]`);
  assert.equal(await rapido("todas").getAttribute("aria-pressed"), "true");
  assert.equal((await rapido("alertas").innerText()).trim(), "Con alertas (1)");
  await rapido("alertas").click();
  assert.deepEqual(await personas(page), ["Persona Uno Demo"]);
  assert.match(await page.locator("tr[data-total]").innerText(), /Total\s*53 h\s*48 h\s*\+5 h/, "el TOTAL suma lo que se ve");
  await rapido("autorizar").click();
  assert.deepEqual(await personas(page), ["Persona Dos Demo"]);
  await rapido("todas").click();
  await page.locator("[data-buscar-persona]").fill("TRES");
  assert.deepEqual(await personas(page), ["Persona Tres Demo"]);
  await page.locator("[data-buscar-persona]").fill("nadie así");
  assert.match(await page.locator("[data-sin-personas]").innerText(), /Nadie coincide con «nadie así»/);
  await page.locator("[data-buscar-persona]").fill("");
  await page.locator("[data-ver-con-alertas]").click();
  assert.equal(await rapido("alertas").getAttribute("aria-pressed"), "true", "«Ver solo ellas» activa «Con alertas»");
  assert.deepEqual(await personas(page), ["Persona Uno Demo"]);
  await rapido("todas").click();
  assert.equal(horasLey().length, 1, "buscador y filtros rápidos no vuelven a pedir el reporte");

  // Acordeón día por día (una abierta a la vez).
  await fila(200).locator('[data-accion="dia-por-dia"]').click();
  const hojaUno = page.locator('[data-hoja-persona="200"]');
  await hojaUno.waitFor();
  assert.equal(await fila(200).locator('[data-accion="dia-por-dia"]').getAttribute("aria-expanded"), "true");
  const textoUno = await hojaUno.innerText();
  assert.match(textoUno, /Día por día · Persona Uno Demo/);
  assert.deepEqual((await hojaUno.locator("thead th").allInnerTexts()).map((t) => t.trim()), ["Día", "Entrada", "Salida", "Horas", "Comida", "Estado", "Extra / ley"]);
  assert.match(textoUno, /Lun 18 ene\s*08:00 a\.m\.\s*05:00 p\.m\.\s*10:00\s*2:00 p\.m\.–3:10 p\.m\.\s*\+10 min\s*Presente\s*\+2 h/);
  assert.equal(await color(hojaUno.locator("[data-comida-de-mas]")), "oklch(0.473 0.137 46.201)", "comida de más en ámbar");
  assert.equal(await hojaUno.locator('[data-dia="2027-01-18"] [data-comida]').getAttribute("title"), "2:00 p.m.–3:10 p.m. · 70 de 60 min · +10 min");
  assert.match(textoUno, /Mar 19 ene[\s\S]*11:00[\s\S]*\+5 h\s*Más de 4 h extra/);
  assert.match(textoUno, /Mié 20 ene\s*08:00 a\.m\.\s*06:00 p\.m\.\s*10:00[\s\S]*Tarde\s*Retardo\s*Nota: Llegó tarde por tráfico/);
  assert.match(textoUno, /Entrada 08:00 a\.m\. · Salida 12:00 p\.m\. · 4:00 h\s*Entrada 01:00 p\.m\. · Salida 06:00 p\.m\. · 5:00 h/);
  assert.match(textoUno, /Horas extra 6:00 p\.m\.–7:00 p\.m\. · 1 h · Inventario · Pago de horas extras · capturadas por RH/);
  assert.match(textoUno, /Jue 21 ene\s*—\s*—\s*0:00\s*—\s*Ausente\s*Falta injustificada/);
  assert.match(textoUno, /Semana 18\/01\/2027 – 24\/01\/2027\s*53 h\s*de 48 h programadas · límite ordinario 46 h · extra autorizadas\s*11 h\s*\(9 h dobles, 2 h triples\)/);
  assert.match(textoUno, /Su horario \(48 h\) pasa el límite legal \(46 h\)\s*Más de 9 h extra: 2 h al triple/);
  assert.match(await hojaUno.locator('[data-sin-historial="true"]').innerText(), /2 días se midieron con el horario actual \(sin historial de horarios para esas fechas\)/);
  assert.doesNotMatch(textoUno, /Firma del empleado|Firma de autorizaci/i, "las firmas quedan solo en el PDF");
  if (OUT) await page.screenshot({ path: OUT + "/reporte-1920.png", fullPage: true });
  await fila(201).locator('[data-accion="dia-por-dia"]').click();
  await page.locator('[data-hoja-persona="201"]').waitFor();
  assert.equal(await page.locator("[data-hoja-persona]").count(), 1, "una hoja abierta a la vez");
  assert.match(await page.locator('[data-hoja-persona="201"]').innerText(), /\+1 h por autorizar[\s\S]*· 1 h por autorizar/);
  await fila(201).locator('[data-accion="dia-por-dia"]').click();
  assert.equal(await page.locator("[data-hoja-persona]").count(), 0, "se cierra con el mismo botón");

  // Excel y PDF: lo mismo que exportaba la pantalla anterior (mismo nombre, mismo contenido).
  const excel = await bajar(page, () => page.locator('[data-accion="excel"]').click());
  assert.equal(excel.nombre, antes.excel.nombre);
  assert.ok(excel.bytes.equals(readFileSync(FIX("reporte-horas-excel-antes.xls"))), "Excel byte a byte igual al de antes");
  assert.match(excel.bytes.toString("utf8"), /<th>Comida<\/th>/);
  assert.match(excel.bytes.toString("utf8"), /70 de 60 min · \+10 min/);
  const pdf = await bajar(page, () => page.locator('[data-accion="pdf"]').click());
  assert.equal(pdf.nombre, antes.pdf.nombre);
  assert.deepEqual(await textoPdf(pdf.bytes, REPO), antes.pdf.paginas, "PDF con el mismo texto, página por página");
  // PDF de una persona: el de siempre con solo ella (nombre con su número de empleado).
  await fila(200).locator('[data-accion="dia-por-dia"]').click();
  const pdfUno = await bajar(page, () => page.locator('[data-hoja-persona="200"] [data-accion="pdf-persona"]').click());
  assert.equal(pdfUno.nombre, antes.pdfUno.nombre);
  assert.deepEqual(await textoPdf(pdfUno.bytes, REPO), antes.pdfUno.paginas, "PDF de su hoja igual al de antes con solo esa persona");
  assert.equal(horasLey().length, 1, "exportar no vuelve a pedir el reporte");

  // ── Filtros: el reporte se actualiza solo, una petición por cambio, y la respuesta vieja no pisa a la nueva ─────
  const periodo = page.locator('[data-filtro="periodo"]');
  let n = horasLey().length;
  await periodo.selectOption("Quincenal");
  await page.locator("[data-cargando]").waitFor({ timeout: 2000 });
  await quieto(page);
  assert.equal(horasLey().length, n + 1, "una petición al cambiar el periodo de pago");
  assert.equal(horasLey().at(-1).params.empleados, "201");
  assert.deepEqual(await personas(page), ["Persona Dos Demo"]);
  assert.match(await page.locator("[data-alcance]").innerText(), /· 1 persona ·/);
  // Dos cambios seguidos (menos de 300 ms): sale UNA sola petición, la del último.
  n = horasLey().length;
  await periodo.selectOption("Semanal");
  await page.waitForTimeout(80);
  await periodo.selectOption("");
  await quieto(page);
  assert.equal(horasLey().length, n + 1, "cambios seguidos → una sola petición");
  assert.equal(horasLey().at(-1).params.empleados, "200,201,202");
  // Respuesta tardía: «Semanal» tarda 2.5 s y «Quincenal» contesta de inmediato; gana la última.
  demora = (p) => (p.empleados === "200,202" ? 2500 : 0);
  n = horasLey().length;
  await periodo.selectOption("Semanal");
  await page.waitForTimeout(650); // ya salió la petición lenta
  assert.equal(horasLey().length, n + 1);
  await periodo.selectOption("Quincenal");
  await quieto(page);
  await page.waitForTimeout(2800); // la respuesta lenta ya habría llegado
  demora = () => 0;
  assert.equal(horasLey().at(-1).params.empleados, "201");
  assert.deepEqual(await personas(page), ["Persona Dos Demo"], "la respuesta vieja (Semanal) no pisó a la nueva");
  assert.match(await page.locator("[data-alcance]").innerText(), /· 1 persona ·/);
  await periodo.selectOption("");
  await quieto(page);
  // Puesto (lista con buscador).
  n = horasLey().length;
  await page.locator('[data-filtro="puesto"]').click();
  await page.locator("[data-lista-buscador-menu]").getByRole("option", { name: "Vendedora" }).click();
  await quieto(page);
  assert.equal(horasLey().length, n + 1);
  assert.equal(horasLey().at(-1).params.empleados, "201");
  await page.locator('[data-filtro="puesto"]').click();
  await page.locator("[data-lista-buscador-menu]").getByRole("option", { name: "Todos" }).click();
  await quieto(page);
  // Fechas (ventana de rango de siempre): «Semana pasada».
  n = horasLey().length;
  await page.locator('[data-filtro="fechas"]').click();
  await page.getByRole("button", { name: "Semana pasada" }).click();
  await page.getByRole("button", { name: "Aplicar" }).click();
  await quieto(page);
  assert.equal(horasLey().length, n + 1);
  assert.equal(horasLey().at(-1).params.fechaInicio, "2027-01-18");
  assert.equal(horasLey().at(-1).params.fechaFin, "2027-01-24");
  assert.equal((await page.locator('[data-filtro="fechas"]').innerText()).trim(), "18 – 24 ene 2027");
  assert.match(await page.locator("[data-alcance]").innerText(), /^Del 18 al 24 de enero de 2027 · 3 personas/);
  // Personas (ventana de selección múltiple): solo Persona Uno → Excel igual al de antes con solo ella.
  n = horasLey().length;
  await page.locator('[data-filtro="personas"]').click();
  await page.getByLabel("Seleccionar Persona Uno Demo").check();
  await page.getByRole("button", { name: "Aplicar selección" }).click();
  await quieto(page);
  assert.equal(horasLey().length, n + 1);
  assert.equal(horasLey().at(-1).params.empleados, "200");
  assert.equal((await page.locator('[data-filtro="personas"]').innerText()).trim(), "Persona Uno Demo");
  await page.locator('[data-filtro="fechas"]').click();
  await page.getByRole("button", { name: "Este mes" }).click();
  await page.getByRole("button", { name: "Aplicar" }).click();
  await quieto(page);
  const excelUno = await bajar(page, () => page.locator('[data-accion="excel"]').click());
  assert.equal(excelUno.nombre, antes.excelUno.nombre);
  assert.ok(excelUno.bytes.equals(readFileSync(FIX("reporte-horas-excel-uno-antes.xls"))), "Excel de una persona igual al de antes");
  assert.deepEqual(page.errores, [], "sin errores de JavaScript (1920)");

  // ── 1920, 1366 y 390: reglas del sistema de diseño, sin desborde, capturas ─────────────────────────────────────
  for (const [ancho, alto] of [[1920, 1080], [1366, 768], [390, 844]]) {
    const movil = ancho < 1024;
    const pg = await abrir({ width: ancho, height: alto });
    await quieto(pg);
    await pg.locator('[data-persona="200"] [data-accion="dia-por-dia"]').click();
    await pg.locator('[data-hoja-persona="200"]').waitFor();
    // (01/12/2026) La página siguió el estándar de listas (13 px) y los filtros son CampoFormulario, ya del estándar de
    // editar (etiqueta de 13 px, campos de 36 px o más): se revisan con { estandar: true }.
    await revisarDiseno(pg, movil, `reporte ${ancho}`, "[data-filtros-reporte]", { estandar: true });
    const medidas = await pg.evaluate(() => {
      const caja = (el) => el.getBoundingClientRect();
      const filtros = [...document.querySelectorAll("[data-filtros-reporte] > [data-campo]")].map((el) => Math.round(caja(el).top));
      const tarjetas = [...document.querySelectorAll("[data-tarjeta-total]")].map((el) => Math.round(caja(el).top));
      const resumen = document.querySelector("[data-resumen-personas]");
      return { doc: document.documentElement.scrollWidth, ventana: window.innerWidth, filtros, tarjetas,
        resumenDesborda: resumen.scrollWidth > resumen.clientWidth + 1, tabla: Boolean(document.querySelector("[data-tabla-resumen]")),
        tarjetasPersonas: Boolean(document.querySelector("[data-tarjetas-personas]")) };
    });
    assert.ok(medidas.doc <= medidas.ventana + 1, `${ancho}: desborde de la página (${medidas.doc} > ${medidas.ventana})`);
    assert.ok(!medidas.resumenDesborda, `${ancho}: el resumen se sale de su recuadro`);
    if (movil) {
      assert.equal(new Set(medidas.filtros).size, 5, "390: filtros en una columna");
      assert.ok(medidas.tarjetas[0] === medidas.tarjetas[1] && medidas.tarjetas[2] > medidas.tarjetas[1], "390: tarjetas 2 por renglón");
      assert.ok(medidas.tarjetasPersonas && !medidas.tabla, "390: una tarjeta por persona");
      assert.equal(await pg.locator('[data-persona="200"] [data-accion="dia-por-dia"]').evaluate((b) => Math.round(b.getBoundingClientRect().height)), 48);
    } else {
      assert.equal(new Set(medidas.filtros).size, 1, `${ancho}: filtros en un renglón`);
      assert.ok(medidas.tabla, `${ancho}: tabla de resumen`);
      if (ancho >= 1280) assert.equal(new Set(medidas.tarjetas).size, 1, `${ancho}: seis tarjetas en un renglón`);
      assert.equal(await pg.locator('[data-accion="excel"]').evaluate((b) => Math.round(b.getBoundingClientRect().height)), 36);
    }
    if (OUT) {
      await pg.screenshot({ path: `${OUT}/reporte-${ancho}-hoja.png`, fullPage: true });
      await pg.locator('[data-persona="200"] [data-accion="dia-por-dia"]').click();
      await pg.evaluate(() => window.scrollTo(0, 0));
      await pg.screenshot({ path: `${OUT}/reporte-${ancho}.png`, fullPage: !movil ? false : true });
    }
    assert.deepEqual(pg.errores, [], `sin errores de JavaScript (${ancho})`);
    await pg.context().close();
  }
  exito = true;
  console.log("OK reporte de horas · una sola llamada /horas-ley con sesión · se actualiza solo al cambiar un filtro (sin «Generar reporte», 300 ms, una petición) · la respuesta vieja no pisa a la nueva · encabezado con rango y alcance · 6 tarjetas (triple rojo, por autorizar ámbar con «Ir a autorizar», comida de más, alertas «1 de 3» con «Ver solo ellas») · resumen por persona con TOTAL, buscador y filtros rápidos · día por día en acordeón con comida, extra/ley, semana y aviso sin historial · LFT en <details> cerrado · Excel byte a byte y PDF (todas y una persona) iguales a los de antes · 1920/1366/390 sin desbordes");
} finally { await browser.close(); next.kill(); if (!exito) process.exitCode = 1; }
