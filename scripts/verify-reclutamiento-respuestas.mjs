// Verificación en navegador de F2c · OT-004 «Respuestas del cuestionario» en la ficha del candidato (18/12/2026, aprobada
// por el dueño: «Si, empieza con la 2a»):
// 1) Ficha › Respuestas: una lista en el orden del cuestionario con origen, fecha y versión; «Se preguntó: …» si cambió la
//    pregunta; severidad del filtro; pendientes con dónde se preguntan; «Datos de contacto» aparte.
// 2) «Corregir respuesta» de lo que anotó el asistente pide motivo → PUT { id_respuesta, valor, motivo } y muestra
//    «Corregida por … · el asistente había anotado …» con historial.
// 3) «Anotar respuesta» de una pendiente (sin motivo). 4) Calificar con la escala (caritas de 3) → PUT { calificacion }.
// 5) Sin la migración (503) se ve la vista de antes («Respuestas del formulario»).
// 1440 y 390 px, sin desbordes y con controles de 44 px en celular. Backend simulado con estado.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-reclutamiento-respuestas.mjs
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
const vacantes = [{ id: 5, titulo: "Asesor de ventas", slug: "v-5", estado: "open", id_sucursal: 10, id_modalidad: 1, puestos: 2, contratados: 0,
  descripcion: [{ type: "p", children: [{ text: "Atender clientes" }] }], preguntas: [{ id: "name", base: true }], version_formulario: 2,
  avisos: { email: "", toTeam: true, toCandidate: true }, creada_en: "2026-12-01T10:00:00-06:00" }];
const candidato = { id: 100, id_vacante: 5, nombre: "Ana Pérez", correo: "ana@ejemplo.com", telefono: "5512345678", recibida_en: "2026-12-10T10:00:00-06:00",
  etapa: "revision", tiene_cv: true, contratacion: {} };
const resumen = () => ({
  empresa: { id: 10, nombre: "Uniline", publica_bolsa: true }, sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  modalidades: [{ id: 1, nombre: "Presencial", requiere_sucursal: true, propia: false }], vacantes, candidatos: [candidato], whatsapp: [], citas: [], eventos: [],
});
const detalle = () => ({ postulacion: { ...candidato, version_formulario: 2,
  respuestas: [{ id: "q_lic", label: "¿Tienes licencia de manejo?", type: "select", value: "Sí" }],
  notas: [], eventos: [], vacante: { id: 5, titulo: "Asesor de ventas", puestos: 2, contratados: 0 }, sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }] } });
const ESCALA = { estilo: "caritas", niveles: 3, etiquetas: ["No lo maneja", "Lo maneja", "Lo domina"] };
const q = (id, texto, tipo, extra = {}) => ({ id, texto, tipo, opciones: null, obligatoria: false, uso: "dato", escala: null, que_buscar: null,
  en_pagina: true, en_whatsapp: false, en_entrevista: false, version: 1, activa: true, ...extra });
const resp = (id, id_pregunta, valor, extra = {}) => ({ id, id_pregunta, version: 1, texto_pregunta: "", valor, archivo_nombre: null, origen: "pagina",
  severidad: null, respondida_en: "2026-12-10T10:00:00-06:00", corregida: null, calificacion: null, calificacion_sugerida: null, calificada: null, historial: [], ...extra });
const estado = () => ({
  pedidos: [], sig: 50, sinMigracion: false,
  preguntas: [
    q(1, "¿Tienes licencia de manejo?", "si_no", { uso: "filtro", en_whatsapp: true }),
    q(2, "¿En qué colonia vives?", "texto", { version: 2 }),
    q(3, "Turno que prefieres", "opciones", { opciones: ["Mañana", "Tarde"], en_whatsapp: true }),
    q(4, "¿Cómo atiendes a un cliente molesto?", "texto_largo", { uso: "criterio", escala: ESCALA, que_buscar: "Calma y solución", en_pagina: false, en_entrevista: true }),
  ],
  respuestas: [
    resp(11, 1, "No", { origen: "whatsapp", severidad: "descarta", texto_pregunta: "¿Tienes licencia de manejo?", respondida_en: "2026-12-11T09:00:00-06:00" }),
    resp(12, 2, "Centro", { texto_pregunta: "Zona donde vives" }),
  ],
});
const ahora = "2026-12-18T12:00:00-06:00";
function aplicar(S, idPregunta, c) {
  let r = c.id_respuesta != null ? S.respuestas.find((x) => x.id === c.id_respuesta) : S.respuestas.filter((x) => x.id_pregunta === idPregunta).at(-1);
  if (!r) {
    r = resp(S.sig++, idPregunta, null, { origen: "rh", respondida_en: ahora, version: S.preguntas.find((x) => x.id === idPregunta).version });
    S.respuestas.push(r);
    if ("valor" in c) r.historial.push({ campo: "valor", anterior: null, nuevo: c.valor, motivo: null, autor: "Laura RH", en: ahora });
  } else if ("valor" in c) {
    r.historial.push({ campo: "valor", anterior: r.valor, nuevo: c.valor, motivo: c.motivo ?? null, autor: "Laura RH", en: ahora });
    if (r.origen !== "rh") r.corregida = r.corregida ?? { por: "Laura RH", en: ahora, valor_original: r.valor, origen_original: r.origen };
    if (r.severidad) r.severidad = c.valor === "No" ? "descarta" : "ok";
  }
  if ("valor" in c) r.valor = c.valor;
  if ("calificacion" in c) {
    r.historial.push({ campo: "calificacion", anterior: r.calificacion, nuevo: c.calificacion, motivo: null, autor: "Laura RH", en: ahora });
    r.calificacion = c.calificacion;
    r.calificada = { por: "Laura RH", en: ahora };
  }
}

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
    if (p === "/reclutamiento/panel/postulaciones" && metodo === "GET") return json(listaSimulada({ postulaciones: [candidato], sinProceso: [], etapas: {}, vacantes }, url));
    if (p === "/reclutamiento/panel/postulaciones/100") return json(detalle());
    if (p === "/reclutamiento/panel/postulaciones/100/respuestas") {
      if (S.sinMigracion) return json({ error: "Falta preparar la base de datos de Reclutamiento.", codigo: "SIN_MIGRACION" }, 503);
      return json({ id_postulacion: 100, preguntas: S.preguntas, respuestas: S.respuestas });
    }
    const m = p.match(/^\/reclutamiento\/panel\/postulaciones\/100\/respuestas\/(\d+)$/);
    if (m && metodo === "PUT") {
      aplicar(S, Number(m[1]), cuerpo);
      return json({ id_postulacion: 100, preguntas: S.preguntas, respuestas: S.respuestas });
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
const puts = (S) => S.pedidos.filter((x) => x.metodo === "PUT");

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

    // 1) Ficha › Respuestas.
    await pg.goto(base + `${R}/candidatos/100`, { waitUntil: "domcontentloaded" });
    const lista = pg.locator("[data-respuestas-cuestionario]");
    await lista.waitFor({ timeout: 30000 });
    await visible(pg.getByRole("heading", { name: "Respuestas", exact: true })).waitFor();
    await visible(pg.getByRole("heading", { name: "Datos de contacto" })).waitFor();
    assert.equal(await pg.getByRole("heading", { name: "Respuestas del formulario" }).count(), 0, `${ancho}: ya no la vista de antes`);
    assert.equal(await lista.locator("[data-respuesta-pregunta]").count(), 4);
    const lic = lista.locator('[data-respuesta-pregunta="1"]');
    assert.match(await lic.innerText(), /Asistente de WhatsApp/);
    assert.match(await lic.innerText(), /Descarta/);
    const zona = lista.locator('[data-respuesta-pregunta="2"]');
    assert.match(await zona.innerText(), /Se preguntó: «Zona donde vives»/, `${ancho}: dice con qué versión se contestó`);
    assert.match(await zona.innerText(), /versión 1/);
    assert.match(await lista.locator('[data-respuesta-pregunta="3"] [data-pendiente]').innerText(), /Pendiente · se pregunta en la página y en WhatsApp/);
    assert.equal(await pg.locator("[data-entrevista-agente] dl[aria-label='Respuestas de la entrevista']").count(), 0, "sin lista duplicada del agente");
    assert.ok(await sinDesborde(pg), `${ancho}: respuestas sin desborde`);
    if (movil) for (const b of await lista.getByRole("button").all()) if (await b.isVisible()) assert.ok(await alto44(b), "botones de 44 px en celular");
    await captura(pg, `f2c-respuestas-${ancho}`);

    // 2) Corregir lo del asistente: pide motivo.
    await lic.getByRole("button", { name: "Corregir respuesta a «¿Tienes licencia de manejo?»" }).click();
    const dlg = pg.getByRole("dialog", { name: "Corregir respuesta" });
    await dlg.waitFor();
    await dlg.getByLabel("Respuesta").selectOption("Sí");
    await dlg.locator("[data-guardar-respuesta]").click();
    await dlg.getByRole("alert").getByText(/motivo/).waitFor();
    assert.equal(puts(S).length, 0, "sin motivo no se envía");
    await dlg.getByLabel("Motivo de la corrección").fill("Lo confirmó por llamada");
    if (movil) assert.ok(await alto44(dlg.locator("[data-guardar-respuesta]")), "«Guardar» de 44 px");
    await captura(pg, `f2c-corregir-${ancho}`);
    await dlg.locator("[data-guardar-respuesta]").click();
    await dlg.waitFor({ state: "detached" });
    assert.deepEqual(puts(S).at(-1), { metodo: "PUT", ruta: "/reclutamiento/panel/postulaciones/100/respuestas/1", cuerpo: { id_respuesta: 11, valor: "Sí", motivo: "Lo confirmó por llamada" } });
    await lic.locator("[data-corregida]").getByText("Corregida por Laura RH · el asistente había anotado «No»").waitFor();
    await lic.locator("summary").getByText("Historial (1)").click();
    await lic.getByText(/«No» → «Sí» · Laura RH .*«Lo confirmó por llamada»/).waitFor();

    // 3) Anotar una pendiente: sin motivo.
    const turno = lista.locator('[data-respuesta-pregunta="3"]');
    await turno.getByRole("button", { name: "Anotar respuesta a «Turno que prefieres»" }).click();
    const dlgA = pg.getByRole("dialog", { name: "Anotar respuesta" });
    await dlgA.waitFor();
    assert.equal(await dlgA.getByLabel("Motivo de la corrección").count(), 0, "anotar no pide motivo");
    await dlgA.getByLabel("Respuesta").selectOption("Tarde");
    await dlgA.locator("[data-guardar-respuesta]").click();
    await dlgA.waitFor({ state: "detached" });
    assert.deepEqual(puts(S).at(-1).cuerpo, { valor: "Tarde" });
    await turno.getByText("Anotada por RH", { exact: false }).waitFor();

    // 4) Calificar con caritas.
    const criterio = lista.locator('[data-respuesta-pregunta="4"]');
    await criterio.getByRole("radiogroup", { name: "Calificar «¿Cómo atiendes a un cliente molesto?»" }).getByRole("radio", { name: "2 · Lo maneja" }).click();
    await criterio.locator("[data-calificar]").getByText("Calificó Laura RH", { exact: false }).waitFor();
    assert.deepEqual(puts(S).at(-1), { metodo: "PUT", ruta: "/reclutamiento/panel/postulaciones/100/respuestas/4", cuerpo: { calificacion: 2 } });
    assert.equal(await criterio.getByRole("radio", { name: "2 · Lo maneja" }).getAttribute("aria-checked"), "true");
    if (movil) assert.ok(await alto44(criterio.getByRole("radio", { name: "2 · Lo maneja" })), "nivel de 44 px");
    assert.ok(await sinDesborde(pg), `${ancho}: sin desborde al final`);
    await captura(pg, `f2c-final-${ancho}`);

    // 5) Sin la migración: la vista de antes.
    if (!movil) {
      S.sinMigracion = true;
      await pg.goto(base + `${R}/candidatos/100`, { waitUntil: "domcontentloaded" });
      await visible(pg.getByRole("heading", { name: "Respuestas del formulario" })).waitFor({ timeout: 30000 });
      await pg.getByText("¿Tienes licencia de manejo?").first().waitFor();
    }
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de página");
  exito = true;
  console.log("✓ F2c · OT-004: Respuestas del cuestionario en la ficha, corregir con motivo e historial, anotar, calificar y respaldo (1440 y 390)");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
