// Verificación en navegador de EMPLEADOS en el ESTILO ADAMIA (29/11/2026, el mismo molde que Contratos y Permisos).
// Backend SIMULADO con datos de demostración (scripts/lib/empleado-simulado.mjs; nada sale a internet), a 1920, 1366 y
// 390 px (ANCHOS=…). Revisa:
//   · la lista lleva «Nuevo empleado» a /panel/empleados/nuevo?empresa= y el renglón al detalle /panel/empleados/[id];
//   · alta en PÁGINA COMPLETA por PESTAÑAS: página blanca, título Outfit 34/28 sin franja, secciones #F5F6FB con ícono y
//     caja blanca, campos «en línea» (solo línea abajo, 40/48 px), «Guardar y ver empleado» azul siempre a la vista y
//     Cancelar gris con contorno;
//   · guardar vacío: errores en ROJO (línea roja), aviso arriba, círculo rojo en cada pestaña con errores y se queda en la
//     primera con error; con lo de Personal lleno, SALTA a Trabajo (la primera con error) y la marca;
//   · cambiar de pestaña CONSERVA lo capturado;
//   · catálogos con buscador (sin acentos) y «+ Crear» en ventana chica (POST con { nombre, id_empresa }, queda elegido);
//   · alta completa → «Guardar y ver empleado» → el POST multipart es IGUAL al de la ficha anterior
//     (scripts/fixtures/empleado-payload-antes.json, capturado con el código de antes) → detalle del nuevo;
//   · edición: abre con los valores guardados, el PUT es IGUAL al de antes y lleva al detalle; al volver a editar, las
//     otras pestañas conservan sus valores;
//   · detalle: tarjetas de solo lectura, banda de avisos (RFC/CURP/NSS, sin rostro, contrato por vencer) y pestañas;
//   · reglas de diseño (scripts/lib/reglasDiseno.mjs) en cada pestaña del alta, en la edición y en el detalle, sin desborde
//     (en 390 las pestañas se desplazan a lo ancho dentro de su fila).
// Uso (después de «NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build»):
//   CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-empleado-adamia.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";
import { minimos, revisarDiseno } from "./lib/reglasDiseno.mjs";
import { RH, backendEmpleados, comoObjeto } from "./lib/empleado-simulado.mjs";

const OUT = process.env.CAPTURAS || null;
const ANTES = JSON.parse(readFileSync(new URL("./fixtures/empleado-payload-antes.json", import.meta.url), "utf8"));
const captura = async (page, nombre) => { if (OUT) await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true }); };
const AZUL = "rgb(37, 99, 235)";
const ROJO = "rgb(220, 38, 38)";
const BLANCO = "rgb(255, 255, 255)";
const VISTA = "[data-vista='formulario-empleado']";

const campo = (page, nombre) => page.locator(`#formulario-empleado [name="${nombre}"]`);
const pestana = (page, clave) => page.locator(`[data-pestanas-ficha] [data-pestana="${clave}"]`);
const tocar = async (page, loc, movil) => { await loc.scrollIntoViewIfNeeded(); if (movil) await loc.tap(); else await loc.click(); };
async function irA(page, clave, movil) {
  await tocar(page, pestana(page, clave), movil);
  await page.locator(`#panel-ficha-${clave}:not([hidden])`).waitFor();
  await dormir(350);
}
/** Lista con buscador (CampoLista / ListaConBuscador): abre, opcionalmente busca y elige. */
async function elegirLista(page, boton, opcion, movil, buscar = null) {
  await tocar(page, boton, movil);
  const menu = page.locator("[data-lista-buscador-menu]");
  await menu.waitFor();
  if (buscar) await menu.getByRole("searchbox").fill(buscar);
  const op = menu.getByRole("option", { name: opcion }).first();
  await op.waitFor();
  if (movil) await op.tap(); else await op.click();
  await menu.waitFor({ state: "detached" });
}
const lista = (page, nombre) => page.locator(`[data-campo-lista="${nombre}"] button[data-lista-buscador]`);
/** Select de Radix (listas cortas y fijas) dentro de su FormItem. */
async function elegirSelect(page, etiqueta, opcion, movil) {
  const item = page.locator("#formulario-empleado [data-slot=form-item]", { has: page.locator("label", { hasText: etiqueta }) }).first();
  await tocar(page, item.getByRole("combobox").first(), movil);
  const op = page.getByRole("option", { name: opcion, exact: true }).first();
  await op.waitFor();
  if (movil) await op.tap(); else await op.click();
  await dormir(200);
}
const estilo = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { fondo: s.backgroundColor, alto: el.getBoundingClientRect().height, letra: s.fontSize, peso: s.fontWeight, familia: s.fontFamily }; });
const lineaDe = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { arriba: s.borderTopWidth, abajo: s.borderBottomWidth, colorAbajo: s.borderBottomColor, fondo: s.backgroundColor, radio: s.borderTopLeftRadius, sombra: s.boxShadow, alto: el.getBoundingClientRect().height }; });
const esperar = async (cond, ms = 15000) => { for (let t = 0; t < ms; t += 150) { if (cond()) return true; await dormir(150); } return false; };

/** Sin desborde horizontal de la página (las pestañas se desplazan dentro de su fila). */
async function sinDesborde(page, donde) {
  const r = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, ventana: window.innerWidth }));
  assert.ok(r.doc <= r.ventana + 1, `${donde}: desborde horizontal (${r.doc} > ${r.ventana})`);
}

/** Estilo ADAMIA de la página del formulario. */
async function revisarPagina(page, movil, donde) {
  assert.equal((await estilo(page.locator(VISTA))).fondo, BLANCO, `${donde}: página blanca`);
  assert.equal((await estilo(page.locator("[data-encabezado-pagina]").first())).fondo, "rgba(0, 0, 0, 0)", `${donde}: encabezado sin franja`);
  const h1 = await estilo(page.locator("[data-encabezado-pagina] h1").first());
  assert.deepEqual([h1.letra, h1.peso, /outfit/i.test(h1.familia)], [movil ? "28px" : "34px", "700", true], `${donde}: título Outfit de 34/28 en 700`);
  const sec = await page.locator(`${VISTA} [data-panel-ficha]:not([hidden]) [data-seccion-ficha]`).first().evaluate((el) => {
    const s = getComputedStyle(el); const i = getComputedStyle(el.querySelector("[data-icono-seccion]")); const c = getComputedStyle(el.querySelector("[data-caja-blanca]"));
    return [s.backgroundColor, s.borderTopLeftRadius, s.borderTopWidth, i.backgroundColor, i.color, c.backgroundColor, c.borderTopLeftRadius];
  });
  assert.deepEqual(sec, ["rgb(245, 246, 251)", "20px", "0px", "rgb(234, 239, 255)", AZUL, BLANCO, "14px"], `${donde}: sección #F5F6FB con ícono y caja blanca`);
  // «Guardar y ver empleado» azul, a la vista (barra fija), y Cancelar gris con contorno.
  const m = minimos(movil);
  const barra = page.locator("[data-barra-formulario]");
  const g = barra.getByRole("button", { name: "Guardar y ver empleado" });
  assert.ok(await g.isVisible(), `${donde}: «Guardar y ver empleado» a la vista`);
  const eg = await estilo(g);
  assert.equal(eg.fondo, AZUL, `${donde}: Guardar en azul`);
  assert.ok(eg.alto >= m.principal - 0.5, `${donde}: Guardar de ${m.principal} px (mide ${eg.alto})`);
  const c = await estilo(barra.getByRole("button", { name: "Cancelar" }));
  assert.equal(c.fondo, BLANCO, `${donde}: Cancelar blanco con contorno (sin rojo)`);
  const enVista = await g.evaluate((el) => { const b = el.getBoundingClientRect(); return b.top >= 0 && b.bottom <= window.innerHeight + 1; });
  assert.ok(enVista, `${donde}: el botón de guardar se ve sin bajar`);
}

const { base, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
let ok = false;
try {
  const ANCHOS = (process.env.ANCHOS || "1920,1366,390").split(",").map(Number);
  for (const ancho of ANCHOS) {
    const movil = ancho < 1024;
    const alto = movil ? 844 : ancho >= 1600 ? 1080 : 900;
    const sufijo = String(ancho);
    const back = backendEmpleados();
    const { ctx, page } = await contexto(browser, { base, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar: back.manejar });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));

    // 1. Lista → «Nuevo empleado» → página de alta (con la empresa elegida).
    await page.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });
    const nuevo = page.getByRole("button", { name: movil ? /^Nuevo$/ : "Nuevo empleado" }).first();
    await nuevo.waitFor({ timeout: 60000 });
    await tocar(page, nuevo, movil);
    await page.waitForURL(/\/panel\/empleados\/nuevo\?empresa=7$/, { timeout: 30000 });
    await campo(page, "nombre").waitFor({ timeout: 60000 });
    await dormir(700);
    await captura(page, `${sufijo}-alta-personal`);
    await revisarPagina(page, movil, `alta ${sufijo}`);
    // Campo en línea: sin caja, línea gris de 1 px abajo, 40 px en escritorio / 48 en celular.
    const linea = await lineaDe(campo(page, "nombre"));
    assert.deepEqual([linea.arriba, linea.abajo, linea.fondo, linea.radio, Math.round(linea.alto)], ["0px", "1px", "rgba(0, 0, 0, 0)", "0px", movil ? 48 : 40], `alta ${sufijo}: campo en línea`);
    assert.equal(await page.locator(`${VISTA} [data-control='campo']:not([data-variante='linea']):visible`).count(), 0, `alta ${sufijo}: todos los campos de shadcn en línea`);
    assert.deepEqual(await page.locator("[data-pestanas-ficha] [role=tab]").allInnerTexts(), ["Personal", "Trabajo", "Checador y acceso", "Pago"], `alta ${sufijo}: pestañas`);
    if (movil) {
      const fila = await page.locator("[data-pestanas-ficha]").evaluate((el) => ({ desplaza: el.scrollWidth > el.clientWidth, ancho: el.getBoundingClientRect().right }));
      assert.ok(fila.desplaza, "390: las pestañas se desplazan a lo ancho");
      assert.ok(fila.ancho <= ancho + 1, "390: la fila de pestañas no se sale de la pantalla");
    }
    for (const p of ["personal", "trabajo", "checador", "pago"]) {
      await irA(page, p, movil);
      await revisarDiseno(page, movil, `alta · ${p} ${sufijo}`, VISTA);
      await sinDesborde(page, `alta · ${p} ${sufijo}`);
      if (p !== "personal") await captura(page, `${sufijo}-alta-${p}`);
    }
    await irA(page, "personal", movil);

    // 2. Guardar vacío: errores en rojo, aviso, círculos rojos y se queda en Personal (la primera con error).
    await tocar(page, page.locator("[data-barra-formulario]").getByRole("button", { name: "Guardar y ver empleado" }), movil);
    await page.locator("[data-errores-ficha]").waitFor();
    await dormir(400);
    assert.equal(await pestana(page, "personal").getAttribute("aria-selected"), "true", `vacío ${sufijo}: se queda en Personal`);
    for (const p of ["personal", "trabajo", "pago"]) assert.equal(await page.locator(`[data-error-pestana="${p}"]`).count(), 1, `vacío ${sufijo}: círculo rojo en ${p}`);
    assert.equal(await page.locator('[data-error-pestana="checador"]').count(), 0, `vacío ${sufijo}: sin círculo en Checador`);
    assert.equal(await campo(page, "nombre").getAttribute("aria-invalid"), "true", `vacío ${sufijo}: nombre con error`);
    const roja = await lineaDe(campo(page, "nombre"));
    assert.equal(roja.colorAbajo, ROJO, `vacío ${sufijo}: línea roja`);
    assert.match(roja.sombra, /rgb\(220, 38, 38\)/, `vacío ${sufijo}: línea roja de 2 px`);
    assert.equal((await estilo(page.locator('[data-error-pestana="trabajo"]'))).fondo, ROJO, `vacío ${sufijo}: círculo rojo`);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "nombre", `vacío ${sufijo}: el foco va al primer campo con error`);
    await captura(page, `${sufijo}-alta-errores`);
    await revisarDiseno(page, movil, `alta con errores ${sufijo}`, VISTA);

    // 3. Personal completo → Guardar: SALTA a Trabajo (la primera con error) y la marca; Personal ya sin círculo.
    const escribir = (n, v) => campo(page, n).fill(v);
    await escribir("nombre", "Persona");
    await escribir("apellido_paterno", "Tres");
    await escribir("apellido_materno", "Demo");
    await escribir("fecha_nacimiento", "1995-01-01");
    await escribir("telefono", "5598765432");
    await escribir("correo", "tres@demo.mx");
    await escribir("curp", "TRDP950101HDFRRR01");
    await escribir("rfc", "TRDP950101AB2");
    await escribir("nss", "98765432109");
    await escribir("direccion", "Calle Demo 3");
    await elegirSelect(page, /^Sexo$/, "Masculino", movil);
    // Estado civil: catálogo con buscador sin acentos («union» encuentra «Unión libre»), luego «Soltera».
    await tocar(page, lista(page, "estado_civil"), movil);
    await page.locator("[data-lista-buscador-menu]").getByRole("searchbox").fill("union");
    assert.deepEqual(await page.locator("[data-lista-buscador-menu] [role=option]:not([data-crear])").allInnerTexts(), ["Unión libre"], `buscador ${sufijo}: sin acentos`);
    await page.keyboard.press("Escape");
    await elegirLista(page, lista(page, "estado_civil"), "Soltera", movil);
    await tocar(page, page.locator("[data-barra-formulario]").getByRole("button", { name: "Guardar y ver empleado" }), movil);
    await page.locator("#panel-ficha-trabajo:not([hidden])").waitFor();
    await dormir(400);
    assert.equal(await pestana(page, "trabajo").getAttribute("aria-selected"), "true", `error en otra pestaña ${sufijo}: salta a Trabajo`);
    assert.equal(await page.locator('[data-error-pestana="trabajo"]').count(), 1, `error en otra pestaña ${sufijo}: Trabajo marcada`);
    assert.equal(await page.locator('[data-error-pestana="personal"]').count(), 0, `error en otra pestaña ${sufijo}: Personal ya sin error`);
    await captura(page, `${sufijo}-alta-salta-a-trabajo`);

    // 4. Cambiar de pestaña conserva lo capturado.
    await irA(page, "personal", movil);
    assert.equal(await campo(page, "apellido_paterno").inputValue(), "Tres", `pestañas ${sufijo}: Personal conserva lo escrito`);
    assert.equal(await lista(page, "estado_civil").getAttribute("data-valor"), "Soltera", `pestañas ${sufijo}: y el estado civil`);
    await irA(page, "trabajo", movil);

    // 5. Trabajo: catálogos con buscador; «+ Crear» en ventana chica (en 1920 y 390).
    await elegirLista(page, lista(page, "sucursal"), "Sucursal Centro", movil);
    if (ancho !== 1366) {
      await tocar(page, lista(page, "puesto"), movil);
      await page.locator("[data-lista-buscador-menu]").getByRole("searchbox").fill("Puesto Demo Nuevo");
      const crear = page.locator("[data-lista-buscador-menu] [data-crear]");
      assert.match(await crear.innerText(), /Crear «Puesto Demo Nuevo»/, `+ Crear ${sufijo}`);
      if (movil) await crear.tap(); else await crear.click();
      const ventana = page.getByRole("dialog");
      await ventana.waitFor();
      assert.equal(await ventana.getByLabel(/Nombre del puesto/).inputValue(), "Puesto Demo Nuevo", `+ Crear ${sufijo}: trae lo escrito`);
      await dormir(400);
      await captura(page, `${sufijo}-alta-crear-puesto`);
      await revisarDiseno(page, movil, `ventana crear puesto ${sufijo}`, "[role=dialog]");
      await ventana.getByRole("button", { name: "Guardar" }).click();
      await ventana.waitFor({ state: "detached" });
      await esperar(() => back.registro.altasCatalogo.length === 1);
      assert.deepEqual(back.registro.altasCatalogo, [{ tipo: "puesto", nombre: "Puesto Demo Nuevo", id_empresa: 7 }], `+ Crear ${sufijo}: POST { nombre, id_empresa }`);
      assert.equal(await lista(page, "puesto").getAttribute("data-valor"), "Puesto Demo Nuevo", `+ Crear ${sufijo}: queda elegido`);
      assert.equal(back.registro.posts.length, 0, `+ Crear ${sufijo}: no guarda la ficha`);
      assert.equal(await campo(page, "fecha_ingreso").inputValue(), "", `+ Crear ${sufijo}: lo demás sigue igual`);
      assert.equal(new URL(page.url()).pathname, "/panel/empleados/nuevo", `+ Crear ${sufijo}: sigue en el alta`);
    }
    await elegirLista(page, lista(page, "puesto"), "Cajera", movil, "caj");
    await elegirLista(page, lista(page, "departamento"), "Ventas", movil);
    await escribir("fecha_ingreso", "2026-11-02");
    await elegirLista(page, lista(page, "id_jefe_inmediato"), /Uno Demo/, movil);
    await tocar(page, page.getByRole("button", { name: /Turno existente/ }), movil);
    await elegirLista(page, page.locator("#ficha-turno"), "Matutino", movil);
    await dormir(800);
    await irA(page, "checador", movil);
    await escribir("nip", "4321");
    await irA(page, "pago", movil);
    await elegirSelect(page, /Periodo de pago/, "Quincenal", movil);
    await elegirSelect(page, /Forma de pago/, "Fijo", movil);
    await elegirSelect(page, /Forma de cálculo/, "$", movil);
    await escribir("sueldo", "7000");
    await elegirSelect(page, /^Tipo de cuenta$/, "CLABE", movil);
    await elegirLista(page, lista(page, "banco"), "Banorte", movil);
    await escribir("numero_cuenta", "072123456789012345");
    await captura(page, `${sufijo}-alta-pago-lleno`);

    // 6. «Guardar y ver empleado» → POST igual al de antes → detalle del nuevo.
    await tocar(page, page.locator("[data-barra-formulario]").getByRole("button", { name: "Guardar y ver empleado" }), movil);
    assert.ok(await esperar(() => back.registro.posts.length === 1), `alta ${sufijo}: se hizo el POST`);
    assert.deepEqual(comoObjeto(back.registro.posts[0]), ANTES.alta.post, `alta ${sufijo}: el POST es igual al de antes`);
    assert.deepEqual(back.registro.turnos, ANTES.alta.turnos, `alta ${sufijo}: sin llamadas de turno aparte (como antes)`);
    await page.waitForURL(/\/panel\/empleados\/99$/, { timeout: 30000 });
    await page.locator("[data-vista='detalle-empleado']").waitFor({ timeout: 30000 });
    assert.equal(await page.locator("[data-vista='detalle-empleado'] h1").innerText(), "Persona Tres Demo", `alta ${sufijo}: detalle del nuevo`);
    assert.equal(await page.locator("[data-dato='puesto'] dd").innerText(), "Cajera");

    // 7. Edición: abre con lo guardado; el PUT es igual al de antes y lleva al detalle.
    await page.goto(base + "/panel/empleados/15/editar", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector('#formulario-empleado [name="nombre"]')?.value === "Persona", null, { timeout: 60000 });
    await dormir(1200);
    for (const [n, v] of [["apellido_paterno", "Uno"], ["correo", "uno@demo.mx"], ["curp", "UNDP900502MDFRRR09"], ["fecha_nacimiento", "1990-05-02"]]) {
      assert.equal(await campo(page, n).inputValue(), v, `editar ${sufijo}: ${n} conserva su valor`);
    }
    assert.equal(await lista(page, "estado_civil").getAttribute("data-valor"), "Soltera", `editar ${sufijo}: estado civil`);
    await revisarPagina(page, movil, `editar ${sufijo}`);
    await revisarDiseno(page, movil, `editar ${sufijo}`, VISTA);
    await captura(page, `${sufijo}-editar`);
    await campo(page, "nombre").fill("Persona Editada");
    await page.locator("[data-estado-barra='sin-guardar']").waitFor();
    await tocar(page, page.locator("[data-barra-formulario]").getByRole("button", { name: "Guardar y ver empleado" }), movil);
    assert.ok(await esperar(() => back.registro.puts.length === 1), `editar ${sufijo}: se hizo el PUT`);
    assert.deepEqual(comoObjeto(back.registro.puts[0]), ANTES.editar.put, `editar ${sufijo}: el PUT es igual al de antes`);
    await page.waitForURL(/\/panel\/empleados\/15$/, { timeout: 30000 });
    assert.deepEqual(back.registro.turnos, ANTES.editar.turnos, `editar ${sufijo}: quitar turno como antes`);
    await page.locator("[data-vista='detalle-empleado'] h1", { hasText: "Persona Editada Uno Demo" }).waitFor({ timeout: 30000 });

    // 7b. Volver a editar: las demás pestañas conservan lo guardado.
    await page.goto(base + "/panel/empleados/15/editar?pestana=trabajo", { waitUntil: "domcontentloaded" });
    await lista(page, "puesto").waitFor({ timeout: 60000 });
    await dormir(1000);
    assert.equal(await pestana(page, "trabajo").getAttribute("aria-selected"), "true", `editar ${sufijo}: ?pestana=trabajo`);
    for (const [n, v] of [["sucursal", "Sucursal Centro"], ["puesto", "Cajera"], ["departamento", "Ventas"], ["id_jefe_inmediato", "16"]]) {
      assert.equal(await lista(page, n).getAttribute("data-valor"), v, `editar ${sufijo}: ${n} conserva su valor`);
    }
    await revisarDiseno(page, movil, `editar · trabajo ${sufijo}`, VISTA);
    await sinDesborde(page, `editar · trabajo ${sufijo}`);
    await irA(page, "pago", movil);
    assert.equal(await lista(page, "banco").getAttribute("data-valor"), "BBVA", `editar ${sufijo}: banco`);
    assert.equal(await campo(page, "numero_cuenta").inputValue(), "012345678901234567", `editar ${sufijo}: cuenta`);
    await revisarDiseno(page, movil, `editar · pago ${sufijo}`, VISTA);
    await irA(page, "checador", movil);
    await revisarDiseno(page, movil, `editar · checador ${sufijo}`, VISTA);
    await sinDesborde(page, `editar · checador ${sufijo}`);
    await captura(page, `${sufijo}-editar-checador`);
    // Cancelar sin cambios regresa al detalle.
    await tocar(page, page.locator("[data-barra-formulario]").getByRole("button", { name: "Cancelar" }), movil);
    await page.waitForURL(/\/panel\/empleados\/15$/, { timeout: 30000 });

    // 8. Detalle de Persona Dos: avisos (fiscales, rostro, contrato por vencer), tarjetas y pestañas.
    await page.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });
    const renglon = movil ? page.getByText("Persona Dos Demo").first() : page.getByRole("cell", { name: /Dos Demo/ }).first();
    await renglon.waitFor({ timeout: 60000 });
    await tocar(page, renglon, movil);
    await page.waitForURL(/\/panel\/empleados\/16$/, { timeout: 30000 });
    await page.locator("[data-avisos-empleado]").waitFor({ timeout: 30000 });
    await page.locator("[data-aviso='contrato']").waitFor({ timeout: 15000 });
    assert.deepEqual(await page.locator("[data-aviso]").evaluateAll((els) => els.map((e) => e.dataset.aviso)), ["fiscales", "rostro", "contrato"], `detalle ${sufijo}: avisos`);
    assert.match(await page.locator("[data-aviso='fiscales']").innerText(), /Faltan datos fiscales: RFC, CURP, NSS/);
    assert.match(await page.locator("[data-aviso='contrato']").innerText(), /El contrato vence en 20 días/);
    assert.equal(await page.locator("[data-aviso='fiscales'] a").getAttribute("href"), "/panel/empleados/16/editar?pestana=personal");
    assert.deepEqual(await page.locator("[data-vista='detalle-empleado'] [data-tarjeta]").evaluateAll((els) => els.map((e) => e.dataset.tarjeta)), ["personales", "puesto", "jornada", "pago"], `detalle ${sufijo}: tarjetas`);
    assert.equal(await page.locator("[data-tarjeta='pago'] [data-valor-destacado]").innerText().then((t) => t.startsWith("$6,000.00")), true, `detalle ${sufijo}: sueldo del contrato`);
    const h1d = await estilo(page.locator("[data-vista='detalle-empleado'] h1"));
    assert.deepEqual([h1d.letra, /outfit/i.test(h1d.familia)], [movil ? "28px" : "34px", true], `detalle ${sufijo}: título Outfit`);
    await dormir(600);
    await captura(page, `${sufijo}-detalle`);
    await revisarDiseno(page, movil, `detalle ${sufijo}`, "[data-vista='detalle-empleado']");
    for (const p of ["checador", "bonos", "documentos", "contactos"]) {
      await tocar(page, page.locator(`[data-pestanas-empleado] [data-pestana="${p}"]`), movil);
      await page.locator(`#panel-emp-${p}:not([hidden])`).waitFor();
      await dormir(500);
      await sinDesborde(page, `detalle · ${p} ${sufijo}`);
      if (p === "checador") {
        // RH nunca ve el PIN: la sección de firma y PIN no muestra números de PIN.
        assert.equal(await page.locator("[data-firma-pin-rh]").count(), 1, `detalle ${sufijo}: firma y PIN`);
        await captura(page, `${sufijo}-detalle-checador`);
      }
    }
    assert.equal(await page.locator("#panel-emp-contactos [data-contacto]").count(), 1, `detalle ${sufijo}: contactos`);
    // «Editar» lleva a la página de edición.
    if (!movil) {
      await page.locator("[data-vista='detalle-empleado'] [role=toolbar] [data-accion='editar']").click();
      await page.waitForURL(/\/panel\/empleados\/16\/editar$/, { timeout: 30000 });
    }

    assert.deepEqual(errores.filter((m) => !/ResizeObserver|hydrat/i.test(m)), [], `errores en la página (${sufijo})`);
    await ctx.close();
    console.log(`✔ ${sufijo}: alta por pestañas en página (errores, salto de pestaña, conserva valores, + Crear), POST y PUT iguales a los de antes, edición y detalle con avisos, estilo ADAMIA sin desborde`);
  }
  ok = true;
} finally {
  await browser.close();
  cerrar();
}
if (!ok) process.exit(1);
