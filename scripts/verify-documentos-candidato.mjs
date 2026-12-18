// Verificación en navegador (18/12/2026): Documentos del candidato (Reclutamiento reusa Inducción). En la ficha del
// candidato RH pide sus documentos, ve la lista con su resumen, los aprueba con la revisión de Nuevos ingresos, copia la
// liga o se la manda por WhatsApp; «Contratar» se atenúa hasta aprobar los obligatorios. La liga del celular solo pide
// documentos. 1440 y 390 px. Backend simulado (nada sale a internet).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-documentos-candidato.mjs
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
const vacante = { id: 5, titulo: "Cajera", slug: "cajera-5", estado: "open", id_sucursal: 10, id_modalidad: 1, puestos: 2,
  descripcion: [{ type: "p", children: [{ text: "Hola" }] }], preguntas: [{ id: "name", base: true }], version_formulario: 1,
  avisos: { email: "", toTeam: true, toCandidate: true }, creada_en: "2026-12-01T10:00:00-06:00" };
const cand = { id: 41, id_vacante: 5, nombre: "Mariana López", correo: "mariana@x.mx", telefono: "5555550123", recibida_en: "2026-12-09T09:00:00-06:00", etapa: "oferta", tiene_cv: false, contratacion: {} };
const resumen = () => ({
  empresa: { id: 10, nombre: "Uniline", publica_bolsa: true },
  sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }],
  modalidades: [{ id: 1, nombre: "Presencial", requiere_sucursal: true, propia: false }],
  vacantes: [vacante], candidatos: [cand], whatsapp: [], citas: [], eventos: [],
});
const detalle = () => ({ postulacion: { ...cand, respuestas: [], notas: [], eventos: [{ id: 1, texto: "Postulación recibida", en: cand.recibida_en }],
  vacante: { id: 5, titulo: vacante.titulo, puestos: 2, contratados: 0 }, sucursales: [{ id: 10, nombre: "Centro", direccion: "Gdl" }] } });

// Estado del candidato en Inducción (lo cambian «Pedir documentos» y «Aprobar»).
const TOKEN = "A".repeat(43);
const estado = { pedido: false, aprobado: false, llamadas: [] };
const requeridos = () => [
  { clave: "ine", nombre: "INE", obligatorio: true, caras: 1, completo: true, aprobado: true, rechazado: null, con_dato: false },
  { clave: "curp", nombre: "CURP", obligatorio: true, caras: 1, completo: true, aprobado: estado.aprobado, rechazado: null, con_dato: false },
  { clave: "domicilio", nombre: "Comprobante de domicilio", obligatorio: true, caras: 1, completo: true, aprobado: true, rechazado: null, con_dato: false, antiguedad_meses: 3 },
  { clave: "estudios", nombre: "Comprobante de estudios", obligatorio: false, caras: 1, completo: false, aprobado: false, rechazado: null, con_dato: false },
];
const docs = () => [
  { id: 1, clave: "ine", cara: 1, nombre: "INE", estado: "aprobado", motivo: null },
  { id: 2, clave: "curp", cara: 1, nombre: "CURP", estado: estado.aprobado ? "aprobado" : "recibido", motivo: null },
  { id: 3, clave: "domicilio", cara: 1, nombre: "Comprobante de domicilio", estado: "aprobado", motivo: null },
];
const proceso = () => (estado.pedido ? {
  id: 77, fase: "documentos", estado: "en_proceso", plantilla_nombre: "Cajera", abierto: true, vence_en: "2026-12-29T18:00:00Z",
  invitado_en: "2026-12-15T16:00:00Z", abierto_en: "2026-12-16T16:00:00Z", ultimo_acceso_en: "2026-12-18T16:42:00Z", cancelado_en: null,
  requeridos: requeridos(), documentos: docs(), obligatorios: { aprobados: estado.aprobado ? 3 : 2, total: 3 }, por_revisar: estado.aprobado ? 0 : 1,
  obligatorios_aprobados: estado.aprobado,
} : null);
const publico = () => ({
  fase: "documentos", persona: { nombre: "Mariana López", puesto: "Cajera" }, empresa: { nombre: "Comercializadora Demo" }, estado: "en_proceso", editable: true,
  datos: {}, campos: [], firmas: [], rostro: { registrado: false }, fecha_texto: "",
  documentos: [
    { clave: "ine", nombre: "INE", obligatorio: true, caras: 1, estado: "aprobado", caras_subidas: [1] },
    { clave: "nss", nombre: "Número de seguro social (NSS)", obligatorio: true, caras: 1, tipo: "dato_o_archivo", dato: "nss", estado: "pendiente", caras_subidas: [] },
    { clave: "domicilio", nombre: "Comprobante de domicilio", obligatorio: true, caras: 1, estado: "rechazado", motivo: "Tiene más de 3 meses", caras_subidas: [] },
  ],
  avance: { rechazados: [{ clave: "domicilio", nombre: "Comprobante de domicilio", motivo: "Tiene más de 3 meses" }], documentos: { listos: 1, total: 3 } },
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
    if (p.startsWith("/checador/induccion")) estado.llamadas.push(`${req.method()} ${p}`);
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/reclutamiento/panel/resumen") return json(resumen());
    if (p === "/reclutamiento/panel/postulaciones/41") return json(detalle());
    if (p === "/checador/induccion/candidatos/41" && req.method() === "GET") return json({ proceso: proceso() });
    if (p === "/checador/induccion/candidatos/41" && req.method() === "POST") { estado.pedido = true; return json({ nuevo: true, proceso: proceso(), liga: `https://adamia.prueba/ingreso/${TOKEN}` }, 201); }
    if (p === "/checador/induccion/candidatos/41/liga") return json({ liga: `https://adamia.prueba/ingreso/${TOKEN}`, vence_en: "2026-12-29T18:00:00Z" });
    if (p === "/checador/induccion/procesos/77/documentos/2" && req.method() === "PUT") { estado.aprobado = JSON.parse(req.postData()).decision === "aprobar"; return json({ ok: true }); }
    if (p === `/checador/induccion/publico/${TOKEN}`) return json(publico());
    return json({});
  });
}
const nuevoContexto = async (browser, viewport) => {
  const ctx = await browser.newContext({ viewport, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctx.grantPermissions(["clipboard-read", "clipboard-write"], { origin: base });
  await ctx.addCookies([{ name: "token", value: firmar("Recruiter"), url: base }]);
  await mocks(ctx);
  return ctx;
};
const sinDesborde = (pg) => pg.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);

let exito = false;
const errores = [];
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  for (const [ancho, alto] of [[1440, 900], [390, 844]]) {
    Object.assign(estado, { pedido: false, aprobado: false, llamadas: [] });
    const ctx = await nuevoContexto(browser, { width: ancho, height: alto });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));
    await pg.goto(base + "/panel/reclutamiento/candidatos/41", { waitUntil: "domcontentloaded" });
    const exp = pg.getByRole("region", { name: "Expediente del candidato" });
    const pestana = (n) => exp.getByRole("tab", { name: new RegExp(`^${n}`) });
    await pestana("Documentos").waitFor({ timeout: 30000 });

    // 1. Sin pedir: «Pedir documentos»; Contratar no se bloquea.
    await pestana("Documentos").click();
    await exp.locator("[data-pedir-documentos]").waitFor();
    await pestana("Contratar").click();
    assert.equal(await exp.locator("[data-bloqueo-contratar]").count(), 0, "sin pedir documentos no se atenúa Contratar");

    // 2. Pedir → lista con resumen; Contratar atenuado con el motivo.
    await pestana("Documentos").click();
    await exp.locator("[data-pedir-documentos]").click();
    await exp.locator('[data-documentos-candidato="pidiendo"]').waitFor();
    assert.equal((await exp.locator("[data-resumen-documentos]").innerText()).trim(), "2 de 3 obligatorios aprobados · 1 por revisar");
    assert.equal(await exp.locator("[data-requerido]").count(), 4, "la lista de su plantilla");
    await captura(pg, `documentos-candidato-${ancho}`);
    assert.ok(await sinDesborde(pg), `${ancho}: sin desborde en Documentos`);
    if (ancho === 390) {
      const caja = await exp.locator("[data-copiar-liga]").boundingBox();
      assert.ok(caja.width > 0);
    }
    await pestana("Contratar").click();
    const bloqueo = exp.locator("[data-bloqueo-contratar]");
    await bloqueo.waitFor();
    assert.match(await bloqueo.innerText(), /Falta 1 documento obligatorio por aprobar/);
    const contratar = exp.getByRole("button", { name: /Completar contratación/ });
    assert.equal(await contratar.isDisabled(), true, "Contratar atenuado");

    // 3. Copiar liga y Recordarle por WhatsApp (liga nueva; wa.me con su número y la liga).
    await pestana("Documentos").click();
    await exp.locator("[data-copiar-liga]").click();
    await pg.waitForFunction(() => navigator.clipboard.readText().then((t) => t.includes("/ingreso/")).catch(() => false), null, { timeout: 5000 }).catch(() => null);
    assert.ok(estado.llamadas.includes("POST /checador/induccion/candidatos/41/liga"));
    const abierta = ctx.waitForEvent("request", { predicate: (r) => r.url().startsWith("https://wa.me/525555550123"), timeout: 10000 });
    await exp.locator("[data-recordar-whatsapp]").click();
    const wa = await abierta;
    const texto = new URL(wa.url()).searchParams.get("text");
    assert.match(texto, /^Hola Mariana, para seguir con tu proceso de Cajera en Uniline/);
    assert.ok(texto.endsWith(`/ingreso/${TOKEN}`));
    for (const extra of ctx.pages().slice(1)) await extra.close();

    // 4. Aprobar el que falta → «Contratar» ya no se atenúa.
    await exp.locator('[data-documento="2"]').getByRole("button", { name: /Aprobar/ }).click();
    await pg.waitForFunction(() => document.querySelector("[data-resumen-documentos]")?.textContent.trim() === "3 de 3 obligatorios aprobados", null, { timeout: 10000 });
    await pestana("Contratar").click();
    await dormir(300);
    assert.equal(await exp.locator("[data-bloqueo-contratar]").count(), 0, "con todo aprobado ya no se atenúa");

    // 5. El celular del candidato: solo documentos (sin pasos, datos, firma ni rostro; sin «Escribir el número»).
    const cel = await ctx.newPage();
    cel.on("pageerror", (e) => errores.push(`${ancho} celular: ${e.message}`));
    await cel.goto(`${base}/ingreso/${TOKEN}`, { waitUntil: "domcontentloaded" });
    await cel.locator('[data-fase="documentos"]').waitFor({ timeout: 30000 });
    assert.match(await cel.locator("h1").innerText(), /Hola Mariana/);
    assert.equal(await cel.getByRole("navigation", { name: "Ir a un paso" }).count(), 0, "sin pasos de ingreso");
    assert.equal(await cel.getByRole("button", { name: /Escribir el número/ }).count(), 0, "sus datos se piden al contratarlo");
    assert.equal(await cel.locator("[data-documento]").count(), 3);
    assert.match(await cel.getByRole("alert").first().innerText(), /Tiene más de 3 meses/);
    assert.match(await cel.locator("[data-cuenta-documentos]").innerText(), /Llevas \d de 3/);
    assert.ok(await sinDesborde(cel), `${ancho}: celular sin desborde`);
    await captura(cel, `documentos-celular-${ancho}`);
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores en la página");
  console.log("OK: Documentos del candidato — pedir, lista con resumen, Contratar atenuado hasta aprobar, copiar liga y WhatsApp con la liga, y la liga del celular solo con documentos; 1440 y 390 px.");
  exito = true;
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
