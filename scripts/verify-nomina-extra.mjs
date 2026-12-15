// (04/12/2026) Verificación en navegador de «Horas extra por autorizar» y del Puesto en la nómina, con el backend simulado:
//   - borrador: aviso ámbar «Hay 3 h 30 min de horas extra por autorizar (2 personas) en este periodo. No se pagan hasta
//     que las autorices.», la nota de «Recalcular», la lista por persona (horas y días) y «Revisar horas extra» que lleva a
//     Asistencias con las fechas del periodo (y la persona);
//   - «Recalcular» del aviso manda la versión; ya autorizadas, el aviso desaparece;
//   - el Puesto se ve en la prenómina y en «Asistencia y pago» (también el de hoy, `puesto_actual`, si el recibo se guardó
//     sin puesto), y en el recibo;
//   - por autorizar: dice que hay que regresarla a borrador y no ofrece Recalcular; autorizada: sin aviso; celular sin
//     desbordes.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npm run build && node scripts/verify-nomina-extra.mjs
//      (CAPTURAS=carpeta guarda las capturas a 1440 y 390).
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
const jwt = (tipo) => { const c = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, exp: Math.floor(Date.now() / 1000) + 3600 })}`; return `${c}.${crypto.createHmac("sha256", secreto).update(c).digest("base64url")}`; };
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const captura = (pg, nombre) => (process.env.CAPTURAS ? pg.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png`, fullPage: true }) : null);

// Backend simulado: quincena del 16 al 30 de noviembre. Luis Ángel se guardó sin puesto (la ficha lo tiene en el catálogo).
const recibo = (id, idEmpleado, nombre, puesto, puestoActual) => ({
  id, id_empleado: idEmpleado, estado: "vigente", envio_estado: null, transferencia_editada: null, ...(puestoActual ? { puesto_actual: puestoActual } : {}),
  datos: { empleado: { nombre, puesto, medio_pago: "Efectivo", periodo_pago: "Quincenal" }, resumen: { diasPagados: 15, diasRango: 15, diasTrabajados: 13, minTrabajados: 6240, faltas: 0, retardos: 0, minDobles: 0, minTriples: 0 }, alertas: [], dias: [] },
  total_percepciones: 6000, total_descuentos: 0, neto: 6000, transferencia: 0, efectivo: 6000, lineas: [],
});
const EXTRA = { minutos: 210, personas: [
  { id_empleado: 20, nombre: "Luis Ángel Gómez", minutos: 150, dias: 2, fechas: ["2026-11-17", "2026-11-19"] },
  { id_empleado: 21, nombre: "María López", minutos: 60, dias: 1, fechas: ["2026-11-24"] },
] };
const estado = {
  periodo: { id: 5, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30", estado: "borrador", version: 1, empleados: 2,
    total_neto: 12000, total_transferencia: 0, total_efectivo: 12000, creado_por_nombre: "Dueño" },
  recibos: [recibo(11, 20, "Luis Ángel Gómez", null, "Vendedor"), recibo(12, 21, "María López", "Cajera")],
  extra: EXTRA, posts: [], autorizadas: false,
};
async function rutas(ctx) {
  const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS" };
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace("/api", "");
    if (p.endsWith("/users/verify/token")) return ok({ user: { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Dueño", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Comercial" }] } });
    const per = estado.periodo;
    if (p === "/checador/nomina/periodos/5/prenomina") {
      return ok({ ok: true, periodo: { id: 5, estado: per.estado }, anterior: null, departamentos: [], totales: { personas: estado.recibos.length, percepciones: 12000, deducciones: 0, isr: 0, imss: 0, imss_patronal: 0, neto: 12000, con_avisos: 0 },
        filas: estado.recibos.map((r) => ({ id_recibo: r.id, id_empleado: r.id_empleado, nombre: r.datos.empleado.nombre, puesto: r.datos.empleado.puesto ?? r.puesto_actual ?? null, departamento: "Ventas", percepciones: 6000, deducciones: 0, isr: 0, imss: 0, imss_patronal: 0, neto: 6000, anterior_neto: null, diferencia: null, cambio: null, cambio_grande: false, nuevo: false, avisos: [] })) });
    }
    const m = /^\/checador\/nomina\/periodos\/5(?:\/(\w+))?$/.exec(p);
    if (m) {
      if (!m[1]) return ok({ ok: true, periodo: per, recibos: estado.recibos, puede_autorizar: true, sueldos_por_revisar: [], fiscal: null, formal_empresa: false, fuera_del_periodo: [], extra_por_autorizar: estado.extra });
      const b = req.postDataJSON() ?? {};
      estado.posts.push({ accion: m[1], version: b.version });
      assert.equal(b.version, per.version, "manda la versión que vio");
      per.version += 1;
      // Ya autorizadas en Asistencias: al recalcular ya no hay nada por autorizar y el recibo se guarda con su puesto.
      if (m[1] === "calcular" && estado.autorizadas) {
        estado.extra = { minutos: 0, personas: [] };
        estado.recibos[0] = recibo(11, 20, "Luis Ángel Gómez", "Vendedor");
      }
      return ok({ ok: true });
    }
    return ok([]);
  });
}

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX" });
  await ctx.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
  await rutas(ctx);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errores.push(e.message));

  // 1) Borrador: el aviso con su texto, la nota de Recalcular y el botón a Asistencias con las fechas del periodo.
  await page.goto(base + "/panel/nomina/5", { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor({ timeout: 20000 });
  const aviso = page.locator("[data-aviso='extra-por-autorizar']");
  await aviso.getByText("Hay 3 h 30 min de horas extra por autorizar (2 personas) en este periodo. No se pagan hasta que las autorices.").waitFor();
  await aviso.getByText(/usa «Recalcular» para que entren/).waitFor();
  assert.equal(await aviso.locator("[data-revisar-extra]").getAttribute("href"), "/panel/registro-asistencia?desde=2026-11-16&hasta=2026-11-30&volver=%2Fpanel%2Fnomina%2F5");
  assert.equal(await aviso.locator("[data-ver-extra]").getAttribute("aria-expanded"), "false");

  // 2) La lista por persona: horas, días y su enlace.
  await aviso.locator("[data-ver-extra]").click();
  await aviso.locator("[data-lista-extra]").waitFor();
  assert.match(await aviso.locator("[data-extra='20']").innerText(), /Luis Ángel Gómez · 2 h 30 min en 2 días/);
  assert.match(await aviso.locator("[data-extra='21']").innerText(), /María López · 1 h en 1 día/);
  assert.equal(await aviso.locator("[data-extra='21'] [data-revisar-persona]").getAttribute("href"), "/panel/registro-asistencia?desde=2026-11-16&hasta=2026-11-30&empleado=Mar%C3%ADa+L%C3%B3pez&volver=%2Fpanel%2Fnomina%2F5");
  assert.equal(await aviso.locator("[data-extra='20']").getByRole("link", { name: "Luis Ángel Gómez" }).getAttribute("href"), "/panel/empleados/20?volver=%2Fpanel%2Fnomina%2F5");

  // 3) Puesto: en la prenómina y en «Asistencia y pago» (el de hoy si el recibo se guardó sin puesto).
  const filaPre = page.locator("table[data-tabla-prenomina] tr[data-fila-prenomina='20']");
  await filaPre.waitFor();
  assert.equal((await filaPre.locator("td").nth(1).innerText()).trim(), "Vendedor", "puesto en la prenómina");
  await captura(page, "nomina-extra-1440");
  await page.getByRole("tab", { name: "Asistencia y pago" }).click();
  const fila = page.locator("tr[data-recibo='11']");
  await fila.waitFor();
  assert.equal((await fila.locator("td").nth(1).innerText()).trim(), "Vendedor", "puesto de hoy en un recibo guardado sin puesto");
  assert.equal((await page.locator("tr[data-recibo='12'] td").nth(1).innerText()).trim(), "Cajera");
  await captura(page, "nomina-extra-asistencia-1440");
  await fila.getByRole("button", { name: /Ver recibo de Luis Ángel Gómez/ }).click();
  await page.getByRole("dialog").getByText(/^Vendedor · Pago quincenal/).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("tab", { name: "Prenómina" }).click();

  // 4) Celular: sin desbordes; el aviso se lee completo.
  await page.setViewportSize({ width: 390, height: 844 });
  await dormir(400);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), "sin desborde en celular");
  await aviso.scrollIntoViewIfNeeded();
  await captura(page, "nomina-extra-390");
  await page.setViewportSize({ width: 1440, height: 900 });

  // 5) Ya autorizadas en Asistencias: «Recalcular» del aviso (con la versión que se vio) y el aviso se va.
  estado.autorizadas = true;
  await aviso.locator("[data-recalcular-extra]").click();
  await page.getByText("Nómina recalculada con la asistencia actual.").waitFor();
  assert.deepEqual(estado.posts.at(-1), { accion: "calcular", version: 1 });
  await aviso.waitFor({ state: "detached" });

  // 6) Por autorizar: dice que hay que regresarla a borrador y no hay Recalcular.
  estado.extra = EXTRA;
  estado.periodo.estado = "por_autorizar";
  await page.reload({ waitUntil: "domcontentloaded" });
  await aviso.getByText(/regrésala a borrador/).waitFor({ timeout: 20000 });
  assert.equal(await aviso.locator("[data-recalcular-extra]").count(), 0);
  await captura(page, "nomina-extra-por-autorizar-1440");

  // 7) Autorizada: sin aviso aunque el backend mandara algo.
  estado.periodo.estado = "autorizado";
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor({ timeout: 20000 });
  await dormir(300);
  assert.equal(await page.locator("[data-aviso='extra-por-autorizar']").count(), 0);

  // 8) Backend sin el campo (versión anterior): sin aviso ni errores.
  estado.periodo.estado = "borrador";
  estado.extra = undefined;
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor({ timeout: 20000 });
  await dormir(300);
  assert.equal(await page.locator("[data-aviso='extra-por-autorizar']").count(), 0);

  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK nómina horas extra por autorizar: aviso y texto, lista por persona, Revisar → Asistencias con fechas, Recalcular, por autorizar, autorizada sin aviso, puesto en prenómina/asistencia/recibo, celular");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
