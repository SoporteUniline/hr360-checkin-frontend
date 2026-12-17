// Verificación en navegador de F2b · OT-004 «Cuestionario único» (17/12/2026, aprobada por el dueño: «Si» a OT-004):
// 1) Configuración de la vacante muestra «Cuestionario» (ya no «Formulario de postulación») con contadores y el aviso de
//    preguntas parecidas; «Juntar en una» llama POST …/cuestionario/juntar y el aviso desaparece.
// 2) «Agregar pregunta» que se califica con caritas de 3 niveles con nombre propio y «Guardar como escala de la empresa»:
//    POST /escalas y luego PUT …/cuestionario con la escala ligada (id_escala).
// 3) Editar la regla de un filtro (Sí/No): «No» deja de descartar y pasa a alertar.
// 4) Bajar una pregunta cambia el orden en el PUT. 5) «Copiar de otra vacante» agrega sus preguntas sin id.
// 1440 y 390 px, sin desbordes y con controles de 44 px en celular. Backend simulado con estado.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-reclutamiento-f2.mjs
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
const vacante = (id, titulo) => ({ id, titulo, slug: `v-${id}`, estado: "open", id_sucursal: 10, id_modalidad: 1, puestos: 2, contratados: 0,
  descripcion: [{ type: "p", children: [{ text: "Atender clientes" }] }], preguntas: [{ id: "name", base: true }], version_formulario: 1,
  avisos: { email: "", toTeam: true, toCandidate: true }, creada_en: "2026-12-01T10:00:00-06:00" });
const vacantes = [vacante(5, "Asesor de ventas"), vacante(6, "Chofer repartidor")];
const resumen = () => ({
  empresa: { id: 10, nombre: "Uniline", publica_bolsa: true },
  sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  modalidades: [{ id: 1, nombre: "Presencial", requiere_sucursal: true, propia: false }],
  vacantes, candidatos: [], whatsapp: [], citas: [], eventos: [],
});
const pregunta = (id, texto, tipo, extra = {}) => ({ id, texto, texto_whatsapp: null, tipo, opciones: null, obligatoria: false, en_pagina: true, en_whatsapp: false,
  en_entrevista: false, uso: "dato", regla: null, que_buscar: null, escala: null, agente_sugiere: false, version: 1, ...extra });
const estado = () => ({
  pedidos: [], sig: 100, escalas: [], juntadas: false,
  preguntas: [
    pregunta(1, "¿Tienes licencia de manejo?", "si_no", { obligatoria: true, en_whatsapp: true, uso: "filtro", regla: { descartan: ["No"], alertan: null } }),
    pregunta(2, "¿Cuántos años de experiencia tienes en ventas?", "numero"),
    pregunta(3, "Años de experiencia en ventas", "numero", { en_pagina: false, en_whatsapp: true }),
  ],
  otra: [pregunta(50, "¿Cuentas con licencia tipo B?", "si_no", { en_whatsapp: true })],
});
const respuesta = (S) => {
  const ids = S.preguntas.map((p) => p.id);
  const sugerencias = !S.juntadas && ids.includes(2) && ids.includes(3)
    ? [{ ids: [2, 3], textos: ["¿Cuántos años de experiencia tienes en ventas?", "Años de experiencia en ventas"] }] : [];
  return { id_vacante: 5, preguntas: S.preguntas, inactivas: [], sugerencias, base: [], limites: { pagina: 26, whatsapp: 20, filtros: 8 } };
};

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
    const metodo = req.method();
    S.pedidos.push({ metodo, ruta: p, cuerpo });
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/reclutamiento/panel/resumen") return json(resumen());
    if (p === "/reclutamiento/panel/vacantes/6/cuestionario") return json({ ...respuesta(S), id_vacante: 6, preguntas: S.otra, sugerencias: [] });
    if (p === "/reclutamiento/panel/vacantes/5/cuestionario" && metodo === "GET") return json(respuesta(S));
    if (p === "/reclutamiento/panel/vacantes/5/cuestionario" && metodo === "PUT") {
      S.preguntas = cuerpo.preguntas.map((x) => ({ version: S.preguntas.find((y) => y.id === x.id)?.version ?? 1, ...x, id: x.id ?? S.sig++ }));
      return json(respuesta(S));
    }
    if (p === "/reclutamiento/panel/vacantes/5/cuestionario/juntar" && metodo === "POST") {
      if (cuerpo.separar) S.juntadas = true;
      else S.preguntas = S.preguntas.filter((x) => x.id !== 3).map((x) => (x.id === 2 ? { ...x, en_whatsapp: true, texto_whatsapp: "Años de experiencia en ventas" } : x));
      return json(respuesta(S));
    }
    if (p === "/reclutamiento/panel/escalas" && metodo === "GET") return json({ escalas: S.escalas });
    if (p === "/reclutamiento/panel/escalas" && metodo === "POST") {
      const escala = { id: 9, ...cuerpo, activa: true };
      S.escalas.push(escala);
      return json({ escala });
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
const alto44 = async (loc) => (await loc.boundingBox()).height >= 43.5;
const puts = (S) => S.pedidos.filter((x) => x.metodo === "PUT" && x.ruta === "/reclutamiento/panel/vacantes/5/cuestionario");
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

    // 1) Configuración: «Cuestionario» con contadores y aviso de parecidas.
    await pg.goto(base + `${R}/vacantes/5?seccion=configuracion`, { waitUntil: "domcontentloaded" });
    await visible(pg.getByRole("heading", { name: "Cuestionario", exact: true })).waitFor({ timeout: 30000 });
    assert.equal(await pg.getByRole("heading", { name: "Formulario de postulación" }).count(), 0, `${ancho}: ya no hay «Formulario de postulación»`);
    const conteo = pg.locator("[data-conteos]");
    await conteo.waitFor({ timeout: 15000 });
    assert.match(await conteo.innerText(), /Preguntas:\s*3/, `${ancho}: tres preguntas`);
    assert.match(await conteo.innerText(), /En WhatsApp:\s*2 de 20/);
    assert.match(await conteo.innerText(), /Filtros:\s*1 de 8/);
    const aviso = pg.locator("[data-sugerencia-juntar]");
    await aviso.waitFor();
    assert.ok(await sinDesborde(pg), `${ancho}: cuestionario sin desborde`);
    if (movil) {
      for (const b of await pg.locator("[data-cuestionario-movil] button").all()) assert.ok(await alto44(b), "botones del cuestionario de 44 px en celular");
      assert.ok(await alto44(pg.locator("[data-agregar-pregunta]")), "«Agregar pregunta» de 44 px");
    }
    await captura(pg, `f2-cuestionario-${ancho}`);
    await aviso.getByRole("button", { name: "Juntar en una" }).click();
    await aviso.waitFor({ state: "detached" });
    const juntar = S.pedidos.find((x) => x.ruta.endsWith("/cuestionario/juntar"));
    assert.deepEqual(juntar.cuerpo.ids, [2, 3], `${ancho}: junta la de la página con la de WhatsApp`);
    assert.ok(!juntar.cuerpo.separar);
    await esperar(async () => /Preguntas:\s*2/.test(await conteo.innerText()), `${ancho}: quedan dos preguntas`);

    // 2) Agregar una que se califica con caritas de 3 niveles y guardar la escala de la empresa.
    await pg.locator("[data-agregar-pregunta]").click();
    const dlg = pg.getByRole("dialog", { name: "Agregar pregunta" });
    await dlg.waitFor();
    await dlg.locator("#cq-texto").fill("¿Cómo atiendes a un cliente molesto?");
    await dlg.locator("#cq-tipo").selectOption("texto_largo");
    await dlg.getByRole("checkbox", { name: /^Entrevista/ }).check();
    await dlg.getByRole("radio", { name: /Se califica/ }).check();
    await dlg.locator("#cq-buscar").fill("Calma, escucha y propone una solución.");
    await dlg.getByRole("radio", { name: /Caritas/ }).click();
    await dlg.getByLabel("Niveles").selectOption("3");
    const niveles = ["No lo maneja", "Lo maneja", "Lo domina"];
    for (const [i, t] of niveles.entries()) await dlg.getByLabel(`Nombre del nivel ${i + 1}`).fill(t);
    assert.equal(await dlg.getByRole("radiogroup", { name: "Vista previa de la escala" }).getByRole("radio").count(), 3, "vista previa con 3 niveles");
    await dlg.getByRole("checkbox", { name: /Guardar como escala de la empresa/ }).check();
    await dlg.getByLabel("Nombre de la escala").fill("Caritas 3");
    if (movil) {
      assert.ok(await dlg.evaluate((d) => d.scrollWidth <= d.clientWidth + 1), "editor sin desborde en celular");
      assert.ok(await alto44(dlg.locator("[data-guardar-pregunta]")), "«Agregar» de 44 px");
    }
    await captura(pg, `f2-agregar-criterio-${ancho}`);
    await dlg.locator("[data-guardar-pregunta]").click();
    await dlg.waitFor({ state: "detached" });
    const escala = S.pedidos.find((x) => x.metodo === "POST" && x.ruta === "/reclutamiento/panel/escalas");
    assert.deepEqual({ nombre: escala.cuerpo.nombre, estilo: escala.cuerpo.estilo, niveles: escala.cuerpo.niveles, etiquetas: escala.cuerpo.etiquetas },
      { nombre: "Caritas 3", estilo: "caritas", niveles: 3, etiquetas: niveles }, `${ancho}: guarda la escala de la empresa`);
    const nueva = puts(S).at(-1).cuerpo.preguntas.at(-1);
    assert.equal(nueva.id, undefined, "la nueva va sin id");
    assert.equal(nueva.tipo, "texto_largo");
    assert.equal(nueva.uso, "criterio");
    assert.deepEqual([nueva.en_pagina, nueva.en_whatsapp, nueva.en_entrevista], [true, false, true]);
    assert.deepEqual(nueva.escala, { estilo: "caritas", niveles: 3, etiquetas: niveles, id_escala: 9 }, `${ancho}: la pregunta queda ligada a la escala`);
    assert.equal(nueva.que_buscar, "Calma, escucha y propone una solución.");
    await esperar(async () => /Preguntas:\s*3/.test(await conteo.innerText()), `${ancho}: tres preguntas tras agregar`);
    await captura(pg, `f2-con-criterio-${ancho}`);

    // 3) Editar la regla del filtro: «No» deja de descartar y alerta.
    const editar = movil ? pg.locator("[data-cuestionario-movil]").getByRole("button", { name: "Editar pregunta" }).first()
      : pg.locator('[data-pregunta="1"]').getByRole("button", { name: "Editar" });
    await editar.click();
    const dlgE = pg.getByRole("dialog", { name: "Editar pregunta" });
    await dlgE.waitFor();
    await dlgE.getByText(/Va en la versión 1/).waitFor();
    const descartan = dlgE.getByRole("group", { name: "Respuestas que descartan" }).getByRole("checkbox", { name: "No" });
    assert.ok(await descartan.isChecked(), "«No» descarta hoy");
    await descartan.uncheck();
    await dlgE.getByRole("group", { name: "Respuestas que generan alerta" }).getByRole("checkbox", { name: "No" }).check();
    await captura(pg, `f2-editar-filtro-${ancho}`);
    await dlgE.locator("[data-guardar-pregunta]").click();
    await dlgE.waitFor({ state: "detached" });
    const filtro = puts(S).at(-1).cuerpo.preguntas.find((x) => x.id === 1);
    assert.equal(filtro.uso, "filtro");
    assert.ok(!(filtro.regla?.descartan ?? []).includes("No"), `${ancho}: «No» ya no descarta`);
    assert.ok((filtro.regla?.alertan ?? []).includes("No"), `${ancho}: «No» alerta`);

    // 4) Bajar la primera: el PUT lleva el orden nuevo con los mismos ids.
    await visible(pg.getByRole("button", { name: "Bajar la pregunta 1" })).click();
    await esperar(async () => puts(S).at(-1).cuerpo.preguntas[0].id === 2, `${ancho}: la 2 sube al primer lugar`);
    assert.deepEqual(puts(S).at(-1).cuerpo.preguntas.map((x) => x.id), [2, 1, 100]);

    // 5) Copiar de otra vacante: se agregan al final sin id.
    await visible(pg.getByRole("button", { name: "Copiar de otra vacante" })).click();
    const dlgC = pg.getByRole("dialog", { name: "Copiar de otra vacante" });
    await dlgC.locator("[data-copiar-de]").selectOption("6");
    await dlgC.getByRole("button", { name: "Copiar preguntas" }).click();
    await dlgC.waitFor({ state: "detached" });
    const copiada = puts(S).at(-1).cuerpo.preguntas.at(-1);
    assert.equal(copiada.texto, "¿Cuentas con licencia tipo B?");
    assert.ok(copiada.id == null, "la copiada va sin id");
    await esperar(async () => /Preguntas:\s*4/.test(await conteo.innerText()), `${ancho}: cuatro preguntas tras copiar`);
    assert.ok(await sinDesborde(pg), `${ancho}: sin desborde al final`);
    await captura(pg, `f2-final-${ancho}`);
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de página");
  exito = true;
  console.log("✓ F2b · OT-004: Cuestionario en la vacante, juntar, criterio con escala propia, regla de filtro, orden y copiar (1440 y 390)");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
