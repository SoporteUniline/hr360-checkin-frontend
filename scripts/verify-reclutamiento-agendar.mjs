// Verificación en navegador (17/12/2026, pedido del dueño): en Reclutamiento › Candidatos ya no aparece «Nueva vacante»
// (ni arriba a la derecha de la lista ni en el «⋯» de la ficha) y en la ficha de un candidato que llegó por WhatsApp se
// agenda la entrevista sin ir al chat: botón «Agendar entrevista» + tarjeta «Entrevista» (misma cita y mismo API que el
// chat: POST /citas con su conversación). Al candidato de la página no se le ofrece (la cita va ligada a WhatsApp).
// «Nueva vacante» sigue en Vacantes. R1 (aprobado 17/12/2026): pasos 1 Revisión · 2 Entrevista · 3 Documentos · 4 Oferta
// con «Mover a» (PUT etapa «documentos»), «Ver CV» por el panel (nunca la URL de S3) y los archivos que mandó por
// WhatsApp (descarga con sesión). 1440 y 390 px. Backend simulado (nada sale a internet).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-reclutamiento-agendar.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { OPCIONALES } from "../src/lib/modulos/catalogo.mjs";
import { listaSimulada } from "./simular-candidatos.mjs";
import { sumarDias } from "../src/lib/whatsapp/agenda.mjs";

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
const vacante = { id: 5, titulo: "Frontend Javascript developer", slug: "frontend-5", estado: "open", id_sucursal: 10, id_modalidad: 1, puestos: 2,
  descripcion: [{ type: "p", children: [{ text: "Hola" }] }], preguntas: [{ id: "name", base: true }], version_formulario: 1,
  avisos: { email: "", toTeam: true, toCandidate: true }, creada_en: "2026-12-01T10:00:00-06:00" };
const web = { id: 41, id_vacante: 5, nombre: "Ana María García", correo: "", telefono: "3171035768", recibida_en: "2026-12-16T09:00:00-06:00", etapa: "nuevo", tiene_cv: true, contratacion: {} };
const porWa = { id: 42, id_vacante: 5, nombre: "Mario Soto", correo: "", telefono: "525511112222", recibida_en: "2026-12-16T10:00:00-06:00", etapa: "entrevista", tiene_cv: false, contratacion: {},
  origen: "whatsapp", whatsapp: { id_conversacion: 21, id_entrevista: 3, ligada_a_pagina: false } };
const resumen = () => ({
  empresa: { id: 10, nombre: "Uniline", publica_bolsa: true },
  sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  modalidades: [{ id: 1, nombre: "Presencial", requiere_sucursal: true, propia: false }],
  vacantes: [vacante], candidatos: [web, porWa], whatsapp: [], citas: [], eventos: [],
});
const detalle = (c) => ({ postulacion: { ...c, respuestas: [], notas: [], eventos: [{ id: 1, texto: "Postulación recibida", en: c.recibida_en }],
  vacante: { id: 5, titulo: vacante.titulo, puestos: 2, contratados: 0 }, sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  ...(c.whatsapp ? { whatsapp: { ...c.whatsapp, calificacion: "incompleto", respuestas: [], ventana_abierta: true } } : {}) } });

// Estado del simulador por contexto: citas creadas y pedidos recibidos.
const estado = () => ({ citas: [], pedidos: [], etapas: {} });
const entrevistaWa = { id: 3, calificacion: "incompleto", campos: [
  { id: 9, texto: "Identificación oficial", uso: "dato", tipo: "archivo", valor: "INE.pdf", archivo: { url: "/reclutamiento/whatsapp/conversaciones/21/archivos/9", nombre: "INE.pdf" } },
  { id: 10, texto: "¿Tienes licencia?", uso: "filtro", tipo: "si_no", valor: "Sí", severidad: "ok" },
] };
const conversacion = { id: 21, id_empresa: 10, contacto: { nombre: "Mario Soto", telefono: "525511112222" }, vacante: { id_vacante: 5, titulo: vacante.titulo }, ventana_abierta: true };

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
    if (p === "/reclutamiento/panel/resumen") return json(resumen());
    // F1 · OT-003: la lista de Candidatos viene paginada del servidor.
    if (p === "/reclutamiento/panel/postulaciones" && req.method() === "GET") return json(listaSimulada({ postulaciones: [web, porWa], etapas: S.etapas, vacantes: [vacante] }, url));
    const conEtapa = (c) => (S.etapas[c.id] ? { ...c, etapa: S.etapas[c.id] } : c);
    let m;
    if ((m = p.match(/^\/reclutamiento\/panel\/postulaciones\/(41|42)\/etapa$/)) && req.method() === "PUT") {
      S.etapas[m[1]] = cuerpo.etapa;
      return json(detalle(conEtapa(m[1] === "41" ? web : porWa)));
    }
    if (p === "/reclutamiento/panel/postulaciones/41/cv") return route.fulfill({ status: 200, contentType: "application/pdf", headers: cors, body: "%PDF-1.4 cv" });
    if (p === "/reclutamiento/panel/postulaciones/41") return json(detalle(conEtapa(web)));
    if (p === "/reclutamiento/panel/postulaciones/42") return json(detalle(conEtapa(porWa)));
    if (p === "/reclutamiento/whatsapp/conversaciones/21/archivos/9") return route.fulfill({ status: 200, contentType: "application/pdf", headers: cors, body: "%PDF-1.4 ine" });
    if (p === "/reclutamiento/whatsapp/conversaciones/21") return json({ conversacion, mensajes: [], citas: S.citas, entrevista: entrevistaWa });
    if (p === "/reclutamiento/whatsapp/vacantes/5/agenda/horarios") {
      const d = sumarDias(url.searchParams.get("desde"), 2);
      return json({ horarios: [{ inicio: `${d} 10:00`, fin: `${d} 10:30`, capacidad: 1, ocupados: 0 }] });
    }
    if (p === "/reclutamiento/whatsapp/vacantes/5/agenda") return json({ activa: true, modalidad: "presencial", direccion: "Av. Industrial 120", cupo_por_horario: 1, duracion_minutos: 30,
      horario: { lun: [{ desde: "09:00", hasta: "13:00" }], mar: [{ desde: "09:00", hasta: "13:00" }], mie: [{ desde: "09:00", hasta: "13:00" }], jue: [{ desde: "09:00", hasta: "13:00" }], vie: [{ desde: "09:00", hasta: "13:00" }], sab: [], dom: [] }, bloqueos: [] });
    if (p === "/reclutamiento/whatsapp/citas" && req.method() === "POST") {
      const cita = { id: 90, inicio: cuerpo.inicio, fin: cuerpo.inicio, estado: "agendada", origen: "manual", modalidad: "presencial",
        lugar: "Av. Industrial 120", vacante: conversacion.vacante, candidato: { nombre: "Mario Soto" }, id_conversacion: 21 };
      S.citas.push(cita);
      return json({ cita });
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
    const nuevaVacante = () => pg.getByRole("button", { name: "Nueva vacante" }).count();

    // Vacantes conserva «Nueva vacante»; la lista de Candidatos ya no la trae.
    await pg.goto(base + "/panel/reclutamiento/vacantes", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Tus vacantes" }).waitFor({ timeout: 30000 });
    await pg.getByRole("button", { name: "Nueva vacante" }).first().waitFor();
    await pg.goto(base + "/panel/reclutamiento/candidatos", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Candidatos", exact: true }).waitFor({ timeout: 30000 });
    await pg.getByText("Mario Soto").locator("visible=true").first().waitFor();
    assert.equal(await nuevaVacante(), 0, `${ancho}: Candidatos sin «Nueva vacante»`);
    assert.ok(await sinDesborde(pg), `${ancho}: lista sin desborde`);
    await captura(pg, `candidatos-lista-${ancho}`);

    // Candidato de WhatsApp: «Agendar entrevista» arriba y tarjeta «Entrevista» sin cita; sin «⋯ Nueva vacante».
    await pg.goto(base + "/panel/reclutamiento/candidatos/42", { waitUntil: "domcontentloaded" });
    const exp = pg.getByRole("region", { name: "Expediente del candidato" });
    const agendar = exp.locator("[data-agendar-entrevista]");
    await agendar.waitFor({ timeout: 30000 });
    assert.equal((await agendar.innerText()).trim(), "Agendar entrevista");
    await exp.locator("[data-abrir-chat]").waitFor();
    const tarjeta = exp.getByRole("region", { name: "Cita de entrevista" });
    await tarjeta.getByText("Sin entrevista agendada").waitFor();
    assert.equal(await nuevaVacante(), 0, `${ancho}: la ficha no ofrece «Nueva vacante»`);
    assert.equal(await exp.getByRole("button", { name: /Más acciones/ }).count(), 0, "sin menú «⋯» vacío");
    if (ancho === 390) {
      const caja = await agendar.boundingBox();
      assert.ok(caja.height >= 44 - 0.5, `botón táctil ≥ 44 px (mide ${caja.height})`);
    }
    assert.ok(await sinDesborde(pg), `${ancho}: ficha sin desborde`);
    // Pasos: «Paso 2 de 4 · Entrevista» con Revisión hecha y Entrevista en curso.
    const pasos = exp.getByRole("region", { name: "Proceso de contratación" });
    assert.equal((await pasos.locator("[data-resumen-paso]").innerText()).trim(), "Paso 2 de 4 · Entrevista");
    assert.equal(await pasos.locator('li[aria-current="step"]').count(), 1);
    assert.match(await pasos.locator('li[aria-current="step"]').innerText(), /2/);
    // Subtítulo: llegó por WhatsApp (no ligada a la página).
    assert.match(await exp.innerText(), /Llegó por WhatsApp el/);
    // Archivos que mandó por WhatsApp: se descargan con la sesión desde la ruta del API.
    const archivos = exp.locator("[data-archivos-whatsapp]");
    await archivos.waitFor();
    assert.equal(await archivos.locator("[data-archivo-campo]").count(), 1, "solo los campos con archivo");
    const [descarga] = await Promise.all([pg.waitForEvent("download"), archivos.locator('[data-archivo-campo="9"]').click()]);
    assert.equal(descarga.suggestedFilename(), "INE.pdf");
    assert.ok(S.pedidos.some((x) => x.ruta === "/reclutamiento/whatsapp/conversaciones/21/archivos/9"), "descarga con sesión");
    await dormir(300);
    await captura(pg, `candidato-agendar-${ancho}`);

    // Agendar: elegir horario → POST /citas con la conversación, la vacante y la hora; la tarjeta muestra la cita.
    await agendar.click();
    const dlg = pg.getByRole("dialog", { name: "Agendar entrevista" });
    const horario = dlg.locator("[data-horario]:not([data-horario-lleno])").first();
    await horario.waitFor();
    const hora = await horario.getAttribute("data-horario");
    await horario.click();
    await captura(pg, `candidato-agendar-dialogo-${ancho}`);
    await dlg.getByRole("button", { name: "Agendar", exact: true }).click();
    await dlg.waitFor({ state: "detached" });
    const posts = S.pedidos.filter((x) => x.ruta === "/reclutamiento/whatsapp/citas" && x.metodo === "POST");
    assert.equal(posts.length, 1, "una sola cita");
    assert.deepEqual(posts[0].cuerpo, { id_conversacion: 21, id_vacante: 5, inicio: hora });
    await tarjeta.locator('[data-estado-cita="agendada"]').waitFor();
    assert.equal(await exp.locator("[data-agendar-entrevista]").count(), 0, "con cita activa no se ofrece agendar otra");
    await tarjeta.getByRole("button", { name: "Mover" }).waitFor();
    await tarjeta.getByRole("button", { name: "Cancelar" }).waitFor();
    await dormir(300);
    await captura(pg, `candidato-agendado-${ancho}`);

    // Candidato de la página: sin conversación, no se ofrece agendar ni la tarjeta.
    await pg.goto(base + "/panel/reclutamiento/candidatos/41", { waitUntil: "domcontentloaded" });
    await exp.locator("[data-escribir-whatsapp]").waitFor({ timeout: 30000 });
    assert.equal(await exp.locator("[data-agendar-entrevista]").count(), 0);
    assert.equal(await exp.locator("[data-entrevista-candidato]").count(), 0);
    assert.equal(await nuevaVacante(), 0);
    assert.match(await exp.innerText(), /Postulación del/);
    // Pasos: Nuevo → «Mover a» Documentos (PUT etapa) → «Paso 3 de 4 · Documentos».
    const pasosWeb = exp.getByRole("region", { name: "Proceso de contratación" });
    assert.equal((await pasosWeb.locator("[data-resumen-paso]").innerText()).trim(), "Nuevo · por revisar");
    await pasosWeb.getByLabel("Mover a").selectOption("documents");
    await pasosWeb.locator('[data-pasos-proceso="documents"]').or(exp.locator('[data-pasos-proceso="documents"]')).first().waitFor();
    assert.deepEqual(S.pedidos.find((x) => x.ruta === "/reclutamiento/panel/postulaciones/41/etapa").cuerpo, { etapa: "documentos" });
    assert.equal((await exp.locator("[data-resumen-paso]").innerText()).trim(), "Paso 3 de 4 · Documentos");
    // «Ver CV»: abre otra pestaña con el archivo pedido al panel (no la URL de S3).
    // Chromium sin pantalla no muestra PDF: el archivo que recibe la pestaña llega como descarga (en un navegador normal se ve ahí).
    const descargas = [];
    ctx.on("page", (p) => p.on("download", (d) => descargas.push(d)));
    const [pestana] = await Promise.all([ctx.waitForEvent("page"), exp.locator("[data-ver-cv]").click()]);
    for (let i = 0; i < 50 && !S.pedidos.some((x) => x.ruta === "/reclutamiento/panel/postulaciones/41/cv"); i++) await dormir(100);
    assert.ok(S.pedidos.some((x) => x.ruta === "/reclutamiento/panel/postulaciones/41/cv"), "pide el CV al panel");
    for (let i = 0; i < 100 && !descargas.length && !pestana.url().startsWith("blob:"); i++) await dormir(100);
    const recibido = descargas[0]?.url() || pestana.url();
    assert.match(recibido, /^blob:/, "la pestaña recibe el archivo (blob), nunca una URL de almacenamiento");
    await pestana.close();
    assert.ok(await sinDesborde(pg), `${ancho}: ficha de la página sin desborde`);
    await captura(pg, `candidato-pagina-documentos-${ancho}`);
    await ctx.close();
    console.log(`PASS ${ancho}: Candidatos sin «Nueva vacante» · pasos 1-4 y Mover a Documentos · Agendar desde la ficha (POST exacto) · Ver CV por el panel · archivos de WhatsApp`);
  }
  assert.deepEqual(errores, [], "sin errores en la página");
  console.log("OK Reclutamiento › Candidatos: agendar desde la ficha a 1440 y 390");
  exito = true;
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
