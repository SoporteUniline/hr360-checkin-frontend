// (17/12/2026, homologación fase 1, pedido del dueño: «Sí, agregar Nueva regla») Verificación en navegador real
// (Chromium + Next compilado) de Reglas de aviso › «Nueva regla», con backend simulado (nada sale a internet):
//   - «Nueva regla» arriba a la derecha del encabezado, también a 390 («Nueva» junto al título).
//   - El tipo de aviso NO ofrece los de «Felicitar» (son solo encendido/apagado).
//   - Con 2 empresas se elige la empresa; los empleados se piden de ESA empresa.
//   - Aviso «se crea desactivada»; «Crear regla» deshabilitado sin empleados.
//   - Primero verifica duplicado y luego POST /reglas-aviso/duplicar con tipo, empresa, configuración y empleados exactos;
//     con duplicado muestra el aviso y NO crea.
//   - Sin desbordes horizontales y sin errores de JS, a 1440 y 390.
// Nombres ficticios. Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-reglas-aviso-nueva.mjs
// CAPTURAS=<carpeta> guarda capturas a 1440 y 390.
import assert from "node:assert/strict";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";

const OUT = process.env.CAPTURAS || null;
const ZONA = "America/Mexico_City";
const EMPRESAS = [
  { id_empresa: 10, nombre: "Empresa Norte", zona_horaria: ZONA },
  { id_empresa: 20, nombre: "Empresa Sur", zona_horaria: ZONA },
];
const RH = { id_usuario: -1, tipo_usuario: "Recruiter", nombre: "Persona", apellido_paterno: "RH Demo", id_empresa: 10, empresas: [10, 20],
  empresas_detalle: EMPRESAS, zona_horaria: ZONA };
const REGLAS = [
  { id: 1, idTipoRegla: 1, nombre: "Reporte de inasistencias", idEmpresa: 10, empresa: "Empresa Norte", periodicidad: "diario", activa: 1, totalEmpleados: 2 },
  { id: 2, idTipoRegla: 3, nombre: "Felicitar cumpleaños", idEmpresa: 10, empresa: "Empresa Norte", periodicidad: "diario", activa: 1, totalEmpleados: 0 },
];
const TIPOS = [{ id: 1, nombre: "Reporte de inasistencias" }, { id: 2, nombre: "Contratos por vencer" }, { id: 3, nombre: "Felicitar cumpleaños" }];
const EMPLEADOS = {
  10: [{ id_empleado: 101, nombre: "Persona", apellido_paterno: "Norte Uno" }],
  20: [{ id_empleado: 201, nombre: "Persona", apellido_paterno: "Sur Uno" }, { id_empleado: 202, nombre: "Persona", apellido_paterno: "Sur Dos" }],
};

let duplicado = false;
const pet = { empleados: [], verificar: [], crear: [] };
function manejar({ ruta, metodo, url, cuerpo, json }) {
  if (ruta === "/checador/reglas-aviso/tipos") return json(TIPOS);
  if (ruta === "/checador/reglas-aviso" && metodo === "GET") return json(REGLAS);
  if (ruta === "/checador/empleados" && metodo === "GET") {
    const e = url.searchParams.get("empresa");
    pet.empleados.push(e);
    return json({ data: EMPLEADOS[e] ?? [], total: (EMPLEADOS[e] ?? []).length });
  }
  if (ruta === "/checador/reglas-aviso/verificar-duplicado" && metodo === "POST") {
    pet.verificar.push(cuerpo);
    return json({ existeDuplicado: duplicado });
  }
  if (ruta === "/checador/reglas-aviso/duplicar" && metodo === "POST") {
    pet.crear.push(cuerpo);
    return json({ exito: true, nuevoId: 9 });
  }
  if (metodo === "GET") return json([]);
  return undefined;
}

const errores = [];
const ignorar = (m) => /ResizeObserver|hydrat/i.test(m);
async function esperar(cond, texto) {
  for (let i = 0; i < 100; i++) { if (await cond()) return; await dormir(100); }
  throw new Error(`No llegó: ${texto}`);
}
async function sinDesborde(page, etiqueta) {
  const sobra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(sobra <= 1, `${etiqueta}: desplazamiento horizontal (${sobra}px)`);
}
async function foto(page, nombre) { if (OUT) await page.screenshot({ path: `${OUT}/${nombre}.png` }); }
async function elegirOpcion(page, disparador, texto) {
  await disparador.click();
  await page.getByRole("option", { name: texto, exact: true }).click();
}

const { base, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
let ok = false;
try {
  for (const ancho of [1440, 390]) {
    const movil = ancho < 1024;
    duplicado = false;
    pet.empleados.length = 0; pet.verificar.length = 0; pet.crear.length = 0;
    const { ctx, page } = await contexto(browser, { base, ancho, alto: movil ? 844 : 1000, cookie: firmar("Recruiter", { id_usuario: -1 }), usuario: () => RH, manejar });
    page.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));
    page.on("console", (m) => { if (m.type() === "error" && !ignorar(m.text()) && !/Failed to load resource/.test(m.text())) errores.push(`${ancho}: ${m.text()}`); });
    await page.goto(base + "/panel/reglas-aviso", { waitUntil: "domcontentloaded" });
    await page.locator("tr", { hasText: "Reporte de inasistencias" }).first().waitFor({ timeout: 60000 });

    // 1) «Nueva regla» arriba a la derecha, a la altura del título (también en celular).
    const alta = page.getByRole("button", { name: "Nueva regla" });
    const [h1, b, vista] = [await page.locator("h1").first().boundingBox(), await alta.boundingBox(), page.viewportSize()];
    assert.ok(b.y < h1.y + h1.height, `${ancho}: el alta está a la altura del título (alta ${b.y}, título ${h1.y}-${h1.y + h1.height})`);
    assert.ok(b.x > vista.width / 2, `${ancho}: el alta está a la derecha (${b.x})`);
    assert.equal((await alta.innerText()).trim(), movil ? "Nueva" : "Nueva regla", `${ancho}: texto del alta`);
    if (movil) assert.ok(b.height >= 44, `390: el alta mide ≥ 44 px (${b.height})`);
    await sinDesborde(page, `${ancho} lista`);
    await foto(page, `${ancho}-lista`);

    // 2) Paso 1: tipo sin «Felicitar»; Continuar deshabilitado sin tipo.
    await alta.click();
    const dlg = page.locator('[data-dialogo="nueva-regla"]');
    await dlg.waitFor();
    assert.equal(await dlg.getByRole("button", { name: "Continuar" }).isDisabled(), true, "Continuar sin tipo deshabilitado");
    await dlg.getByLabel("Tipo de aviso").click();
    const opciones = await page.getByRole("option").allInnerTexts();
    assert.deepEqual(opciones.map((t) => t.trim()), ["Reporte de inasistencias", "Contratos por vencer"], "sin los tipos de Felicitar");
    await page.getByRole("option", { name: "Contratos por vencer", exact: true }).click();
    // Empresa: con 2 empresas se elige (empleados de ESA empresa).
    await dlg.getByLabel("Empresa").selectOption("20");
    await foto(page, `${ancho}-paso1`);
    await dlg.getByRole("button", { name: "Continuar" }).click();

    // 3) Paso 2: formulario de siempre, aviso «desactivada», empleados de la empresa 20.
    await dlg.locator("[data-aviso-nueva-desactivada]").waitFor({ timeout: 20000 });
    assert.deepEqual(pet.empleados, ["20"], "pidió los empleados de la empresa elegida");
    assert.match(await dlg.locator("h2, [role=heading]").first().innerText(), /Nueva regla - Contratos por vencer/);
    assert.equal(await dlg.getByText("Sur Uno").count() > 0, true, "lista los empleados de la empresa 20");
    assert.equal(await dlg.getByText("Norte Uno").count(), 0, "no lista empleados de otra empresa");
    const crear = dlg.getByRole("button", { name: "Crear regla" });
    assert.equal(await crear.isDisabled(), true, "Crear regla sin empleados deshabilitado");
    await dlg.locator("#todos").click();
    await sinDesborde(page, `${ancho} formulario`);
    await foto(page, `${ancho}-formulario`);

    // 4) Duplicado: avisa y NO crea.
    duplicado = true;
    await crear.click();
    await esperar(() => pet.verificar.length === 1, "verificar duplicado");
    await dlg.getByText(/Ya existe una regla con esta configuración exacta/).waitFor();
    assert.equal(pet.crear.length, 0, "con duplicado no crea");

    // 5) Sin duplicado: POST exacto y se cierra.
    duplicado = false;
    await crear.click();
    await esperar(() => pet.crear.length === 1, "POST crear");
    const c = pet.crear[0];
    assert.equal(c.idTipoRegla, 2);
    assert.equal(c.idEmpresa, 20);
    assert.deepEqual([...c.empleadosSeleccionados].sort((a, z) => a - z), [201, 202], "empleados de la empresa 20");
    assert.equal(c.tipoNotificacion, "reporte_periodico");
    assert.equal(c.periodicidad, "diario");
    await dlg.waitFor({ state: "detached", timeout: 10000 });
    console.log(`PASS ${ancho}: alta arriba a la derecha · tipos sin Felicitar · empresa → sus empleados · aviso desactivada · duplicado no crea · POST exacto`);
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de JS");
  ok = true;
  console.log("OK Reglas de aviso › Nueva regla a 1440 y 390");
} finally {
  await browser.close();
  cerrar();
}
process.exit(ok ? 0 : 1);
