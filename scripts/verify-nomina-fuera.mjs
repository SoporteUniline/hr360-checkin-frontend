// (04/12/2026) Verificación en navegador de «Quién no entró y por qué» con el backend simulado en memoria (el caso del
// reporte: todos quincenales y solo entró Luis Ángel):
//   - al crear la nómina sale el aviso «No entraron N personas…»;
//   - el detalle muestra el aviso con la lista abierta (quedaron fuera más de los que entraron), el motivo de cada persona
//     y el enlace a donde se arregla (ficha en la pestaña Pago o Trabajo, la otra nómina, la ficha);
//   - «Recalcular para que entren» llama a /calcular con la versión y, ya corregida la fecha de ingreso, María entra;
//   - por autorizar no ofrece recalcular (dice que hay que regresarla a borrador); celular sin desbordes.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npm run build && node scripts/verify-nomina-fuera.mjs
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

// Backend simulado: empresa 7, todos quincenales; solo Luis Ángel cumple las reglas al crear.
const recibo = (id, idEmpleado, nombre) => ({
  id, id_empleado: idEmpleado, estado: "vigente", envio_estado: null, transferencia_editada: null,
  datos: { empleado: { nombre, puesto: "Ventas", medio_pago: "Efectivo" }, resumen: { diasPagados: 15, diasRango: 15, diasTrabajados: 13, minTrabajados: 6240, faltas: 0, retardos: 0, minDobles: 0, minTriples: 0 }, alertas: [], dias: [] },
  total_percepciones: 6000, total_descuentos: 0, neto: 6000, transferencia: 0, efectivo: 6000, lineas: [],
});
const FUERA = [
  { id_empleado: 21, nombre: "María López", puesto: "Cajera", motivos: [{ codigo: "ingreso", texto: "Ingresó el 03/12/2026, después del periodo.", arreglo: "trabajo", fecha_ingreso: "2026-12-03" }] },
  { id_empleado: 22, nombre: "Pedro Ruiz", puesto: "Almacén", motivos: [{ codigo: "otra_nomina", texto: "Ya está en la nómina #4 (16/11/2026 al 30/11/2026) sin cancelar.", arreglo: "nomina", id_periodo: 4, estado_periodo: "borrador" }] },
  { id_empleado: 23, nombre: "Rosa Díaz", puesto: null, motivos: [{ codigo: "periodo_formato", texto: "Su periodo de pago tiene un formato raro («quincenal »): vuelve a elegir «Quincenal» en su ficha.", arreglo: "pago", periodo_pago: "quincenal " }] },
  { id_empleado: 24, nombre: "Juan Pérez", puesto: "Chofer", motivos: [{ codigo: "sin_datos", texto: "Sin datos de nómina: falta su periodo de pago y su sueldo.", arreglo: "pago" }] },
  { id_empleado: 25, nombre: "Sofía Mena", puesto: "Ventas", motivos: [{ codigo: "periodo_pago", texto: "Su periodo de pago es Semanal, no Quincenal.", arreglo: "pago", periodo_pago: "Semanal" }] },
];
const estado = { periodo: null, posts: [], corregida: false };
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
    if (p === "/checador/nomina/periodos" && req.method() === "GET") return ok({ ok: true, periodos: per ? [{ ...per, recibos: undefined, fuera: undefined }] : [], puede_autorizar: true });
    if (p === "/checador/nomina/periodos" && req.method() === "POST") {
      const b = req.postDataJSON();
      assert.equal(b.id_empresa, 7);
      // La quincena del reporte (las fechas que eligió el usuario no cambian lo que se prueba aquí).
      estado.periodo = { id: 5, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30", estado: "borrador", version: 1, empleados: 1,
        total_neto: 6000, total_transferencia: 0, total_efectivo: 6000, creado_por_nombre: "Dueño", recibos: [recibo(11, 20, "Luis Ángel Gómez")], fuera: FUERA.map((f) => ({ ...f })) };
      return ok({ ok: true, id: 5, fuera_del_periodo: estado.periodo.fuera }, 201);
    }
    if (p === "/checador/nomina/periodos/5/prenomina") {
      return ok({ ok: true, periodo: { id: 5, estado: per.estado }, anterior: null, departamentos: [], totales: { personas: per.recibos.length, percepciones: 6000, deducciones: 0, isr: 0, imss: 0, imss_patronal: 0, neto: 6000 * per.recibos.length, con_avisos: 0 },
        filas: per.recibos.map((r) => ({ id_recibo: r.id, id_empleado: r.id_empleado, nombre: r.datos.empleado.nombre, puesto: "Ventas", departamento: null, percepciones: 6000, deducciones: 0, isr: 0, imss: 0, imss_patronal: 0, neto: 6000, anterior_neto: null, diferencia: null, cambio: null, cambio_grande: false, nuevo: false, avisos: [] })) });
    }
    const m = /^\/checador\/nomina\/periodos\/5(?:\/(\w+))?$/.exec(p);
    if (m) {
      if (!m[1]) return ok({ ok: true, periodo: { ...per, recibos: undefined, fuera: undefined }, recibos: per.recibos, puede_autorizar: true, sueldos_por_revisar: [], fiscal: null, formal_empresa: false, fuera_del_periodo: per.fuera });
      const b = req.postDataJSON() ?? {};
      estado.posts.push({ accion: m[1], version: b.version });
      assert.equal(b.version, per.version, "manda la versión que vio");
      per.version += 1;
      // Ya con la fecha de ingreso corregida, María cumple y entra al recalcular.
      if (m[1] === "calcular" && estado.corregida) {
        per.recibos.push(recibo(12, 21, "María López"));
        per.fuera = per.fuera.filter((f) => f.id_empleado !== 21);
      }
      if (m[1] === "enviar") per.estado = "por_autorizar";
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

  // 1) Crear una nómina quincenal: el mensaje al crear avisa que no entraron 5.
  await page.goto(base + "/panel/nomina/nominas", { waitUntil: "domcontentloaded" });
  await page.getByText("Aún no hay nóminas.").waitFor({ timeout: 20000 });
  // (05/12/2026) «Nueva nómina» abre el asistente en 3 pasos (/panel/nomina/nueva): se va al paso 3 y se genera.
  await page.getByRole("link", { name: "Nueva nómina" }).first().click();
  await page.waitForURL(/\/panel\/nomina\/nueva/);
  await page.locator("[data-ir-paso='3']").click();
  await page.locator("[data-generar]:not([disabled])").click();
  await page.getByText("Nómina creada en borrador. No entraron 5 personas: revisa quién y por qué en el aviso.").waitFor();
  await page.waitForURL("**/panel/nomina/5");
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor();

  // 2) El aviso, con la lista abierta (5 fuera contra 1 dentro), un motivo por persona y su enlace.
  const aviso = page.locator("[data-aviso='fuera-del-periodo']");
  await aviso.getByText("No entraron 5 personas a esta nómina").waitFor();
  assert.equal(await aviso.locator("[data-ver-fuera]").getAttribute("aria-expanded"), "true");
  await aviso.getByText(/recalcula la nómina y entran solos/).waitFor();
  const enlace = async (id, arreglo) => aviso.locator(`[data-fuera='${id}'] [data-arreglo='${arreglo}']`);
  const esperado = [
    [21, "trabajo", "Corregir fecha de ingreso", "/panel/empleados/21/editar?pestana=trabajo&volver=%2Fpanel%2Fnomina%2F5", "Ingresó el 03/12/2026, después del periodo."],
    [22, "nomina", "Abrir nómina #4", "/panel/nomina/4", "Ya está en la nómina #4 (16/11/2026 al 30/11/2026) sin cancelar."],
    [23, "pago", "Cambiar periodo de pago", "/panel/empleados/23/editar?pestana=pago&volver=%2Fpanel%2Fnomina%2F5", "formato raro («quincenal »)"],
    [24, "pago", "Completar datos de nómina", "/panel/empleados/24/editar?pestana=pago&volver=%2Fpanel%2Fnomina%2F5", "Sin datos de nómina"],
    [25, "pago", "Cambiar periodo de pago", "/panel/empleados/25/editar?pestana=pago&volver=%2Fpanel%2Fnomina%2F5", "Su periodo de pago es Semanal, no Quincenal."],
  ];
  for (const [id, arreglo, texto, href, motivo] of esperado) {
    const a = await enlace(id, arreglo);
    assert.equal((await a.innerText()).trim(), texto, `enlace de ${id}`);
    assert.equal(await a.getAttribute("href"), href, `destino de ${id}`);
    assert.ok((await aviso.locator(`[data-fuera='${id}']`).innerText()).includes(motivo), `motivo de ${id}`);
  }
  // El nombre lleva a su ficha.
  assert.equal(await aviso.locator("[data-fuera='21']").getByRole("link", { name: "María López" }).getAttribute("href"), "/panel/empleados/21?volver=%2Fpanel%2Fnomina%2F5");
  await captura(page, "nomina-fuera-1440");

  // 3) Se puede plegar y volver a abrir.
  await aviso.locator("[data-ver-fuera]").click();
  assert.equal(await aviso.locator("[data-lista-fuera]").count(), 0);
  await aviso.locator("[data-ver-fuera]").click();
  await aviso.locator("[data-lista-fuera]").waitFor();

  // 4) Ya corregida la fecha de ingreso de María: «Recalcular para que entren» la mete (con la versión que se vio).
  estado.corregida = true;
  await aviso.locator("[data-recalcular-fuera]").click();
  await page.getByText("Nómina recalculada con la asistencia actual.").waitFor();
  await aviso.getByText("No entraron 4 personas a esta nómina").waitFor();
  assert.equal(await aviso.locator("[data-fuera='21']").count(), 0, "María ya entró");
  assert.deepEqual(estado.posts.at(-1), { accion: "calcular", version: 1 });
  await page.getByRole("tab", { name: "Asistencia y pago" }).click();
  await page.getByRole("row", { name: /María López/ }).waitFor();
  await page.getByRole("tab", { name: "Prenómina" }).click();

  // 5) Celular: sin desbordes; la lista sigue legible.
  await page.setViewportSize({ width: 390, height: 844 });
  await dormir(400);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), "sin desborde en celular");
  // Las capturas sin los mensajes flotantes encima.
  await page.getByText("Nómina recalculada con la asistencia actual.").waitFor({ state: "hidden", timeout: 20000 });
  await page.getByText(/^Nómina creada\./).waitFor({ state: "hidden", timeout: 20000 });
  await aviso.locator("[data-fuera='22']").scrollIntoViewIfNeeded();
  await captura(page, "nomina-fuera-390");
  await page.setViewportSize({ width: 1440, height: 900 });

  // 6) Por autorizar: no hay Recalcular; dice que hay que regresarla a borrador.
  estado.periodo.estado = "por_autorizar";
  await page.reload({ waitUntil: "domcontentloaded" });
  await aviso.getByText("No entraron 4 personas a esta nómina").waitFor({ timeout: 20000 });
  await aviso.getByText(/regresa la nómina a borrador/).waitFor();
  assert.equal(await aviso.locator("[data-recalcular-fuera]").count(), 0);
  await captura(page, "nomina-fuera-por-autorizar-1440");

  // 7) Sin nadie fuera: no hay aviso.
  estado.periodo.estado = "borrador";
  estado.periodo.fuera = [];
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { name: /Nómina del/ }).waitFor({ timeout: 20000 });
  await dormir(300);
  assert.equal(await page.locator("[data-aviso='fuera-del-periodo']").count(), 0);

  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK nómina fuera: aviso al crear, lista con motivo y enlace por persona, plegar, Recalcular la mete, por autorizar sin Recalcular, sin aviso si nadie falta, celular");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
