// Verificación en navegador de F1 · OT-003 «La vacante como centro» (17/12/2026, aprobada por el dueño: «Aprobar OT-003»):
// 1) Vacante: pestañas Candidatos (abre primero) · Publicación · Configuración; ?seccion=form de antes → Configuración.
// 2) Candidatos en el servidor: página de 25/50/100, filtros en la dirección y en el pedido (GET …/postulaciones).
// 3) Mover varios: omitidos con su razón (misma etapa, WhatsApp sin proceso); descartar varios con motivo.
// 4) Kanban: arrastrar a Contratado abre «Contratar» (escritorio); «Mover a…» por tarjeta (celular).
// 5) Menú «Resumen» sin Selección ni Contrataciones; /seleccion y /contrataciones redirigen con sus filtros.
// 1440 y 390 px, sin desbordes y con controles de 44 px en celular. Backend simulado (simular-candidatos.mjs).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-reclutamiento-f1.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { OPCIONALES } from "../src/lib/modulos/catalogo.mjs";
import { listaSimulada, moverSimulado } from "./simular-candidatos.mjs";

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
const vacante = (id, titulo, puestos) => ({ id, titulo, slug: `v-${id}`, estado: "open", id_sucursal: 10, id_modalidad: 1, puestos, contratados: 1,
  descripcion: [{ type: "p", children: [{ text: "Atender clientes" }] }], preguntas: [{ id: "name", base: true }], version_formulario: 1,
  avisos: { email: "", toTeam: true, toCandidate: true }, creada_en: "2026-12-01T10:00:00-06:00" });
const vacantes = [vacante(5, "Asesor de ventas", 3), vacante(6, "Chofer repartidor", 1)];
const ETAPAS = ["nuevo", "nuevo", "revision", "entrevista", "documentos", "oferta"];
// 58 postulaciones (vacante 5: 50; vacante 6: 8). #100 contratada, #101 en Oferta; 2 de WhatsApp sin proceso → 60 personas.
const postulaciones = Array.from({ length: 58 }, (_, i) => ({
  id: 100 + i, id_vacante: i < 50 ? 5 : 6, nombre: `Persona ${String(i + 1).padStart(2, "0")}`, correo: `p${i}@ejemplo.com`,
  telefono: `55500${String(i).padStart(5, "0")}`, recibida_en: `2026-12-${String(1 + (i % 16)).padStart(2, "0")}T${String(8 + (i % 10)).padStart(2, "0")}:00:00-06:00`,
  etapa: i === 0 ? "contratado" : i === 1 ? "oferta" : ETAPAS[i % ETAPAS.length], tiene_cv: false,
  contratacion: i === 0 ? { contratado_en: "2026-12-10T10:00:00-06:00", id_empleado: 9 } : {},
}));
const sinProceso = [
  { id: "wa-77", id_entrevista: 77, id_vacante: 5, nombre: "Óscar Pineda", telefono: "525599990000", calificacion: "incompleto", etapa_whatsapp: "preguntas", puede_iniciar: false, recibida_en: "2026-12-16T11:00:00-06:00" },
  { id: "wa-78", id_entrevista: 78, id_vacante: 5, nombre: "Paula Ríos", telefono: "525599990001", calificacion: "califica", etapa_whatsapp: "cerrada", puede_iniciar: true, recibida_en: "2026-12-16T12:00:00-06:00" },
];
const TOTAL = postulaciones.length + sinProceso.length;
const resumen = (S) => ({
  empresa: { id: 10, nombre: "Uniline", publica_bolsa: true },
  sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  modalidades: [{ id: 1, nombre: "Presencial", requiere_sucursal: true, propia: false }],
  vacantes, candidatos: postulaciones.map((c) => (S.etapas[c.id] ? { ...c, etapa: S.etapas[c.id] } : c)),
  whatsapp: sinProceso, citas: [], eventos: [],
});
const detalle = (c) => ({ postulacion: { ...c, respuestas: [], notas: [], eventos: [{ id: 1, texto: "Postulación recibida", en: c.recibida_en }],
  vacante: { id: c.id_vacante, titulo: "Asesor de ventas", puestos: 3, contratados: 1 }, sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }] } });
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
    S.pedidos.push({ metodo: req.method(), ruta: p, consulta: url.searchParams, cuerpo });
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/reclutamiento/panel/resumen") return json(resumen(S));
    const datos = { postulaciones, sinProceso, etapas: S.etapas, vacantes };
    if (p === "/reclutamiento/panel/postulaciones" && req.method() === "GET") return json(listaSimulada(datos, url));
    if (p === "/reclutamiento/panel/postulaciones/etapa-varias" && req.method() === "POST") return json(moverSimulado(datos, cuerpo));
    let m;
    if ((m = p.match(/^\/reclutamiento\/panel\/postulaciones\/(\d+)\/etapa$/)) && req.method() === "PUT") {
      S.etapas[m[1]] = cuerpo.etapa;
      return json(detalle({ ...postulaciones.find((x) => String(x.id) === m[1]), etapa: cuerpo.etapa }));
    }
    if ((m = p.match(/^\/reclutamiento\/panel\/postulaciones\/(\d+)$/))) {
      const c = postulaciones.find((x) => String(x.id) === m[1]);
      return c ? json(detalle({ ...c, etapa: S.etapas[c.id] || c.etapa })) : json({ message: "No encontrado" }, 404);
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
const listas = (S) => S.pedidos.filter((x) => x.metodo === "GET" && x.ruta === "/reclutamiento/panel/postulaciones");
const ultimaLista = (S) => listas(S).at(-1)?.consulta;
const varios = (S) => S.pedidos.filter((x) => x.ruta === "/reclutamiento/panel/postulaciones/etapa-varias");
const alto44 = async (loc) => (await loc.boundingBox()).height >= 43.5;
const esperar = async (fn, msg, ms = 15000) => {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { if (await fn()) return; await dormir(150); }
  assert.fail(msg);
};

let exito = false;
const errores = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  for (const [ancho, alto] of [[1440, 900], [390, 844]]) {
    const movil = ancho === 390;
    const S = estado();
    const ctx = await nuevoContexto(browser, { width: ancho, height: alto }, S);
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));

    // 1) Vacante: tres pestañas; Candidatos abre primero con la franja del servidor y los lugares libres.
    await pg.goto(base + `${R}/vacantes/5`, { waitUntil: "domcontentloaded" });
    const pestanas = pg.getByRole("tablist", { name: "Secciones de la vacante" });
    await pestanas.waitFor({ timeout: 30000 });
    assert.deepEqual((await pestanas.getByRole("tab").allInnerTexts()).map((t) => t.replace(/\s*\d+$/, "").trim()), ["Candidatos", "Publicación", "Configuración"]);
    assert.equal(await pestanas.getByRole("tab", { name: /Candidatos/ }).getAttribute("aria-selected"), "true", `${ancho}: abre en Candidatos`);
    await pg.locator("[data-lugares-libres]").waitFor({ timeout: 15000 });
    assert.match(await pg.locator("[data-lugares-libres]").innerText(), /2\s*de 3/, `${ancho}: lugares libres`);
    await esperar(async () => ultimaLista(S)?.get("vacante") === "5", `${ancho}: la lista de la vacante pide ?vacante=5`);
    await visible(pg.locator("[data-resumen-franja]").getByText("52", { exact: true })).waitFor();
    assert.ok(await sinDesborde(pg), `${ancho}: vacante sin desborde`);
    await captura(pg, `f1-vacante-candidatos-${ancho}`);
    // ?seccion=form (dirección de antes) → Configuración con Vacante, Formulario y WhatsApp juntos.
    await pg.goto(base + `${R}/vacantes/5?seccion=form`, { waitUntil: "domcontentloaded" });
    await pg.waitForURL(/seccion=configuracion/, { timeout: 30000 });
    for (const titulo of ["Acerca del puesto", "Formulario de postulación", "Enlace de WhatsApp"]) {
      await visible(pg.getByRole("heading", { name: titulo })).waitFor({ timeout: 15000 });
    }
    assert.ok(await sinDesborde(pg), `${ancho}: configuración sin desborde`);
    await captura(pg, `f1-vacante-configuracion-${ancho}`);

    // 2) Candidatos global: 25 por página del servidor, 50 y página 2; filtros en la dirección y en el pedido.
    await pg.goto(base + `${R}/candidatos`, { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Candidatos", exact: true }).waitFor({ timeout: 30000 });
    await visible(pg.locator("[data-resumen-franja]").getByText(String(TOTAL), { exact: true })).waitFor({ timeout: 15000 });
    await esperar(async () => (await pg.locator("[data-candidato]").locator("visible=true").count()) === 25, `${ancho}: 25 por página`);
    const pagina = visible(pg.getByRole("group", { name: "Registros por página" }));
    await pagina.getByRole("button", { name: "50" }).click();
    await pg.waitForURL(/por=50/);
    await visible(pg.getByRole("navigation", { name: "Paginación" }).getByRole("button", { name: "Siguiente" })).click();
    await pg.waitForURL(/pagina=2/);
    await esperar(async () => ultimaLista(S)?.get("pagina") === "2" && ultimaLista(S)?.get("por_pagina") === "50", `${ancho}: pide la página 2 de 50`);
    await esperar(async () => (await pg.locator("[data-candidato]").locator("visible=true").count()) === TOTAL - 50, `${ancho}: página 2 con el resto`);
    await visible(pg.getByRole("combobox", { name: "Origen" })).click();
    await pg.getByRole("option", { name: "WhatsApp" }).click();
    await pg.waitForURL((u) => u.searchParams.get("origen") === "whatsapp" && !u.searchParams.get("pagina"));
    await esperar(async () => ultimaLista(S)?.get("origen") === "whatsapp", `${ancho}: el filtro de origen va al servidor`);
    await esperar(async () => (await pg.locator("[data-candidato]").locator("visible=true").count()) === 2, `${ancho}: dos de WhatsApp`);
    assert.ok(await sinDesborde(pg), `${ancho}: lista sin desborde`);
    await captura(pg, `f1-candidatos-filtros-${ancho}`);

    // 3) Mover varios: Persona 03 (revisión), Persona 04 (entrevista) y Paula (WhatsApp sin proceso) → En revisión.
    await pg.goto(base + `${R}/candidatos?orden=name&por=100`, { waitUntil: "domcontentloaded" });
    await visible(pg.locator('[data-candidato="102"]')).waitFor({ timeout: 30000 });
    for (const nombre of ["Persona 03", "Persona 04", "Paula Ríos"]) {
      await visible(pg.getByRole("checkbox", { name: `Seleccionar a ${nombre}` })).check();
    }
    const barra = pg.locator("[data-barra-varios]");
    await barra.getByText("3 seleccionados").waitFor();
    if (movil) for (const b of await barra.getByRole("button").all()) assert.ok(await alto44(b), "botones de la barra de 44 px");
    if (movil) assert.ok(await alto44(visible(pg.locator("[data-candidato] label"))), "casilla de 44 px en celular");
    await captura(pg, `f1-varios-barra-${ancho}`);
    await barra.getByRole("button", { name: /Mover a/ }).click();
    const dlgMover = pg.getByRole("dialog", { name: "Mover 3 candidatos" });
    await dlgMover.waitFor();
    assert.equal(await dlgMover.locator("[data-etapa-varios]").inputValue(), "review", "En revisión por omisión");
    assert.equal(await dlgMover.locator("[data-etapa-varios] option[value=hired]").count(), 0, "Contratado no se ofrece en grupo");
    await dlgMover.locator("[data-confirmar-mover]").click();
    await dlgMover.waitFor({ state: "detached" });
    assert.deepEqual(varios(S).at(-1).cuerpo, { ids: [102, 103], etapa: "revision" }, `${ancho}: WhatsApp sin proceso no va al servidor`);
    const aviso = pg.locator("[data-resultado-varios]");
    await aviso.waitFor();
    const textoAviso = await aviso.innerText();
    assert.match(textoAviso, /1 movido a En revisión/, textoAviso);
    assert.match(textoAviso, /1 ya estaba en esa etapa: Persona 03/, textoAviso);
    assert.match(textoAviso, /1 llegó por WhatsApp y aún no tiene proceso: Paula Ríos/, textoAviso);
    assert.equal(await barra.count(), 0, `${ancho}: la selección se limpia`);
    await esperar(async () => (await visible(pg.locator('[data-candidato="103"]')).innerText()).includes("En revisión"), `${ancho}: la lista se actualiza`);
    await captura(pg, `f1-varios-resultado-${ancho}`);
    // Descartar varios con un motivo para todos.
    for (const nombre of ["Persona 05", "Persona 06"]) await visible(pg.getByRole("checkbox", { name: `Seleccionar a ${nombre}` })).check();
    await barra.getByRole("button", { name: /Descartar/ }).click();
    const dlgDesc = pg.getByRole("dialog", { name: "¿Descartar a 2 candidatos?" });
    await dlgDesc.waitFor();
    await dlgDesc.getByRole("textbox").fill("Vacante cubierta");
    await dlgDesc.locator("[data-confirmar-descarte]").click();
    await dlgDesc.waitFor({ state: "detached" });
    assert.deepEqual(varios(S).at(-1).cuerpo, { ids: [104, 105], etapa: "descartado", motivo: "Vacante cubierta" });
    await aviso.getByText(/2 movidos a Descartado/).waitFor();

    // 4) Kanban (Oferta y Contratado): escritorio arrastra a Contratado → «Contratar»; celular «Mover a…» → PUT.
    await pg.goto(base + `${R}/candidatos?vista=kanban&etapa=offer,hired&vacante=5`, { waitUntil: "domcontentloaded" });
    if (!movil) {
      const tarjeta = pg.locator('[data-columna="offer"] [data-tarjeta="147"]');
      await tarjeta.waitFor({ timeout: 30000 });
      assert.equal(await pg.locator("[data-columna]").count(), 2, "solo Oferta y Contratado");
      await captura(pg, `f1-kanban-${ancho}`);
      const a = await tarjeta.getByRole("button", { name: "Arrastrar a Persona 48" }).boundingBox();
      const b = await pg.locator('[data-columna="hired"]').boundingBox();
      await pg.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
      await pg.mouse.down();
      await pg.mouse.move(a.x + 30, a.y + 10, { steps: 5 });
      await pg.mouse.move(b.x + b.width / 2, b.y + 80, { steps: 20 });
      await pg.mouse.up();
      await pg.waitForURL(/\/candidatos\/147\?seccion=hiring/, { timeout: 15000 });
      assert.equal(S.pedidos.filter((x) => x.metodo === "PUT").length, 0, "arrastrar a Contratado no cambia la etapa: abre «Contratar»");
    } else {
      await pg.getByRole("combobox", { name: "Etapa a mostrar" }).waitFor({ timeout: 30000 });
      const mover = pg.getByRole("combobox", { name: "Mover a Persona 02" });
      assert.ok(await alto44(mover), "«Mover a…» de 44 px");
      assert.ok(await sinDesborde(pg), "tablero de celular sin desborde");
      await captura(pg, `f1-kanban-${ancho}`);
      await mover.selectOption("interview");
      await esperar(async () => S.pedidos.some((x) => x.metodo === "PUT" && x.ruta.endsWith("/101/etapa")), "celular: «Mover a…» guarda");
      assert.equal(S.etapas["101"], "entrevista");
    }

    // 5) Direcciones de antes y menú.
    await pg.goto(base + `${R}/contrataciones`, { waitUntil: "domcontentloaded" });
    await pg.waitForURL((u) => u.pathname === `${R}/candidatos` && u.searchParams.get("etapa") === "offer,hired", { timeout: 30000 });
    await pg.goto(base + `${R}/seleccion?vacante=5`, { waitUntil: "domcontentloaded" });
    await pg.waitForURL((u) => u.searchParams.get("vista") === "kanban" && u.searchParams.get("vacante") === "5", { timeout: 30000 });
    if (!movil) {
      // Menú lateral (botones, no enlaces): «Resumen» dos veces (Inicio y Reclutamiento) y ya no Selección, Contrataciones ni Dashboard.
      const textoVisible = (t) => pg.getByText(t, { exact: true }).locator("visible=true");
      await textoVisible("Entrevistas").first().waitFor({ timeout: 15000 });
      assert.equal(await textoVisible("Resumen").count(), 2, "«Resumen» en Inicio y en Reclutamiento");
      for (const viejo of ["Selección", "Contrataciones", "Dashboard"]) assert.equal(await textoVisible(viejo).count(), 0, `sin «${viejo}» en el menú`);
    }
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de página");
  exito = true;
  console.log("✓ F1 · OT-003: pestañas de la vacante, candidatos paginados en el servidor, mover varios, Kanban y redirecciones (1440 y 390)");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
