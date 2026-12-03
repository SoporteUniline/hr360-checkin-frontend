// Verificación en navegador de los tres catálogos que faltaban (03/12/2026). Backend simulado (nada sale a internet):
//   A. Tipos de acta (/panel/catalogos/tipos-acta): lista con cuántas actas usa cada tipo; nuevo (POST con la empresa
//      elegida), editar (PUT), eliminar con actas (se explica, sin DELETE), sin actas (DELETE) y con 409; otra empresa.
//   B. Categorías del expediente (/panel/catalogos/categorias-expediente): en orden; nueva (al final), editar (nombre,
//      descripción y color), desactivar/activar, eliminar (baja lógica), subir/bajar (PUT /reordenar con toda la lista);
//      las de sistema solo se reordenan; otra empresa; «Ver catálogo» en «Configurar categorías» del expediente.
//   C. Modalidades de vacante (/panel/reclutamiento/catalogos): editar y eliminar las propias (las base no), 409 con
//      cuántas vacantes.
//   D. Menú Configuración › Catálogos, índice de catálogos y paleta de comandos (módulo base: siempre se ven).
//   E. 1440 y 390 px: capturas, sin desborde horizontal; medidas del estándar.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta/capturas PLAYWRIGHT_MODULE_PATH=… node scripts/verify-catalogos-faltantes.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { OPCIONALES } from "../src/lib/modulos/catalogo.mjs";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";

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

const empresas = [
  { id_empresa: 10, nombre: "Uniline", estado: "Activo", zona_horaria: "America/Mexico_City" },
  { id_empresa: 11, nombre: "Uniline Norte", estado: "Activo", zona_horaria: "America/Mexico_City" },
];
const rh = { id_usuario: 7, tipo_usuario: "Recruiter", nombre: "Laura RH", id_empresa: 10, empresas: [10, 11], empresas_detalle: empresas, zona_horaria: "America/Mexico_City" };

let S;
const reiniciar = () => {
  S = {
    siguiente: 100,
    tipos: [
      { id_tipo_acta: 1, id_empresa: 10, nombre_tipo: "Falta injustificada", descripcion: "No se presentó sin aviso", clasificacion: "falta", gravedad: "leve", usadas: 4 },
      { id_tipo_acta: 2, id_empresa: 10, nombre_tipo: "Retardo reiterado", descripcion: "", clasificacion: "falta", gravedad: "leve", usadas: 0 },
      { id_tipo_acta: 3, id_empresa: 10, nombre_tipo: "Riña", descripcion: "Pelea en el centro de trabajo", clasificacion: "sancion", gravedad: "grave", usadas: 0 },
      { id_tipo_acta: 4, id_empresa: 11, nombre_tipo: "Uso indebido del uniforme", descripcion: "", clasificacion: "falta", gravedad: "leve", usadas: 1 },
    ],
    // Tipo 3: la lista dice 0 actas pero el servidor ya tiene una (alguien la levantó mientras tanto).
    actasReales: { 3: 1 },
    categorias: [
      { id: 1, empresa_id: 10, nombre: "Identificación", descripcion: "INE, CURP, pasaporte", color: "#2563EB", orden: 1, activo: 1, es_sistema: 1 },
      { id: 2, empresa_id: 10, nombre: "Contractual", descripcion: "Contrato, NDA", color: "#7C3AED", orden: 2, activo: 1, es_sistema: 1 },
      { id: 3, empresa_id: 10, nombre: "Permisos", descripcion: "Permisos firmados", color: "#16A34A", orden: 3, activo: 1, es_sistema: 0 },
      { id: 4, empresa_id: 10, nombre: "Uniformes", descripcion: "", color: "#D97706", orden: 4, activo: 0, es_sistema: 0 },
      { id: 5, empresa_id: 11, nombre: "Licencias de manejo", descripcion: "", color: "#DC2626", orden: 1, activo: 1, es_sistema: 0 },
    ],
    modalidades: [
      { id: 1, id_empresa: 0, nombre: "Presencial", requiere_sucursal: true },
      { id: 2, id_empresa: 0, nombre: "Híbrida", requiere_sucursal: true },
      { id: 3, id_empresa: 0, nombre: "Remota", requiere_sucursal: false },
      { id: 20, id_empresa: 10, nombre: "En campo", requiere_sucursal: false },
      { id: 21, id_empresa: 10, nombre: "Medio tiempo", requiere_sucursal: true },
    ],
    // Modalidad 21: la usan 2 vacantes vigentes.
    vacantesPorModalidad: { 21: 2 },
    pedidos: [],
  };
};
const sesion = () => ({ todos: false, modulos: { 10: [...OPCIONALES], 11: [...OPCIONALES] } });
const resumen = () => ({
  empresa: { id: 10, nombre: "Uniline", publica_bolsa: false },
  sucursales: [{ id: 5, nombre: "Centro", direccion: "Av. Juárez 1" }],
  modalidades: S.modalidades.map((m) => ({ id: m.id, nombre: m.nombre, requiere_sucursal: m.requiere_sucursal, propia: m.id_empresa !== 0 })),
  vacantes: [], candidatos: [], whatsapp: [], citas: [], eventos: [],
});

async function mocks(ctx) {
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" };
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

    // ——— Tipos de acta ———
    if (p === "/checador/tipos-actas" && metodo === "GET") {
      const id = Number(url.searchParams.get("id_empresa"));
      const tipos = S.tipos.filter((t) => t.id_empresa === id);
      return json({ total: tipos.length, tipos_actas: tipos });
    }
    if (p === "/checador/tipos-actas/create" && metodo === "POST") {
      const id = S.siguiente++;
      S.tipos.push({ id_tipo_acta: id, ...cuerpo, id_empresa: Number(cuerpo.id_empresa), usadas: 0 });
      return json({ message: "Tipo de acta creado", data: { id } });
    }
    if ((m = p.match(/^\/checador\/tipos-actas\/(\d+)$/))) {
      const t = S.tipos.find((x) => x.id_tipo_acta === Number(m[1]));
      if (!t) return json({ message: "Tipo de acta no encontrado para esta empresa" }, 404);
      if (metodo === "PUT") { Object.assign(t, { nombre_tipo: cuerpo.nombre_tipo, descripcion: cuerpo.descripcion, clasificacion: cuerpo.clasificacion, gravedad: cuerpo.gravedad }); return json({ message: "Tipo de acta actualizado" }); }
      if (metodo === "DELETE") {
        const n = S.actasReales[t.id_tipo_acta] ?? t.usadas;
        if (n > 0) {
          t.usadas = n;
          const msg = `No se puede eliminar: este tipo de acta está asignado a ${n} ${n === 1 ? "acta" : "actas"}.`;
          return json({ message: msg, error: msg, actas: n }, 409);
        }
        S.tipos = S.tipos.filter((x) => x !== t);
        return json({ message: "Tipo de acta eliminado" });
      }
    }

    // ——— Categorías del expediente ———
    if (p === "/checador/expediente/categorias/reordenar" && metodo === "PUT") {
      for (const { id, orden } of cuerpo) { const c = S.categorias.find((x) => x.id === id); if (c) c.orden = orden; }
      return json({ message: "Orden actualizado" });
    }
    if ((m = p.match(/^\/checador\/expediente\/categorias\/item\/(\d+)$/))) {
      const c = S.categorias.find((x) => x.id === Number(m[1]));
      if (!c) return json({ error: "Categoría no encontrada" }, 404);
      if (metodo === "PUT") {
        if (c.es_sistema) return json({ error: "No se pudo actualizar (¿categoría de sistema?)" }, 400);
        for (const k of ["nombre", "descripcion", "color", "orden", "activo"]) if (cuerpo[k] !== undefined) c[k] = cuerpo[k];
        return json({ message: "Categoría actualizada", ...(/embarazo/i.test(cuerpo.nombre ?? "") ? { aviso: "La ley prohíbe pedir pruebas de embarazo." } : {}) });
      }
      if (metodo === "DELETE") { c.activo = 0; return json({ message: "Categoría desactivada" }); }
    }
    if ((m = p.match(/^\/checador\/expediente\/categorias\/(\d+)(\/activas)?$/))) {
      const id = Number(m[1]);
      if (metodo === "GET") return json({ categorias: S.categorias.filter((c) => c.empresa_id === id && (!m[2] || c.activo)).sort((a, b) => a.orden - b.orden) });
      if (metodo === "POST") {
        const nuevo = { id: S.siguiente++, empresa_id: id, nombre: cuerpo.nombre, descripcion: cuerpo.descripcion || null, color: cuerpo.color, orden: cuerpo.orden ?? 0, activo: 1, es_sistema: 0 };
        S.categorias.push(nuevo);
        return json({ id: nuevo.id, message: "Categoría creada" }, 201);
      }
    }

    // ——— Reclutamiento ———
    if (p === "/reclutamiento/panel/resumen") return json(resumen());
    if ((m = p.match(/^\/reclutamiento\/panel\/modalidades\/(\d+)$/))) {
      const mod = S.modalidades.find((x) => x.id === Number(m[1]));
      if (!mod) return json({ error: "Modalidad no encontrada." }, 404);
      if (mod.id_empresa === 0) return json({ error: "Las modalidades base (Presencial, Híbrida y Remota) no se pueden cambiar." }, 403);
      if (metodo === "PUT") {
        Object.assign(mod, { nombre: cuerpo.nombre, requiere_sucursal: cuerpo.requiere_sucursal });
        return json({ modalidad: { id: mod.id, nombre: mod.nombre, requiere_sucursal: mod.requiere_sucursal, propia: true } });
      }
      if (metodo === "DELETE") {
        const n = S.vacantesPorModalidad[mod.id] ?? 0;
        if (n > 0) return json({ error: `No se puede eliminar: la usan ${n} vacantes. Cámbiales la modalidad primero.`, vacantes: n }, 409);
        S.modalidades = S.modalidades.filter((x) => x !== mod);
        return json({ id: mod.id, eliminada: true });
      }
    }
    if (p.startsWith("/checador/expediente/documentos/")) return json({ documentos: [], stats: {}, alertas: [] });
    return json({});
  });
}

const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const fila = (pg, nombre) => pg.locator("tr[data-fila-catalogo]", { hasText: nombre });
const pedidos = (metodo, re) => S.pedidos.filter((x) => x.metodo === metodo && re.test(x.p));
const ventana = (pg) => pg.getByRole("dialog");
const guardar = (pg) => ventana(pg).locator('[data-accion="guardar"]').click();
// Nombre de cada fila en el orden de la tabla («(S)» = de sistema).
const nombresEnOrden = async (pg) =>
  (await pg.locator("tr[data-fila-catalogo] td:nth-child(2)").allInnerTexts()).map((t) => t.replace(/\s*Sistema$/, " (S)").trim());
const elegirEmpresa = async (pg, nombre) => {
  await pg.locator("[data-filtro-empresa] button").first().click();
  await pg.getByRole("option", { name: nombre }).click();
};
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

  // ═════════ A. Tipos de acta ═════════
  await page.goto(base + "/panel/catalogos/tipos-acta", { waitUntil: "domcontentloaded" });
  await fila(page, "Falta injustificada").waitFor({ timeout: 30000 });
  assert.equal(await page.locator("tr[data-fila-catalogo]").count(), 3, "los 3 tipos de la empresa 10");
  assert.equal(await fila(page, "Falta injustificada").locator("[data-actas]").innerText(), "4");
  assert.equal(await fila(page, "Riña").locator("[data-gravedad]").innerText(), "Grave");
  assert.equal(await fila(page, "Riña").locator("[data-clasificacion]").innerText(), "Sanción");
  assert.ok(S.pedidos.some((x) => x.p === "/checador/tipos-actas" && x.q === "?id_empresa=10"));
  await captura(page, "tipos-acta-1440");
  await page.locator('[data-sidebar="sidebar"]').getByText("Tipos de acta", { exact: true }).first().waitFor({ timeout: 10000 });
  await page.locator('[data-sidebar="sidebar"]').getByText("Categorías del expediente", { exact: true }).first().waitFor({ timeout: 10000 });
  await revisarDiseno(page, false, "tipos de acta 1440 filtros", "[role=search]", { estandar: true });

  // Nuevo (repetido no se manda).
  await page.locator('[data-accion="nuevo"]').click();
  await ventana(page).getByText("Nuevo tipo de acta").first().waitFor();
  await page.locator("#tipo-acta-nombre").fill("riña");
  await guardar(page);
  await ventana(page).getByText("Ya existe un tipo de acta con ese nombre.").waitFor();
  assert.equal(pedidos("POST", /tipos-actas/).length, 0);
  await page.locator("#tipo-acta-nombre").fill("Insubordinación");
  await page.locator("#tipo-acta-descripcion").fill("Negarse a cumplir una instrucción");
  await page.locator("#tipo-acta-clasificacion").selectOption("sancion");
  await page.locator("#tipo-acta-gravedad").selectOption("grave");
  await dormir(400);
  await captura(page, "tipos-acta-nuevo-1440");
  await revisarDiseno(page, false, "tipos de acta 1440 ventana", "[role=dialog]", { estandar: true });
  await guardar(page);
  await fila(page, "Insubordinación").waitFor();
  assert.deepEqual(pedidos("POST", /tipos-actas\/create$/)[0].cuerpo,
    { id_empresa: 10, nombre_tipo: "Insubordinación", descripcion: "Negarse a cumplir una instrucción", clasificacion: "sancion", gravedad: "grave" });

  // Editar.
  await fila(page, "Retardo reiterado").getByRole("button", { name: "Editar" }).click();
  await ventana(page).getByText("Editar tipo de acta").waitFor();
  assert.equal(await page.locator("#tipo-acta-nombre").inputValue(), "Retardo reiterado");
  await page.locator("#tipo-acta-nombre").fill("Retardos reiterados");
  await page.locator("#tipo-acta-gravedad").selectOption("grave");
  await guardar(page);
  await fila(page, "Retardos reiterados").waitFor();
  const putTipo = pedidos("PUT", /tipos-actas\/2$/)[0];
  assert.equal(putTipo.cuerpo.id_empresa, 10);
  assert.equal(putTipo.cuerpo.nombre_tipo, "Retardos reiterados");
  assert.equal(putTipo.cuerpo.gravedad, "grave");

  // Eliminar: con actas se explica y no se manda; sin actas DELETE; carrera → 409.
  await fila(page, "Falta injustificada").getByRole("button", { name: /Eliminar/ }).click();
  await page.locator("[data-eliminar-bloqueado]").waitFor();
  assert.match(await page.locator("[data-eliminar-bloqueado]").innerText(), /4 actas/);
  await dormir(400);
  await captura(page, "tipos-acta-eliminar-bloqueado-1440");
  await guardar(page);
  await page.locator("[data-eliminar-bloqueado]").waitFor({ state: "detached" });
  assert.equal(pedidos("DELETE", /tipos-actas/).length, 0, "con actas no se manda DELETE");
  await fila(page, "Retardos reiterados").getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-eliminar-confirmar]").waitFor();
  await guardar(page);
  await fila(page, "Retardos reiterados").waitFor({ state: "detached" });
  const delTipo = pedidos("DELETE", /tipos-actas/)[0];
  assert.equal(delTipo.p, "/checador/tipos-actas/2");
  assert.equal(delTipo.q, "?id_empresa=10");
  await fila(page, "Riña").getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-eliminar-confirmar]").waitFor();
  await guardar(page);
  await page.locator("[data-eliminar-bloqueado]").waitFor();
  assert.match(await page.locator("[data-eliminar-bloqueado]").innerText(), /1 acta\b/);
  await guardar(page);
  assert.equal(await fila(page, "Riña").count(), 1, "sigue en la lista");

  // Otra empresa.
  await elegirEmpresa(page, "Uniline Norte");
  await fila(page, "Uso indebido del uniforme").waitFor();
  assert.equal(await page.locator("tr[data-fila-catalogo]").count(), 1);
  await page.locator('[data-accion="nuevo"]').click();
  await page.locator("#tipo-acta-nombre").fill("Daño a equipo");
  await guardar(page);
  await fila(page, "Daño a equipo").waitFor();
  assert.equal(pedidos("POST", /tipos-actas\/create$/).at(-1).cuerpo.id_empresa, 11, "se crea en la empresa elegida");

  // ═════════ B. Categorías del expediente ═════════
  await page.goto(base + "/panel/catalogos/categorias-expediente", { waitUntil: "domcontentloaded" });
  await fila(page, "Identificación").waitFor({ timeout: 30000 });
  assert.deepEqual(await nombresEnOrden(page), ["Identificación (S)", "Contractual (S)", "Permisos", "Uniformes"]);
  assert.equal(await fila(page, "Uniformes").getAttribute("data-activa"), "0");
  assert.equal(await fila(page, "Identificación").getByRole("button", { name: "Editar" }).count(), 0, "sistema: sin editar");
  assert.equal(await fila(page, "Identificación").getByRole("button", { name: "Eliminar" }).count(), 0, "sistema: sin eliminar");
  assert.ok(await fila(page, "Identificación").locator('[data-accion="subir"]').isDisabled(), "la primera no sube");
  await captura(page, "categorias-expediente-1440");
  await revisarDiseno(page, false, "categorías del expediente 1440 filtros", "[role=search]", { estandar: true });

  // Nueva: al final (orden = máximo + 1).
  await page.locator('[data-accion="nuevo"]').click();
  await ventana(page).getByText("Nueva categoría del expediente").waitFor();
  await page.locator("#cat-exp-nombre").fill("contractual");
  await guardar(page);
  await ventana(page).getByText("Ya existe una categoría con ese nombre.").waitFor();
  await page.locator("#cat-exp-nombre").fill("Capacitación interna");
  await page.locator("#cat-exp-descripcion").fill("Constancias de cursos internos");
  await page.locator("#cat-exp-color").evaluate((el) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set;
    set.call(el, "#0891b2");
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await dormir(400);
  await captura(page, "categorias-expediente-nueva-1440");
  await revisarDiseno(page, false, "categorías del expediente 1440 ventana", "[role=dialog]", { estandar: true });
  await guardar(page);
  await fila(page, "Capacitación interna").waitFor();
  const postCat = pedidos("POST", /expediente\/categorias\/10$/)[0];
  assert.deepEqual(postCat.cuerpo, { nombre: "Capacitación interna", descripcion: "Constancias de cursos internos", color: "#0891b2", orden: 5 });
  assert.equal((await nombresEnOrden(page)).at(-1), "Capacitación interna");

  // Editar (nombre, descripción, color): manda los tres.
  await fila(page, "Permisos").getByRole("button", { name: "Editar" }).click();
  await ventana(page).getByText("Editar categoría del expediente").waitFor();
  assert.equal(await page.locator("#cat-exp-descripcion").inputValue(), "Permisos firmados");
  await page.locator("#cat-exp-nombre").fill("Permisos y licencias");
  await guardar(page);
  await fila(page, "Permisos y licencias").waitFor();
  assert.deepEqual(pedidos("PUT", /categorias\/item\/3$/)[0].cuerpo, { nombre: "Permisos y licencias", descripcion: "Permisos firmados", color: "#16A34A" });

  // Activar / desactivar.
  await fila(page, "Uniformes").getByRole("button", { name: "Activar" }).click();
  await page.locator('tr[data-fila-catalogo="4"][data-activa="1"]').waitFor();
  assert.deepEqual(pedidos("PUT", /categorias\/item\/4$/)[0].cuerpo, { activo: 1 });
  await fila(page, "Uniformes").getByRole("button", { name: "Desactivar" }).click();
  await page.locator('tr[data-fila-catalogo="4"][data-activa="0"]').waitFor();
  assert.equal(await fila(page, "Uniformes").getByRole("button", { name: "Eliminar" }).count(), 0, "inactiva: sin eliminar");

  // Eliminar (baja lógica).
  await fila(page, "Capacitación interna").getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-eliminar-confirmar]").waitFor();
  await dormir(400);
  await captura(page, "categorias-expediente-eliminar-1440");
  await guardar(page);
  await page.locator(`tr[data-fila-catalogo="${postCat ? S.categorias.find((c) => c.nombre === "Capacitación interna").id : 0}"][data-activa="0"]`).waitFor();
  assert.equal(pedidos("DELETE", /categorias\/item\//).length, 1);

  // Reordenar: «Permisos y licencias» sube sobre «Contractual» (sistema también se mueve).
  await fila(page, "Permisos y licencias").locator('[data-accion="subir"]').click();
  await page.waitForFunction(() => document.querySelector('tr[data-fila-catalogo="3"] [data-posicion]')?.textContent === "2");
  const reorden = pedidos("PUT", /categorias\/reordenar$/);
  assert.equal(reorden.length, 1);
  assert.deepEqual(reorden[0].cuerpo.map((x) => x.id), [1, 3, 2, 4, S.categorias.find((c) => c.nombre === "Capacitación interna").id]);
  assert.deepEqual(reorden[0].cuerpo.map((x) => x.orden), [1, 2, 3, 4, 5]);
  await fila(page, "Identificación").locator('[data-accion="bajar"]').click();
  await page.waitForFunction(() => document.querySelector('tr[data-fila-catalogo="1"] [data-posicion]')?.textContent === "2");
  assert.deepEqual((await nombresEnOrden(page)).slice(0, 3), ["Permisos y licencias", "Identificación (S)", "Contractual (S)"]);
  // Con búsqueda las flechas no se usan.
  await page.locator("[data-buscar-catalogo]").fill("perm");
  assert.ok(await fila(page, "Permisos y licencias").locator('[data-accion="bajar"]').isDisabled());
  await page.locator('[data-accion="limpiar"]').click();

  // Otra empresa.
  await elegirEmpresa(page, "Uniline Norte");
  await fila(page, "Licencias de manejo").waitFor();
  assert.equal(await page.locator("tr[data-fila-catalogo]").count(), 1);
  assert.ok(S.pedidos.some((x) => x.metodo === "GET" && x.p === "/checador/expediente/categorias/11"));

  // ═════════ C. Modalidades de vacante ═════════
  await page.goto(base + "/panel/reclutamiento/catalogos", { waitUntil: "domcontentloaded" });
  const filaMod = (nombre) => page.locator("tr[data-fila-modalidad]", { hasText: nombre });
  await filaMod("En campo").waitFor({ timeout: 30000 });
  assert.equal(await filaMod("Presencial").getByRole("button", { name: "Editar" }).count(), 0, "base: sin editar");
  assert.equal(await filaMod("Presencial").getByRole("button", { name: "Eliminar" }).count(), 0, "base: sin eliminar");
  await captura(page, "modalidades-1440");
  await filaMod("En campo").getByRole("button", { name: "Editar" }).click();
  await ventana(page).getByText("Editar modalidad").waitFor();
  assert.equal(await page.locator("#modalidad-editar-nombre").inputValue(), "En campo");
  await page.locator("#modalidad-editar-nombre").fill("remota");
  await guardar(page);
  await ventana(page).getByText("Ya existe una modalidad con ese nombre.").waitFor();
  assert.equal(pedidos("PUT", /modalidades/).length, 0);
  await page.locator("#modalidad-editar-nombre").fill("En ruta");
  await ventana(page).locator("[data-campo-requiere-sucursal]").check();
  await dormir(400);
  await captura(page, "modalidades-editar-1440");
  await guardar(page);
  await filaMod("En ruta").waitFor();
  assert.deepEqual(pedidos("PUT", /modalidades\/20$/)[0].cuerpo, { nombre: "En ruta", requiere_sucursal: true });
  // Con vacantes: 409 con cuántas.
  await filaMod("Medio tiempo").getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-eliminar-confirmar]").waitFor();
  await guardar(page);
  await page.locator("[data-eliminar-bloqueado]").waitFor();
  assert.match(await page.locator("[data-eliminar-bloqueado]").innerText(), /2 vacantes/);
  await dormir(400);
  await captura(page, "modalidades-eliminar-bloqueado-1440");
  await guardar(page);
  assert.equal(await filaMod("Medio tiempo").count(), 1);
  // Sin vacantes: se elimina.
  await filaMod("En ruta").getByRole("button", { name: "Eliminar" }).click();
  await page.locator("[data-eliminar-confirmar]").waitFor();
  await guardar(page);
  await filaMod("En ruta").waitFor({ state: "detached" });
  assert.deepEqual(pedidos("DELETE", /modalidades/).map((x) => x.p), ["/reclutamiento/panel/modalidades/21", "/reclutamiento/panel/modalidades/20"]);

  // ═════════ D. Índice de catálogos y «Ver catálogo» del expediente ═════════
  await page.goto(base + "/panel/catalogos", { waitUntil: "domcontentloaded" });
  await page.locator('a[href="/panel/catalogos/tipos-acta"]', { hasText: "Tipos de acta" }).first().waitFor({ timeout: 30000 });
  await page.locator('a[href="/panel/catalogos/categorias-expediente"]', { hasText: "Categorías del expediente" }).first().waitFor();
  assert.deepEqual(errores, [], "sin errores en la página");
  await ctx.close();

  // ═════════ E. 390 px ═════════
  reiniciar();
  const ctxTel = await nuevoContexto(browser, { width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  const tel = await ctxTel.newPage();
  tel.on("pageerror", (e) => errores.push(e.message));
  for (const [ruta, nombre, captura390] of [
    ["/panel/catalogos/tipos-acta", "Falta injustificada", "tipos-acta-390"],
    ["/panel/catalogos/categorias-expediente", "Identificación", "categorias-expediente-390"],
  ]) {
    await tel.goto(base + ruta, { waitUntil: "domcontentloaded" });
    await fila(tel, nombre).waitFor({ timeout: 30000 });
    assert.ok(await sinDesborde(tel), `${ruta} 390: sin desborde horizontal`);
    await captura(tel, captura390);
    await revisarDiseno(tel, true, `${ruta} 390 filtros`, "[role=search]", { estandar: true });
    await tel.locator('[data-accion="nuevo"]').click();
    await ventana(tel).locator("input").first().waitFor();
    assert.ok(await sinDesborde(tel), `${ruta} 390: ventana sin desborde`);
    await dormir(400);
    await captura(tel, `${captura390}-nuevo`);
    await tel.keyboard.press("Escape");
  }
  await tel.goto(base + "/panel/reclutamiento/catalogos", { waitUntil: "domcontentloaded" });
  await tel.locator("tr[data-fila-modalidad]", { hasText: "En campo" }).waitFor({ timeout: 30000 });
  assert.ok(await sinDesborde(tel), "modalidades 390: sin desborde horizontal");
  await captura(tel, "modalidades-390");
  assert.deepEqual(errores, [], "sin errores en la página (390)");
  await ctxTel.close();

  console.log("OK: Tipos de acta (lista, nuevo, editar, eliminar bloqueado/409), Categorías del expediente (orden, nueva, editar, activar/desactivar, eliminar, subir/bajar, sistema solo orden), Modalidades (editar, eliminar, 409), varias empresas, menú e índice, 1440 y 390 px.");
  exito = true;
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
