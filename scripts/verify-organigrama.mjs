// Verificación en navegador del Organigrama (OT-005 · R1, 18/12/2026; APROBADO R1; D-008):
// 1) Por persona: árbol con fotos o iniciales, «Sin jefe activo» arriba; clic → ficha del empleado.
// 2) Por puesto (vacante abierta con enlace) y por departamento. 3) Unidad de negocio: «Reporta a … · otra unidad».
// 4) Buscar marca y abre la rama. 5) Diseñar: «Reporta a» → confirmación con efectos → PUT /jefe/:id; círculo avisado sin
//    pedir confirmación; arrastrar sobre otra tarjeta abre la confirmación; el estilo se guarda (PUT /diseno).
// 6) Descargar PNG. 7) En 390 px se ve como lista con controles de 44 px, sin desbordes.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-organigrama.mjs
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
const P = (id, nombre, puesto, departamento, unidad, jefe, foto = null) => ({ id, nombre, puesto, departamento, unidad, foto, jefe });
const estado = () => ({
  pedidos: [],
  personas: [
    P(1, "Laura Méndez", "Directora general", "Dirección", "Matriz", null, `${API}/fotos/laura.jpg`),
    P(2, "Jorge Ramírez", "Director de operaciones", "Operaciones", "Matriz", 1),
    P(3, "Paola Vega", "Gerente de sucursal", "Operaciones", "Monterrey", 2),
    P(4, "Daniela Peña", "Cajero", "Operaciones", "Monterrey", 3),
    P(5, "Iván Campos", "Cajero", "Operaciones", "Monterrey", 3),
    P(6, "Ricardo Torres", "Director comercial", "Ventas", "Matriz", 1),
    P(7, "Camila Flores", "Ejecutivo de ventas", "Ventas", "Monterrey", 6),
    P(8, "Sofía Herrera", "Gerente de RH", "Recursos Humanos", "Matriz", 1),
    P(10, "Héctor Luna", "Almacenista", "Operaciones", "Monterrey", 99),
  ],
  diseno: { tarjeta: "foto", color: "depto", mostrar: { depto: true, unidad: true, vacantes: true } },
});
const formaCirculo = (S, id, jefe) => { let a = jefe; const v = new Set(); while (a != null && !v.has(a)) { if (a === id) return true; v.add(a); a = S.personas.find((p) => p.id === a)?.jefe ?? null; } return false; };

async function mocks(ctx, S) {
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" };
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(data) });
    if (url.origin !== API) return route.abort();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.startsWith("/fotos/")) return route.fulfill({ status: 404, headers: cors, body: "" }); // sin foto → iniciales
    const p = url.pathname.replace(/^\/api/, "");
    const metodo = req.method();
    const cuerpo = req.postData() ? JSON.parse(req.postData()) : null;
    S.pedidos.push({ metodo, ruta: p, cuerpo, query: Object.fromEntries(url.searchParams) });
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/checador/organigrama" && metodo === "GET") {
      assert.equal(url.searchParams.get("empresa"), "10");
      return json({ personas: S.personas, unidades: ["Matriz", "Monterrey"], departamentos: ["Dirección", "Operaciones", "Ventas", "Recursos Humanos"],
        vacantes: [{ id: 70, titulo: "Cajero de fin de semana", puesto: "Cajero", plazas: 2, departamento: "Operaciones", unidad: "Monterrey" },
          { id: 71, titulo: "Contador", puesto: "Contador", plazas: 1, departamento: null, unidad: "Matriz" }], diseno: S.diseno });
    }
    if (p === "/checador/organigrama/efectos") {
      const id = Number(url.searchParams.get("empleado"));
      const jefe = url.searchParams.get("jefe") ? Number(url.searchParams.get("jefe")) : null;
      return json({ error: formaCirculo(S, id, jefe) ? "Círculo" : null, jefe_anterior: S.personas.find((x) => x.id === id).jefe,
        equipo: S.personas.filter((x) => x.jefe === id).length, solicitudes_pendientes: id === 4 ? 2 : 0 });
    }
    const m = p.match(/^\/checador\/organigrama\/jefe\/(\d+)$/);
    if (m && metodo === "PUT") {
      const persona = S.personas.find((x) => x.id === Number(m[1]));
      const anterior = persona.jefe;
      persona.jefe = cuerpo.id_jefe;
      return json({ id: persona.id, jefe: persona.jefe, jefe_anterior: anterior });
    }
    if (p === "/checador/organigrama/diseno" && metodo === "PUT") { S.diseno = cuerpo.diseno; return json({ diseno: S.diseno }); }
    return json({});
  });
}
const nuevoContexto = async (browser, viewport, S) => {
  const ctx = await browser.newContext({ viewport, locale: "es-MX", timezoneId: "America/Mexico_City", acceptDownloads: true });
  await ctx.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctx, S);
  return ctx;
};
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const alto44 = async (loc) => (await loc.boundingBox()).height >= 43.5;
const puts = (S) => S.pedidos.filter((x) => x.metodo === "PUT");
const tarjeta = (pg, id) => pg.locator(`[data-persona="${id}"]`);

let exito = false;
const errores = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }

  // ── Escritorio ──
  {
    const S = estado();
    const ctx = await nuevoContexto(browser, { width: 1440, height: 900 }, S);
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(base + "/panel/organigrama", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Organigrama" }).waitFor({ timeout: 30000 });
    await tarjeta(pg, 1).waitFor({ timeout: 30000 });
    assert.equal(await pg.locator("[data-vista=persona][data-forma=arbol]").count(), 1, "árbol por persona en escritorio");
    // Las iniciales salen cuando la foto falla (onError, tras el 404): esperar en vez de contar al instante.
    await tarjeta(pg, 1).getByText("LM", { exact: true }).waitFor({ timeout: 10000 });
    assert.equal(await tarjeta(pg, 1).getByText("LM", { exact: true }).count(), 1, "sin foto que cargue → iniciales");
    assert.equal(await tarjeta(pg, 4).count(), 1, "tercer nivel visible (pocos empleados: nada plegado)");
    await tarjeta(pg, 10).getByText("Sin jefe activo").waitFor();
    assert.ok(await sinDesborde(pg), "1440: sin desborde");
    await captura(pg, "organigrama-persona-1440");

    // Plegar y desplegar el equipo de Jorge.
    await tarjeta(pg, 2).getByRole("button", { name: "Ocultar a quienes dependen de Jorge Ramírez" }).click();
    assert.equal(await tarjeta(pg, 4).count(), 0);
    await tarjeta(pg, 2).getByRole("button", { name: "Mostrar a quienes dependen de Jorge Ramírez" }).click();
    await tarjeta(pg, 4).waitFor();

    // Por puesto: Cajero con 2 personas y su vacante; la vacante sin puesto, en la nota.
    await pg.getByRole("tab", { name: "Por puesto" }).click();
    const cajero = pg.locator('[data-puesto="Cajero"]');
    await cajero.waitFor();
    await cajero.getByText("2 personas").waitFor();
    assert.equal(await cajero.locator('[data-vacante="70"]').getAttribute("href"), "/panel/reclutamiento/vacantes/70");
    await pg.locator("[data-vacantes-sueltas]").getByRole("link", { name: "Contador" }).waitFor();
    await captura(pg, "organigrama-puesto-1440");

    // Por departamento.
    await pg.getByRole("tab", { name: "Por departamento" }).click();
    await pg.locator('[data-departamento="Operaciones"]').getByText("Jorge Ramírez").waitFor();
    await captura(pg, "organigrama-depto-1440");

    // Unidad Monterrey: Paola reporta a alguien de Matriz.
    await pg.getByRole("tab", { name: "Por persona" }).click();
    await pg.locator("[data-filtro-unidad]").selectOption("Monterrey");
    await tarjeta(pg, 3).getByText("Reporta a Jorge Ramírez · Matriz").waitFor();
    assert.equal(await tarjeta(pg, 1).count(), 0);
    await pg.locator("[data-filtro-unidad]").selectOption("");

    // Buscar.
    await pg.getByLabel("Buscar en el organigrama").fill("daniela");
    await pg.waitForFunction(() => document.querySelector('[data-persona="4"]')?.className.includes("encontrada"));
    await pg.getByLabel("Buscar en el organigrama").fill("");

    // Clic → ficha.
    await tarjeta(pg, 6).click();
    await pg.waitForURL(/\/panel\/empleados\/6$/);
    await pg.goto(base + "/panel/organigrama", { waitUntil: "domcontentloaded" });
    await tarjeta(pg, 1).waitFor({ timeout: 30000 });

    // Diseñar: «Reporta a» con confirmación y efectos.
    await pg.locator("[data-disenar]").click();
    await pg.locator("[data-panel-diseno]").waitFor();
    await tarjeta(pg, 4).click();
    await pg.locator("[data-reporta-a]").selectOption("1");
    const dlg = pg.getByRole("dialog", { name: "Cambiar jefe inmediato" });
    await dlg.waitFor();
    await dlg.getByText("tiene 2 pendientes", { exact: false }).waitFor();
    await dlg.getByText("en lugar de Paola Vega", { exact: false }).waitFor();
    await captura(pg, "organigrama-confirmar-1440");
    await dlg.getByRole("button", { name: "Cambiar jefe" }).click();
    await dlg.waitFor({ state: "detached" });
    assert.deepEqual(puts(S).at(-1), { metodo: "PUT", ruta: "/checador/organigrama/jefe/4", cuerpo: { id_jefe: 1 }, query: {} });
    await pg.locator("[data-aviso-organigrama]").getByText("Daniela Peña ahora reporta a Laura Méndez.").waitFor();

    // Círculo: Laura no puede reportar a Jorge (Jorge le reporta a ella). Se avisa y no se abre la confirmación.
    const antes = puts(S).length;
    await tarjeta(pg, 1).click();
    await pg.locator("[data-reporta-a]").selectOption("2");
    await pg.locator("[data-aviso-organigrama]").getByText("no puede ser su jefe", { exact: false }).waitFor();
    assert.equal(await dlg.count(), 0);
    assert.equal(puts(S).length, antes);

    // Arrastrar a Iván sobre Ricardo → confirmación; Cancelar no cambia nada.
    await tarjeta(pg, 5).dragTo(tarjeta(pg, 6));
    await dlg.waitFor();
    await dlg.getByText("Iván Campos", { exact: false }).first().waitFor();
    await dlg.getByRole("button", { name: "Cancelar" }).click();
    await dlg.waitFor({ state: "detached" });
    assert.equal(puts(S).length, antes);

    // Estilo: Compacta se guarda para la empresa.
    await pg.locator("[data-panel-diseno]").getByRole("button", { name: "Compacta" }).click();
    await pg.locator("[data-estado-diseno]").getByText("Guardado para esta empresa.").waitFor();
    assert.equal(puts(S).at(-1).ruta, "/checador/organigrama/diseno");
    assert.equal(puts(S).at(-1).cuerpo.diseno.tarjeta, "compacta");
    assert.equal(puts(S).at(-1).cuerpo.id_empresa, 10);
    await captura(pg, "organigrama-disenar-1440");
    await pg.locator("[data-disenar]").click();

    // Descargar PNG.
    const [descarga] = await Promise.all([pg.waitForEvent("download", { timeout: 30000 }), pg.getByRole("button", { name: "PNG" }).click()]);
    assert.equal(descarga.suggestedFilename(), "organigrama-persona.png");
    await ctx.close();
  }

  // ── Teléfono ──
  {
    const S = estado();
    const ctx = await nuevoContexto(browser, { width: 390, height: 844 }, S);
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(base + "/panel/organigrama", { waitUntil: "domcontentloaded" });
    const lista = pg.locator("[data-lista-organigrama]");
    await lista.waitFor({ timeout: 30000 });
    await lista.locator('[data-fila="p:1"]').waitFor();
    for (const b of await lista.getByRole("button", { name: /Ocultar|Mostrar/ }).all()) assert.ok(await alto44(b), "plegar de 44 px");
    assert.ok(await alto44(lista.locator('[data-fila="p:4"]')), "fila de 44 px o más");
    assert.ok(await sinDesborde(pg), "390: sin desborde");
    // Cada pestaña se ve completa o vive en una franja que se desliza con el dedo (no recortada por un overflow oculto).
    const recortadas = await pg.locator('[role="tablist"][aria-label="Tipo de organigrama"] [role="tab"]').evaluateAll((tabs) => tabs.filter((t) => {
      const r = t.getBoundingClientRect();
      if (r.left >= 0 && r.right <= innerWidth) return false;
      for (let p = t.parentElement; p; p = p.parentElement) if (/(auto|scroll)/.test(getComputedStyle(p).overflowX)) return false;
      return true;
    }).map((t) => t.textContent));
    assert.deepEqual(recortadas, [], "390: pestañas recortadas");
    await captura(pg, "organigrama-lista-390");
    // Diseñar en teléfono: tocar la fila y usar «Reporta a».
    await pg.locator("[data-disenar]").click();
    await lista.locator('[data-fila="p:5"]').click();
    await pg.locator("[data-reporta-a]").selectOption("6");
    const dlg = pg.getByRole("dialog", { name: "Cambiar jefe inmediato" });
    await dlg.waitFor();
    await dlg.getByRole("button", { name: "Cambiar jefe" }).click();
    await dlg.waitFor({ state: "detached" });
    assert.deepEqual(puts(S).at(-1).cuerpo, { id_jefe: 6 });
    assert.ok(await sinDesborde(pg), "390: sin desborde en Diseñar");
    await captura(pg, "organigrama-disenar-390");
    await pg.locator("[data-disenar]").click();
    await lista.locator('[data-fila="p:8"]').click();
    await pg.waitForURL(/\/panel\/empleados\/8$/);
    await ctx.close();
  }

  assert.deepEqual(errores, [], "sin errores de página");
  exito = true;
  console.log("✓ OT-005 · Organigrama: por persona, puesto y departamento; unidad; buscar; ficha; Diseñar con confirmación, círculo y arrastre; estilo; PNG; lista en 390");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
