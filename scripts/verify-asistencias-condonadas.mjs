// (09/12/2026) Verificación en navegador real (Chromium + Next compilado): un día cuyas horas por reponer se condonaron
// sale «Editado: Sí» aunque `correccion` sea 0, su popover dice qué pasó (quién, cuándo, cuánto y la nota), el filtro
// «Editado» lo incluye con la paginación del servidor (10 por página, el día está en la página 3) y Exportar lo marca.
// En celular (390) el detalle del día dice «Editado: Sí» con la misma línea.
// Todas las respuestas del backend son sintéticas; ninguna petición sale a internet.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-asistencias-condonadas.mjs
// Capturas: CAPTURAS_DIR (opcional).
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import path from "node:path";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const ExcelJS = require("exceljs");
const capturas = process.env.CAPTURAS_DIR || "";
if (capturas) mkdirSync(capturas, { recursive: true });
// Espera a que terminen las animaciones de los popovers antes de la captura.
const captura = async (page, nombre) => { if (!capturas) return; await page.waitForTimeout(500); await page.screenshot({ path: path.join(capturas, nombre), fullPage: false }); };

const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
  { stdio: "ignore", env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));

function token() {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: "Recruiter", id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
}

const empresa = { id_empresa: 10, nombre: "Empresa prueba", estado: "Activo", zona_horaria: "America/Mexico_City" };
const usuario = { id_usuario: -1, tipo_usuario: "Recruiter", id_empresa: 10, nombre: "RH Prueba", id_empleado: 7, empresas: [10], empresas_detalle: [empresa], zona_horaria: "America/Mexico_City" };

// 25 días: 23 normales, uno editado a mano y, al final (página 3 con 10 por página), los dos días de Carlos Andrey cuyas
// horas por reponer se condonaron (correccion = 0; horas_saldadas lo manda el backend).
const fecha = (i) => `2026-12-0${1 + (i % 7)}`;
const registros = Array.from({ length: 25 }, (_, i) => ({
  id: 1000 + i, id_empleado: 200 + i, nombre: `Empleado${i}`, apellido_paterno: "Prueba", apellido_materno: "",
  departamento: "Operación", unidad_negocio: "Matriz", zona_horaria: "America/Mexico_City",
  fecha: fecha(i), tipo_registro_nombre: "Asistencia", id_tipo_permiso: 14, asistencia: 1, correccion: 0, horas_saldadas: [],
  estadoAsistencia: "Presente", hrs_comida: 1, hora_entrada_programada: "08:00:00", hora_salida_programada: "17:00:00",
  entrada: `${fecha(i)} 08:00:00`, salida: `${fecha(i)} 17:00:00`,
}));
Object.assign(registros[3], { nombre: "AMano", correccion: 1, valores_originales: JSON.stringify({ salida: "2026-12-04 13:19:00" }) });
const condonada = { id_cierre: 1, tipo: "condonacion", minutos: 90, nota: "acuerdo con su jefe", por: "Laura Ríos", en: "2026-12-08 10:00:00" };
Object.assign(registros[24], { id_empleado: 500, nombre: "Carlos", apellido_paterno: "Andrey", fecha: "2026-12-01",
  entrada: "2026-12-01 09:30:00", salida: "2026-12-01 17:00:00", horas_saldadas: [condonada] });

const pedidos = [];
const cambiosPedidos = [];

async function abrir(browser, viewport, movil) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true, locale: "es-MX", timezoneId: "America/Mexico_City",
    ...(movil ? { isMobile: true, hasTouch: true } : {}) });
  await ctx.addCookies([{ name: "token", value: token(), url: base }]);
  const page = await ctx.newPage();
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" }, body: JSON.stringify(data) });
    if (req.method() === "OPTIONS") return json({});
    const p = url.pathname;
    if (p.endsWith("/users/verify/token")) return json({ user: usuario });
    if (p.endsWith("/checador/tiposPermiso")) return json({ tiposPermiso: [{ id: 14, nombre: "Asistencia" }] });
    if (p.endsWith("/checador/asistencias") && req.method() === "GET") {
      // Paginación del servidor, como el backend: cada página trae sus filas con horas_saldadas.
      const limit = Number(url.searchParams.get("limit") || 10);
      const pag = Number(url.searchParams.get("page") || 1);
      pedidos.push(`${pag}/${limit}`);
      return json({ registros: registros.slice((pag - 1) * limit, pag * limit), total: registros.length, page: pag, aplicarPaginacion: true,
        total_presentes: 25, total_empleados: 25 });
    }
    if (/\/checador\/asistencias\/\d+\/cambios$/.test(p)) {
      cambiosPedidos.push(p);
      return json({ disponible: true, cambios: [] });
    }
    if (p.includes("eventos-checada")) return route.abort();
    return json({});
  });
  return { ctx, page, errores };
}

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) {
    try { if ((await fetch(base + "/login")).status) break; } catch {}
    if (i > 200) throw new Error("Next no arrancó");
    await dormir(150);
  }

  // ── Escritorio 1440 ──
  {
    const { ctx, page, errores } = await abrir(browser, { width: 1440, height: 900 }, false);
    await page.goto(base + "/panel/registro-asistencia", { waitUntil: "domcontentloaded" });
    await page.getByRole("tab", { name: "Registros" }).click();
    await page.getByText("Empleado0", { exact: false }).first().waitFor({ timeout: 30000 });
    await page.getByRole("combobox").filter({ has: page.locator("svg.lucide-layers") }).click();
    await page.getByRole("option", { name: "Sin agrupar", exact: true }).click();
    await page.locator("tr[data-grupo]").first().waitFor({ state: "detached", timeout: 10000 });
    // 10 por página: el día de Carlos queda en la página 3 (paginación del servidor).
    await page.getByRole("button", { name: "Todos" }).click();
    await page.getByRole("menuitem", { name: "10 por página" }).click();
    await page.waitForFunction(() => document.querySelectorAll("tbody tr").length <= 12);
    assert.equal(await page.locator("tr", { hasText: "Carlos Andrey" }).count(), 0, "Carlos no está en la página 1");

    // Filtro «Editado»: incluye el día condonado (página 3) y el editado a mano; nada más.
    const th = page.locator("th", { hasText: /^Editado/ });
    await th.getByRole("button").click();
    await page.getByRole("button", { name: "Editado", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Sin editar", exact: true }).waitFor({ state: "detached", timeout: 10000 });
    const carlos = page.locator("tr", { hasText: "Carlos Andrey" }).first();
    await carlos.waitFor({ timeout: 15000 });
    const filas = await page.locator("tbody tr").filter({ hasText: "Prueba" }).count() + await page.locator("tbody tr").filter({ hasText: "Carlos Andrey" }).count();
    assert.equal(filas, 2, "el filtro deja el día editado a mano y el condonado");
    assert.equal(await page.locator("tr", { hasText: "AMano" }).count(), 1);

    // «Sí» con su popover: qué pasó, quién, cuándo, cuánto y la nota. No pide el historial de cambios (no lo hay).
    const si = carlos.getByRole("button", { name: "Editado: Sí, ver qué cambió" });
    await si.click();
    const pop = page.locator("[data-horas-saldadas]");
    await pop.waitFor({ timeout: 10000 });
    const texto = (await pop.innerText()).replace(/\s+/g, " ");
    assert.match(texto, /Horas condonadas · 1 h 30 min · Laura Ríos · 08\/12\/2026/);
    assert.match(texto, /acuerdo con su jefe/);
    await captura(page, "escritorio-1440-popover.png");
    assert.deepEqual(cambiosPedidos, [], "un día solo con horas saldadas no pide /cambios");
    await page.keyboard.press("Escape");

    // «Sin editar» ya no incluye el día condonado.
    await th.getByRole("button").click();
    await page.getByRole("button", { name: "Editado", exact: true }).click();
    await page.getByRole("button", { name: "Sin editar", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !/Carlos Andrey/.test(document.querySelector("tbody")?.innerText || ""), null, { timeout: 10000 });
    await th.getByRole("button").click();
    await page.getByRole("button", { name: "Sin editar", exact: true }).click();
    await page.getByRole("button", { name: "Editado", exact: true }).click();
    await page.keyboard.press("Escape");
    await carlos.waitFor({ timeout: 10000 });
    await captura(page, "escritorio-1440-filtro-editado.png");

    // Exportar: el día condonado sale «Editado: Sí» con la línea en «Cambios».
    const [descarga] = await Promise.all([
      page.waitForEvent("download", { timeout: 30000 }),
      page.getByRole("button", { name: /Exportar Excel/ }).click(),
    ]);
    const libro = new ExcelJS.Workbook();
    await libro.xlsx.readFile(await descarga.path());
    const hoja = libro.worksheets[0];
    const cab = hoja.getRow(1).values;
    const filaC = hoja.getRows(2, hoja.rowCount - 1).find((r) => r.getCell(cab.indexOf("Nombre")).value === "Carlos");
    assert.ok(filaC, "Carlos en el Excel");
    assert.equal(filaC.getCell(cab.indexOf("Editado")).value, "Sí");
    assert.match(String(filaC.getCell(cab.indexOf("Cambios (antes → después)")).value), /Horas condonadas · 1 h 30 min · Laura Ríos/);

    assert.deepEqual(errores, [], "sin errores de JavaScript (escritorio)");
    await ctx.close();
  }

  // ── Celular 390 ──
  {
    const { ctx, page, errores } = await abrir(browser, { width: 390, height: 844 }, true);
    await page.goto(base + "/panel/registro-asistencia", { waitUntil: "domcontentloaded" });
    await page.getByRole("tab", { name: "Registros" }).click();
    await page.getByText("Carlos Andrey").first().waitFor({ timeout: 30000 });
    await page.getByText("Carlos Andrey").first().click();
    const lista = page.locator("[data-horas-saldadas]");
    await lista.waitFor({ timeout: 10000 });
    assert.match((await lista.innerText()).replace(/\s+/g, " "), /Horas condonadas · 1 h 30 min · Laura Ríos · 08\/12\/2026 · "acuerdo con su jefe"/);
    const editado = page.locator("div", { has: page.getByText("Editado", { exact: true }) }).filter({ hasText: /^Editado\s*Sí$/ });
    assert.ok(await editado.count() > 0, "el detalle dice «Editado: Sí»");
    await lista.scrollIntoViewIfNeeded();
    await captura(page, "celular-390-detalle.png");
    const ancho = await page.evaluate(() => document.documentElement.scrollWidth);
    assert.ok(ancho <= 390, `sin scroll horizontal (${ancho})`);
    assert.deepEqual(errores, [], "sin errores de JavaScript (celular)");
    await ctx.close();
  }

  exito = true;
  console.log("OK · día condonado «Editado: Sí» con popover (tipo, minutos, quién, cuándo, nota) · filtro Editado/Sin editar con paginación del servidor · Excel · celular 390");
  console.log("Consultas a /checador/asistencias (página/límite):", pedidos.join(", "));
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
