// Verificación en navegador (backend simulado) de la galería «Plantillas de evaluación» (15/12/2026, mockup aprobado
// EvaluacionPlantillas y EvaluacionVistaPrevia). A 1440, 1280, 820 (tableta) y 390 px revisa:
//   - las tarjetas salen del backend (scripts/fixtures/evaluaciones-plantillas-base.json = salida real de
//     GET /template-library del backend), con su etiqueta, chips de quién evalúa y meta; la 360° destacada y con el
//     botón azul; la tarjeta punteada «Crear la mía»; «Tus plantillas» con la tabla de la empresa;
//   - «Vista previa» abre la ventana (categorías, %, preguntas, escala 1–5) y «Cerrar» la cierra;
//   - «Usar esta plantilla» llama POST /template-library/:key/copy y abre la campaña nueva con la copia elegida;
//     «Duplicar y editar» copia y abre el editor;
//   - «Empezar en blanco» abre el editor vacío;
//   - sin desborde horizontal ni texto recortado en botones, texto ≥ 12 px y, en celular, botones táctiles ≥ 44 px;
//     3 columnas desde 1280, 2 en tableta y 1 en celular.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      && PLAYWRIGHT_MODULE_PATH=… CAPTURAS=<carpeta> node scripts/verify-evaluaciones-plantillas.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import fs from "node:fs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const biblioteca = JSON.parse(fs.readFileSync(new URL("./fixtures/evaluaciones-plantillas-base.json", import.meta.url), "utf8"));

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
if (capturas) fs.mkdirSync(capturas, { recursive: true });
const captura = async (pg, nombre, completa = true) => {
  if (capturas) await pg.screenshot({ path: `${capturas}/${nombre}.png`, fullPage: completa });
};

function token() {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: "Recruiter", id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
}

const empresa = { id_empresa: 10, nombre: "Empresa prueba", estado: "Activo", zona_horaria: "America/Mexico_City" };
const usuario = { id_usuario: -1, tipo_usuario: "Recruiter", id_empresa: 10, nombre: "RH Prueba", empresas: [10], empresas_detalle: [empresa], zona_horaria: "America/Mexico_City" };
const SCOPES = ["templates", "catalogs", "levels", "people", "settings", "permissions", "campaigns", "assignments", "team", "results", "dashboard", "plans"];
const settings = { employeeScore: true, employeeCategories: true, employeeComments: true, employeePlan: true, managerResults: true, requireApproval: true, requireReceipt: true, anonymousPeers: true, anonymousAscending: true, minimumResponses: 3 };
// Plantillas de la empresa (lista del servidor: currentVersion, archivedAt, questions).
const tuyas = [
  { id: 31, name: "Liderazgo 360° · Gerentes 2027", description: "", currentVersion: 2, revision: 3, archivedAt: null, categories: 6, questions: 24 },
  { id: 32, name: "Operativo planta", description: "", currentVersion: 1, revision: 1, archivedAt: null, categories: 6, questions: 13 },
];
// Detalle que devuelve la copia y el editor (definición de la base con ids).
function detalle(key, id = 8) {
  const b = biblioteca.find((p) => p.key === key) || biblioteca[0];
  let n = 0;
  // (16/12/2026) Misma forma que el backend real (templateModel.presentTemplate): encabezado arriba y el contenido
  // dentro de `definition`. El simulado anterior lo daba arriba y ocultó que el editor abría solo con el nombre.
  return {
    id, versionId: 100 + id, currentVersion: 1, revision: 1, name: b.name, description: b.description, areaId: null, positionId: null, archivedAt: null,
    definition: definicion(b, () => ++n),
  };
}
function definicion(b, siguiente) {
  return {
    name: b.name, description: b.description,
    scale: b.scale,
    bands: [{ min: 1, max: 2.99, label: "Requiere seguimiento", color: "red" }, { min: 3, max: 3.99, label: "En progreso", color: "amber" }, { min: 4, max: 5, label: "Buen desempeño", color: "green" }],
    categories: b.categories.map((c, i) => ({
      id: i + 1, competencyKey: c.key, name: c.name, weight: c.weight, questionWeights: "equal",
      questions: c.questions.map((q) => ({ id: siguiente(), text: q.text, type: q.type, required: q.type !== "text", scored: q.scored, options: [], yesScore: 5, noScore: 1 })),
    })),
  };
}

const llamadas = [];
const errores = [];
let exito = false, pagina = null;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  for (const ancho of [1440, 1280, 820, 390]) {
    const celular = ancho < 500;
    const ctx = await browser.newContext({ viewport: { width: ancho, height: celular ? 844 : 1000 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
    await ctx.addCookies([{ name: "token", value: token(), url: base }]);
    const page = await ctx.newPage();
    pagina = page;
    page.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));
    const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type,idempotency-key", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
    await page.route("**/*", async (route) => {
      const req = route.request(); const url = new URL(req.url());
      if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
      if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
      const json = (data, status = 200) => route.fulfill({ status, contentType: "application/json", headers: cors, body: JSON.stringify(data) });
      const p = url.pathname.replace("/api", "");
      if (p.endsWith("/users/verify/token")) return json({ user: usuario });
      const prefijo = "/checador/evaluaciones-desempeno";
      if (!p.startsWith(prefijo)) return json({});
      const e = p.slice(prefijo.length);
      llamadas.push({ ancho, metodo: req.method(), e });
      if (e === "/capabilities") return json({ data: {
        profile: "hr", employeeId: null, userId: -1, scopes: SCOPES,
        flags: { canViewCampaigns: true, canManageCampaigns: true, canManageTemplates: true },
        settings, limits: { templateName: 160, comment: 4000 } } });
      if (e === "/template-library") return json({ data: biblioteca, requestId: "prueba" });
      const copia = e.match(/^\/template-library\/([a-z0-9_]+)\/copy$/);
      if (copia && req.method() === "POST") return json({ data: detalle(copia[1]), baseKey: copia[1], requestId: "prueba" }, 201);
      if (e === "/templates/8") return json({ data: detalle(llamadas.findLast((l) => l.e.endsWith("/copy"))?.e.split("/")[2]) });
      if (/^\/templates\/3[12]$/.test(e)) return json({ data: { ...detalle("competencias", Number(e.slice(11))), name: tuyas.find((t) => t.id === Number(e.slice(11))).name } });
      if (e === "/templates") {
        // (18/12/2026) Tras copiar una plantilla base, la copia (id 8) ya es de la empresa y sale en la lista.
        const copiada = llamadas.findLast((l) => l.e.endsWith("/copy"));
        const lista = copiada ? [...tuyas, { id: 8, name: detalle(copiada.e.split("/")[2]).name, currentVersion: 1, revision: 1, archivedAt: null }] : tuyas;
        return json({ data: lista, pagination: { page: 1, pageSize: 10, total: lista.length }, aggregates: { archived: 0 } });
      }
      if (e === "/people") return json({ data: [], pagination: { page: 1, pageSize: 100, total: 0 } });
      if (e === "/my/assignments") return json({ data: [], pagination: { page: 1, pageSize: 25, total: 0 } });
      if (e === "/settings") return json({ data: { config: settings, version: 1, persisted: true } });
      if (e === "/catalogs") return json({ data: { areas: [], positions: [], branches: [], levels: [], timezone: "America/Mexico_City" } });
      return json({ data: [], pagination: { page: 1, pageSize: 25, total: 0 } });
    });

    const ir = async () => {
      await page.goto(`${base}/panel/evaluaciones/plantillas`, { waitUntil: "domcontentloaded" });
      await page.getByRole("heading", { level: 1, name: "Plantillas de evaluación", exact: true }).waitFor({ timeout: 30000 });
      await page.locator("[data-ev-plantilla-base]").nth(biblioteca.length - 1).waitFor({ timeout: 30000 });
    };
    // Sin desborde, letra ≥ 12 px en lo visible de la galería/ventana y (celular) botones ≥ 44 px.
    const revisar = async (nombre, raiz) => {
      const r = await page.evaluate(({ raiz, celular }) => {
        const doc = document.documentElement;
        const zonas = [...document.querySelectorAll(raiz)];
        const visibles = zonas.flatMap((z) => [z, ...z.querySelectorAll("*")]).filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== "hidden");
        const chicos = visibles
          .filter((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(el).fontSize) < 12)
          .map((el) => el.textContent.trim().slice(0, 40));
        const bajos = celular
          // Lo nuevo (galería y vista previa) ≥ 44 px; la tabla estándar de «Tus plantillas» (componente compartido:
          // paginación y botones de ícono) ≥ 32 px, como en verify-evaluaciones-tablero.cjs.
          ? [...new Set(visibles)].filter((el) => el.matches("button, a[href]") && !el.closest("[data-sidebar]") && !el.matches("[data-slot=dialog-cerrar]")
            && el.getBoundingClientRect().height < (el.closest("[data-ev-galeria], [data-ev-vista-previa], h1, header") ? 44 : 32))
            .map((el) => `${el.textContent.trim().slice(0, 30)} (${Math.round(el.getBoundingClientRect().height)}px)`)
          : [];
        const anchos = visibles.filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1 && !el.closest("[data-ev-tabla] [class*=overflow]"))
          .map((el) => `${el.tagName.toLowerCase()} ${el.textContent.trim().slice(0, 30)}`);
        // Texto recortado dentro de un botón (p. ej. «Usar esta plantilla» más ancho que su botón).
        const recortados = visibles.filter((el) => el.matches("button") && el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent.trim().slice(0, 30));
        return { scroll: doc.scrollWidth - doc.clientWidth, chicos, bajos, anchos: anchos.slice(0, 5), recortados };
      }, { raiz, celular });
      assert.ok(r.scroll <= 1, `${nombre} @${ancho}: desborde horizontal de ${r.scroll}px`);
      assert.deepEqual(r.anchos, [], `${nombre} @${ancho}: elementos fuera de la pantalla`);
      assert.deepEqual(r.chicos, [], `${nombre} @${ancho}: texto < 12 px`);
      assert.deepEqual(r.bajos, [], `${nombre} @${ancho}: botones < 44 px en celular`);
      assert.deepEqual(r.recortados, [], `${nombre} @${ancho}: texto recortado en botones`);
    };

    // 1) La galería: 8 tarjetas del backend, en orden (la destacada primero), con sus datos.
    await ir();
    // (16/12/2026) Como en Encuestas: la pantalla principal de Evaluación de desempeño trae la misma galería.
    await page.goto(`${base}/panel/evaluaciones/campanas`, { waitUntil: "domcontentloaded" });
    await page.getByRole("heading", { level: 1, name: "Evaluación de desempeño", exact: true }).waitFor({ timeout: 30000 });
    await page.locator("[data-ev-galeria] [data-ev-plantilla-base]").nth(biblioteca.length - 1).waitFor({ timeout: 30000 });
    assert.ok(await page.getByRole("heading", { level: 2, name: "Tus evaluaciones", exact: true }).isVisible(), `${ancho}: «Tus evaluaciones» debajo de la galería`);
    await revisar("principal", "h1, [data-ev-galeria]");
    console.log(`PASS ${ancho}: la galería también sale en la pantalla principal`);
    await ir();
    const tarjetas = page.locator("[data-ev-plantilla-base]");
    assert.equal(await tarjetas.count(), biblioteca.length);
    const claves = await tarjetas.evaluateAll((els) => els.map((el) => el.getAttribute("data-ev-plantilla-base")));
    assert.deepEqual(claves, [...biblioteca.filter((p) => p.featured), ...biblioteca.filter((p) => !p.featured)].map((p) => p.key));
    for (const p of biblioteca) {
      const t = page.locator(`[data-ev-plantilla-base="${p.key}"]`);
      assert.equal((await t.getByRole("heading", { level: 3 }).innerText()).trim(), p.name);
      assert.ok((await t.innerText()).toUpperCase().includes(p.typeLabel.toUpperCase()), `${p.key}: etiqueta ${p.typeLabel}`);
      assert.deepEqual(await t.getByRole("list", { name: "Quién evalúa" }).locator("li").allInnerTexts(), p.evaluators.map((x) => `${x.label} ${x.weight} %`));
      assert.match(await t.locator("[data-ev-meta]").innerText(), new RegExp(`^${p.questions} preguntas · ${p.minutes} min`));
      const usar = t.getByRole("button", { name: `Usar esta plantilla: ${p.name}` });
      assert.equal(await usar.getAttribute("data-variante"), p.featured ? "default" : "outline", `${p.key}: color del botón`);
    }
    const lider = page.locator('[data-ev-plantilla-base="liderazgo360"]');
    await lider.getByText("La más usada para jefes", { exact: true }).waitFor();
    assert.deepEqual(await lider.getByRole("list", { name: "Quién evalúa" }).locator("li").allInnerTexts(), ["Jefe 40 %", "Su equipo 25 %", "Pares 25 %", "Él mismo 10 %"]);
    await page.locator("[data-ev-crear-mia]").getByRole("button", { name: "Empezar en blanco" }).waitFor();
    assert.match(await page.getByRole("link", { name: "Crear la mía" }).getAttribute("href"), /\/panel\/evaluaciones\/plantillas\/nueva$/);
    // Tus plantillas: la tabla de la empresa (en celular, una tarjeta por registro).
    await page.locator("[data-ev-tus-plantillas]").getByText("Liderazgo 360° · Gerentes 2027").locator("visible=true").first().waitFor();
    if (!celular) {
      const columnas = await page.locator("[data-ev-tus-plantillas] thead th").allInnerTexts();
      assert.deepEqual(columnas.slice(0, 3).map((c) => c.trim()), ["Plantilla", "Preguntas", "Versión"]);
    }
    // 3 columnas en escritorio, 1 en celular.
    const columnasGaleria = await page.locator("[data-ev-galeria] .grid").first().evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length);
    assert.equal(columnasGaleria, celular ? 1 : ancho >= 1280 ? 3 : 2);
    await revisar("galería", "h1, [data-ev-galeria], [data-ev-tus-plantillas]");
    await captura(page, `evaluaciones-plantillas-${ancho}`);
    console.log(`PASS @${ancho}: ${biblioteca.length} tarjetas del backend (360° destacada con botón azul), «Crear la mía» y «Tus plantillas»; ${columnasGaleria} columna(s), sin desborde`);

    // 2) Vista previa de la 360°: categorías con % y preguntas, escala 1–5; Cerrar la cierra.
    await lider.getByRole("button", { name: "Vista previa de Liderazgo 360°" }).click();
    const ventana = page.getByRole("dialog");
    await ventana.getByRole("heading", { name: "Liderazgo 360°" }).waitFor();
    // Espera a que termine la animación de entrada (zoom 95 %→100 %) antes de medir.
    await page.waitForFunction(() => document.querySelector("[data-ev-vista-previa]")?.getAnimations().every((a) => a.playState === "finished"));
    const l360 = biblioteca.find((p) => p.key === "liderazgo360");
    assert.equal(await ventana.locator("[data-ev-categoria]").count(), l360.categories.length);
    await ventana.getByText("20 % · 5 preguntas").first().waitFor();
    await ventana.getByText("2 preguntas abiertas", { exact: true }).waitFor();
    assert.equal(await ventana.locator("[data-ev-categoria] ol.list-decimal > li").count(), l360.questions);
    assert.deepEqual(await ventana.locator("[data-ev-escala] li").allInnerTexts(), l360.scale.map((n) => `${n.value} · ${n.label}`));
    assert.deepEqual(await ventana.getByRole("list", { name: "Quién evalúa" }).locator("li").allInnerTexts(), ["Jefe 40 %", "Su equipo 25 %", "Pares 25 %", "Él mismo 10 %"]);
    const desbordeVentana = await page.locator("[data-ev-vista-previa]").evaluate((el) => el.scrollWidth - el.clientWidth);
    assert.ok(desbordeVentana <= 1, `vista previa @${ancho}: desborde de ${desbordeVentana}px`);
    await revisar("vista previa", "[data-ev-vista-previa]");
    await captura(page, `evaluaciones-vista-previa-${ancho}`, false);
    await ventana.locator("[data-slot=dialog-footer]").getByRole("button", { name: "Cerrar", exact: true }).click();
    await ventana.waitFor({ state: "hidden" });
    // La de periodo de prueba marca su Sí/No sin calificación.
    await page.getByRole("button", { name: "Vista previa de Fin de periodo de prueba" }).click();
    await ventana.getByText("¿Recomiendas que se quede en la empresa?").waitFor();
    await ventana.getByText("(Sí / No)").waitFor();
    await ventana.getByText("Sin calificación · 2 preguntas").waitFor();
    await page.keyboard.press("Escape");
    await ventana.waitFor({ state: "hidden" });
    console.log(`PASS @${ancho}: vista previa con categorías, %, preguntas y escala 1–5; Cerrar y Esc la cierran`);

    // 3) (18/12/2026) «Usar esta plantilla» → copia en la empresa y abre la CAMPAÑA NUEVA con esa plantilla elegida.
    {
      const antesUsar = llamadas.length;
      await page.getByRole("button", { name: "Usar esta plantilla: Por competencias" }).click();
      await page.waitForURL("**/panel/evaluaciones/campanas/nueva?plantilla=8", { timeout: 30000 });
      assert.ok(llamadas.slice(antesUsar).some((l) => l.metodo === "POST" && l.e === "/template-library/competencias/copy"), "usar también copia (una base no entra directo a una campaña)");
      const principal = page.getByLabel("Plantilla principal");
      await principal.waitFor({ timeout: 30000 });
      await page.waitForFunction(() => document.querySelector('select[aria-label="Plantilla principal"], [aria-label="Plantilla principal"]')?.value === "8", null, { timeout: 15000 });
      await captura(page, `evaluaciones-usar-plantilla-campana-${ancho}`, false);
      await ir();
    }
    // «Duplicar y editar» (vista previa) sigue copiando y abriendo el editor.
    const antes = llamadas.length;
    await page.getByRole("button", { name: "Vista previa de Por competencias" }).click();
    await ventana.getByRole("button", { name: "Duplicar y editar" }).click();
    await page.waitForURL("**/panel/evaluaciones/plantillas/8", { timeout: 30000 });
    assert.ok(llamadas.slice(antes).some((l) => l.metodo === "POST" && l.e === "/template-library/competencias/copy"), "llamó la copia");
    await page.getByRole("heading", { level: 1, name: "Por competencias" }).waitFor({ timeout: 30000 });
    // El editor trae el contenido de la plantilla, no solo el nombre.
    const comp = biblioteca.find((p) => p.key === "competencias");
    await page.getByRole("textbox", { name: "Nombre de categoría 1" }).waitFor({ timeout: 30000 });
    assert.equal(await page.getByRole("textbox", { name: "Nombre de categoría 1" }).inputValue(), comp.categories[0].name);
    assert.ok(await page.getByText("Versión 1", { exact: true }).first().isVisible(), "muestra la versión");
    assert.equal(await page.getByRole("textbox", { name: /^Nombre de categoría \d+$/ }).count(), comp.categories.length, "todas las categorías");
    await captura(page, `evaluaciones-plantilla-copiada-${ancho}`, false);
    // «Pesos y escala» (en producción tronaba con «reading 'map'» al leer las bandas): escala y semáforo con datos.
    await page.getByRole("button", { name: "Pesos y escala" }).or(page.getByRole("tab", { name: "Pesos y escala" })).first().click();
    await page.getByRole("textbox", { name: "Semáforo 1" }).waitFor({ timeout: 15000 });
    assert.equal(await page.getByRole("textbox", { name: /^Semáforo \d+$/ }).count(), 3, "semáforo con sus 3 niveles");
    assert.equal(await page.getByRole("textbox", { name: /^Nombre nivel \d+$/ }).count(), comp.scale.length, "escala completa");
    await page.getByRole("button", { name: "Contenido" }).or(page.getByRole("tab", { name: "Contenido" })).first().click();
    await page.getByRole("textbox", { name: "Nombre de categoría 1" }).waitFor({ timeout: 15000 });
    // Salir con cambios sin guardar: pregunta la ventana de ADAMIA, nunca la del navegador.
    const nativos = [];
    const alNativo = (d) => { nativos.push(d.message()); d.dismiss().catch(() => {}); };
    page.on("dialog", alNativo);
    await page.getByRole("textbox", { name: "Nombre de categoría 1" }).fill("Comunicación efectiva");
    const regresar = page.locator('main a[href$="/panel/evaluaciones/plantillas"]').first();
    await regresar.click();
    const aviso = page.locator("[data-dialogo-cambios]");
    await aviso.waitFor({ state: "visible", timeout: 10000 });
    await aviso.getByRole("button", { name: "Seguir editando" }).click();
    await aviso.waitFor({ state: "hidden", timeout: 10000 });
    assert.equal(await page.getByRole("textbox", { name: "Nombre de categoría 1" }).inputValue(), "Comunicación efectiva", "conserva lo capturado");
    await regresar.click();
    await aviso.getByRole("button", { name: "Salir sin guardar" }).click();
    await page.waitForURL(/\/panel\/evaluaciones\/plantillas$/, { timeout: 30000 });
    page.off("dialog", alNativo);
    assert.deepEqual(nativos, [], "sin ventanas del navegador");
    if (!celular) {
      // «Usar esta plantilla» de la tarjeta destacada.
      await ir();
      const antes2 = llamadas.length;
      await lider.getByRole("button", { name: "Usar esta plantilla: Liderazgo 360°" }).click();
      await page.waitForURL("**/panel/evaluaciones/campanas/nueva?plantilla=8", { timeout: 30000 });
      assert.ok(llamadas.slice(antes2).some((l) => l.metodo === "POST" && l.e === "/template-library/liderazgo360/copy"));
    }
    console.log(`PASS @${ancho}: «Usar esta plantilla» copia y abre la campaña nueva con ella elegida; «Duplicar y editar» copia y abre el editor`);

    // 4) Empezar en blanco → editor vacío.
    await ir();
    await page.locator("[data-ev-crear-mia]").getByRole("button", { name: "Empezar en blanco" }).click();
    await page.waitForURL("**/panel/evaluaciones/plantillas/nueva", { timeout: 30000 });
    await page.getByRole("heading", { level: 1, name: "Crear plantilla" }).waitFor({ timeout: 30000 });
    console.log(`PASS @${ancho}: «Empezar en blanco» abre el editor vacío`);
    await ctx.close();
  }
  const hidratacion = errores.filter((m) => m.includes("Minified React error #418"));
  if (hidratacion.length) console.log(`AVISO: ${hidratacion.length} error(es) #418 de hidratación del panel (pendiente conocido, ver docs/evaluaciones/menos-vistas.md)`);
  assert.deepEqual(errores.filter((m) => !hidratacion.includes(m)), []);
  exito = true;
  console.log("OK: galería de Plantillas de evaluación (tarjetas, vista previa, usar y empezar en blanco) a 1440, 1280, 820 y 390");
} finally {
  if (!exito && pagina) console.error("Se quedó en", pagina.url(), "→", (await pagina.locator("main").innerText().catch(() => "")).slice(0, 400));
  await browser.close();
  next.kill();
  if (!exito) process.exitCode = 1;
}
