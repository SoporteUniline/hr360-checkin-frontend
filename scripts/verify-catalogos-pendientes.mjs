// Verificación en navegador de las tres mejoras pendientes (03/12/2026). Backend simulado (nada sale a internet):
//   A. Tareas › Proyectos (/panel/tareas/proyectos): Editar (misma ventana que «Nuevo proyecto», PUT con los campos),
//      también desde el proyecto abierto; Archivar con confirmación (dice cuántas tareas tiene; PUT { archivar });
//      filtro «Archivados» (GET /proyectos/archivados) y Restaurar (PUT { desarchivar }).
//   B. Evaluaciones › Objetivos (/panel/evaluaciones/objetivos), RH: Editar un objetivo de área (misma ventana que el
//      alta; PUT /area-objectives/:id con área, título, periodo, descripción y versión) y Archivar con confirmación
//      (POST /area-objectives/:id/archive). 409 VERSION se avisa. «Activos | Archivados» (GET ?archivados=1) y
//      Restaurar (POST /area-objectives/:id/restore, con aviso «Objetivo de área restaurado»).
//   C. Catálogos › Categorías del expediente: columna «Documentos» y el aviso de cuántos documentos la usan al eliminar.
//   D. 1440 y 390 px: capturas, sin desborde horizontal.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta/capturas PLAYWRIGHT_MODULE_PATH=… node scripts/verify-catalogos-pendientes.mjs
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
const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Mexico_City" }).format(new Date());
const anio = hoy.slice(0, 4);

const empresas = [{ id_empresa: 10, nombre: "Uniline", estado: "Activo", zona_horaria: "America/Mexico_City" }];
const rh = { id_usuario: 7, tipo_usuario: "Recruiter", nombre: "Laura RH", id_empresa: 10, empresas: [10], empresas_detalle: empresas, zona_horaria: "America/Mexico_City" };

let S;
const reiniciar = () => {
  S = {
    proyectos: [
      { id: 1, id_empresa: 10, nombre: "Apertura sucursal Norte", descripcion: "Abrir en enero", color: "#2563eb", id_responsable_empleado: 15, fecha_fin: "2027-01-15", archivado_en: null },
      { id: 2, id_empresa: 10, nombre: "Remodelación de cocina", descripcion: "", color: "#dc2626", id_responsable_empleado: null, fecha_fin: null, archivado_en: null },
      { id: 3, id_empresa: 10, nombre: "Inventario 2025", descripcion: "Conteo anual", color: "#059669", id_responsable_empleado: 16, fecha_fin: "2025-12-31", archivado_en: "2026-01-10 10:00:00" },
    ],
    tareas: [
      { id: 50, id_proyecto: 1, titulo: "Instalar reloj", id_responsable: 15, prioridad: "alta", estado: "hecho", fecha_limite: "2026-11-30", pasos: [], version: 1 },
      { id: 51, id_proyecto: 1, titulo: "Contratar cajeros", id_responsable: 16, prioridad: "media", estado: "en_proceso", fecha_limite: "2026-12-20", pasos: [], version: 1 },
      { id: 52, id_proyecto: 1, titulo: "Letrero", id_responsable: 15, prioridad: "baja", estado: "por_hacer", fecha_limite: null, pasos: [], version: 1 },
    ],
    areas: [
      { id: 1, area: "Ventas", period: anio, title: "Crecer 20 % contra el año pasado", description: "Meta anual", revision: 1 },
      { id: 2, area: "Cocina", period: anio, title: "Merma menor a 3 %", description: null, revision: 4 },
      { id: 3, area: "Piso", period: anio, title: "Rotación menor a 10 %", description: null, revision: 2, archivedAt: `${anio}-11-02T16:00:00.000Z` },
    ],
    categorias: [
      { id: 1, empresa_id: 10, nombre: "Identificación", descripcion: "INE, CURP, pasaporte", color: "#2563EB", orden: 1, activo: 1, es_sistema: 1, documentos: 42 },
      { id: 3, empresa_id: 10, nombre: "Permisos", descripcion: "Permisos firmados", color: "#16A34A", orden: 2, activo: 1, es_sistema: 0, documentos: 3 },
      { id: 4, empresa_id: 10, nombre: "Uniformes", descripcion: "", color: "#D97706", orden: 3, activo: 1, es_sistema: 0, documentos: 0 },
    ],
    versionVieja: false,
    pedidos: [],
  };
};
const sesion = () => ({ todos: false, modulos: { 10: [...OPCIONALES] } });
const personas = [
  { id: 15, nombre: "Ana Torres", id_puesto: 1, puesto: "Encargada", departamento: "Ventas", sucursal: "Centro", id_jefe_inmediato: null, hoy: "en_jornada" },
  { id: 16, nombre: "Beto Ríos", id_puesto: 2, puesto: "Cajero", departamento: "Cocina", sucursal: "Centro", id_jefe_inmediato: 15, hoy: "sin_checar" },
];
const capacidades = {
  profile: "hr", employeeId: null, userId: 7, companyId: 10,
  scopes: ["campaigns", "templates", "objectives", "calibration", "feedback", "settings", "results", "team", "oneonones", "assignments", "dashboard"],
  flags: { canManageTemplates: true, canManageLevels: true, canManagePermissions: true, canManageSettings: true, canViewCompanyPeople: true, canManageCampaigns: true, canViewCampaigns: true, canViewTeam: true, canViewResults: true, canPublishResults: true, canViewDashboard: true },
  limits: {}, settings: {},
};

async function mocks(ctx) {
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type,if-match,idempotency-key", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(data) });
    if (url.origin === base) return json({});
    if (url.origin !== API) return route.abort();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace(/^\/api/, "");
    const metodo = req.method();
    const cuerpo = (() => { try { return req.postData() ? JSON.parse(req.postData()) : null; } catch { return null; } })();
    S.pedidos.push({ metodo, p, q: url.search, cuerpo });
    let m;
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });

    // ——— Tareas ———
    if (p === "/checador/tareas/modulo") return json({ ok: true, activo: true, puede_activar: true, derecho: true });
    if (p === "/checador/tareas/panel") {
      return json({
        ok: true, hoy, zona: "America/Mexico_City",
        proyectos: S.proyectos.filter((x) => !x.archivado_en),
        tareas: S.tareas.map((t) => ({ ...t, descripcion: "", pide_foto: false, orden: 0, comentarios: [], fotos: [], historial: [] })),
        personas, checklists: [], puestos: [], sucursales: ["Centro"], departamentos: ["Cocina", "Ventas"],
      });
    }
    if (p === "/checador/tareas/envios") return json({ ok: true, envios: [] });
    if (p === "/checador/tareas/proyectos/archivados" && metodo === "GET") {
      assert.equal(url.searchParams.get("empresa"), "10");
      return json({ ok: true, proyectos: S.proyectos.filter((x) => x.archivado_en).map((x) => ({ ...x, tareas: 4, hechas: 4 })) });
    }
    if ((m = p.match(/^\/checador\/tareas\/proyectos\/(\d+)$/)) && metodo === "PUT") {
      const pr = S.proyectos.find((x) => x.id === Number(m[1]));
      if (!pr) return json({ ok: false, error: "No existe ese proyecto." }, 404);
      if (pr.archivado_en) {
        if (!cuerpo.desarchivar) return json({ ok: false, error: "Ese proyecto está archivado. Restáuralo para hacerle cambios.", codigo: "ARCHIVADO" }, 409);
        pr.archivado_en = null;
        return json({ ok: true });
      }
      if (cuerpo.archivar) { pr.archivado_en = "2026-12-03 10:00:00"; return json({ ok: true }); }
      Object.assign(pr, { nombre: cuerpo.nombre, descripcion: cuerpo.descripcion, color: cuerpo.color, fecha_fin: cuerpo.fecha_fin, id_responsable_empleado: cuerpo.id_responsable_empleado });
      return json({ ok: true });
    }

    // ——— Evaluaciones ———
    if (p.startsWith("/checador/evaluaciones-desempeno/")) {
      const e = p.slice("/checador/evaluaciones-desempeno".length);
      if (e === "/capabilities") return json({ data: capacidades });
      if (e === "/colleagues") return json({ data: personas.map((x) => ({ id: x.id, name: x.nombre, area: x.departamento, managerId: x.id_jefe_inmediato })) });
      if (e === "/objectives") return json({ data: [] });
      if (e === "/area-objectives" && metodo === "GET") {
        const archivados = url.searchParams.get("archivados") === "1";
        return json({ data: S.areas.filter((a) => a.period === url.searchParams.get("period") && Boolean(a.archivedAt) === archivados)
          .map(({ archivedAt, ...a }) => (archivados ? { ...a, archivedAt } : a)) });
      }
      if ((m = e.match(/^\/area-objectives\/(\d+)$/)) && metodo === "PUT") {
        const a = S.areas.find((x) => x.id === Number(m[1]) && !x.archivedAt);
        if (!a) return json({ error: { code: "NO_ENCONTRADO", message: "No encontramos ese objetivo de área." } }, 404);
        if (S.versionVieja || Number(cuerpo.revision) !== a.revision) return json({ error: { code: "VERSION", message: "Alguien más lo cambió. Recarga y vuelve a intentar." } }, 409);
        Object.assign(a, { area: cuerpo.area, title: cuerpo.title, description: cuerpo.description ?? null, period: cuerpo.period, revision: a.revision + 1 });
        return json({ data: { ...a } });
      }
      if ((m = e.match(/^\/area-objectives\/(\d+)\/archive$/)) && metodo === "POST") {
        const a = S.areas.find((x) => x.id === Number(m[1]) && !x.archivedAt);
        if (!a) return json({ error: { code: "NO_ENCONTRADO", message: "No encontramos ese objetivo de área." } }, 404);
        Object.assign(a, { archivedAt: "2026-12-03T16:00:00.000Z", revision: a.revision + 1 });
        return json({ data: { archived: true } });
      }
      if ((m = e.match(/^\/area-objectives\/(\d+)\/restore$/)) && metodo === "POST") {
        const a = S.areas.find((x) => x.id === Number(m[1]));
        if (!a) return json({ error: { code: "NO_ENCONTRADO", message: "No encontramos ese objetivo de área." } }, 404);
        if (!a.archivedAt) return json({ error: { code: "NO_ARCHIVADO", message: "Ese objetivo de área no está archivado." } }, 409);
        Object.assign(a, { archivedAt: null, revision: a.revision + 1 });
        return json({ data: { restored: true } });
      }
      return json({ data: [] });
    }

    // ——— Categorías del expediente ———
    if ((m = p.match(/^\/checador\/expediente\/categorias\/item\/(\d+)$/)) && metodo === "DELETE") {
      const c = S.categorias.find((x) => x.id === Number(m[1]));
      c.activo = 0;
      return json({ message: "Categoría desactivada" });
    }
    if ((m = p.match(/^\/checador\/expediente\/categorias\/(\d+)$/)) && metodo === "GET") {
      return json({ categorias: S.categorias.filter((c) => c.empresa_id === Number(m[1])).sort((a, b) => a.orden - b.orden) });
    }
    return json({});
  });
}

const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const pedidos = (metodo, re) => S.pedidos.filter((x) => x.metodo === metodo && re.test(x.p));
const ventana = (pg) => pg.getByRole("dialog");
const filaProyecto = (pg, nombre) => pg.locator("tr[data-proyecto]", { hasText: nombre });
const filaArchivado = (pg, nombre) => pg.locator("tr[data-proyecto-archivado]", { hasText: nombre });
const filaArea = (pg, texto) => pg.locator("li[data-objetivo-area]", { hasText: texto });
const filaAreaArchivada = (pg, texto) => pg.locator("li[data-objetivo-area-archivado]", { hasText: texto });
const filaCat = (pg, nombre) => pg.locator("tr[data-fila-catalogo]", { hasText: nombre });
const nuevoContexto = async (browser, viewport, extra = {}) => {
  const ctx = await browser.newContext({ viewport, locale: "es-MX", timezoneId: "America/Mexico_City", ...extra });
  await ctx.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctx);
  return ctx;
};

let exito = false;
const errores = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }

  reiniciar();
  const ctx = await nuevoContexto(browser, { width: 1440, height: 1000 });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => errores.push(e.message));

  // ═════════ A. Proyectos ═════════
  await page.goto(base + "/panel/tareas/proyectos", { waitUntil: "domcontentloaded" });
  await filaProyecto(page, "Apertura sucursal Norte").waitFor({ timeout: 30000 });
  assert.equal(await page.locator("tr[data-proyecto]").count(), 2, "solo los activos");
  await captura(page, "proyectos-lista-1440");

  // Editar desde la fila: misma ventana, con los datos actuales.
  await filaProyecto(page, "Remodelación de cocina").getByRole("button", { name: "Editar proyecto" }).click();
  await ventana(page).getByText("Editar proyecto").first().waitFor();
  assert.equal(await ventana(page).locator('input:not([type="date"])').first().inputValue(), "Remodelación de cocina");
  await ventana(page).locator('input:not([type="date"])').first().fill("Remodelación de cocina y barra");
  await ventana(page).locator("textarea").fill("Nueva barra de servicio");
  await ventana(page).locator("select").selectOption("16");
  await ventana(page).locator('input[type="date"]').fill("2027-02-28");
  await ventana(page).getByRole("button", { name: "Color #7c3aed" }).click();
  await dormir(300);
  await captura(page, "proyectos-editar-1440");
  await ventana(page).getByRole("button", { name: "Guardar cambios" }).click();
  await filaProyecto(page, "Remodelación de cocina y barra").waitFor();
  assert.deepEqual(pedidos("PUT", /tareas\/proyectos\/2$/)[0].cuerpo,
    { empresa: 10, nombre: "Remodelación de cocina y barra", descripcion: "Nueva barra de servicio", color: "#7c3aed", fecha_fin: "2027-02-28", id_responsable_empleado: 16 });
  assert.equal(pedidos("POST", /tareas\/proyectos$/).length, 0, "editar no crea");

  // Editar desde el proyecto abierto.
  await filaProyecto(page, "Apertura sucursal Norte").getByRole("button", { name: "Abrir proyecto" }).click();
  await page.locator("[data-proyecto-abierto]").waitFor();
  await page.locator('[data-accion="editar-proyecto"]').click();
  await ventana(page).getByText("Editar proyecto").first().waitFor();
  await ventana(page).getByRole("button", { name: "Cancelar" }).click();
  await page.getByRole("button", { name: "Todos los proyectos" }).click();

  // Archivar: confirma con cuántas tareas tiene.
  await filaProyecto(page, "Apertura sucursal Norte").getByRole("button", { name: "Archivar proyecto" }).click();
  await page.locator("[data-archivar-proyecto-aviso]").waitFor();
  assert.match(await page.locator("[data-archivar-proyecto-aviso]").innerText(), /3 tareas \(2 sin terminar\) siguen en el tablero/);
  await dormir(300);
  await captura(page, "proyectos-archivar-1440");
  await ventana(page).locator('[data-accion="guardar"]').click();
  await filaProyecto(page, "Apertura sucursal Norte").waitFor({ state: "detached" });
  assert.deepEqual(pedidos("PUT", /tareas\/proyectos\/1$/).map((x) => x.cuerpo), [{ archivar: true }]);

  // Archivados y restaurar.
  await page.locator("[data-filtro-proyectos]").getByRole("button", { name: "Archivados" }).click();
  await filaArchivado(page, "Inventario 2025").waitFor();
  await filaArchivado(page, "Apertura sucursal Norte").waitFor();
  assert.match(await filaArchivado(page, "Inventario 2025").innerText(), /4 de 4 · 100 %/);
  await captura(page, "proyectos-archivados-1440");
  await filaArchivado(page, "Inventario 2025").getByRole("button", { name: "Restaurar proyecto" }).click();
  await filaArchivado(page, "Inventario 2025").waitFor({ state: "detached" });
  assert.deepEqual(pedidos("PUT", /tareas\/proyectos\/3$/).map((x) => x.cuerpo), [{ desarchivar: true }]);
  await page.locator("[data-filtro-proyectos]").getByRole("button", { name: "Activos" }).click();
  await filaProyecto(page, "Inventario 2025").waitFor();

  // ═════════ B. Objetivos de área ═════════
  await page.goto(base + "/panel/evaluaciones/objetivos", { waitUntil: "domcontentloaded" });
  await filaArea(page, "Crecer 20 %").waitFor({ timeout: 30000 });
  await captura(page, "objetivos-area-1440");
  await filaArea(page, "Crecer 20 %").locator('[data-accion="editar-area"]').click();
  await ventana(page).getByText("Editar objetivo de área").waitFor();
  assert.equal(await ventana(page).locator("select").inputValue(), "Ventas");
  await ventana(page).locator("input").fill("Crecer 25 % contra el año pasado");
  await ventana(page).locator("select").selectOption("Cocina");
  await dormir(300);
  await captura(page, "objetivos-area-editar-1440");
  await ventana(page).getByRole("button", { name: "Guardar" }).click();
  await filaArea(page, "Crecer 25 %").waitFor();
  assert.deepEqual(pedidos("PUT", /area-objectives\/1$/)[0].cuerpo,
    { area: "Cocina", title: "Crecer 25 % contra el año pasado", description: "Meta anual", period: anio, revision: 1 });
  assert.match(pedidos("PUT", /area-objectives\/1$/)[0].q, /empresa=10/);
  // Versión vieja: 409 se avisa y la ventana sigue abierta.
  S.versionVieja = true;
  await filaArea(page, "Merma").locator('[data-accion="editar-area"]').click();
  await ventana(page).locator("input").fill("Merma menor a 2 %");
  await ventana(page).getByRole("button", { name: "Guardar" }).click();
  await page.getByText("Alguien más lo cambió. Recarga y vuelve a intentar.").first().waitFor();
  assert.ok(await ventana(page).getByText("Editar objetivo de área").isVisible());
  await ventana(page).getByRole("button", { name: "Cancelar" }).click();
  S.versionVieja = false;
  // Archivar con confirmación.
  await filaArea(page, "Merma").locator('[data-accion="archivar-area"]').click();
  await page.locator("[data-archivar-area-aviso]").waitFor();
  await dormir(300);
  await captura(page, "objetivos-area-archivar-1440");
  await page.locator('[data-accion="confirmar-archivar-area"]').click();
  await filaArea(page, "Merma").waitFor({ state: "detached" });
  assert.equal(pedidos("POST", /area-objectives\/2\/archive$/).length, 1);
  // Archivados y restaurar.
  await page.locator("[data-filtro-objetivos-area]").getByRole("button", { name: "Archivados" }).click();
  await filaAreaArchivada(page, "Rotación menor a 10 %").waitFor();
  await filaAreaArchivada(page, "Merma").waitFor();
  assert.equal(await page.locator("li[data-objetivo-area]").count(), 0, "en Archivados no salen los activos");
  assert.equal(await page.getByRole("button", { name: "Agregar objetivo de área" }).count(), 0, "en Archivados no se agrega");
  assert.ok(pedidos("GET", /area-objectives$/).some((x) => /archivados=1/.test(x.q) && /empresa=10/.test(x.q)), "pide los archivados de la empresa");
  await captura(page, "objetivos-area-archivados-1440");
  await filaAreaArchivada(page, "Merma").locator('[data-accion="restaurar-area"]').click();
  await page.getByText("Objetivo de área restaurado").first().waitFor();
  await filaAreaArchivada(page, "Merma").waitFor({ state: "detached" });
  assert.equal(pedidos("POST", /area-objectives\/2\/restore$/).length, 1);
  await captura(page, "objetivos-area-restaurado-1440");
  await page.locator("[data-filtro-objetivos-area]").getByRole("button", { name: "Activos" }).click();
  await filaArea(page, "Merma").waitFor();
  await filaArea(page, "Crecer 25 %").waitFor();
  assert.equal(await page.locator("li[data-objetivo-area]", { hasText: "Rotación" }).count(), 0, "el que sigue archivado no sale en Activos");

  // ═════════ C. Categorías del expediente: conteo de documentos ═════════
  await page.goto(base + "/panel/catalogos/categorias-expediente", { waitUntil: "domcontentloaded" });
  await filaCat(page, "Identificación").waitFor({ timeout: 30000 });
  assert.equal(await page.locator("thead th", { hasText: "Documentos" }).count(), 1);
  assert.equal(await filaCat(page, "Identificación").locator("[data-documentos]").innerText(), "42");
  assert.equal(await filaCat(page, "Permisos").locator("[data-documentos]").innerText(), "3");
  assert.equal(await filaCat(page, "Uniformes").locator("[data-documentos]").innerText(), "0");
  await captura(page, "categorias-expediente-documentos-1440");
  await filaCat(page, "Permisos").getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-eliminar-documentos]").waitFor();
  assert.match(await page.locator("[data-eliminar-documentos]").innerText(), /La usan 3 documentos/);
  await dormir(300);
  await captura(page, "categorias-expediente-eliminar-1440");
  await ventana(page).locator('[data-accion="guardar"]').click();
  await filaCat(page, "Permisos").locator("text=Inactiva").waitFor();
  assert.equal(pedidos("DELETE", /categorias\/item\/3$/).length, 1, "eliminar sigue igual (baja lógica)");
  await filaCat(page, "Uniformes").getByRole("button", { name: "Eliminar" }).click();
  assert.equal(await page.locator("[data-eliminar-documentos]").innerText(), "Ningún documento la usa.");
  await page.keyboard.press("Escape");
  assert.deepEqual(errores, [], "sin errores en la página");
  await ctx.close();

  // ═════════ D. 390 px ═════════
  reiniciar();
  const ctxTel = await nuevoContexto(browser, { width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  const tel = await ctxTel.newPage();
  tel.on("pageerror", (e) => errores.push(e.message));
  await tel.goto(base + "/panel/tareas/proyectos", { waitUntil: "domcontentloaded" });
  // (16/12/2026, piloto de homologación) En celular la lista es de tarjetas: «Ver proyecto» y «Editar» con texto y
  // «Archivar» dentro del menú «⋯» (docs/sistema-diseno.md §10).
  const tarjetaProyecto = (pg, nombre) => pg.locator("li[data-proyecto-movil]", { hasText: nombre });
  const tarjetaArchivado = (pg, nombre) => pg.locator("li[data-proyecto-archivado-movil]", { hasText: nombre });
  await tarjetaProyecto(tel, "Apertura sucursal Norte").waitFor({ timeout: 30000 });
  assert.ok(await sinDesborde(tel), "proyectos 390: sin desborde horizontal");
  await captura(tel, "proyectos-lista-390");
  await tarjetaProyecto(tel, "Apertura sucursal Norte").getByRole("button", { name: "Editar" }).click();
  await ventana(tel).getByText("Editar proyecto").first().waitFor();
  assert.ok(await sinDesborde(tel), "proyectos 390: ventana sin desborde");
  await dormir(300);
  await captura(tel, "proyectos-editar-390");
  await tel.keyboard.press("Escape");
  await tarjetaProyecto(tel, "Apertura sucursal Norte").getByRole("button", { name: "Más acciones" }).click();
  await tel.getByRole("menuitem", { name: /Archivar/ }).click();
  await tel.locator("[data-archivar-proyecto-aviso]").waitFor();
  await dormir(300);
  await captura(tel, "proyectos-archivar-390");
  await tel.keyboard.press("Escape");
  await tel.locator("[data-filtro-proyectos]").getByRole("button", { name: "Archivados" }).click();
  await tarjetaArchivado(tel, "Inventario 2025").waitFor();
  assert.ok(await sinDesborde(tel), "archivados 390: sin desborde horizontal");
  await captura(tel, "proyectos-archivados-390");

  await tel.goto(base + "/panel/evaluaciones/objetivos", { waitUntil: "domcontentloaded" });
  await filaArea(tel, "Crecer 20 %").waitFor({ timeout: 30000 });
  assert.ok(await sinDesborde(tel), "objetivos 390: sin desborde horizontal");
  await captura(tel, "objetivos-area-390");
  await filaArea(tel, "Crecer 20 %").locator('[data-accion="editar-area"]').click();
  await ventana(tel).getByText("Editar objetivo de área").waitFor();
  await dormir(300);
  await captura(tel, "objetivos-area-editar-390");
  await tel.keyboard.press("Escape");
  await filaArea(tel, "Crecer 20 %").locator('[data-accion="archivar-area"]').click();
  await tel.locator("[data-archivar-area-aviso]").waitFor();
  await dormir(300);
  await captura(tel, "objetivos-area-archivar-390");
  assert.match(await tel.locator("[data-archivar-area-aviso]").innerText(), /Lo puedes restaurar cuando quieras desde «Archivados»/);
  await tel.keyboard.press("Escape");
  await tel.locator("[data-filtro-objetivos-area]").getByRole("button", { name: "Archivados" }).click();
  await filaAreaArchivada(tel, "Rotación menor a 10 %").waitFor();
  assert.ok(await sinDesborde(tel), "objetivos archivados 390: sin desborde horizontal");
  await captura(tel, "objetivos-area-archivados-390");
  await filaAreaArchivada(tel, "Rotación menor a 10 %").locator('[data-accion="restaurar-area"]').click();
  await tel.getByText("Objetivo de área restaurado").first().waitFor();
  await filaAreaArchivada(tel, "Rotación").waitFor({ state: "detached" });
  await captura(tel, "objetivos-area-restaurado-390");

  await tel.goto(base + "/panel/catalogos/categorias-expediente", { waitUntil: "domcontentloaded" });
  await filaCat(tel, "Identificación").waitFor({ timeout: 30000 });
  assert.ok(await sinDesborde(tel), "categorías 390: sin desborde horizontal");
  await captura(tel, "categorias-expediente-documentos-390");
  await filaCat(tel, "Permisos").getByRole("button", { name: "Eliminar" }).click();
  await tel.locator("[data-eliminar-documentos]").waitFor();
  await dormir(300);
  await captura(tel, "categorias-expediente-eliminar-390");
  assert.deepEqual(errores, [], "sin errores en la página (390)");
  await ctxTel.close();

  console.log("OK: Proyectos (editar desde la fila y desde el proyecto, archivar con conteo, archivados, restaurar), Objetivos de área (editar, 409 versión, archivar, archivados, restaurar), Categorías del expediente (columna Documentos y aviso al eliminar), 1440 y 390 px.");
  exito = true;
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
