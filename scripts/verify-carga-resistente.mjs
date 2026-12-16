// (16/12/2026, INC descargas cortadas: docs/incidentes/INC-descargas-cortadas-app.md) Verificación en navegador de que la
// app NO se cae ni pierde lo capturado cuando un archivo de código llega cortado o ya no existe (versión nueva publicada
// con la página abierta). Backend SIMULADO con datos de demostración (nada sale a internet), a 1440 y 390 px.
//   (a) El chunk de ExcelJS llega cortado a 130 KB: Checklists abre, se consulta (Cumplimiento) y se edita (editor de
//       checklist); «Exportar personas» (antes «Exportar a Excel») muestra el error EN SU LUGAR, el botón vuelve a servir y, con el archivo completo,
//       exporta. Lo mismo en «Registro de entradas y salidas» (otro módulo con Excel).
//   (b) Formulario a medio llenar + falla el código de la pantalla a la que se navega: NO recarga (se cuentan las
//       recargas), dice «Lo que capturaste sigue aquí», sin internet «Reintentar» no recarga, «Reintentar» con red vuelve a
//       la pantalla donde estaba con lo escrito, «Actualizar» pide confirmación, y al guardar sale UN solo POST.
//   (c) Sin nada escrito y el código de «Revisar» con 404 (versión distinta): recarga UNA vez sola (el HTML nuevo sí
//       encuentra su código); si otra pantalla falla dentro de los 30 s siguientes, el candado ya no recarga y avisa.
// Uso (después de «NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build»):
//   CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-carga-resistente.mjs
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { REPO, chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";

const OUT = process.env.CAPTURAS || null;
const ANCHOS = (process.env.ANCHOS || "1440,390").split(",").map(Number);
const CORTE = 130 * 1024;
const CHUNKS = path.join(REPO, ".next/static/chunks");
const manifiesto = JSON.parse(readFileSync(path.join(REPO, ".next/app-build-manifest.json"), "utf8")).pages;

// El chunk de ExcelJS (el del incidente: ~930 KB) y el de la página «Revisar checklists» (a donde se navega en b y c).
const EXCELJS = readdirSync(CHUNKS).filter((f) => f.endsWith(".js") && statSync(path.join(CHUNKS, f)).size > 500_000)
  .find((f) => /ExcelJS/.test(readFileSync(path.join(CHUNKS, f), "utf8")));
assert.ok(EXCELJS, "no se encontró el chunk de ExcelJS en el build");
const paginaDe = (ruta) => manifiesto[`${ruta}/page`].find((f) => f.includes(`app${ruta}/page-`)).replace("static/chunks/", "");
const PAGINA_REVISAR = paginaDe("/panel/checklists/revisar");
const PAGINA_CUMPLIMIENTO = paginaDe("/panel/checklists/cumplimiento");
for (const ruta of Object.keys(manifiesto).filter((k) => /^\/panel\/(checklists|registro-de-entradas-y-salidas)/.test(k))) {
  assert.ok(!manifiesto[ruta].some((f) => f.endsWith(EXCELJS)), `${ruta} ya no debe descargar ExcelJS al abrir`);
}
console.log(`ExcelJS: ${EXCELJS} (${Math.round(statSync(path.join(CHUNKS, EXCELJS)).size / 1024)} KB) · Revisar: ${PAGINA_REVISAR}`);

// ── Backend simulado ────────────────────────────────────────────────────────────────────────────────────────────────
const EMPRESA = { id_empresa: 7, nombre: "Comercializadora Demo", zona_horaria: "America/Mexico_City" };
const RH = { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Usuario", apellido_paterno: "Demo", correo: "rh@demo.mx", id_empresa: 7, empresas: [7], empresas_detalle: [EMPRESA], zona_horaria: EMPRESA.zona_horaria };
const hoy = new Intl.DateTimeFormat("en-CA", { timeZone: EMPRESA.zona_horaria }).format(new Date());
const PERSONAS = [
  { id: 15, nombre: "Persona Uno Demo", puesto: "Encargado de turno", id_puesto: 3, sucursal: "Centro", departamento: "Operación", hoy: "en_jornada" },
  { id: 16, nombre: "Persona Dos Demo", puesto: "Encargado de turno", id_puesto: 3, sucursal: "Norte", departamento: "Operación", hoy: "salio" },
];
const CHECKLIST = { id: 40, nombre: "Apertura de tienda", version: 1, frecuencia: "diario", dias_semana: "1", hora_limite: "09:00:00", revisa: "jefe_inmediato", solo_si_checo: 1,
  asignaciones: [{ tipo: "puesto", id_puesto: 3 }], preguntas: [{ id: 1, texto: "¿Se abrió la cortina?", tipo: "si_no", correcta: "si", peso: 1, obligatoria: 1 }] };
const CUMPLIMIENTO = {
  personas: [
    { id_empleado: 15, nombre: "Persona Uno Demo", puesto: "Encargado de turno", sucursal: "Centro", asignados: 10, enviados: 10, a_tiempo: 9, tarde: 1, no_enviados: 0, por_revisar: 0, promedio: 95 },
    { id_empleado: 16, nombre: "Persona Dos Demo", puesto: "Encargado de turno", sucursal: "Norte", asignados: 10, enviados: 8, a_tiempo: 7, tarde: 1, no_enviados: 2, por_revisar: 1, promedio: 72 },
  ],
  fallas: [{ id_pregunta: 1, pregunta: "¿Se abrió la cortina?", checklist: "Apertura de tienda", promedio: 80, veces: 18, porcentaje_mal: 20 }],
};
const ENVIO = { id: 900, id_checklist: 40, checklist: "Apertura de tienda", id_empleado: 16, persona: "Persona Dos Demo", fecha: hoy, estado: "por_revisar", calificacion: 100, a_tiempo: 1, respuestas: [] };
const REGISTROS = [1, 2, 3].map((i) => ({ id: i, id_empleado: 14 + i, nombre: `Persona ${["Uno", "Dos", "Tres"][i - 1]}`, apellido_paterno: "Demo", apellido_materno: "Prueba",
  nombre_empresa: EMPRESA.nombre, unidad_negocio: "Centro", departamento: "Operación", entrada: `${hoy} 09:0${i}:00`, salida: `${hoy} 18:0${i}:00`, entrada_corregida: null, salida_corregida: null, estado: "Asistencia" }));

function crearManejar(peticiones) {
  return ({ ruta, metodo, url, cuerpo, json }) => {
    if (metodo !== "GET") peticiones.push({ metodo, ruta, cuerpo });
    const r = ruta.replace(/^\/checador/, "");
    if (r === "/tareas/modulo") return json({ activo: true, puedeActivar: true });
    if (r === "/tareas/panel") return json({ hoy, tareas: [], proyectos: [], personas: PERSONAS, checklists: [CHECKLIST], puestos: [{ id: 3, nombre: "Encargado de turno" }], sucursales: ["Centro", "Norte"], departamentos: ["Operación"] });
    if (r === "/tareas/envios") return json({ envios: url.searchParams.get("estado") === "por_revisar" ? [ENVIO] : [] });
    if (r === "/tareas/cumplimiento") return json(CUMPLIMIENTO);
    if (r === "/tareas/checklists" && metodo === "POST") return json({ ok: true, id: 41 });
    if (r.startsWith("/reloj/asistencia")) return json({ registros: REGISTROS, total: REGISTROS.length, totalPages: 1, page: 1 });
    if (r.startsWith("/empleados")) return json({ data: [] });
    return undefined;
  };
}

// Archivos de código: «cortar» (130 KB), «quitar» (404, versión distinta) o normal.
function controlarChunks(ctx) {
  const reglas = new Map(); // nombre → "cortar" | "quitar"
  const servidas = [];
  ctx.route("**/_next/static/chunks/**", async (route) => {
    const nombre = decodeURIComponent(new URL(route.request().url()).pathname.split("/_next/static/chunks/")[1] ?? "");
    const regla = reglas.get(nombre);
    if (!regla) return route.fallback();
    servidas.push({ nombre, regla, metodo: route.request().method() });
    if (regla === "quitar") return route.fulfill({ status: 404, contentType: "text/html", body: "<h1>404</h1>" });
    const completo = readFileSync(path.join(CHUNKS, nombre));
    // 130 KB (o la mitad si el archivo es más chico: el de una pantalla pesa unos KB).
    return route.fulfill({ status: 200, contentType: "application/javascript; charset=utf-8", body: completo.subarray(0, Math.min(CORTE, Math.floor(completo.length / 2))) });
  });
  return { reglas, servidas };
}

const captura = async (page, nombre) => { if (OUT) await page.screenshot({ path: `${OUT}/carga-${nombre}.png`, fullPage: true }); };
const sinDesborde = async (page, donde) => {
  const d = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(d <= 1, `${donde}: desborde horizontal de ${d} px`);
};
const errorDeCarga = (page) => page.getByRole("alert").filter({ hasText: "Hay una versión nueva de ADAMIA o no se pudo cargar una parte." });
const resultado = { escenarios: [], post: 0, recargas: {} };

async function nuevaPagina(browser, srv, ancho) {
  const peticiones = [];
  const { ctx, page, movil } = await contexto(browser, { base: srv.base, ancho, alto: ancho < 1024 ? 844 : 900, cookie: srv.firmar("Recruiter"), usuario: () => RH, manejar: crearManejar(peticiones) });
  const chunks = controlarChunks(ctx);
  let cargas = 0;
  page.on("load", () => { cargas += 1; });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  if (process.env.DEPURAR) {
    page.on("console", (m) => console.log(`  [consola ${m.type()}] ${m.text().slice(0, 240)}`));
    page.on("framenavigated", (f) => { if (f === page.mainFrame()) console.log(`  [navegó] ${f.url()}`); });
  }
  return { ctx, page, movil, peticiones, chunks, cargas: () => cargas, errores };
}

// (a) ExcelJS cortado: el módulo abre, se consulta y se edita; Exportar falla en su lugar y luego exporta.
async function escenarioA(browser, srv, ancho) {
  const { ctx, page, chunks } = await nuevaPagina(browser, srv, ancho);
  chunks.reglas.set(EXCELJS, "cortar");
  await page.goto(`${srv.base}/panel/checklists/cumplimiento`, { waitUntil: "domcontentloaded" });
  await page.getByRole("heading", { level: 1, name: "Cumplimiento de checklists" }).waitFor({ timeout: 30000 });
  await page.getByRole("cell", { name: /Persona Uno Demo/ }).first().waitFor({ timeout: 15000 });
  assert.equal(chunks.servidas.length, 0, "abrir Checklists ya no descarga ExcelJS");
  await page.getByRole("combobox", { name: "Periodo" }).selectOption("30"); // consultar
  await page.getByRole("cell", { name: /Persona Dos Demo/ }).first().waitFor();
  const boton = page.getByRole("button", { name: "Exportar personas" });
  const t0 = Date.now();
  await boton.click();
  const aviso = page.getByRole("alert").filter({ hasText: "No se pudo preparar el Excel. Revisa tu conexión y vuelve a intentarlo." });
  await aviso.waitFor({ timeout: 20000 });
  const espera = Date.now() - t0;
  assert.ok(espera >= 5500, `hubo reintentos con espera creciente antes del aviso (${espera} ms)`);
  assert.equal(chunks.servidas.filter((s) => s.nombre === EXCELJS && s.metodo === "GET").length, 4, "1 intento + 3 reintentos del mismo archivo");
  assert.equal(chunks.servidas.filter((s) => s.nombre === EXCELJS && s.metodo === "HEAD").length, 1, "una sonda HEAD para clasificar");
  await page.getByRole("button", { name: "Exportar personas" }).waitFor(); // vuelve a servir
  assert.equal(await page.getByRole("button", { name: "Exportar personas" }).isEnabled(), true);
  assert.equal(await errorDeCarga(page).count(), 0, "el módulo no se cayó");
  await captura(page, `a-excel-cortado-${ancho}`);
  await sinDesborde(page, "Cumplimiento con el aviso");
  // Editar sigue funcionando: Checklists › Nuevo checklist.
  await page.goto(`${srv.base}/panel/checklists`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Nuevo checklist" }).first().click({ timeout: 30000 });
  await page.getByLabel("Nombre del checklist").fill("Cierre de caja");
  assert.equal(await page.getByLabel("Nombre del checklist").inputValue(), "Cierre de caja");
  // Con el archivo completo, Exportar descarga.
  chunks.reglas.delete(EXCELJS);
  await page.goto(`${srv.base}/panel/checklists/cumplimiento`, { waitUntil: "domcontentloaded" });
  await page.getByRole("cell", { name: /Persona Uno Demo/ }).first().waitFor({ timeout: 30000 });
  chunks.reglas.set(EXCELJS, "cortar");
  await page.getByRole("button", { name: "Exportar personas" }).click();
  await page.getByRole("alert").filter({ hasText: "No se pudo preparar el Excel" }).waitFor({ timeout: 20000 });
  chunks.reglas.delete(EXCELJS);
  const [descarga] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.getByRole("button", { name: "Exportar personas" }).click()]);
  assert.match(descarga.suggestedFilename(), /^Cumplimiento checklists .*\.xlsx$/);
  await page.getByRole("alert").filter({ hasText: "No se pudo preparar el Excel" }).waitFor({ state: "detached" });
  resultado.escenarios.push(`a · Checklists ${ancho}: abre, consulta y edita con ExcelJS cortado; aviso en ${espera} ms tras 4 intentos; reintento exporta ${descarga.suggestedFilename()}`);

  // Otro módulo con Excel: Registro de entradas y salidas.
  chunks.reglas.set(EXCELJS, "cortar");
  await page.goto(`${srv.base}/panel/registro-de-entradas-y-salidas`, { waitUntil: "domcontentloaded" });
  const exportarES = page.getByRole("button", { name: "Exportar Excel" });
  await exportarES.waitFor({ timeout: 30000 });
  await page.getByText("Persona Uno", { exact: false }).first().waitFor({ timeout: 15000 });
  await exportarES.click();
  await page.getByRole("alert").filter({ hasText: "No se pudo preparar el Excel. Revisa tu conexión y vuelve a intentarlo." }).waitFor({ timeout: 20000 });
  assert.equal(await errorDeCarga(page).count(), 0);
  await captura(page, `a-entradas-salidas-${ancho}`);
  chunks.reglas.delete(EXCELJS);
  const [d2] = await Promise.all([page.waitForEvent("download", { timeout: 20000 }), page.getByRole("button", { name: "Exportar Excel" }).click()]);
  assert.match(d2.suggestedFilename(), /^Entradas_Salidas_.*\.xlsx$/);
  resultado.escenarios.push(`a · Entradas y salidas ${ancho}: aviso en su lugar y luego exporta ${d2.suggestedFilename()}`);
  await ctx.close();
}

// (b) Formulario a medio llenar + falla el código de la pantalla a la que se navega.
async function escenarioB(browser, srv, ancho) {
  const { ctx, page, peticiones, chunks, cargas } = await nuevaPagina(browser, srv, ancho);
  chunks.reglas.set(PAGINA_REVISAR, "cortar");
  await page.goto(`${srv.base}/panel/checklists`, { waitUntil: "domcontentloaded" });
  await page.getByRole("button", { name: "Nuevo checklist" }).first().click({ timeout: 30000 });
  await page.getByRole("button", { name: "Empezar en blanco" }).click();
  await page.getByLabel("Nombre del checklist").fill("Cierre de caja");
  await page.getByLabel("Pregunta 1", { exact: true }).fill("¿Se contó el efectivo?");
  await page.getByLabel("A quién 1").selectOption({ label: "Encargado de turno" });
  const cargasAntes = cargas();
  // Navegar a «Revisar» (su código llega cortado). (16/12/2026) El indicador «N por revisar» ya no está sobre el editor
  // (pasó a la fila de filtros de la lista, decisiones definitivas): se navega como lo hace el «Revisar» del menú lateral.
  await page.evaluate(() => window.next.router.push("/panel/checklists/revisar"));
  await errorDeCarga(page).waitFor({ timeout: 30000 });
  await page.getByText("Lo que capturaste sigue aquí.", { exact: false }).waitFor();
  await dormir(3000);
  assert.equal(cargas(), cargasAntes, "con algo escrito NO se recarga sola");
  await captura(page, `b-error-con-cambios-${ancho}`);
  await sinDesborde(page, "pantalla de error");
  // «Actualizar» pide confirmación (hay cambios) y «Cancelar» no recarga.
  await errorDeCarga(page).getByRole("button", { name: "Actualizar" }).click();
  await page.getByText("Si actualizas, se perderá lo que no hayas guardado.").waitFor();
  await page.getByRole("button", { name: "Cancelar" }).click();
  // Sin internet: «Reintentar» no recarga ni se va a una página de error del navegador.
  await ctx.setOffline(true);
  await errorDeCarga(page).getByRole("button", { name: "Reintentar" }).click().catch(() => {});
  await dormir(2500);
  assert.equal(cargas(), cargasAntes, "sin internet tampoco recarga");
  await ctx.setOffline(false);
  // Con red: «Reintentar» lleva de vuelta a lo que estaba capturando, con lo escrito.
  const boton = page.getByRole("button", { name: "Reintentar" });
  if (await boton.count()) await boton.click();
  await page.waitForURL("**/panel/checklists", { timeout: 15000 });
  await page.getByRole("button", { name: "Nuevo checklist" }).first().click({ timeout: 30000 });
  await page.getByRole("button", { name: "Empezar en blanco" }).click().catch(() => {});
  await page.waitForFunction(() => document.querySelector('[aria-label="Pregunta 1"]')?.value === "¿Se contó el efectivo?", null, { timeout: 15000 });
  assert.equal(await page.getByLabel("Nombre del checklist").inputValue(), "Cierre de caja", "lo escrito sigue");
  assert.equal(await page.getByLabel("A quién 1").inputValue(), "3");
  await page.locator("[data-borrador-recuperado]").getByText("Recuperamos lo que habías escrito").waitFor();
  await captura(page, `b-recuperado-${ancho}`);
  assert.equal(cargas(), cargasAntes, "sin recargas en todo el escenario");
  // Guardar: UN solo POST.
  await page.getByRole("button", { name: "Guardar y asignar" }).click();
  await page.getByText("«Cierre de caja» quedó creado y asignado.").waitFor({ timeout: 15000 });
  await dormir(800);
  const posts = peticiones.filter((p) => p.metodo === "POST" && p.ruta === "/checador/tareas/checklists");
  assert.equal(posts.length, 1, "un solo envío");
  assert.equal(posts[0].cuerpo.nombre, "Cierre de caja");
  assert.equal(posts[0].cuerpo.empresa, 7, "la misma empresa");
  resultado.post += posts.length;
  resultado.recargas[`b-${ancho}`] = cargas() - cargasAntes;
  resultado.escenarios.push(`b · ${ancho}: sin recarga (${cargas() - cargasAntes}), lo escrito recuperado, 1 POST`);
  await ctx.close();
}

// (c) Sin nada escrito: recarga UNA vez; si vuelve a fallar dentro de la ventana, el candado la detiene.
async function escenarioC(browser, srv, ancho) {
  const { ctx, page, chunks, cargas } = await nuevaPagina(browser, srv, ancho);
  chunks.reglas.set(PAGINA_REVISAR, "quitar"); // 404: se publicó una versión distinta
  await page.goto(`${srv.base}/panel/checklists`, { waitUntil: "domcontentloaded" });
  await page.locator("[data-por-revisar]").waitFor({ timeout: 30000 });
  await dormir(500);
  const antes = cargas();
  // La recarga trae el HTML nuevo, que sí encuentra su código: se levanta el 404 al recargar.
  page.on("framenavigated", (f) => { if (f === page.mainFrame() && cargas() === antes) chunks.reglas.delete(PAGINA_REVISAR); });
  await page.locator("[data-por-revisar]").click();
  await page.getByRole("heading", { level: 1, name: "Revisar checklists" }).waitFor({ timeout: 40000 });
  assert.equal(cargas() - antes, 1, "sin cambios recarga UNA vez y abre la pantalla");
  assert.equal(await errorDeCarga(page).count(), 0);
  // Segundo fallo dentro de 30 s (otra pantalla sin su código): ya no recarga, muestra el aviso.
  chunks.reglas.set(PAGINA_CUMPLIMIENTO, "quitar");
  // Navegación dentro de la app (lo mismo que hace un <Link> del menú lateral).
  await page.evaluate(() => window.next.router.push("/panel/checklists/cumplimiento"));
  await errorDeCarga(page).waitFor({ timeout: 40000 });
  await dormir(4000);
  const recargas = cargas() - antes;
  assert.equal(recargas, 1, `el candado evita el ciclo (hubo ${recargas} recargas)`);
  assert.equal(await page.evaluate(() => (window.__adamiaRegistroCarga ?? []).some((r) => r.resultado === "sin_recarga_candado")), true, "la segunda vez la detiene el candado");
  await page.waitForFunction(() => document.querySelector("[data-error-carga]")?.getAttribute("data-error-carga") === "version_distinta", null, { timeout: 10000 });
  await captura(page, `c-sin-cambios-${ancho}`);
  await sinDesborde(page, "aviso de versión distinta");
  resultado.recargas[`c-${ancho}`] = recargas;
  resultado.escenarios.push(`c · ${ancho}: ${recargas} recarga automática sin cambios; el segundo fallo lo detiene el candado con aviso «versión distinta»`);
  await ctx.close();
}

const srv = await levantarNext();
const browser = await chromium.launch();
try {
  for (const ancho of ANCHOS) {
    await escenarioA(browser, srv, ancho);
    await escenarioB(browser, srv, ancho);
    await escenarioC(browser, srv, ancho);
  }
  console.log(resultado.escenarios.map((e) => `  ✓ ${e}`).join("\n"));
  console.log(`OK verify-carga-resistente: ${resultado.escenarios.length} escenarios, POST al guardar ${resultado.post}, recargas ${JSON.stringify(resultado.recargas)}`);
} finally {
  await browser.close();
  srv.cerrar();
}
