// Verificación en navegador de OT-001c (D-006, 17/12/2026): contratar a alguien que ya trabajó en la empresa y está de baja.
// El servidor responde 409 EX_EMPLEADO → aviso con sus datos y dos opciones; sin elegir no se envía nada; «Crear una ficha
// nueva» con el mismo correo → error en el campo; «Reactivar su ficha» → botón verde y un POST con recontratacion.
// 1440 y 390 px. Backend simulado (nada sale a internet).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=… node scripts/verify-reclutamiento-recontratar.mjs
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

const empresas = [{ id_empresa: 10, nombre: "Empresa Demo", estado: "Activo", zona_horaria: "America/Mexico_City" }];
const rh = { id_usuario: 7, tipo_usuario: "Recruiter", nombre: "Laura RH", id_empresa: 10, empresas: [10], empresas_detalle: empresas, zona_horaria: "America/Mexico_City" };
const sesion = () => ({ todos: false, modulos: { 10: [...OPCIONALES] } });
const vacante = { id: 5, titulo: "Operador de montacargas", slug: "operador-5", estado: "open", id_sucursal: 10, id_modalidad: 1, puestos: 2,
  descripcion: [{ type: "p", children: [{ text: "Hola" }] }], preguntas: [{ id: "name", base: true }], version_formulario: 1,
  avisos: { email: "", toTeam: true, toCandidate: true }, creada_en: "2026-12-01T10:00:00-06:00" };
const CORREO = "rosa.delgado@correo.mx";
const persona = { id: 200, id_vacante: 5, nombre: "Rosa Delgado Ruiz", correo: CORREO, telefono: "5550001111", etapa: "oferta",
  recibida_en: "2026-12-10T09:00:00-06:00", tiene_cv: false,
  contratacion: { fecha_ingreso: "2027-01-04", id_sucursal: 10, checklist: ["data", "offer", "documents"] } };
const EX = { id_empleado: 1042, nombre: "Rosa Delgado Ruiz", puesto: "Auxiliar de almacén", sucursal: "Bodega Sur", fecha_baja: "2026-03-15" };
const sucursales = [{ id: 10, nombre: "Bodega Norte", direccion: "Gdl" }];
const detalle = (c) => ({ postulacion: { ...c, respuestas: [], notas: [], eventos: [{ id: 1, texto: "Postulación recibida", en: c.recibida_en }],
  vacante: { id: 5, titulo: vacante.titulo, puestos: 2, contratados: 0 }, sucursales } });
const estado = () => ({ pedidos: [], contratado: false });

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
    const actual = () => (S.contratado
      ? { ...persona, etapa: "contratado", contratacion: { ...persona.contratacion, id_empleado: 1042, empleado_existente: 1, contratado_en: "2026-12-17T10:00:00-06:00" },
          empleado: { id: 1042, nombre: persona.nombre, estado: "Activo" } }
      : persona);
    if (p === "/users/verify/token") return json({ message: "Token válido", user: rh, modulos: sesion() });
    if (p === "/checador/modulos/activos") return json({ ok: true, ...sesion() });
    if (p === "/reclutamiento/panel/resumen") return json({ empresa: { id: 10, nombre: "Empresa Demo", publica_bolsa: true }, sucursales,
      modalidades: [{ id: 1, nombre: "Presencial", requiere_sucursal: true, propia: false }], vacantes: [vacante], candidatos: [actual()],
      whatsapp: [], citas: [], eventos: [] });
    if (p === "/reclutamiento/panel/postulaciones/200/contratar" && req.method() === "POST") {
      if (!cuerpo.recontratacion) return json({ error: "Esta persona ya trabajó en la empresa. Elige si reactivas su ficha o creas una nueva.", codigo: "EX_EMPLEADO", ex_empleado: EX }, 409);
      if (cuerpo.recontratacion === "nuevo" && cuerpo.correo === CORREO)
        return json({ error: "Ese correo ya es de su ficha anterior. Usa otro o déjalo vacío.", errores: { correo: "Ya lo usa su ficha anterior." } }, 400);
      S.contratado = true;
      return json({ ya_contratado: false, id_empleado: 1042, empleado_existente: true, vacante_cerrada: false, nuevo: false, reactivado: true, ...detalle(actual()) });
    }
    if (p === "/reclutamiento/panel/postulaciones/200") return json(detalle(actual()));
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

const contrataciones = (S) => S.pedidos.filter((x) => x.metodo === "POST" && /\/contratar$/.test(x.ruta));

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
    await pg.goto(base + `${R}/candidatos/200`, { waitUntil: "domcontentloaded" });
    const exp = pg.getByRole("region", { name: "Expediente del candidato" });
    await exp.waitFor({ timeout: 30000 });
    await visible(pg.getByRole("tab", { name: "Contratar" })).click();
    const boton = (nombre) => visible(pg.getByRole("button", { name: nombre }));

    // 1) Primer intento → 409 EX_EMPLEADO → aviso con sus datos; el texto del servidor no se repite abajo.
    await boton("Completar contratación").click();
    const aviso = pg.getByRole("region", { name: "Esta persona ya trabajó en la empresa" });
    await aviso.waitFor({ timeout: 15000 });
    for (const t of ["#1042 · Rosa Delgado Ruiz", "Auxiliar de almacén", "Bodega Sur", "15 mar 2026"]) await aviso.getByText(t, { exact: true }).waitFor();
    assert.equal(await pg.getByText("Elige si reactivas su ficha o creas una nueva.", { exact: true }).count(), 0, `${ancho}: sin texto repetido`);
    assert.equal(contrataciones(S).length, 1);
    assert.equal("recontratacion" in contrataciones(S)[0].cuerpo, false, `${ancho}: el primer envío no elige por RH`);
    await aviso.scrollIntoViewIfNeeded();
    if (OUT) await pg.screenshot({ path: `${OUT}/recontratar-aviso-${ancho}.png` });

    // 2) Sin elegir: no se envía nada y se pide elegir.
    await boton("Elige una opción").click();
    await pg.getByText("Elige si reactivas su ficha o creas una nueva.", { exact: true }).waitFor();
    assert.equal(contrataciones(S).length, 1, `${ancho}: sin elegir no se envía`);

    // 3) Ficha nueva con el mismo correo → error en el campo de correo.
    await aviso.getByRole("radio", { name: /Crear una ficha nueva/ }).check();
    await pg.getByText("Ya lo usa su ficha anterior: cámbialo o déjalo vacío.").waitFor();
    await boton("Crear ficha y contratar").click();
    await pg.getByText("Ya lo usa su ficha anterior.", { exact: true }).waitFor({ timeout: 15000 });
    assert.equal(contrataciones(S).at(-1).cuerpo.recontratacion, "nuevo");
    await aviso.waitFor();
    if (OUT) await pg.screenshot({ path: `${OUT}/recontratar-nueva-error-${ancho}.png`, fullPage: true });

    // 4) Reactivar: botón verde, un POST con recontratacion = reactivar y mensaje de éxito.
    await aviso.getByRole("radio", { name: /Reactivar su ficha/ }).check();
    const verde = boton("Reactivar y contratar");
    await verde.waitFor();
    await dormir(400); // fin de la transición de color
    assert.equal(await verde.evaluate((el) => getComputedStyle(el).backgroundColor), "rgb(21, 128, 61)", `${ancho}: reactivar es verde`);
    assert.ok(await sinDesborde(pg), `${ancho}: sin desborde horizontal`);
    const alto44 = await aviso.locator("label").evaluateAll((els) => els.every((el) => el.getBoundingClientRect().height >= 44));
    assert.ok(alto44, `${ancho}: opciones de 44 px o más`);
    if (OUT) await pg.screenshot({ path: `${OUT}/recontratar-reactivar-${ancho}.png`, fullPage: true });
    await verde.click();
    await pg.getByText("Contratación completada. Se reactivó su ficha de empleado.").first().waitFor({ timeout: 15000 });
    const ultimo = contrataciones(S).at(-1).cuerpo;
    assert.equal(ultimo.recontratacion, "reactivar");
    assert.equal(contrataciones(S).length, 3, `${ancho}: solo 409, 400 y el bueno`);
    if (OUT) await pg.screenshot({ path: `${OUT}/recontratar-hecho-${ancho}.png`, fullPage: true });
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de JavaScript");
  exito = true;
  console.log("OK · recontratar: aviso, sin elegir no envía, ficha nueva con correo repetido, reactivar (1440 y 390)");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
