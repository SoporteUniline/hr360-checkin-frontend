// Verificación en navegador de F0 · OT-001a (17/12/2026, aprobada por el dueño: D-003 «Aprobar modelo y F0»):
// 1) Conteo único: lista de vacantes, pestaña y franja de Candidatos de la vacante dan el mismo número
//    (antes la lista sumaba dos veces a los de WhatsApp con proceso).
// 2) Selección (desde F1 · OT-003: vista Kanban de Candidatos; /seleccion redirige): arrastrar o elegir «Descartado» abre
//    el diálogo con motivo; cancelar no guarda nada; confirmar manda el motivo (PUT etapa «descartado»).
// 3) Regla 1: filtros, orden y etapa en la dirección; al abrir un candidato y volver con «←» se regresa al origen
//    (Candidatos, el tablero o la vacante) con los mismos filtros y la fila marcada.
// F1: la lista la da el servidor (GET /reclutamiento/panel/postulaciones, simulado en simular-candidatos.mjs).
// 1440 y 390 px. Backend simulado (nada sale a internet; no se envían mensajes).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-reclutamiento-f0.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { OPCIONALES } from "../src/lib/modulos/catalogo.mjs";
import { listaSimulada } from "./simular-candidatos.mjs";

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
const R = "/panel/reclutamiento";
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
const vacante = { id: 5, titulo: "Asesor de ventas", slug: "asesor-5", estado: "open", id_sucursal: 10, id_modalidad: 1, puestos: 2,
  descripcion: [{ type: "p", children: [{ text: "Hola" }] }], preguntas: [{ id: "name", base: true }], version_formulario: 1,
  avisos: { email: "", toTeam: true, toCandidate: true }, creada_en: "2026-12-01T10:00:00-06:00" };
// 14 postulaciones (2 llegaron por WhatsApp y ya tienen proceso) + 1 conversación de WhatsApp sin proceso = 15 personas.
const NOMBRES = ["Ana Ruiz", "Bruno Díaz", "Carla Mena", "Daniel Ortiz", "Elena Paz", "Fernando Gil", "Gabriela Sol", "Héctor Luna",
  "Irene Vega", "Jorge Rosas", "Karla Nieto", "Luis Campos", "Mónica Ríos", "Nora Peña"];
const postulaciones = NOMBRES.map((nombre, i) => ({
  id: 100 + i, id_vacante: 5, nombre, correo: `p${i}@ejemplo.com`, telefono: `55500000${String(i).padStart(2, "0")}`,
  recibida_en: `2026-12-${String(1 + i).padStart(2, "0")}T09:00:00-06:00`, etapa: i < 6 ? "nuevo" : i < 10 ? "revision" : "entrevista",
  tiene_cv: false, contratacion: {},
  ...(i >= 12 ? { origen: "whatsapp", whatsapp: { id_conversacion: 30 + i, id_entrevista: 60 + i, ligada_a_pagina: false } } : {}),
}));
const sinProceso = [{ id: 900, id_entrevista: 77, id_vacante: 5, nombre: "Óscar Pineda", telefono: "525599990000", calificacion: "incompleto",
  etapa_whatsapp: "entrevista", puede_iniciar: false, recibida_en: "2026-12-16T11:00:00-06:00" }];
const TOTAL = postulaciones.length + sinProceso.length;
const resumen = (S) => ({
  empresa: { id: 10, nombre: "Uniline", publica_bolsa: true },
  sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  modalidades: [{ id: 1, nombre: "Presencial", requiere_sucursal: true, propia: false }],
  vacantes: [vacante], candidatos: postulaciones.map((c) => (S.etapas[c.id] ? { ...c, etapa: S.etapas[c.id] } : c)),
  whatsapp: sinProceso, citas: [], eventos: [],
});
const detalle = (c) => ({ postulacion: { ...c, respuestas: [], notas: [], eventos: [{ id: 1, texto: "Postulación recibida", en: c.recibida_en }],
  vacante: { id: 5, titulo: vacante.titulo, puestos: 2, contratados: 0 }, sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  ...(c.whatsapp ? { whatsapp: { ...c.whatsapp, calificacion: "incompleto", respuestas: [], ventana_abierta: true } } : {}) } });
const estado = () => ({ pedidos: [], etapas: {} });

async function mocks(ctx, S) {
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
    const cuerpo = req.postData() ? JSON.parse(req.postData()) : null;
    S.pedidos.push({ metodo: req.method(), ruta: p, cuerpo });
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/reclutamiento/panel/resumen") return json(resumen(S));
    if (p === "/reclutamiento/panel/postulaciones" && req.method() === "GET") return json(listaSimulada({ postulaciones, sinProceso, etapas: S.etapas, vacantes: [vacante] }, url));
    let m;
    if ((m = p.match(/^\/reclutamiento\/panel\/postulaciones\/(\d+)\/etapa$/)) && req.method() === "PUT") {
      S.etapas[m[1]] = cuerpo.etapa;
      const c = postulaciones.find((x) => String(x.id) === m[1]);
      return json(detalle({ ...c, etapa: cuerpo.etapa }));
    }
    if ((m = p.match(/^\/reclutamiento\/panel\/postulaciones\/(\d+)$/))) {
      const c = postulaciones.find((x) => String(x.id) === m[1]);
      return c ? json(detalle(S.etapas[c.id] ? { ...c, etapa: S.etapas[c.id] } : c)) : json({ message: "No encontrado" }, 404);
    }
    return json({});
  });
}
const nuevoContexto = async (browser, viewport, S) => {
  const ctx = await browser.newContext({ viewport, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctx.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctx, S);
  return ctx;
};
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
const visible = (loc) => loc.locator("visible=true").first();
const ruta = (pg) => { const u = new URL(pg.url()); return `${u.pathname}${u.search}`; };
const etapasPut = (S) => S.pedidos.filter((x) => x.metodo === "PUT" && /\/etapa$/.test(x.ruta));
const enPantalla = (loc) => loc.evaluate((el) => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });

let exito = false;
const errores = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  for (const [ancho, alto] of [[1440, 900], [390, 844]]) {
    const S = estado();
    const ctx = await nuevoContexto(browser, { width: ancho, height: alto }, S);
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));

    // 1) Conteo único.
    await pg.goto(base + `${R}/vacantes`, { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Tus vacantes" }).waitFor({ timeout: 30000 });
    const enLista = visible(pg.getByRole("button", { name: new RegExp(`^${TOTAL} candidatos`) }));
    await enLista.waitFor({ timeout: 15000 });
    assert.equal(await pg.getByRole("button", { name: new RegExp(`^${TOTAL + 2} candidatos`) }).count(), 0, `${ancho}: sin doble conteo`);
    assert.ok(await sinDesborde(pg), `${ancho}: vacantes sin desborde`);
    await captura(pg, `f0-vacantes-${ancho}`);
    // F1: la vacante abre en Candidatos; la franja (servidor) da el mismo número que la lista y la pestaña.
    await pg.goto(base + `${R}/vacantes/5`, { waitUntil: "domcontentloaded" });
    const franja = pg.locator("[data-resumen-franja]").first();
    await franja.getByText(String(TOTAL), { exact: true }).first().waitFor({ timeout: 30000 });
    const pestana = visible(pg.getByRole("tab", { name: /Candidatos/ }));
    assert.match(await pestana.innerText(), new RegExp(`(^|\\D)${TOTAL}(\\D|$)`), `${ancho}: pestaña Candidatos = ${TOTAL}`);
    await captura(pg, `f0-vacante-${ancho}`);

    // 3a) Candidatos: orden y página 2 en la dirección → abrir → «← Candidatos» → mismo estado y fila marcada.
    await pg.goto(base + `${R}/candidatos`, { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Candidatos", exact: true }).waitFor({ timeout: 30000 });
    await visible(pg.getByText("Nora Peña")).waitFor();
    await visible(pg.getByRole("combobox", { name: "Orden" })).click();
    await pg.getByRole("option", { name: "Nombre A–Z" }).click();
    await pg.waitForURL(/orden=name/);
    // (F1: páginas de 25; con 15 personas no hay página 2) Etapa «Entrevista» desde la franja: Karla, Luis, Mónica y Nora.
    await visible(pg.locator("[data-resumen-franja]").getByRole("button", { name: /Entrevista/ })).click();
    await pg.waitForURL(/etapa=interview/);
    await pg.locator('[data-candidato="101"]').first().waitFor({ state: "detached" });
    const listaAntes = ruta(pg);
    await visible(pg.getByRole("button", { name: /^Nora Peña/ })).click();
    await pg.waitForURL(/\/candidatos\/113\?/);
    assert.equal(new URL(pg.url()).searchParams.get("volver"), listaAntes, `${ancho}: la ficha sabe a dónde volver`);
    const exp = pg.getByRole("region", { name: "Expediente del candidato" });
    await exp.waitFor({ timeout: 30000 });
    const atras = exp.getByRole("link", { name: /Candidatos/ }).first();
    await atras.click();
    await pg.waitForURL((u) => `${u.pathname}${u.search}` === listaAntes);
    const marcada = visible(pg.locator('[data-candidato="113"]'));
    await marcada.waitFor();
    await dormir(400);
    if (ancho === 1440) assert.equal(await marcada.getAttribute("data-ultimo"), "", "fila marcada");
    assert.match(await marcada.getAttribute("class"), /bg-blue-50/, `${ancho}: fila marcada al volver`);
    assert.ok(await enPantalla(marcada), `${ancho}: la fila queda a la vista`);
    assert.match(await visible(pg.getByRole("combobox", { name: "Orden" })).innerText(), /Nombre A–Z/, `${ancho}: orden conservado`);
    assert.match(await visible(pg.getByRole("combobox", { name: "Etapa" })).innerText(), /Entrevista/, `${ancho}: etapa conservada`);
    await captura(pg, `f0-candidatos-volver-${ancho}`);
    // Recargar conserva todo (está en la dirección).
    await pg.reload({ waitUntil: "domcontentloaded" });
    await visible(pg.getByRole("button", { name: /^Nora Peña/ })).waitFor({ timeout: 30000 });
    assert.equal(ruta(pg), listaAntes, `${ancho}: recargar conserva filtros y página`);

    // 3b) Pestaña Candidatos de la vacante → ficha → «← Vacante».
    await pg.goto(base + `${R}/vacantes/5?seccion=candidates`, { waitUntil: "domcontentloaded" });
    await visible(pg.getByRole("button", { name: /^Karla Nieto/ })).click({ timeout: 30000 });
    await pg.waitForURL(/\/candidatos\/110\?/);
    await exp.getByRole("link", { name: /Vacante/ }).first().click({ timeout: 30000 });
    await pg.waitForURL((u) => u.pathname === `${R}/vacantes/5` && u.searchParams.get("seccion") === "candidates");
    await visible(pg.getByRole("tab", { name: /Candidatos/ })).waitFor();
    assert.equal(await visible(pg.getByRole("tab", { name: /Candidatos/ })).getAttribute("aria-selected"), "true", `${ancho}: vuelve a la pestaña Candidatos`);

    // 2) Selección: descartar pide confirmación. 3c) volver a Selección con la búsqueda.
    await pg.goto(base + `${R}/seleccion`, { waitUntil: "domcontentloaded" });
    await pg.waitForURL(/\/candidatos\?vista=kanban/);
    const buscar = visible(pg.getByRole("searchbox", { name: "Buscar candidato" }).or(pg.getByRole("textbox", { name: "Buscar candidato" })));
    await buscar.waitFor({ timeout: 30000 });
    await buscar.fill("Elena");
    await pg.waitForURL(/q=Elena/);
    const selector = visible(pg.getByRole("combobox", { name: "Mover a Elena Paz" }));
    await selector.selectOption("rejected");
    const dlg = pg.getByRole("dialog", { name: "¿Descartar a Elena Paz?" });
    await dlg.waitFor();
    await dormir(1200); // fin de la animación de apertura
    if (OUT) await pg.screenshot({ path: `${OUT}/f0-seleccion-descartar-${ancho}.png` });
    await dlg.getByRole("button", { name: "Cancelar" }).click();
    await dlg.waitFor({ state: "detached" });
    assert.equal(etapasPut(S).length, 0, `${ancho}: cancelar no guarda`);
    assert.equal(await selector.inputValue(), "", `${ancho}: la tarjeta se queda en su etapa`);
    if (ancho === 1440) assert.equal(await pg.locator('[data-columna="new"] [data-tarjeta="104"]').count(), 1, "sigue en Nuevos");
    await selector.selectOption("rejected");
    await dlg.waitFor();
    await dlg.getByRole("textbox").fill("No tiene disponibilidad de horario");
    await dlg.locator("[data-confirmar-descarte]").click();
    await dlg.waitFor({ state: "detached" });
    await pg.waitForFunction(() => true);
    const puts = etapasPut(S);
    assert.equal(puts.length, 1, `${ancho}: un solo cambio`);
    assert.deepEqual(puts[0], { metodo: "PUT", ruta: "/reclutamiento/panel/postulaciones/104/etapa", cuerpo: { etapa: "descartado", motivo: "No tiene disponibilidad de horario" } });

    if (ancho === 1440) {
      // Arrastrar a «Descartados» también pide confirmación (antes descartaba sin preguntar). F1: con 7 etapas el tablero
      // se desplaza de lado; filtrando dos etapas (?etapa=new,rejected) solo quedan esas columnas, juntas.
      await pg.goto(base + `${R}/candidatos?vista=kanban&etapa=new,rejected`, { waitUntil: "domcontentloaded" });
      // Elena ya está en Descartados (lo de arriba se guardó y la lista se volvió a pedir).
      await pg.locator('[data-columna="rejected"] [data-tarjeta="104"]').waitFor({ timeout: 30000 });
      assert.equal(await pg.locator("[data-columna]").count(), 2, "solo las columnas filtradas");
      const tarjeta = visible(pg.locator('[data-tarjeta="105"]'));
      const destino = pg.getByRole("region", { name: "Etapa Descartados" });
      await tarjeta.scrollIntoViewIfNeeded();
      const asa = tarjeta.getByRole("button", { name: "Arrastrar a Fernando Gil" });
      const a = await asa.boundingBox();
      await destino.scrollIntoViewIfNeeded();
      const b = await destino.boundingBox();
      await pg.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await pg.mouse.down();
      await pg.mouse.move(a.x + 30, a.y + 10, { steps: 5 });
      await pg.mouse.move(b.x + b.width / 2, b.y + 60, { steps: 20 });
      await pg.mouse.up();
      const dlg2 = pg.getByRole("dialog", { name: "¿Descartar a Fernando Gil?" });
      await dlg2.waitFor();
      await dlg2.getByRole("button", { name: "Cancelar" }).click();
      await dlg2.waitFor({ state: "detached" });
      assert.equal(etapasPut(S).length, 1, "arrastrar y cancelar no guarda");
      await buscar.fill("Elena");
      await pg.waitForURL(/q=Elena/);
    }

    // En celular el tablero muestra una etapa a la vez (F1): Elena ya está en Descartados.
    if (ancho === 390) await pg.getByRole("combobox", { name: "Etapa a mostrar" }).selectOption("rejected");
    const conBusqueda = ruta(pg);
    await visible(pg.getByRole("button", { name: "Abrir Elena Paz" })).click();
    await pg.waitForURL(/\/candidatos\/104/);
    await exp.getByRole("link", { name: /Candidatos/ }).first().click({ timeout: 30000 });
    await pg.waitForURL((u) => `${u.pathname}${u.search}` === conBusqueda);
    assert.match(conBusqueda, /vista=kanban/, `${ancho}: regresa al tablero`);
    assert.equal(await buscar.inputValue(), "Elena", `${ancho}: búsqueda conservada en el tablero`);
    assert.ok(await sinDesborde(pg), `${ancho}: tablero sin desborde`);
    await captura(pg, `f0-seleccion-volver-${ancho}`);

    // Una dirección de regreso ajena se ignora (sin redirecciones abiertas).
    await pg.goto(base + `${R}/candidatos/100?volver=${encodeURIComponent("https://malo.example")}`, { waitUntil: "domcontentloaded" });
    const enlace = exp.getByRole("link", { name: /Candidatos/ }).first();
    await enlace.waitFor({ timeout: 30000 });
    assert.equal(await enlace.getAttribute("href"), `${R}/candidatos`);
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de página");
  exito = true;
  console.log("✓ F0 · OT-001a (con F1): conteo único, descartar con diálogo en el tablero y regreso con filtros (1440 y 390)");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
