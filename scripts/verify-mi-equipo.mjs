// Verificación en navegador real de «Mi equipo» del jefe (18/12/2026, mockup aprobado) con backend simulado: lista de su
// gente con cómo va hoy, ficha de solo lectura (Permisos calendario/tabla, Asistencias y Vacaciones) en 1440 y 390, y
// quien no es jefe no ve el menú. Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npm run build && node scripts/verify-mi-equipo.mjs
// CAPTURAS=<carpeta> guarda capturas.
import assert from "node:assert/strict";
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
const jwt = () => { const c = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: "Empleado", exp: Math.floor(Date.now() / 1000) + 3600 })}`;
  return `${c}.${crypto.createHmac("sha256", secreto).update(c).digest("base64url")}`; };
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
  { stdio: "ignore", env: { ...process.env, JWT_SECRET: secreto } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const capturas = process.env.CAPTURAS;

// Hoy en CDMX; horario de todo el día para que el estado no dependa de la hora en que corre.
const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Mexico_City" });
const reg = (o) => ({ fecha: hoy, zona_horaria: "America/Mexico_City", tipo_registro_nombre: "Asistencia", asistencia: 1, departamento: "Ventas",
  hora_entrada_programada: "00:00:00", hora_salida_programada: "23:59:00", tramos_checadas: [], tramos_abiertos: 0, permisos_horas_dia: [],
  horas_extra_registradas: [], ...o });
const equipo = [
  reg({ id: 1, id_empleado: 11, nombre: "Ana", apellido_paterno: "Prueba", entrada: `${hoy} 00:01:00`, tramos_abiertos: 1,
    entrada_tramo_abierto: `${hoy} 00:01:00`,
    permisos_horas_dia: [{ tipo_horas: "sale_antes", hora_inicio: "23:00", hora_fin: "23:59", motivo: "Cita" }],
    horas_extra_registradas: [{ desde: `${hoy} 16:00:00`, hasta: `${hoy} 19:00:00`, minutos: 180, motivo: "Inventario" }] }),
  reg({ id: 2, id_empleado: 12, nombre: "Beto", apellido_paterno: "Ruiz", tipo_registro_nombre: "Vacaciones", asistencia: 0 }),
];

const mes = hoy.slice(0, 7);
const miembros = [
  { id_empleado: 11, nombre_completo: "Ana Prueba", puesto: "Cajera", sucursal: "Centro", fecha_ingreso: "2024-03-03" },
  { id_empleado: 12, nombre_completo: "Beto Ruiz", puesto: "Almacenista", sucursal: "Norte", fecha_ingreso: "2023-01-10" },
];
const detalle = (id) => ({
  informacion_general: { id_empleado: id, nombre_completo: id === 11 ? "Ana Prueba " : "Beto Ruiz ", puesto: id === 11 ? "Cajera" : "Almacenista",
    unidad_negocio: "Centro", antiguedad: "2 años, 9 meses", iniciales: "AP" },
  permisos: { resumen: { total: 2, aprobados: 1, pendientes: 1, rechazados: 0 }, historial: [
    { id: 1, id_tipo_permiso: 21, tipo_permiso: "Permiso personal", fecha_inicio: `${mes}-03`, fecha_fin: `${mes}-03`, dias: 1, motivo: "Trámite en el SAT", estado: "Aprobado" },
    { id: 2, id_tipo_permiso: 20, tipo_permiso: "Vacaciones", fecha_inicio: `${mes}-22`, fecha_fin: `${mes}-26`, dias: 5, motivo: "Fin de año", estado: "Pendiente" }] },
  asistencias: { estadisticas: { total_registros: 2, dias_trabajados: 1, faltas: 1, retardos: 0, porcentaje_asistencia: 50, promedio_horas_dia: 8 },
    historial: [{ id: 5, fecha: `${mes}-02`, hora_entrada: "08:57", hora_salida: "18:05", id_tipo_permiso: 14, tipo_permiso: "Asistencia", cuenta_como_asistencia: true,
      horas_trabajadas: "9h 8m", minutos_trabajados: 548, estado: "Completo" },
    { id: 6, fecha: `${mes}-01`, hora_entrada: null, hora_salida: null, id_tipo_permiso: 3, tipo_permiso: "Falta", cuenta_como_asistencia: false, estado: "Falta" }],
    tipos_analisis: [{ id: 14, nombre: "Asistencia", cuenta_como_asistencia: true, total: 1 }, { id: 3, nombre: "Falta", cuenta_como_asistencia: false, total: 1 }] },
  vacaciones: { balance: { periodo: 2026, dias_totales: 14, dias_tomados: 5, dias_ajuste_tomados: 0, dias_disponibles: id === 11 ? 9 : 12, dias_pendientes: 0,
    fecha_inicio_periodo: "2024-03-03", porcentaje_usado: 35.7, prima_vacacional: 25, anios_antiguedad: 2, proximo_periodo: { anio: 3, fecha_inicio: "2027-03-03", dias: 16, prima_vacacional: 25 } },
    historial: [] },
});
const equipoHoy = [
  reg({ id: 1, id_empleado: 11, nombre: "Ana", apellido_paterno: "Prueba", entrada: `${hoy} 00:01:00`, tramos_abiertos: 1, entrada_tramo_abierto: `${hoy} 00:01:00` }),
  reg({ id: 2, id_empleado: 12, nombre: "Beto", apellido_paterno: "Ruiz", tipo_registro_nombre: "Vacaciones", asistencia: 0 }),
];

async function rutas(ctx, { esJefe }) {
  const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type",
    "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS" };
  const pedidos = [];
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace("/api", "");
    pedidos.push(p);
    if (p.endsWith("/users/verify/token")) return ok({ user: { id_usuario: 10, id_empleado: 10, tipo_usuario: "Empleado", nombre: "Jefa Prueba", id_empresa: 7, empresas: [7] } });
    if (p === "/checador/mi-equipo/hoy") return ok(esJefe ? { es_jefe: true, fecha: hoy, zona_horaria: "America/Mexico_City", total_equipo: 2, registros: equipoHoy } : { es_jefe: false, registros: [] });
    if (p === "/checador/mi-equipo/miembros") return ok(esJefe ? { es_jefe: true, miembros } : { es_jefe: false, miembros: [] });
    const m = p.match(/^\/checador\/mi-equipo\/(\d+)\/detalle$/);
    if (m) return esJefe ? ok(detalle(Number(m[1]))) : ok({ error: "no" }, 403);
    return ok({});
  });
  return pedidos;
}

const sinDesborde = (page, ancho) => page.evaluate((a) => document.documentElement.scrollWidth <= a, ancho);
let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) {
    try { if ((await fetch(base + "/login")).status) break; } catch {}
    if (i > 200) throw new Error("Next no arrancó");
    await dormir(150);
  }
  const errores = [];

  // 1) Computadora (la app del empleado mide 768 px como máximo): lista, al elegir a alguien su ficha con cuatro números y tres pestañas.
  const cj = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await cj.addCookies([{ name: "token", value: jwt(), url: base }]);
  const pedidos = await rutas(cj, { esJefe: true });
  const pj = await cj.newPage();
  pj.on("pageerror", (e) => errores.push(e.message));
  await pj.goto(base + "/empleado/panel/mi-espacio", { waitUntil: "domcontentloaded" });
  await pj.getByRole("link", { name: /^Mi equipo/ }).first().waitFor({ timeout: 20000 });
  await pj.goto(base + "/empleado/panel/mi-equipo", { waitUntil: "domcontentloaded" });
  await pj.getByRole("heading", { name: "Mi equipo", exact: true }).waitFor({ timeout: 20000 });
  await pj.locator("[data-miembro='11'] [data-hoy]").waitFor({ timeout: 20000 });
  assert.equal(await pj.locator("[data-miembro]").count(), 2);
  assert.match(await pj.locator("[data-miembro='11']").innerText(), /Ana Prueba[\s\S]*Cajera · Centro/);
  if (capturas) { await dormir(300); await pj.screenshot({ path: `${capturas}/1440-mi-equipo-lista.png` }); }
  await pj.locator("[data-miembro='11']").click();
  await pj.locator("[data-ficha-equipo='11']").waitFor({ timeout: 20000 });
  // Los cuatro números caben sin encimarse (antes, en dos columnas, «Vacaciones disponibles» se cortaba).
  assert.ok(await pj.locator("[data-kpi]").evaluateAll((xs) => xs.every((x) => x.scrollWidth <= x.clientWidth)), "números sin cortar");
  assert.match(await pj.locator("[data-kpi='vacaciones']").innerText(), /9 días/);
  assert.match(await pj.locator("[data-kpi='pendientes']").innerText(), /1/);
  assert.match(await pj.locator("[data-kpi='faltas']").innerText(), /1/);
  // Permisos: calendario por defecto y tabla con sus permisos.
  await pj.locator("[data-vista-permisos]").waitFor();
  assert.match(await pj.locator("[data-ficha-equipo='11']").innerText(), /Solo lectura/);
  await pj.getByRole("button", { name: /^Tabla$/ }).first().click();
  await pj.getByText("Trámite en el SAT").first().waitFor({ timeout: 5000 });
  if (capturas) { await dormir(400); await pj.screenshot({ path: `${capturas}/1440-mi-equipo-permisos.png` }); }
  await pj.locator("[data-pestana='asistencias']").click();
  await pj.getByText("9h 8m").first().waitFor({ timeout: 5000 });
  await pj.locator("[data-pestana='vacaciones']").click();
  await pj.locator("[data-ficha-equipo='11'] [role='tabpanel']").getByText(/14/).first().waitFor({ timeout: 5000 });
  // Regresar y elegir a otra persona abre su ficha.
  await pj.getByRole("button", { name: "Mi equipo" }).click();
  await pj.locator("[data-miembro='12']").click();
  await pj.locator("[data-ficha-equipo='12']").waitFor({ timeout: 10000 });
  assert.match(await pj.locator("[data-kpi='vacaciones']").innerText(), /12 días/);
  assert.equal(await pj.getByRole("button", { name: /Guardar|Editar|Eliminar|Aprobar/ }).count(), 0, "solo lectura");
  assert.ok(await sinDesborde(pj, 1440), "sin desborde en 1440");
  assert.ok(pedidos.some((p) => p === "/checador/mi-equipo/12/detalle"));
  assert.ok(!pedidos.some((p) => /panel-empleado/.test(p)), "no usa las rutas de RH");
  if (capturas) { await dormir(400); await pj.screenshot({ path: `${capturas}/1440-mi-equipo.png` }); }

  // 2) Celular: primero la lista; al tocar a alguien, su ficha; «Mi equipo» regresa a la lista.
  const cc = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await cc.addCookies([{ name: "token", value: jwt(), url: base }]);
  await rutas(cc, { esJefe: true });
  const pc = await cc.newPage();
  pc.on("pageerror", (e) => errores.push(e.message));
  await pc.goto(base + "/empleado/panel/mi-equipo", { waitUntil: "domcontentloaded" });
  await pc.locator("[data-miembro='12']").waitFor({ timeout: 20000 });
  assert.equal(await pc.locator("[data-ficha-equipo]").count(), 0, "en celular primero la lista");
  if (capturas) { await dormir(300); await pc.screenshot({ path: `${capturas}/390-mi-equipo-lista.png` }); }
  await pc.locator("[data-miembro='12']").click();
  await pc.locator("[data-ficha-equipo='12'] [data-vista-permisos]").waitFor({ timeout: 10000 });
  assert.ok(await sinDesborde(pc, 390), "sin desborde en 390 (ficha)");
  if (capturas) { await dormir(300); await pc.screenshot({ path: `${capturas}/390-mi-equipo-ficha.png`, fullPage: true }); }
  await pc.getByRole("button", { name: "Mi equipo" }).click();
  await pc.locator("[data-lista-equipo]").waitFor();
  assert.equal(await pc.locator("[data-ficha-equipo]").count(), 0);

  // 3) Quien no es jefe: sin menú y, si entra por la dirección, el aviso.
  const cn = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await cn.addCookies([{ name: "token", value: jwt(), url: base }]);
  await rutas(cn, { esJefe: false });
  const pn = await cn.newPage();
  pn.on("pageerror", (e) => errores.push(e.message));
  await pn.goto(base + "/empleado/panel/mi-espacio", { waitUntil: "domcontentloaded" });
  await pn.getByRole("heading", { name: "Mi espacio" }).waitFor({ timeout: 20000 });
  await dormir(800);
  assert.equal(await pn.getByRole("link", { name: /^Mi equipo/ }).count(), 0, "sin equipo no hay «Mi equipo»");
  await pn.goto(base + "/empleado/panel/mi-equipo", { waitUntil: "domcontentloaded" });
  await pn.getByText("No tienes personas a tu cargo").waitFor({ timeout: 20000 });

  assert.deepEqual(errores, [], "sin errores de JavaScript");
  exito = true;
  console.log("OK · Mi equipo: lista con hoy, ficha de solo lectura (permisos, asistencias, vacaciones) en 1440 y 390 · menú solo para jefes");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
