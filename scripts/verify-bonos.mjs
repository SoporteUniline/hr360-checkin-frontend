// Verificación en navegador de Nómina → Bonos y descuentos con el backend simulado en memoria:
// lista con quién lo tiene, clic en el renglón → detalle, buscar persona, asignar / quitar / valor propio y guardar en
// bloque, «Se lo ganan todos» al editar, crear uno nuevo (lleva a su detalle). La dirección vieja /panel/nomina/ajustes redirige.
// (01/12/2026, homologación: docs/homologacion.md) Lista del estándar (ResumenFranja que filtra, sugeridos en una fila,
// BarraTabla y «Ver» a la derecha) y detalle como ficha (EncabezadoFicha, FranjaDatos, secciones planas); se revisan las
// medidas del estándar con scripts/lib/estandarNomina.mjs.
// (19/12/2026, revisión de módulos) Buscador en la lista; el detalle no repite datos; «Eliminar» con confirmación solo si
// nunca salió en una nómina (si salió, se explica que solo se desactiva); el renglón cambiado se pinta completo; «$».
// (19/12/2026, INC-NOMINA-BONOS-001) Condiciones de asistencia solo para bonos: un descuento condicionado anterior sale
// con aviso y «Revisar», el formulario no ofrece esa forma a los descuentos y obliga a elegir otra. Tope de importe.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npm run build && node scripts/verify-bonos.mjs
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
const captura = (pg, nombre) => (process.env.CAPTURAS ? pg.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png` }) : null);

// Backend simulado.
const estado = { puts: [], creados: [], ediciones: [], borrados: [] };
const USADO = { 1: 2, 2: 5, 3: 1, 9: 0 }; // en cuántas nóminas salió cada concepto
const conceptos = [
  { id: 1, id_empresa: 7, nombre: "Bono de puntualidad", tipo: "percepcion", forma: "condicionado", condicion: "sin_retardos", valor: 150, activo: 1, para_todos: 0, asignados: 1 },
  { id: 2, id_empresa: 7, nombre: "Despensa", tipo: "percepcion", forma: "fijo", condicion: null, valor: 200, activo: 1, para_todos: 1, asignados: 0 },
  { id: 3, id_empresa: 7, nombre: "Multa por faltas", tipo: "descuento", forma: "condicionado", condicion: "sin_faltas", valor: 300, activo: 1, para_todos: 0, asignados: 1, revisar: true },
];
const personas = [
  { id_empleado: 15, nombre: "Ana Torres", puesto: "Empacadora", valor: null, lo_tiene: true, quitado: false },
  { id_empleado: 16, nombre: "Beto Ruiz", puesto: "Chofer", valor: null, lo_tiene: false, quitado: false },
  { id_empleado: 17, nombre: "Carla Paz", puesto: "Cajera", valor: null, lo_tiene: false, quitado: false },
];
async function rutas(ctx, usuario) {
  const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" };
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace("/api", "");
    if (p.endsWith("/users/verify/token")) return ok({ user: usuario() });
    if (p === "/checador/nomina/conceptos" && req.method() === "GET") return ok({ ok: true, conceptos, para_todos_disponible: true });
    if (p === "/checador/nomina/conceptos" && req.method() === "POST") {
      const b = req.postDataJSON();
      estado.creados.push(b);
      conceptos.push({ ...b, id: 9, activo: 1, para_todos: b.para_todos ? 1 : 0, asignados: 0 });
      return ok({ ok: true, id: 9 }, 201);
    }
    const m = /^\/checador\/nomina\/conceptos\/(\d+)(\/personas)?$/.exec(p);
    if (m) {
      const c = conceptos.find((x) => x.id === Number(m[1]));
      if (m[2]) {
        const b = req.postDataJSON();
        estado.puts.push(b);
        for (const x of b.cambios) Object.assign(personas.find((q) => q.id_empleado === x.id_empleado), { lo_tiene: x.lo_tiene, valor: x.valor == null ? null : Number(x.valor), quitado: Boolean(c.para_todos) && !x.lo_tiene });
        return ok({ ok: true, guardados: b.cambios.length });
      }
      if (req.method() === "DELETE") {
        if (USADO[c.id]) return ok({ ok: false, error: "Ya salió en nóminas. Desactívalo." }, 409);
        estado.borrados.push(c.id); conceptos.splice(conceptos.indexOf(c), 1); return ok({ ok: true });
      }
      if (req.method() === "PUT") { const b = req.postDataJSON(); estado.ediciones.push(b); Object.assign(c, { ...b, para_todos: b.para_todos ? 1 : 0, activo: b.activo ? 1 : 0, revisar: b.tipo === "descuento" && b.forma === "condicionado" }); return ok({ ok: true }); }
      return ok({ ok: true, concepto: c, usado_en_nominas: USADO[c.id] ?? 0, para_todos_disponible: true, personas: c.id === 9 ? personas.map((q) => ({ ...q, lo_tiene: false, valor: null })) : personas });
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
  await rutas(ctx, () => ({ id_usuario: 1, tipo_usuario: "Recruiter", nombre: "RH Prueba", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Empacadora" }] }));
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errores.push(e.message));

  // 1) La dirección vieja lleva a la nueva; lista con quién lo tiene.
  await page.goto(base + "/panel/nomina/ajustes", { waitUntil: "domcontentloaded" });
  await page.waitForURL("**/panel/nomina/bonos");
  await page.getByRole("link", { name: "Bono de puntualidad" }).waitFor({ timeout: 20000 });
  const filaDespensa = await page.getByRole("row", { name: "Despensa" }).innerText();
  assert.ok(filaDespensa.includes("Todos"), "Despensa es para todos");
  assert.ok((await page.getByRole("row", { name: "Bono de puntualidad" }).innerText()).includes("1 persona"));
  await captura(page, "bonos-lista");
  // Franja: Bonos activos / Descuentos activos / Inactivos filtran; «Todos» lo quita. Sugeridos en una fila sin tarjeta.
  await page.locator("[data-resumen-franja]").getByRole("button", { name: /^Bonos activos 2/ }).waitFor();
  await page.locator("[data-resumen-franja]").getByRole("button", { name: /^Descuentos activos/ }).click();
  await page.getByRole("row", { name: "Despensa" }).waitFor({ state: "detached" });
  await page.getByRole("row", { name: "Multa por faltas" }).waitFor();
  await page.locator("[data-franja-todos]").click();
  await page.getByRole("row", { name: "Despensa" }).waitFor();
  // Buscador por nombre, sin importar acentos ni mayúsculas.
  await page.locator("[data-buscar-bonos]").fill("DESPEN");
  await page.getByRole("row", { name: "Bono de puntualidad" }).waitFor({ state: "detached" });
  await page.getByRole("row", { name: "Despensa" }).waitFor();
  await page.locator("[data-buscar-bonos]").fill("");
  await page.getByRole("row", { name: "Bono de puntualidad" }).waitFor();
  await page.locator("[data-sugeridos]").getByRole("button", { name: "Bono de asistencia" }).waitFor();
  assert.equal(await page.getByRole("row", { name: "Despensa" }).getByRole("link", { name: "Ver bono o descuento" }).getAttribute("href"), "/panel/nomina/bonos/2");
  await revisarEstandarNomina(page, "bonos lista", "[data-modulo-nomina]");
  // Descuento condicionado anterior: aviso arriba y «Revisar» en su estado.
  await page.locator("[data-aviso-revisar]").getByText(/«Multa por faltas» depende de la asistencia y ya no se aplica/).waitFor();
  await page.locator("[data-revisar='3']").getByText("Revisar").waitFor();
  await captura(page, "bonos-lista-revisar");

  // 2) Clic en el renglón → detalle. Buscar a Carla, asignarle con valor propio y quitárselo a Ana; guardar en bloque.
  await page.getByRole("row", { name: "Bono de puntualidad" }).getByRole("cell").nth(3).click();
  await page.waitForURL("**/panel/nomina/bonos/1");
  await page.getByRole("heading", { name: "Bono de puntualidad" }).waitFor();
  await revisarEstandarNomina(page, "bono detalle", "[data-ficha-bono]");
  // Cada dato una vez; ya salió en 2 nóminas → sin «Eliminar» y con la explicación de desactivar.
  const ficha = page.locator("[data-ficha-bono]");
  assert.equal(await ficha.getByText("Si cumple la asistencia (sin retardos)").count(), 1, "cómo se aplica solo en el subtítulo");
  assert.equal(await ficha.getByText("Valor sugerido", { exact: true }).count(), 1, "valor sugerido solo en la franja");
  assert.equal(await ficha.locator("[data-eliminar-bono]").count(), 0, "usado: no se elimina");
  await ficha.locator("[data-usado-en-nominas]").getByText(/2 · ya no se puede eliminar; .*desactívalo/).waitFor();
  await page.getByLabel("Buscar persona").fill("carla");
  assert.equal(await page.getByRole("checkbox", { name: /lo tiene/ }).count(), 1, "el buscador filtra");
  await page.getByRole("checkbox", { name: "Carla Paz lo tiene" }).check();
  await page.getByLabel("Valor propio de Carla Paz").fill("300");
  await page.getByLabel("Buscar persona").fill("");
  await page.getByRole("checkbox", { name: "Ana Torres lo tiene" }).uncheck();
  await page.getByText("2 cambios sin guardar").waitFor();
  // El renglón cambiado se pinta completo, también la columna fija del nombre; el valor propio lleva «$».
  const fondos = await page.locator("tr[data-cambiado]").first().evaluate((tr) => [...tr.children].map((td) => getComputedStyle(td).backgroundColor));
  assert.equal(new Set(fondos).size, 1, `todas las celdas del mismo color: ${fondos}`);
  assert.notEqual(fondos[0], "rgb(255, 255, 255)");
  assert.equal(await page.getByRole("row", { name: /Carla Paz/ }).getByText("$", { exact: true }).count(), 1);
  await captura(page, "bonos-detalle");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await page.getByText("2 cambios sin guardar").waitFor({ state: "detached" });
  assert.deepEqual(estado.puts[0].cambios.map((x) => [x.id_empleado, x.lo_tiene, x.valor == null ? null : Number(x.valor)]).sort(), [[15, false, null], [17, true, 300]]);
  // Filtro «Lo tienen» y marcar a todos los visibles.
  await page.getByRole("button", { name: "Lo tienen", exact: true }).click();
  assert.deepEqual(await page.getByRole("checkbox", { name: /lo tiene/ }).count(), 1);
  await page.getByRole("button", { name: "Todas", exact: true }).click();

  // (19/12/2026) Tope de importe: más de $10,000,000 no se envía y se explica; se descarta.
  const putsAntes = estado.puts.length;
  await page.getByRole("checkbox", { name: "Beto Ruiz lo tiene" }).check();
  await page.getByLabel("Valor propio de Beto Ruiz").fill("10000001");
  await page.getByRole("button", { name: "Guardar cambios" }).click();
  await page.getByText("Revisa los importes: cada uno debe ser de $0 a $10,000,000.").first().waitFor();
  assert.equal(estado.puts.length, putsAntes, "no se envía");
  await page.getByRole("button", { name: "Descartar" }).click();

  // 3) Editar → «Se lo ganan todos».
  await page.getByRole("button", { name: "Editar" }).click();
  await page.getByRole("dialog").getByRole("checkbox", { name: /Se lo ganan todos/ }).check();
  await page.getByRole("dialog").getByRole("button", { name: "Guardar" }).click();
  await page.getByText("Se lo ganan todos. Para que alguien no lo tenga, quítale la marca.").waitFor();
  assert.equal(estado.ediciones[0].para_todos, true);

  // 3b) El descuento anterior: aviso en su ficha; al editar no se ofrece la condición y hay que elegir otra forma.
  await page.goto(base + "/panel/nomina/bonos/3", { waitUntil: "domcontentloaded" });
  await page.locator("[data-aviso-revisar]").getByText(/ya no se aplica en las nóminas/).waitFor({ timeout: 20000 });
  await page.getByRole("button", { name: "Editar" }).click();
  const dRev = page.getByRole("dialog");
  await dRev.locator("[data-aviso-revisar-form]").waitFor();
  assert.equal(await dRev.locator("[data-forma]").inputValue(), "", "no se cambia sola de forma");
  assert.equal(await dRev.locator("[data-forma] option", { hasText: "Si cumple la asistencia" }).count(), 0);
  await captura(page, "bonos-editar-revisar");
  await dRev.getByRole("button", { name: "Guardar" }).click();
  await dormir(300);
  assert.equal(estado.ediciones.length, 1, "sin elegir forma no se guarda");
  await dRev.locator("[data-forma]").selectOption("manual");
  await dRev.getByRole("button", { name: "Guardar" }).click();
  await page.locator("[data-aviso-revisar]").waitFor({ state: "detached" });
  assert.equal(estado.ediciones[1].forma, "manual");

  // 4) Nuevo desde la lista → lleva a su detalle.
  await page.getByRole("link", { name: "Bonos y descuentos" }).first().click();
  await page.waitForURL(/\/panel\/nomina\/bonos$/);
  await page.getByRole("button", { name: "Nuevo bono o descuento" }).click();
  const dlg = page.getByRole("dialog");
  // Un descuento no ofrece «Si cumple la asistencia»; al volver a bono sí.
  await dlg.getByLabel("Tipo").selectOption("descuento");
  assert.equal(await dlg.locator("[data-forma] option", { hasText: "Si cumple la asistencia" }).count(), 0);
  await dlg.getByText("Las condiciones de asistencia son solo para bonos").waitFor();
  await dlg.getByLabel("Tipo").selectOption("percepcion");
  assert.equal(await dlg.locator("[data-forma] option", { hasText: "Si cumple la asistencia" }).count(), 1);
  await dlg.getByLabel("Nombre").fill("Bono de productividad");
  await dlg.getByLabel("Valor ($)").fill("500");
  await dlg.getByRole("button", { name: "Guardar" }).click();
  await page.waitForURL("**/panel/nomina/bonos/9");
  assert.deepEqual([estado.creados[0].nombre, estado.creados[0].valor, estado.creados[0].para_todos, estado.creados[0].id_empresa], ["Bono de productividad", 500, false, 7]);

  // 5) Nunca salió en una nómina → «Eliminar» pide confirmación; «Volver» no borra; «Eliminar» borra y regresa a la lista.
  await page.getByText("Ninguna · si se creó por error, lo puedes eliminar").waitFor();
  await page.locator("[data-eliminar-bono]").click();
  const confirma = page.getByRole("alertdialog");
  await confirma.getByText("¿Eliminar el bono «Bono de productividad»?").waitFor();
  await captura(page, "bonos-eliminar");
  await confirma.getByRole("button", { name: "Volver" }).click();
  assert.deepEqual(estado.borrados, [], "Volver no borra");
  await page.locator("[data-eliminar-bono]").click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Eliminar" }).click();
  await page.waitForURL(/\/panel\/nomina\/bonos$/);
  assert.deepEqual(estado.borrados, [9]);
  await page.getByRole("row", { name: "Despensa" }).waitFor();
  assert.equal(await page.getByRole("row", { name: "Bono de productividad" }).count(), 0);

  // 6) Celular: sin desborde.
  await page.setViewportSize({ width: 390, height: 844 });
  await dormir(400);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= 390), "sin desborde en celular");
  await ctx.close();

  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK bonos: dirección vieja redirige, lista con quién lo tiene, renglón → detalle, buscador, asignar/quitar/valor en bloque, «para todos», nuevo → detalle, buscador de la lista, sin datos repetidos, eliminar solo si no se usó (con confirmación), renglón cambiado completo, «$», celular");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
