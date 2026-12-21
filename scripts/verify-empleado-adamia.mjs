// Verificación en navegador de EMPLEADOS en el ESTILO ADAMIA (29/11/2026, el mismo molde que Contratos y Permisos).
// Backend SIMULADO con datos de demostración (scripts/lib/empleado-simulado.mjs; nada sale a internet), a 1920, 1366 y
// 390 px (ANCHOS=…). Revisa:
//   · la lista lleva «Nuevo empleado» a /panel/empleados/nuevo?empresa= y el renglón al detalle /panel/empleados/[id];
//   · alta en PÁGINA COMPLETA por PESTAÑAS (01/12/2026, estándar de editar; docs/estandar-editar.md): página blanca,
//     encabezado «← Empleados / Nuevo» con título Outfit 28/22, secciones PLANAS (sin fondo, título 15 px en 700, sin
//     ícono), campos en caja de 36 px (borde slate-200, radio 12, letra 13 px; 16 en celular), «Guardar y ver empleado»
//     azul de 36 px siempre a la vista y Cancelar blanco con contorno;
//   · guardar vacío: errores en ROJO (borde rojo), aviso arriba, círculo rojo en cada pestaña con errores y se queda en la
//     primera con error; con lo de Personal lleno, SALTA a Trabajo (la primera con error) y la marca;
//   · cambiar de pestaña CONSERVA lo capturado;
//   · catálogos con buscador (sin acentos) y «+ Crear» en ventana chica (POST con { nombre, id_empresa }, queda elegido);
//   · alta completa → «Guardar y ver empleado» → el POST multipart es IGUAL al de la ficha anterior
//     (scripts/fixtures/empleado-payload-antes.json, capturado con el código de antes) → detalle del nuevo;
//   · edición: abre con los valores guardados, el PUT es IGUAL al de antes y lleva al detalle; al volver a editar, las
//     otras pestañas conservan sus valores;
//   · lista (01/12/2026, estándar de acciones): Editar, Cambiar contraseña y Dar de baja a la vista (íconos de 32 px, azul /
//     rojo), columna fija a la derecha; sus ventanas no abren la ficha y el lápiz lleva a la edición;
//   · ficha (01/12/2026, estándar de fichas; docs/estandar-fichas.md): encabezado («← Empleados / Nombre», Outfit 28/22,
//     estado, puesto, Dar de baja y Editar de 36 px, «⋯» con Credencial y QR y Cambiar contraseña), franja de datos (2
//     columnas en celular), avisos (RFC/CURP/NSS, sin rostro, contrato por vencer) con su enlace, pestañas con punto ámbar,
//     secciones planas con Campo de 13 px (01/12/2026: etiqueta en negritas slate-900, valor slate-900, «Sin capturar») y contactos en tabla;
//   · reglas de diseño del estándar de editar (scripts/lib/reglasDiseno.mjs, { estandar: true }) en cada pestaña del alta
//     y en la edición; en la ficha, las del
//     estándar (revisarEstandar); sin desborde (en 390 las pestañas se desplazan a lo ancho dentro de su fila).
// Uso (después de «NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build»):
//   CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-empleado-adamia.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";
import { minimos, revisarDiseno } from "./lib/reglasDiseno.mjs";
import { RH, backendEmpleados, comoObjeto } from "./lib/empleado-simulado.mjs";

const OUT = process.env.CAPTURAS || null;
const ANTES = JSON.parse(readFileSync(new URL("./fixtures/empleado-payload-antes.json", import.meta.url), "utf8"));
// (01/12/2026) La barra de guardar solo se fija abajo cuando el formulario no cabe en la pantalla (BarraFijaFicha): para la
// captura de página completa, la ventana toma el alto de la página y la barra queda en su lugar, después del último campo.
const captura = async (page, nombre) => {
  if (!OUT) return;
  const v = page.viewportSize();
  const alto = await page.evaluate(() => document.documentElement.scrollHeight);
  if (alto > v.height) { await page.setViewportSize({ width: v.width, height: alto }); await dormir(300); }
  await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true });
  if (alto > v.height) { await page.setViewportSize(v); await dormir(200); }
};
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
const estilo = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { fondo: s.backgroundColor, color: s.color, alto: el.getBoundingClientRect().height, letra: s.fontSize, peso: s.fontWeight, familia: s.fontFamily }; });
const lineaDe = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { arriba: s.borderTopWidth, abajo: s.borderBottomWidth, colorAbajo: s.borderBottomColor, fondo: s.backgroundColor, radio: s.borderTopLeftRadius, sombra: s.boxShadow, alto: el.getBoundingClientRect().height }; });
const ROJO_ICONO = "oklch(0.637 0.237 25.331)"; // text-red-500 de los íconos de acción (Acciones.jsx; Tailwind 4 en oklch)
// (01/12/2026, aprobado por el dueño: en fichas y formularios todo el texto negro) Etiqueta en negritas y valor slate-900.
const NEGRO = "oklch(0.208 0.042 265.755)"; // slate-900 (Tailwind 4 en oklch)
const botonCaja = (loc) => loc.evaluate((el) => { const b = el.getBoundingClientRect(); return { ancho: Math.round(b.width), alto: Math.round(b.height), color: getComputedStyle(el).color }; });
/** Campo del estándar de fichas: etiqueta y valor de 13 px (etiqueta en negritas slate-900, valor slate-900). */
async function revisarCampo(loc, donde) {
  const [dt, dd] = await Promise.all([estilo(loc.locator("dt")), loc.locator("dd").evaluate((el) => ({ letra: getComputedStyle(el).fontSize, color: getComputedStyle(el).color }))]);
  assert.deepEqual([dt.letra, dd.letra], ["13px", "13px"], `${donde}: etiqueta y valor de 13 px`);
  assert.equal(await loc.locator("dt").evaluate((el) => getComputedStyle(el).color), NEGRO, `${donde}: etiqueta slate-900`);
  assert.equal(dt.peso, "600", `${donde}: etiqueta en negritas`);
  assert.equal(dd.color, NEGRO, `${donde}: valor slate-900`);
}
/**
 * Reglas del estándar de fichas en la ficha (la página o un panel): todos los Campo en 13 px; títulos de sección de 15 px
 * en 700; botones de ícono de 32 px; sin radios grandes (rounded-3xl, tarjetas dentro de tarjetas) ni números grandes.
 */
async function revisarEstandar(page, donde, raiz = "[data-vista='detalle-empleado']") {
  const r = await page.evaluate((raiz) => {
    const el = document.querySelector(raiz);
    const visible = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== "hidden"; };
    const malos = [];
    for (const dl of el.querySelectorAll("dl")) {
      if (!visible(dl)) continue;
      for (const x of dl.querySelectorAll(":scope > div > dt, :scope > div > dd, :scope > a > dt, :scope > a > dd, :scope > button > dt, :scope > button > dd")) {
        if (getComputedStyle(x).fontSize !== "13px") malos.push(`campo ${getComputedStyle(x).fontSize} «${x.textContent.trim().slice(0, 30)}»`);
      }
    }
    for (const h of el.querySelectorAll("section > div > h2")) {
      const s = getComputedStyle(h);
      if (visible(h) && (s.fontSize !== "15px" || s.fontWeight !== "700")) malos.push(`título de sección ${s.fontSize}/${s.fontWeight} «${h.textContent.trim()}»`);
    }
    for (const b of el.querySelectorAll("button[aria-label][title]")) {
      if (!visible(b) || b.textContent.trim()) continue;
      const c = b.getBoundingClientRect();
      // (16/12/2026, regla 6) Bajo md (768) los botones de ícono miden 44 px.
      const icono = window.innerWidth < 768 ? 44 : 32;
      if (b.closest("td") && (Math.round(c.width) !== icono || Math.round(c.height) !== icono)) malos.push(`ícono ${Math.round(c.width)}×${Math.round(c.height)} «${b.getAttribute("aria-label")}»`);
    }
    for (const e of el.querySelectorAll("*")) {
      if (!visible(e)) continue;
      const s = getComputedStyle(e);
      const caja = e.getBoundingClientRect();
      // Radios grandes de tarjeta (rounded-3xl = 24 px); los círculos y píldoras (rounded-full) no cuentan.
      if (parseFloat(s.borderTopLeftRadius) >= 24 && parseFloat(s.borderTopLeftRadius) < Math.min(caja.width, caja.height) / 2) malos.push(`radio ${s.borderTopLeftRadius} ${e.tagName}.${String(e.className).slice(0, 40)}`);
      if (e.closest("dl > div, dl > a, dl > button") && parseFloat(s.fontSize) > 13 && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) malos.push(`número grande ${s.fontSize} «${e.textContent.trim().slice(0, 30)}»`);
    }
    return malos;
  }, raiz);
  assert.deepEqual(r, [], `${donde}: estándar de fichas`);
}
const esperar = async (cond, ms = 15000) => { for (let t = 0; t < ms; t += 150) { if (cond()) return true; await dormir(150); } return false; };

/** Sin desborde horizontal de la página (las pestañas se desplazan dentro de su fila). */
async function sinDesborde(page, donde) {
  const r = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, ventana: window.innerWidth }));
  assert.ok(r.doc <= r.ventana + 1, `${donde}: desborde horizontal (${r.doc} > ${r.ventana})`);
}

/** Estándar de editar (01/12/2026; docs/estandar-editar.md) en la página del formulario. */
async function revisarPagina(page, movil, donde, { editar = false } = {}) {
  assert.equal((await estilo(page.locator(VISTA))).fondo, BLANCO, `${donde}: página blanca`);
  const enc = page.locator(`${VISTA} [data-encabezado-formulario]`);
  assert.equal((await estilo(enc)).fondo, "rgba(0, 0, 0, 0)", `${donde}: encabezado sin franja`);
  assert.match(await enc.locator("nav[aria-label=Ruta]").innerText(), editar ? /Empleados\s*\/\s*\S/ : /Empleados\s*\/\s*Nuevo/, `${donde}: «← Empleados / …»`);
  const h1 = await estilo(enc.locator("h1"));
  assert.deepEqual([h1.letra, /outfit/i.test(h1.familia)], [movil ? "22px" : "28px", true], `${donde}: título Outfit de 28/22`);
  assert.equal(await enc.locator("h1").innerText(), editar ? "Editar empleado" : "Empleado nuevo", `${donde}: título`);
  const sec = await page.locator(`${VISTA} [data-panel-ficha]:not([hidden]) [data-seccion-ficha]`).first().evaluate((el) => {
    const s = getComputedStyle(el); const h = getComputedStyle(el.querySelector("h2"));
    return [s.backgroundColor, s.borderTopLeftRadius, h.fontSize, h.fontWeight, Boolean(el.querySelector("[data-icono-seccion]"))];
  });
  assert.deepEqual(sec, ["rgba(0, 0, 0, 0)", "0px", "15px", "700", false], `${donde}: sección plana con título de 15 px`);
  // «Guardar y ver empleado» azul de 36 px, a la vista (barra fija), y Cancelar blanco con contorno.
  const m = minimos(movil, { estandar: true });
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
    // Campo en caja (estándar de editar): borde de 1 px slate-200, radio 12, fondo blanco, 36 px, letra 13 (16 en celular).
    const caja = await lineaDe(campo(page, "nombre"));
    const letraCampo = await campo(page, "nombre").evaluate((el) => getComputedStyle(el).fontSize);
    // (01/12/2026, maqueta «versión A») Campo «en línea»: sin caja, solo una línea #cbd5e1 abajo, fondo transparente, 36 px.
    assert.deepEqual([caja.arriba, caja.abajo, caja.colorAbajo, caja.fondo, caja.radio, Math.round(caja.alto), letraCampo], ["0px", "1px", "rgb(203, 213, 225)", "rgba(0, 0, 0, 0)", "0px", 36, movil ? "16px" : "13px"], `alta ${sufijo}: campo en línea de 36 px`);
    assert.ok(await page.locator(`${VISTA} [data-variante='linea']:visible`).count() > 3, `alta ${sufijo}: los campos van «en línea»`);
    const etiquetaNombre = await page.locator(`${VISTA} [data-slot='form-label']`).first().evaluate((el) => [getComputedStyle(el).fontSize, getComputedStyle(el).fontWeight, getComputedStyle(el).color]);
    assert.deepEqual(etiquetaNombre, ["13px", "600", NEGRO], `alta ${sufijo}: etiqueta de 13 px en negritas, negra`);
    assert.deepEqual(await page.locator("[data-pestanas-ficha] [role=tab]").allInnerTexts(), ["Personal", "Trabajo", "Checador y acceso", "Pago"], `alta ${sufijo}: pestañas`);
    if (movil) {
      const fila = await page.locator("[data-pestanas-ficha]").evaluate((el) => ({ desplaza: el.scrollWidth > el.clientWidth, ancho: el.getBoundingClientRect().right }));
      assert.ok(fila.desplaza, "390: las pestañas se desplazan a lo ancho");
      assert.ok(fila.ancho <= ancho + 1, "390: la fila de pestañas no se sale de la pantalla");
    }
    for (const p of ["personal", "trabajo", "checador", "pago"]) {
      await irA(page, p, movil);
      await revisarDiseno(page, movil, `alta · ${p} ${sufijo}`, VISTA, { estandar: true });
      await sinDesborde(page, `alta · ${p} ${sufijo}`);
      if (p !== "personal") await captura(page, `${sufijo}-alta-${p}`);
      // (01/12/2026, homologación) La hoja mide lo que el formulario: si cabe en la pantalla, la barra de guardar va justo
      // al final de la hoja (no fija abajo de la ventana); si no cabe, se fija abajo para seguir a la vista.
      const hoja = await page.evaluate(() => {
        const h = document.querySelector("[data-hoja-panel]").getBoundingClientRect();
        const b = document.querySelector("[data-barra-formulario]").getBoundingClientRect();
        return { fija: Boolean(document.querySelector("[data-barra-fija-activa]")), doc: document.documentElement.scrollHeight, alto: innerHeight, hojaAbajo: h.bottom, barraAbajo: b.bottom };
      });
      // La hoja cabe en la ventana (aunque el documento mida unos px más por el margen gris de abajo): barra en su lugar.
      if (hoja.doc <= hoja.alto + 1 || (!hoja.fija && hoja.hojaAbajo <= hoja.alto + 1)) {
        assert.ok(!hoja.fija && hoja.hojaAbajo - hoja.barraAbajo < 30, `alta · ${p} ${sufijo}: la barra queda al final de la hoja ${JSON.stringify(hoja)}`);
      } else assert.ok(hoja.fija, `alta · ${p} ${sufijo}: formulario más alto que la pantalla, la barra se fija abajo ${JSON.stringify(hoja)}`);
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
    // Con error: línea roja de 2 px (1 px de borde + 1 px de sombra interior, para que el campo no brinque).
    assert.deepEqual([roja.colorAbajo, roja.abajo, /inset/.test(roja.sombra)], [ROJO, "1px", true], `vacío ${sufijo}: línea roja de 2 px`);
    // (01/12/2026) El círculo de la pestaña (PestanasFicha homologada) es bg-red-600 de Tailwind 4, en oklch.
    assert.equal((await estilo(page.locator('[data-error-pestana="trabajo"]'))).fondo, "oklch(0.577 0.245 27.325)", `vacío ${sufijo}: círculo rojo`);
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("name")), "nombre", `vacío ${sufijo}: el foco va al primer campo con error`);
    await captura(page, `${sufijo}-alta-errores`);
    await revisarDiseno(page, movil, `alta con errores ${sufijo}`, VISTA, { estandar: true });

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
      await revisarDiseno(page, movil, `ventana crear puesto ${sufijo}`, "[role=dialog]", { estandar: true });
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
    await tocar(page, page.getByRole("radio", { name: /Turno existente/ }), movil);
    await elegirLista(page, page.locator("#ficha-turno"), "Matutino", movil);
    await dormir(800);
    await captura(page, `${sufijo}-alta-trabajo-turno`);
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
    assert.equal(await page.locator("[data-encabezado-empleado] p").first().innerText(), "Cajera", `alta ${sufijo}: puesto en el encabezado`);
    await tocar(page, page.locator(`[data-pestanas-empleado] [data-pestana="organizacion"]`), movil);
    assert.equal(await page.locator("#panel-emp-organizacion [data-dato='puesto'] dd").innerText(), "Cajera");

    // 7. Edición: abre con lo guardado; el PUT es igual al de antes y lleva al detalle.
    await page.goto(base + "/panel/empleados/15/editar", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => document.querySelector('#formulario-empleado [name="nombre"]')?.value === "Persona", null, { timeout: 60000 });
    await dormir(1200);
    for (const [n, v] of [["apellido_paterno", "Uno"], ["correo", "uno@demo.mx"], ["curp", "UNDP900502MDFRRR09"], ["fecha_nacimiento", "1990-05-02"]]) {
      assert.equal(await campo(page, n).inputValue(), v, `editar ${sufijo}: ${n} conserva su valor`);
    }
    assert.equal(await lista(page, "estado_civil").getAttribute("data-valor"), "Soltera", `editar ${sufijo}: estado civil`);
    await revisarPagina(page, movil, `editar ${sufijo}`, { editar: true });
    await revisarDiseno(page, movil, `editar ${sufijo}`, VISTA, { estandar: true });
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
    await revisarDiseno(page, movil, `editar · trabajo ${sufijo}`, VISTA, { estandar: true });
    await sinDesborde(page, `editar · trabajo ${sufijo}`);
    await irA(page, "pago", movil);
    assert.equal(await lista(page, "banco").getAttribute("data-valor"), "BBVA", `editar ${sufijo}: banco`);
    assert.equal(await campo(page, "numero_cuenta").inputValue(), "012345678901234567", `editar ${sufijo}: cuenta`);
    await revisarDiseno(page, movil, `editar · pago ${sufijo}`, VISTA, { estandar: true });
    await irA(page, "checador", movil);
    await revisarDiseno(page, movil, `editar · checador ${sufijo}`, VISTA, { estandar: true });
    await sinDesborde(page, `editar · checador ${sufijo}`);
    await captura(page, `${sufijo}-editar-checador`);
    // Cancelar sin cambios regresa al detalle.
    await tocar(page, page.locator("[data-barra-formulario]").getByRole("button", { name: "Cancelar" }), movil);
    await page.waitForURL(/\/panel\/empleados\/15$/, { timeout: 30000 });

    // 8. Lista: acciones de renglón a la vista (estándar de acciones: íconos de 32 px, azul / rojo / verde), columna de
    //    acciones fija a la derecha; sus ventanas se abren sin llevar a la ficha. Luego el renglón → detalle de Persona Dos.
    await page.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });
    const renglon = movil ? page.getByText("Persona Dos Demo").first() : page.getByRole("cell", { name: /Dos Demo/ }).first();
    await renglon.waitFor({ timeout: 60000 });
    if (!movil) {
      const fila = page.getByRole("row", { name: /Dos Demo/ }).first();
      const accionesFila = fila.locator("td").last();
      assert.equal(await accionesFila.evaluate((el) => [getComputedStyle(el).position, getComputedStyle(el).right].join(" ")), "sticky 0px", `lista ${sufijo}: acciones fijas a la derecha`);
      assert.deepEqual(await accionesFila.locator("button").evaluateAll((els) => els.map((b) => b.getAttribute("aria-label"))), ["Editar", "Cambiar contraseña", "Dar de baja"], `lista ${sufijo}: acciones a la vista`);
      for (const [nombre, color] of [["Editar", AZUL], ["Cambiar contraseña", AZUL], ["Dar de baja", ROJO_ICONO]]) {
        const b = await botonCaja(accionesFila.getByRole("button", { name: nombre, exact: true }));
        assert.deepEqual([b.ancho, b.alto, b.color], ancho < 768 ? [44, 44, color] : [32, 32, color], `lista ${sufijo}: «${nombre}» de 32 px en su color`);
      }
      assert.equal(await page.locator("table [aria-label='Más acciones']").count(), 0, `lista ${sufijo}: sin menú «⋯» (todo cabe a la vista)`);
      // Cambiar contraseña y Dar de baja abren su ventana y NO abren la ficha.
      await accionesFila.getByRole("button", { name: "Cambiar contraseña", exact: true }).click();
      await page.getByRole("dialog", { name: "Cambiar contraseña" }).waitFor();
      await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
      await page.getByRole("dialog").waitFor({ state: "detached" });
      await accionesFila.getByRole("button", { name: "Dar de baja", exact: true }).click();
      await page.getByRole("dialog", { name: /dar de baja a este empleado/ }).waitFor();
      // (19/12/2026) Avisa del préstamo con saldo y lleva a él.
      const avisoPrestamo = page.getByRole("dialog").locator("[data-aviso-prestamo]");
      await avisoPrestamo.waitFor({ timeout: 15000 });
      assert.match(await avisoPrestamo.innerText(), /Tiene un préstamo con saldo de \$750\.00/, `lista ${sufijo}: aviso del préstamo`);
      assert.equal(await avisoPrestamo.getByRole("link", { name: "Ver préstamo P-5" }).getAttribute("href"), "/panel/nomina/prestamos/5");
      await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
      await page.getByRole("dialog").waitFor({ state: "detached" });
      assert.equal(new URL(page.url()).pathname, "/panel/empleados", `lista ${sufijo}: las ventanas no abren la ficha`);
      assert.equal(back.registro.puts.length, 1, `lista ${sufijo}: cancelar la baja no guarda nada`);
      // El lápiz lleva a la edición.
      await accionesFila.getByRole("button", { name: "Editar", exact: true }).click();
      await page.waitForURL(/\/panel\/empleados\/16\/editar$/, { timeout: 30000 });
      await page.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });
      await renglon.waitFor({ timeout: 60000 });
    }
    await tocar(page, renglon, movil);
    await page.waitForURL(/\/panel\/empleados\/16$/, { timeout: 30000 });

    // 9. Ficha (estándar de fichas): encabezado, franja, avisos, pestañas y secciones con Campo de 13 px.
    await page.locator("[data-avisos-empleado]").waitFor({ timeout: 30000 });
    await page.locator("[data-aviso='contrato']").waitFor({ timeout: 15000 });
    assert.deepEqual(await page.locator("[data-aviso]").evaluateAll((els) => els.map((e) => e.dataset.aviso)), ["fiscales", "rostro", "contrato"], `detalle ${sufijo}: avisos`);
    assert.match(await page.locator("[data-aviso='fiscales']").innerText(), /Faltan datos fiscales: RFC, CURP, NSS/);
    assert.match(await page.locator("[data-aviso='contrato']").innerText(), /El contrato vence en 20 días/);
    assert.equal(await page.locator("[data-aviso='fiscales'] a").getAttribute("href"), "/panel/empleados/16/editar?pestana=personal");
    assert.equal(await page.locator("[data-aviso='rostro'] a").getAttribute("href"), "/panel/empleados/16/editar?pestana=checador");
    assert.equal(await page.locator("[data-aviso='contrato'] a").getAttribute("href"), "/panel/contratos/41");
    // Encabezado: «← Empleados / Nombre», título Outfit 28 / 22, estado, puesto; Dar de baja y Editar (36 px) a la vista.
    const enc = page.locator("[data-encabezado-empleado]");
    assert.equal(await enc.locator("nav a").getAttribute("href"), "/panel/empleados", `detalle ${sufijo}: regresar a Empleados`);
    assert.match(await enc.locator("nav").innerText(), /Empleados\s*\/\s*Persona Dos Demo/, `detalle ${sufijo}: migas`);
    assert.equal(await enc.locator("h1").innerText(), "Persona Dos Demo");
    const h1d = await estilo(enc.locator("h1"));
    assert.deepEqual([h1d.letra, /outfit/i.test(h1d.familia)], [movil ? "22px" : "28px", true], `detalle ${sufijo}: título Outfit de 28 / 22`);
    assert.equal(await enc.locator("[data-estado]").innerText(), "Activo", `detalle ${sufijo}: estado`);
    assert.equal((await estilo(enc.locator("[data-estado]"))).fondo, "oklch(0.962 0.044 156.743)" /* bg-green-100 de Tailwind 4 */, `detalle ${sufijo}: Activo en verde`);
    assert.ok(await enc.getByText("Almacenista", { exact: true }).isVisible(), `detalle ${sufijo}: subtítulo = puesto`);
    const editar = await estilo(enc.locator("[data-accion='editar']"));
    assert.deepEqual([Math.round(editar.alto), editar.fondo, editar.letra], [ancho < 768 ? 44 : 36, AZUL, "13px"], `detalle ${sufijo}: Editar azul de 36 px`);
    const baja = enc.locator("[data-accion='baja']");
    const eb = await estilo(baja);
    assert.deepEqual([Math.round(eb.alto), eb.letra, eb.color], [ancho < 768 ? 44 : 36, "13px", "oklch(0.577 0.245 27.325)" /* text-red-600 de Tailwind 4 */], `detalle ${sufijo}: Dar de baja rojo de 36 px`);
    // Dar de baja abre su ventana (sin guardar al cancelar).
    await tocar(page, baja, movil);
    await page.getByRole("dialog", { name: /dar de baja a este empleado/ }).waitFor();
    await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    // «⋯»: Credencial y QR, Cambiar contraseña; cada una abre su ventana.
    const menuFicha = async () => { await tocar(page, enc.getByRole("button", { name: "Más acciones" }), movil); await page.getByRole("menu").waitFor(); };
    await menuFicha();
    assert.deepEqual(await page.getByRole("menuitem").allInnerTexts(), ["Credencial y QR", "Cambiar contraseña"], `detalle ${sufijo}: menú «⋯»`);
    await page.getByRole("menuitem", { name: "Credencial y QR" }).click();
    await page.getByRole("dialog", { name: "Credencial y QR" }).waitFor();
    // Esc cuando el «⋯» ya se cerró y la ventana terminó de abrir (sus animaciones), como lo haría una persona.
    await page.getByRole("menu").waitFor({ state: "detached" });
    await page.waitForFunction(() => document.getAnimations().length === 0, null, { timeout: 5000 });
    await page.keyboard.press("Escape");
    await page.getByRole("dialog").waitFor({ state: "detached" });
    assert.equal(await page.locator("[data-boton-credencial]").count(), 0, `detalle ${sufijo}: sin botón de credencial escondido`);
    await menuFicha();
    await page.getByRole("menuitem", { name: "Cambiar contraseña" }).click();
    await page.getByRole("dialog", { name: "Cambiar contraseña" }).waitFor();
    await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
    assert.equal(back.registro.puts.length, 1, `detalle ${sufijo}: las ventanas canceladas no guardan nada`);
    // Franja de datos clave (2 columnas en celular).
    const franja = page.locator("[data-franja-empleado]");
    const dato = (d) => franja.locator(`[data-dato='${d}'] dd`).innerText();
    assert.deepEqual([await dato("numero"), await dato("departamento"), await dato("unidad"), await dato("jefe")], ["5678", "Almacén", "Sucursal Centro", "Sin jefe directo"], `detalle ${sufijo}: franja`);
    assert.ok((await dato("ingreso")).length > 0, `detalle ${sufijo}: franja · ingreso`);
    await revisarCampo(franja.locator("[data-dato='numero']"), `detalle ${sufijo}: franja`);
    if (movil) assert.equal(await franja.evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(" ").length), 2, "390: franja en 2 columnas");
    // Pestañas: punto ámbar donde faltan datos (Datos personales por RFC/CURP/NSS; Checador por el rostro).
    const tabs = page.locator("[data-pestanas-empleado] [role=tab]");
    assert.deepEqual(await tabs.allInnerTexts(), ["Datos personales", "Organización", "Jornada", "Nómina y pago", "Contactos de emergencia", "Checador y rostro", "Documentos"], `detalle ${sufijo}: pestañas`);
    assert.deepEqual(await tabs.evaluateAll((els) => els.filter((b) => b.querySelector("[aria-label='con pendientes']")).map((b) => b.dataset.pestana)), ["personales", "checador"], `detalle ${sufijo}: punto ámbar`);
    if (movil) {
      const fila = await page.locator("[data-pestanas-empleado] [role=tablist]").evaluate((el) => ({ desplaza: el.scrollWidth > el.clientWidth, ancho: el.getBoundingClientRect().right }));
      assert.ok(fila.desplaza, "390: las pestañas de la ficha se desplazan a lo ancho");
      assert.ok(fila.ancho <= ancho + 1, "390: la fila de pestañas no se sale de la pantalla");
    }
    await dormir(600);
    await captura(page, `${sufijo}-detalle`);
    await revisarEstandar(page, `detalle ${sufijo}`);
    // Datos personales (abierta): «Sin capturar» en lo que falta y «✎ Editar» a su sección.
    const personales = page.locator("#panel-emp-personales [data-seccion='personales']");
    for (const d of ["curp", "rfc", "nss"]) assert.equal(await personales.locator(`[data-dato='${d}'] dd`).innerText(), "Sin capturar", `detalle ${sufijo}: ${d} sin capturar`);
    assert.equal(await personales.locator("[data-dato='correo'] dd").innerText(), "dos@demo.mx");
    await revisarCampo(personales.locator("[data-dato='correo']"), `detalle ${sufijo}: Campo`);
    assert.equal(await personales.getByRole("link", { name: "Editar" }).getAttribute("href"), "/panel/empleados/16/editar?pestana=personal");
    for (const p of ["organizacion", "jornada", "pago", "contactos", "checador", "documentos", "personales"]) {
      await tocar(page, page.locator(`[data-pestanas-empleado] [data-pestana="${p}"]`), movil);
      await page.locator(`#panel-emp-${p}:not([hidden])`).waitFor();
      await dormir(500);
      await sinDesborde(page, `detalle · ${p} ${sufijo}`);
      // (01/12/2026) Documentos (PanelEmpleadoDocumentos) ya sigue el estándar: sección plana, FranjaDatos y tabla estándar.
      await revisarEstandar(page, `detalle · ${p} ${sufijo}`, `#panel-emp-${p}`);
      if (p === "organizacion") {
        assert.equal(await page.locator("#panel-emp-organizacion [data-dato='puesto'] dd").innerText(), "Almacenista", `detalle ${sufijo}: puesto`);
        assert.equal(await page.locator("#panel-emp-organizacion [data-seccion='organizacion']").getByRole("link", { name: "Editar" }).getAttribute("href"), "/panel/empleados/16/editar?pestana=trabajo");
      }
      if (p === "pago") {
        // Sueldo del contrato en 13 px (semibold), no en número grande; «Ver contrato»; bonos en la misma pestaña.
        const sueldo = page.locator("#panel-emp-pago [data-dato='sueldo']");
        assert.ok((await sueldo.locator("dd").innerText()).startsWith("$6,000.00"), `detalle ${sufijo}: sueldo del contrato`);
        await revisarCampo(sueldo, `detalle ${sufijo}: sueldo`);
        assert.equal(await page.locator("#panel-emp-pago").getByRole("link", { name: /Ver contrato/ }).getAttribute("href"), "/panel/contratos/41");
        assert.equal(await page.locator("#panel-emp-pago [data-seccion='bonos']").count(), 1, `detalle ${sufijo}: bonos y descuentos`);
      }
      if (p === "checador") {
        // RH nunca ve el PIN: la sección de firma y PIN no muestra números de PIN.
        assert.equal(await page.locator("[data-firma-pin-rh]").count(), 1, `detalle ${sufijo}: firma y PIN`);
        assert.equal(await page.locator("#panel-emp-checador [data-rostro-estado]").innerText(), "Sin rostro", `detalle ${sufijo}: sin rostro`);
        await captura(page, `${sufijo}-detalle-checador`);
      }
      if (p === "contactos") {
        // Contactos en tabla con las clases de las listas y AccionesFila (Editar, Eliminar de 32 px).
        assert.equal(await page.locator("#panel-emp-contactos [data-contacto]").count(), 1, `detalle ${sufijo}: contactos`);
        assert.equal(await page.locator("#panel-emp-contactos [data-contacto] td").first().innerText().then((t) => t.includes("Contacto Demo")), true);
        for (const [nombre, color] of [["Editar", AZUL], ["Eliminar", ROJO_ICONO]]) {
          const b = await botonCaja(page.locator("#panel-emp-contactos [data-contacto]").getByRole("button", { name: nombre, exact: true }));
          assert.deepEqual([b.ancho, b.alto, b.color], ancho < 768 ? [44, 44, color] : [32, 32, color], `detalle ${sufijo}: contacto «${nombre}» de 32 px`);
        }
        assert.ok(await page.locator("#panel-emp-contactos [data-accion='agregar-contacto']").isVisible(), `detalle ${sufijo}: agregar contacto`);
      }
    }
    // «Editar» lleva a la página de edición.
    await tocar(page, enc.locator("[data-accion='editar']"), movil);
    await page.waitForURL(/\/panel\/empleados\/16\/editar$/, { timeout: 30000 });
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
