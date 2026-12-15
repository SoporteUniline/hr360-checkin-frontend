// Verificación en navegador del Reporte de horas (backend simulado, nada sale a internet).
// Uso: npm run build && node scripts/verify-reporte-horas.mjs   (CAPTURAS=<carpeta> guarda capturas)
// (29/11/2026) Rediseño ADAMIA (mockup «ReporteHoras»): sin «Generar reporte», el reporte se actualiza solo al cambiar un
// filtro (300 ms, una sola petición, la respuesta vieja no pisa a la nueva), seis tarjetas, resumen por persona con
// buscador, filtros rápidos y TOTAL, hoja día por día en acordeón, «PDF de su hoja», reglas de la LFT en un <details>,
// y el Excel y el PDF IGUALES a los de la pantalla anterior (scripts/fixtures/reporte-horas-*-antes.*). 1920, 1366 y 390.
// (30/11/2026) Tocar un día de la hoja abre el reloj del día de esa persona y fecha (EditarDiaAsistencia, la ventana de
// Asistencias y Nómina); al guardar sale UNA petición nueva de /horas-ley, cambian los números y la hoja sigue abierta;
// botón «Corregir <día> de <persona>» con teclado; día sin registro → aviso; nómina autorizada → el mensaje del servidor
// y no se recarga. 1920 y 390.
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import * as D from "./fixtures/reporte-horas-datos.mjs";
import { textoPdf } from "./lib/textoPdf.mjs";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";
import { elegir } from "./lib/desplegable.mjs";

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
// (30/11/2026) Reloj del día simulado: asistencias que existen (persona|fecha → id), lo que pidió la ventana y lo que
// guardó. `corregido` hace que /horas-ley ya traiga el día corregido; `bloqueada` responde como el candado de nómina.
const reloj = { corregido: false, bloqueada: false, listas: [], relojes: [], puts: [] };
const ASISTENCIAS = { "201|2027-01-19": 901, "200|2027-01-18": 900 };
const NOMINA_AUTORIZADA = "Esa fecha pertenece a la nómina del 2027-01-18 al 2027-01-24, que ya está autorizada. Para corregirla, el dueño debe cancelar esa nómina.";
const registroDe = (id) => {
  const [idEmp, fecha] = Object.entries(ASISTENCIAS).find(([, v]) => v === id)[0].split("|");
  const e = D.empleados.find((x) => x.id_empleado === Number(idEmp));
  const [entrada, salida] = id === 901 ? ["08:00", "19:00"] : ["08:00", "17:00"];
  return { id, id_empleado: e.id_empleado, id_empresa: 10, nombre: e.nombre, apellido_paterno: e.apellido_paterno, apellido_materno: e.apellido_materno,
    departamento: e.departamento, fecha, entrada: `${fecha} ${entrada}:00`, salida: `${fecha} ${salida}:00`, asistencia: 1,
    hora_entrada_programada: "08:00:00", hora_salida_programada: "17:00:00", zona_horaria: "America/Mexico_City", tipo_registro_nombre: "Asistencia" };
};
const relojDe = (id) => {
  const r = registroDe(id);
  return { ok: true, migracion: true, asistencia: { id, id_empleado: r.id_empleado, nombre: `${r.nombre} ${r.apellido_paterno} ${r.apellido_materno}`, departamento: r.departamento, fecha: r.fecha },
    horario: { entrada: "08:00", salida: "17:00", salida_comida: null, regreso_comida: null }, dia: { tipo: "normal", nombre: "Día normal", pago: "" },
    registros: [{ id: id * 10, entrada: r.entrada, salida: r.salida, entrada_reloj: r.entrada, salida_reloj: r.salida, concepto: "jornada", motivo: null,
      origen: "reloj", anulado: false, id_autoriza: null, autoriza_no: false }],
    motivos: { permisos: [], correccion: [{ clave: "olvido", nombre: "Olvidó checar" }, { clave: "reloj", nombre: "Falla del reloj" }] }, autorizadores: [] };
};
// Lo que contesta /horas-ley después de corregir: Persona Dos entró a las 9:00 el martes 19 (10 h y ya sin la hora por
// autorizar). Los datos de antes (fixtures) no se tocan: las exportaciones se comparan contra ellos.
function horasLeyDe(search) {
  const respuesta = D.respuestaHorasLey(search);
  if (!reloj.corregido) return respuesta;
  const copia = structuredClone(respuesta);
  for (const r of copia.data.reportes.filter((x) => x.empleado.id_empleado === 201)) {
    const d = r.dias.find((x) => x.fecha === "2027-01-19");
    Object.assign(d, { entrada: "2027-01-19 09:00:00", minutosDia: 600, horasHM: "10:00", ley: { ...d.ley, extraMin: 0, estadoExtra: "sin" } });
    Object.assign(r.ley, { trabajado: 2400, porAutorizar: 0 });
    r.ley.semanas = r.ley.semanas.map((s) => ({ ...s, trabajado: 2400, porAutorizar: 0 }));
    r.resumen.totalHoras = "40:00";
  }
  return copia;
}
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
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type" }, body: JSON.stringify(data) });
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
      try { await json(horasLeyDe(url.search)); } catch { /* cancelada */ }
      return;
    }
    // (30/11/2026) La ventana del reloj del día (EditarDiaAsistencia → RelojDiaDialog).
    if (p.endsWith("/checador/asistencias") && req.method() === "GET") {
      const q = Object.fromEntries(url.searchParams);
      reloj.listas.push(q);
      const id = q.fechaInicio === q.fechaFin ? ASISTENCIAS[`${q.filtroEmpleado}|${q.fechaInicio}`] : null;
      return json({ registros: id ? [registroDe(id)] : [], total: id ? 1 : 0, page: 1 });
    }
    const enReloj = /\/checador\/asistencias\/(\d+)\/reloj$/.exec(p);
    if (enReloj && req.method() === "GET") { reloj.relojes.push(Number(enReloj[1])); return json(relojDe(Number(enReloj[1]))); }
    if (enReloj && req.method() === "PUT") {
      if (reloj.bloqueada) return json({ error: NOMINA_AUTORIZADA, codigo: "NOMINA_AUTORIZADA" }, 409);
      reloj.puts.push({ id: Number(enReloj[1]), cuerpo: req.postDataJSON() });
      reloj.corregido = true;
      return json({ ok: true, asistencia: {} });
    }
    if (p.endsWith("/checador/tiposPermiso")) return json({ tiposPermiso: [{ id: 1, nombre: "Asistencia" }] });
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

  // ── (30/11/2026) Tocar un día abre el reloj de esa persona y fecha; guardar recarga el reporte UNA vez ────────────
  {
    const pg = await abrir({ width: 1920, height: 1080 });
    await quieto(pg);
    const filaDos = pg.locator('tr[data-persona="201"]');
    await filaDos.locator('[data-accion="dia-por-dia"]').click();
    const hojaDos = pg.locator('[data-hoja-persona="201"]');
    await hojaDos.waitFor();
    const martes = hojaDos.locator('tr[data-dia="2027-01-19"]');
    assert.equal(await martes.getAttribute("data-corregible"), "true");
    assert.match(await martes.innerText(), /Mar 19 ene[\s\S]*11:00[\s\S]*\+1 h por autorizar/);
    await martes.scrollIntoViewIfNeeded();
    await martes.locator("td").nth(3).hover();
    await dormir(300); // la transición del color
    // (15/12/2026) Con la homologación las filas usan el gris estándar al pasar (FILA); aquí: mano y ese fondo.
    const [cursor, fondo] = await martes.evaluate((tr) => [getComputedStyle(tr).cursor, getComputedStyle(tr).backgroundColor]);
    assert.equal(cursor, "pointer", "mano al pasar");
    assert.ok(!["rgba(0, 0, 0, 0)", "rgb(255, 255, 255)", "transparent"].includes(fondo), `fondo al pasar: ${fondo}`);
    const yAntes = await pg.evaluate(() => window.scrollY);
    const n = horasLey().length;
    // Clic en cualquier parte del renglón (aquí en «Horas»), no solo en el día.
    await martes.locator("td").nth(3).click();
    const ventana = pg.getByRole("dialog", { name: /Persona Dos Demo/ });
    await ventana.getByLabel("Entrada").waitFor({ timeout: 10000 });
    assert.deepEqual(reloj.listas.at(-1), { empresa: "10", page: "1", limit: "50", fechaInicio: "2027-01-19", fechaFin: "2027-01-19", filtroEmpleado: "201" }, "busca la asistencia de esa persona y ese día");
    assert.deepEqual(reloj.relojes, [901], "abre el reloj de esa asistencia");
    assert.equal(await ventana.getByLabel("Entrada").inputValue(), "08:00");
    assert.ok(pg.url().endsWith("/panel/reporte-horas"), "no salió del reporte");
    if (OUT) { await dormir(400); await pg.screenshot({ path: OUT + "/reporte-1920-reloj.png" }); }
    // Nómina autorizada: el servidor no deja guardar (409) y la ventana muestra su mensaje; el reporte no se recarga.
    reloj.bloqueada = true;
    await ventana.getByLabel("Entrada").fill("09:00");
    await elegir(ventana.getByLabel("Motivo"), "reloj");
    await ventana.getByRole("button", { name: "Guardar" }).click();
    await ventana.getByText(NOMINA_AUTORIZADA).waitFor({ timeout: 10000 });
    assert.equal(reloj.puts.length, 0);
    if (OUT) await pg.screenshot({ path: OUT + "/reporte-1920-nomina-autorizada.png" });
    // Ya sin el candado, el mismo cambio se guarda: se cierra, sale UNA petición del reporte y cambian los números.
    reloj.bloqueada = false;
    await ventana.getByRole("button", { name: "Guardar" }).click();
    await ventana.waitFor({ state: "detached", timeout: 10000 });
    assert.equal(reloj.puts.length, 1);
    assert.equal(reloj.puts[0].id, 901);
    assert.equal(reloj.puts[0].cuerpo.registros[0].entrada, "2027-01-19 09:00:00");
    await pg.waitForFunction(() => document.querySelector('tr[data-persona="201"]')?.innerText.includes("40 h") && !document.querySelector("[data-cargando]"), null, { timeout: 10000 });
    await dormir(1200); // por si saliera otra
    assert.equal(horasLey().length, n + 1, `exactamente una petición nueva del reporte: ${horasLey().length - n}`);
    assert.deepEqual(horasLey().at(-1).params, { fechaInicio: "2027-01-01", fechaFin: "2027-01-25", empleados: "200,201,202" }, "los mismos filtros");
    assert.match(await filaDos.innerText(), /Persona Dos Demo\s*40 h\s*40 h\s*0\s*0\s*0\s*0\s*10 min\s*Sin alertas\s*Vendedora · Ventas/);
    assert.match(await pg.locator('[data-tarjeta-total="trabajadas"]').innerText(), /Horas trabajadas\s*109 h\s*de 104 h programadas/);
    assert.match(await pg.locator('[data-tarjeta-total="autorizar"]').innerText(), /Por autorizar\s*0 min\s*nada pendiente/);
    assert.match(await pg.locator("tr[data-total]").innerText(), /Total\s*109 h\s*104 h\s*\+5 h/);
    assert.equal(await hojaDos.count(), 1, "la hoja de la persona sigue abierta");
    assert.equal(await filaDos.locator('[data-accion="dia-por-dia"]').getAttribute("aria-expanded"), "true");
    assert.match(await martes.innerText(), /Mar 19 ene\s*09:00 a\.m\.[\s\S]*10:00/);
    assert.doesNotMatch(await martes.innerText(), /por autorizar/);
    const yDespues = await pg.evaluate(() => window.scrollY);
    assert.ok(Math.abs(yDespues - yAntes) <= 2, `la posición se conserva (${yAntes} → ${yDespues})`);
    if (OUT) await pg.screenshot({ path: OUT + "/reporte-1920-corregido.png" });

    // Teclado: del «PDF de su hoja» un Tab llega al primer día («Corregir Lun 18 ene de Persona Dos Demo»), Enter abre.
    // Ese día no tiene asistencia: la ventana lo dice y al cerrarla no se recarga nada.
    await hojaDos.locator('[data-accion="pdf-persona"]').focus();
    await pg.keyboard.press("Tab");
    assert.equal(await pg.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Corregir Lun 18 ene de Persona Dos Demo");
    assert.equal(await hojaDos.getByRole("button", { name: "Corregir Mar 19 ene de Persona Dos Demo" }).count(), 1);
    const m = horasLey().length;
    reloj.relojes.length = 0;
    await pg.keyboard.press("Enter");
    const aviso = pg.getByRole("dialog", { name: /Persona Dos Demo/ });
    await aviso.locator('[data-sin-registro="true"]').waitFor({ timeout: 10000 });
    assert.match(await aviso.innerText(), /18\/01\/2027[\s\S]*Ese día no tiene registro en Asistencias para esta persona: no checó y no se le capturó nada, así que no hay horas que corregir\./);
    assert.deepEqual(reloj.relojes, [], "sin asistencia no se pide ningún reloj");
    if (OUT) { await dormir(400); await pg.screenshot({ path: OUT + "/reporte-1920-sin-registro.png" }); }
    await pg.keyboard.press("Escape");
    await aviso.waitFor({ state: "detached" });
    await dormir(600);
    assert.equal(horasLey().length, m, "cerrar sin guardar no vuelve a pedir el reporte");
    assert.deepEqual(pg.errores, [], "sin errores de JavaScript (corregir 1920)");
    await pg.context().close();

    // 390: en la tarjeta de la persona, tocar el día abre el reloj a pantalla completa.
    reloj.corregido = false;
    const cel = await abrir({ width: 390, height: 844 });
    await quieto(cel);
    await cel.locator('[data-persona="200"] [data-accion="dia-por-dia"]').click();
    const lunes = cel.locator('[data-hoja-persona="200"] tr[data-dia="2027-01-18"]');
    await lunes.waitFor();
    await lunes.locator('[data-corregir-dia]').click();
    const ventanaCel = cel.getByRole("dialog", { name: /Persona Uno Demo/ });
    await ventanaCel.getByLabel("Entrada").waitFor({ timeout: 10000 });
    assert.equal(reloj.listas.at(-1).filtroEmpleado, "200");
    await dormir(400); // la animación de entrada de la ventana
    const caja = await ventanaCel.evaluate((el) => { const b = el.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.left)]; });
    assert.deepEqual(caja, [390, 0], "390: el reloj a pantalla completa");
    assert.ok((await cel.evaluate(() => document.documentElement.scrollWidth)) <= 391, "390: sin desborde");
    if (OUT) { await cel.screenshot({ path: OUT + "/reporte-390-reloj.png" }); }
    await ventanaCel.getByRole("button", { name: "Cerrar el reloj" }).click();
    await ventanaCel.waitFor({ state: "detached" });
    assert.equal(await cel.locator('[data-hoja-persona="200"]').count(), 1, "390: la hoja sigue abierta al cerrar");
    assert.deepEqual(cel.errores, [], "sin errores de JavaScript (corregir 390)");
    await cel.context().close();
  }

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
  console.log("OK reporte de horas · una sola llamada /horas-ley con sesión · se actualiza solo al cambiar un filtro (sin «Generar reporte», 300 ms, una petición) · la respuesta vieja no pisa a la nueva · encabezado con rango y alcance · 6 tarjetas (triple rojo, por autorizar ámbar con «Ir a autorizar», comida de más, alertas «1 de 3» con «Ver solo ellas») · resumen por persona con TOTAL, buscador y filtros rápidos · día por día en acordeón con comida, extra/ley, semana y aviso sin historial · LFT en <details> cerrado · Excel byte a byte y PDF (todas y una persona) iguales a los de antes · 1920/1366/390 sin desbordes · tocar un día abre el reloj de esa persona y fecha (renglón y botón con teclado), guardar → una petición nueva, números al día y la hoja abierta, sin registro → aviso, nómina autorizada → mensaje y sin recargar, 390 a pantalla completa");
} finally { await browser.close(); next.kill(); if (!exito) process.exitCode = 1; }
