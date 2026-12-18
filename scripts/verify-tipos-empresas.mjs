// Verificación en navegador (Chromium + Next compilado) de tipos de registro en varias empresas (INC-TIPOS-EMPRESA-001, 18/12/2026):
//  · Asistencias en «todas» las empresas: cada fila ofrece en «Qué pasó» los tipos generales y los de la empresa de ESE empleado
//    (antes, siempre los de la primera empresa del usuario: «Permiso personal» de otra empresa no aparecía).
//  · Catálogo › Tipos de registro: «Todas mis empresas» al crear → POST { id_empresa: "todas" }; «Copiar a mis otras empresas».
// Backend simulado con page.route. Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-tipos-empresas.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import { textosOpciones } from "./lib/desplegable.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");

const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
  { stdio: "ignore", env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const capturas = process.env.CAPTURAS;
const foto = async (page, nombre, loc = null) => {
  if (!capturas) return;
  await dormir(400);
  if (loc) await loc.screenshot({ path: `${capturas}/${nombre}.png` });
  else await page.screenshot({ path: `${capturas}/${nombre}.png` });
};

function token() {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: "Recruiter", id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
}

// Dos empresas del mismo usuario; la sesión es la 10.
const E10 = { id_empresa: 10, nombre: "Uniline", estado: "Activo", zona_horaria: "America/Mexico_City" };
const E20 = { id_empresa: 20, nombre: "Fercomam", estado: "Activo", zona_horaria: "America/Mexico_City" };
const usuario = { id_usuario: -1, tipo_usuario: "Recruiter", id_empresa: 10, nombre: "Laura Méndez", id_empleado: 7, empresas: [10, 20],
  empresas_detalle: [E10, E20], zona_horaria: "America/Mexico_City" };

const T = (id, nombre, rol, o = {}) => ({ id, clave: `T${id}`, nombre, rol, captura: 1, id_empresa: null, es_base: true, personalizado: false,
  alcance: "dia", goce_sueldo: 0, fijo_ley: rol === "ley" ? 1 : 0, cuenta_como_asistencia: rol === "asistencia" ? 1 : 0, es_permiso: 0, ...o });
const P = (id, nombre, idEmpresa) => T(id, nombre, "propio", { id_empresa: idEmpresa, es_base: false, es_permiso: 1, nombre_empresa: idEmpresa === 10 ? "Uniline" : "Fercomam" });
const generales = [T(1, "Asistencia", "asistencia", { goce_sueldo: 1 }), T(2, "Inasistencia", "inasistencia"), T(7, "Vacaciones", "ley", { goce_sueldo: 1 }),
  T(9, "Sin Checar", "sistema", { captura: 0 })];
const propios = [P(101, "Permiso personal", 10), P(201, "Permiso personal", 20), P(202, "Junta escolar", 20)];
// Igual que el servidor: una empresa → generales + los suyos; «all» (o sin empresa en el panel) → generales + los de mis empresas.
const catalogo = (id) => (id && id !== "all" ? [...generales, ...propios.filter((t) => t.id_empresa === Number(id))] : [...generales, ...propios]);

const F = "2026-11-23";
const fila = (id, nombre, apellido, idEmpresa) => ({
  id, id_empleado: id, id_empresa: idEmpresa, nombre, apellido_paterno: apellido, departamento: "Ventas", fecha: F, zona_horaria: "America/Mexico_City",
  hora_entrada_programada: "09:00:00", hora_salida_programada: "17:00:00", hora_salida_comida_programada: "13:00:00",
  hora_regreso_comida_programada: "14:00:00", tipo_registro_nombre: "Sin Checar", id_tipo_permiso: 9, id_motivo_permiso: null, motivo_permiso: null,
  asistencia: 0, goce_sueldo: 0, entrada: null, salida: null, dia: { tipo: "normal", nombre: "Día normal", pago: "" }, checadas_vivas: 0,
  minutos_trabajados: null, minutos_comida: null, minutos_extra: 0, minutos_extra_por_autorizar: 0, motivos_resumen: "", estadoAsistencia: "Ausente",
  permiso_dia: null, acta: null, estado_calculado: { clave: "falta", texto: "Sin checar", atencion: true },
});
const filas = () => [fila(601, "Diego", "León", 10), fila(602, "Ana", "Ruiz", 20)];

const pet = { tiposGet: [], tiposPost: [], copiar: [] };
const errores = [];
let exito = false;
const browser = await chromium.launch();

async function simular(page) {
  page.on("pageerror", (e) => errores.push(e.message));
  await page.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: { "Access-Control-Allow-Origin": base,
      "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" }, body: JSON.stringify(data) });
    if (req.method() === "OPTIONS") return json({});
    const p = url.pathname;
    const cuerpo = () => JSON.parse(req.postData() || "{}");
    if (p.endsWith("/users/verify/token")) return json({ user: usuario });
    if (p.endsWith("/checador/tiposPermiso") && req.method() === "GET") {
      const id = url.searchParams.get("id_empresa");
      pet.tiposGet.push(id);
      const lista = catalogo(id);
      return json({ tiposPermiso: lista, total: lista.length });
    }
    if (p.endsWith("/checador/tiposPermiso") && req.method() === "POST") {
      pet.tiposPost.push(cuerpo());
      return json({ message: "Tipo creado en 2 empresa(s).", id: 301, creados: [{ id_empresa: 10, id: 301 }, { id_empresa: 20, id: 302 }], omitidos: [] });
    }
    const m = /\/checador\/tiposPermiso\/(\d+)\/copiar-empresas$/.exec(p);
    if (m && req.method() === "POST") {
      pet.copiar.push(Number(m[1]));
      return json({ message: "Tipo creado en 1 empresa(s).", id: 303, creados: [{ id_empresa: 20, id: 303 }], omitidos: [] });
    }
    if (p.endsWith("/checador/motivos-permiso")) return json({ ok: true, motivos: [] });
    if (p.endsWith("/checador/asistencias") && req.method() === "GET") {
      const regs = filas();
      return json({ registros: regs, total: regs.length, page: 1, aplicarPaginacion: true });
    }
    if (p.includes("eventos-checada")) return route.abort();
    return json({});
  });
}
async function sinDesborde(page, etiqueta) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 1, `${etiqueta}: desplazamiento horizontal (${sobra}px)`);
}
async function esperar(cond, texto) {
  for (let i = 0; i < 80; i++) { if (cond()) return; await dormir(100); }
  throw new Error(`No llegó: ${texto}`);
}

try {
  for (let i = 0; ; i++) {
    try { if ((await fetch(base + "/login")).status) break; } catch {}
    if (i > 200) throw new Error("Next no arrancó");
    await dormir(150);
  }
  for (const [ancho, alto] of [[1440, 1000], [390, 844]]) {
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX", timezoneId: "America/Mexico_City" });
    await ctx.addCookies([{ name: "token", value: token(), url: base }]);
    const page = await ctx.newPage();
    await simular(page);
    if (ancho !== 1440) { await sinDesborde(page, "inicio"); await ctx.close(); continue; }

    // 1) Asistencias con «todas» las empresas: cada fila ofrece los generales y los de SU empresa.
    await page.goto(base + "/panel/registro-asistencia", { waitUntil: "domcontentloaded" });
    await page.getByRole("tab", { name: "Registros" }).click();
    await page.locator("tr", { hasText: "Ana Ruiz" }).first().waitFor({ timeout: 30000 });
    const ana = await textosOpciones(page.getByLabel("Qué pasó de Ana Ruiz"));
    const diego = await textosOpciones(page.getByLabel("Qué pasó de Diego León"));
    assert.ok(ana.includes("Junta escolar"), `Ana (empresa 20) ve «Junta escolar»: ${ana.join(" | ")}`);
    assert.equal(ana.filter((t) => t === "Permiso personal").length, 1, `Ana ve «Permiso personal» una vez: ${ana.join(" | ")}`);
    assert.ok(!diego.includes("Junta escolar"), `Diego (empresa 10) no ve un tipo de la empresa 20: ${diego.join(" | ")}`);
    assert.equal(diego.filter((t) => t === "Permiso personal").length, 1, `Diego ve «Permiso personal» una vez: ${diego.join(" | ")}`);
    await foto(page, "asistencias-dos-empresas");

    // 2) Catálogo: alta en «Todas mis empresas» → POST con id_empresa "todas".
    await page.goto(base + "/panel/catalogos/tipos-registro", { waitUntil: "domcontentloaded" });
    // Esperar a que la tabla cargue (página ya interactiva) antes de abrir el alta.
    await page.getByRole("button", { name: "Copiar Permiso personal a mis otras empresas" }).first().waitFor({ timeout: 30000 });
    await page.locator("[data-accion=nuevo]").first().click();
    const dlg = page.getByRole("dialog");
    await dlg.locator("#nombre").waitFor({ timeout: 15000 });
    await dlg.locator("#nombre").fill("Cita escolar");
    await dlg.getByLabel("Empresa Propietaria").click();
    await page.getByRole("option", { name: "Todas mis empresas" }).click();
    await foto(page, "catalogo-todas", dlg);
    await dlg.getByRole("button", { name: /Guardar|Agregar|Crear/ }).last().click();
    await esperar(() => pet.tiposPost.length === 1, "POST del tipo");
    assert.equal(pet.tiposPost[0].id_empresa, "todas");
    assert.equal(pet.tiposPost[0].nombre, "Cita escolar");
    await page.getByText("Tipo creado en 2 empresa(s).").first().waitFor({ timeout: 10000 });

    // 3) «Copiar a mis otras empresas» en un tipo propio → POST /:id/copiar-empresas.
    await page.getByRole("button", { name: "Copiar Permiso personal a mis otras empresas" }).first().click();
    await esperar(() => pet.copiar.length === 1, "POST copiar");
    assert.ok([101, 201].includes(pet.copiar[0]));
    await sinDesborde(page, "catálogo 1440");
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de JavaScript");
  exito = true;
  console.log("✓ Tipos en varias empresas: Asistencias ofrece en cada fila los tipos de su empresa; catálogo con «Todas mis empresas» y «Copiar a mis otras empresas»; 1440 y 390");
} finally {
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
