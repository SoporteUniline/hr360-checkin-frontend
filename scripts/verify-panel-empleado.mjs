// Verificación en navegador del Panel de empleado (Expediente 360°), pedido del dueño 18/12/2026:
// 1) Permisos: Calendario / Tabla como Vacaciones. El calendario pinta TODOS los días del rango (aprobado y pendiente),
//    no pinta rechazados; al tocar un día lista sus permisos; «Tabla» conserva la tabla de antes.
// 2) Vacaciones: el mismo calendario compartido (un registro por día) y su tabla.
// 3) Asistencias: tocar un cuadro de «Análisis por tipo de registro» filtra la tabla; tocarlo otra vez o «Limpiar» quita
//    el filtro. 4) A 390 px sin desborde.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-panel-empleado.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { OPCIONALES } from "../src/lib/modulos/catalogo.mjs";

const REPO = process.cwd();
const OUT = process.env.CAPTURAS || null;
const API = "https://api.prueba.invalid";
const require = createRequire(REPO + "/package.json");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, [REPO + "/node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: REPO, stdio: "ignore", env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const captura = (pg, nombre) => (OUT ? pg.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true }) : null);
const firmar = (tipo) => {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: tipo, id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
};

const empresas = [{ id_empresa: 10, nombre: "Uniline", estado: "Activo", zona_horaria: "America/Mexico_City" }];
const rh = { id_usuario: 7, tipo_usuario: "Recruiter", nombre: "Laura RH", id_empresa: 10, empresas: [10], empresas_detalle: empresas, zona_horaria: "America/Mexico_City" };
const sesion = () => ({ todos: false, modulos: { 10: [...OPCIONALES] } });

const A = (id, fecha, idTipo, tipo) => ({ id, fecha, hora_entrada: "09:00", hora_salida: "18:00", id_tipo_permiso: idTipo, tipo_permiso: tipo, cuenta_como_asistencia: idTipo !== 1, horas_trabajadas: "9h 0m" });
const detalle = {
  informacion_general: { id_empleado: 3, nombre_completo: "Alondra Munguía García", puesto: "Ventas", departamento: "Ventas", empresa: "Uniline", numero_empleado: "EMP-003", fecha_ingreso: "2022-05-23", estado: "Activo" },
  permisos: {
    resumen: { total: 3, aprobados: 1, pendientes: 1, rechazados: 1 },
    historial: [
      { id: 501, id_tipo_permiso: 4, tipo_permiso: "Permiso personal", fecha_inicio: "2026-03-30", fecha_fin: "2026-04-02", dias: 4, motivo: "Mudanza", estado: "Aprobado" },
      { id: 502, id_tipo_permiso: 5, tipo_permiso: "Cita médica", fecha_inicio: "2026-04-02T06:00:00.000Z", fecha_fin: "2026-04-02T06:00:00.000Z", dias: 1, motivo: "Consulta", estado: "Pendiente" },
      { id: 503, id_tipo_permiso: 4, tipo_permiso: "Permiso personal", fecha_inicio: "2026-04-20", fecha_fin: "2026-04-21", dias: 2, motivo: "Viaje", estado: "Rechazado" },
      { id: 504, id_tipo_permiso: 5, tipo_permiso: "Cita médica", fecha_inicio: "2026-04-15", fecha_fin: "2026-04-15", dias: 1, motivo: "Análisis", estado: "Pendiente" },
    ],
  },
  asistencias: {
    estadisticas: { total_registros: 5, dias_trabajados: 3, faltas: 2, retardos: 0, porcentaje_asistencia: 60, promedio_horas_dia: 9 },
    historial: [A(1, "2026-04-06", 2, "Asistencia"), A(2, "2026-04-07", 1, "Inasistencia"), A(3, "2026-04-08", 2, "Asistencia"), A(4, "2026-04-09", 1, "Inasistencia"), A(5, "2026-04-10", 2, "Asistencia")],
    tipos_analisis: [{ id: 2, nombre: "✅ Asistencia", cuenta_como_asistencia: true, total: 3 }, { id: 1, nombre: "Inasistencia", cuenta_como_asistencia: false, total: 2 }],
  },
  vacaciones: {
    balance: { dias_totales: 14, dias_tomados: 3, dias_disponibles: 11, dias_pendientes: 0, porcentaje_usado: 21 },
    historial: ["2026-07-06", "2026-07-07", "2026-07-08"].map((f, i) => ({ id: 900 + i, fecha_inicio: f, fecha_fin: f, dias: 1, motivo: "Vacaciones", estado: "Aprobado", tipo: "🌴 Vacaciones", anio: 2026 })),
  },
  contratos: { historial: [] },
};

async function mocks(ctx) {
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" };
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(data) });
    if (url.origin !== API) return route.abort();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace(/^\/api/, "");
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/checador/empleados/panel-empleado/lista")
      return json({ lista_empleados: [{ id_empleado: 3, nombre_completo: "Alondra Munguía García", puesto: "Ventas", empresa: "Uniline", estado: "Activo", id_empresa: 10 }] });
    if (p === "/checador/empleados/panel-empleado/3/detalle") return json(detalle);
    if (p.startsWith("/checador/holidays/")) return json({ data: [], total: 0 });
    if (p.startsWith("/checador/sucursales")) return json([]);
    if (p.startsWith("/checador/cuenta-horas/")) return json({ ok: true, data: { cargos: [], cierres: [], debe: 0, total_cerrado: 0 } });
    if (process.env.DEPURAR) console.error("sin simulador:", p + url.search);
    return json({ data: [], total: 0 });
  });
}
const nuevoContexto = async (browser, viewport) => {
  const ctx = await browser.newContext({ viewport, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctx.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctx);
  return ctx;
};
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
// Cada botón de «Forma de ver» se ve completo (no lo corta su tarjeta ni la pantalla): el punto de su borde derecho es él mismo.
const botonesCortados = (pg) => pg.locator('[role="group"][aria-label="Forma de ver"] button').evaluateAll((bs) => bs.filter((b) => {
  b.scrollIntoView({ block: "center", inline: "nearest" });
  const r = b.getBoundingClientRect();
  const x = r.right - 3; const y = r.top + r.height / 2;
  const el = x < window.innerWidth ? document.elementFromPoint(x, y) : null;
  return !el || !b.contains(el);
}).map((b) => b.innerText.trim()));
const pintados = (pg) => pg.locator("[data-calendario-solicitudes] [data-dia]").evaluateAll((b) => b.map((x) => `${x.dataset.dia}:${x.dataset.tono}`));

let exito = false;
let ultima = null;
const errores = [];
const consola = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }

  for (const [ancho, alto] of [[1440, 900], [390, 844], [360, 740]]) {
    const ctx = await nuevoContexto(browser, { width: ancho, height: alto });
    const pg = await ctx.newPage();
    ultima = pg;
    pg.on("pageerror", (e) => errores.push(e.message));
    pg.on("console", (m) => { if (m.type() === "error") consola.push(m.text()); });
    await pg.goto(base + "/panel/panel-empleado?emp=3", { waitUntil: "domcontentloaded" });
    const pestana = (id) => pg.locator(`[role="tablist"][aria-label="Secciones del empleado"] [data-pestana="${id}"]`);
    await pestana("permisos").waitFor({ timeout: 30000 });

    // ── Permisos: calendario por omisión, todos los días del rango, sin rechazados ──
    await pestana("permisos").click();
    await pg.locator("[data-vista-permisos='calendario']").waitFor();
    await pg.locator("[data-calendario-solicitudes]").waitFor();
    assert.deepEqual(await pintados(pg), ["2026-03-30:aprobado", "2026-03-31:aprobado", "2026-04-01:aprobado", "2026-04-02:aprobado", "2026-04-15:pendiente"], `${ancho}: días pintados de permisos`);
    // Un color por tipo (18/12/2026): leyenda con cada tipo y su color; lleno = aprobado, solo borde = pendiente.
    const leyenda = await pg.locator("[data-leyenda-tipo]").evaluateAll((e) => e.map((x) => `${x.dataset.leyendaTipo}:${x.innerText.trim()}:${x.dataset.color}`));
    assert.equal(leyenda.length, 2, `${ancho}: leyenda con los dos tipos ${leyenda}`);
    const colorTipo = Object.fromEntries(leyenda.map((l) => [l.split(":")[0], l.split(":")[2]]));
    assert.notEqual(colorTipo["4"], colorTipo["5"], "cada tipo con su color");
    const dia = (f) => pg.locator(`[data-calendario-solicitudes] [data-dia="${f}"]`);
    assert.equal(await dia("2026-03-30").getAttribute("data-color"), colorTipo["4"], "Permiso personal con su color");
    assert.equal(await dia("2026-04-02").getAttribute("data-tipos"), "4,5", "el 2 de abril tiene los dos tipos (puntito del segundo)");
    assert.equal(await dia("2026-04-15").getAttribute("data-color"), colorTipo["5"], "Cita médica con su color");
    const estilo = (f) => dia(f).evaluate((b) => { const c = getComputedStyle(b); return { fondo: c.backgroundColor, borde: c.borderTopWidth, colorBorde: c.borderTopColor }; });
    const lleno = await estilo("2026-03-30"); const pendiente = await estilo("2026-04-15");
    assert.notEqual(lleno.fondo, "rgb(255, 255, 255)", "aprobado: lleno");
    assert.equal(pendiente.fondo, "rgb(255, 255, 255)", "pendiente: sin relleno");
    assert.equal(pendiente.borde, "2px", "pendiente: solo el borde del color");
    assert.equal(await pg.locator('[data-mes="2026-04"] [data-dia="2026-04-20"]').count(), 0, "rechazado no se pinta");
    await pg.locator('[data-dia="2026-04-02"]').click();
    const det = pg.locator('[data-detalle-dia="2026-04-02"]');
    await det.waitFor();
    assert.equal(await det.locator("[data-solicitud]").count(), 2, "el 2 de abril tiene el permiso de varios días y la cita");
    await det.getByText("Cita médica").waitFor();
    await det.getByText("Permiso personal").waitFor();
    assert.ok(await sinDesborde(pg), `${ancho}: permisos calendario sin desborde`);
    assert.deepEqual(await botonesCortados(pg), [], `${ancho}: Calendario/Tabla se ven completos en Permisos`);
    await captura(pg, `panel-empleado-permisos-calendario-${ancho}`);
    await det.getByRole("button", { name: "Quitar" }).click();
    await det.waitFor({ state: "detached" });
    // Tabla: la de siempre, con los 3 permisos (incluye el rechazado).
    await pg.getByRole("group", { name: "Forma de ver" }).getByRole("button", { name: /Tabla/ }).click();
    await pg.locator("[data-vista-permisos='tabla']").waitFor();
    await pg.getByRole("cell", { name: "Rechazado" }).waitFor();
    assert.ok(await sinDesborde(pg), `${ancho}: permisos tabla sin desborde`);

    // ── Vacaciones: mismo calendario, 3 días ──
    await pestana("vacaciones").click();
    await pg.locator("[data-calendario-solicitudes]").waitFor();
    assert.deepEqual(await pintados(pg), ["2026-07-06:aprobado", "2026-07-07:aprobado", "2026-07-08:aprobado"], `${ancho}: días de vacaciones`);
    assert.deepEqual(await botonesCortados(pg), [], `${ancho}: Calendario/Tabla se ven completos en Vacaciones`);
    await pg.locator('[data-dia="2026-07-07"]').click();
    await pg.locator('[data-detalle-dia="2026-07-07"] [data-solicitud]').waitFor();
    await captura(pg, `panel-empleado-vacaciones-${ancho}`);

    // ── Asistencias: tocar un cuadro filtra la tabla ──
    await pestana("asistencias").click();
    const cuadro = pg.locator('[data-tipo-registro="1"]');
    await cuadro.waitFor();
    const filasTabla = () => pg.locator("table tbody tr").filter({ hasText: /\d{2}\/\d{2}\/\d{4}|abr/i }).count();
    const antes = await filasTabla();
    assert.equal(antes, 5, `${ancho}: 5 registros sin filtro`);
    await cuadro.click();
    assert.equal(await cuadro.getAttribute("aria-pressed"), "true");
    await pg.locator("[data-filtro-tipo]").getByText("2 registro(s)").waitFor();
    assert.equal(await filasTabla(), 2, `${ancho}: solo inasistencias`);
    assert.equal(await pg.locator("table tbody").getByText("Asistencia", { exact: true }).count(), 0, "sin asistencias normales");
    assert.ok(await sinDesborde(pg), `${ancho}: asistencias filtradas sin desborde`);
    await captura(pg, `panel-empleado-asistencias-filtro-${ancho}`);
    await cuadro.click(); // otra vez: quita el filtro
    await pg.locator("[data-filtro-tipo]").waitFor({ state: "detached" });
    assert.equal(await filasTabla(), 5);
    await pg.locator('[data-tipo-registro="2"]').click();
    assert.equal(await filasTabla(), 3, `${ancho}: solo asistencias`);
    await pg.getByRole("button", { name: /Quitar el filtro/ }).click();
    assert.equal(await filasTabla(), 5, "el chip quita el filtro");
    await ctx.close();
  }

  assert.deepEqual(errores, [], "sin errores de página");
  exito = true;
  console.log("✓ Panel de empleado: Permisos en Calendario/Tabla (todos los días, sin rechazados, detalle por día), Vacaciones con el mismo calendario, Asistencias filtradas al tocar un tipo; 1440, 390 y 360");
} catch (e) {
  console.error("Errores de página:", [...errores, ...consola].join("\n---\n").slice(0, 3000));
  if (ultima) console.error("Texto en pantalla al fallar:\n" + (await ultima.locator("body").innerText().catch(() => "")).slice(0, 1500));
  throw e;
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
