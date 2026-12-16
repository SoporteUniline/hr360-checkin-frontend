// Verificación en navegador del ESTÁNDAR DE EDITAR / CREAR (01/12/2026; docs/estandar-editar.md) con el backend SIMULADO
// y datos de demostración, a 1440 y a 390 px. En cada formulario revisa:
//   · botones de 36 px y letra de 13 px (BotonTexto en la barra, <Button> con los tokens del estándar en la ventana);
//     campos en caja de 36 px (borde slate-200, radio 12, letra de 13; 16 en celular);
//   · Guardar en azul ADAMIA (#2563eb) y Cancelar blanco con contorno slate-200;
//   · encabezado «← Módulo / …» sin franja (EncabezadoFormulario) con título Outfit de 28 / 22;
//   · secciones planas (sin fondo, sin ícono) con título de 15 px en 700;
//   · las reglas de scripts/lib/reglasDiseno.mjs con { estandar: true } (letra ≥ 12, botones y campos de 36, sin
//     degradados ni desborde horizontal);
//   · la ventana chica (crear puesto) NO se cierra al hacer clic afuera (sí con Esc, Cancelar o la X).
// Páginas: contrato nuevo y editar (una sola hoja, sin índice ni resumen), alta de empleado y la ventana «Nuevo puesto».
// El permiso y el acta en página se revisan con las mismas reglas en scripts/verify-permiso-acta-pagina.mjs.
//
// Uso (después de «NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build»):
//   CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-diseno.mjs
//   ETAPA=antes → solo toma las capturas (sirve para comparar antes y después de un cambio de diseño); no revisa nada.
//   ANCHOS=1920,1366,390 → otros anchos (por omisión 1440 y 390). Los menores de 1024 px se revisan como celular.
import assert from "node:assert/strict";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";
import { minimos, revisarDiseno } from "./lib/reglasDiseno.mjs";

const OUT = process.env.CAPTURAS || null;
const SOLO_CAPTURAS = process.env.ETAPA === "antes";
const PREFIJO = SOLO_CAPTURAS ? "antes" : "despues";
const captura = async (page, nombre) => { if (OUT) await page.screenshot({ path: `${OUT}/${PREFIJO}-${nombre}.png`, fullPage: true }); };

const ZONA = "America/Mexico_City";
const EMPRESA = [{ id_empresa: 7, nombre: "Comercializadora Demo", zona_horaria: ZONA }];
const RH = { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Usuario", apellido_paterno: "Demo", correo: "rh@demo.mx", id_empresa: 7, empresas: [7], empresas_detalle: EMPRESA, zona_horaria: ZONA };
const PERSONAS = [
  { id_empleado: 15, id_empresa: 7, nombre: "Persona", apellido_paterno: "Uno", apellido_materno: "Demo", puesto: "Cajera", departamento: "Ventas", fecha_ingreso: "2024-03-01", estado: "Activo", correo: "uno@demo.mx" },
  { id_empleado: 16, id_empresa: 7, nombre: "Persona", apellido_paterno: "Dos", apellido_materno: "Demo", puesto: "Almacenista", departamento: "Almacén", fecha_ingreso: "2025-02-01", estado: "Activo", correo: "dos@demo.mx" },
];
// Un contrato vigente para «editar» (datos de demostración; el detalle como lo manda GET /contratos/:id/detalle).
const CONTRATO = {
  id: 41, id_contrato: 41, folio: "CT-2026-0041", id_empresa: 7, id_empleado: 15, nombre_empleado: "Persona Uno Demo", empresa: "Comercializadora Demo",
  puesto: "Cajera", departamento: "Ventas", lugar_trabajo: "Sucursal Centro", tipo_contrato: "indefinido", estatus: "activo", fecha_inicio: "2025-01-10",
  fecha_fin: null, salario_base: 6000, periodicidad_pago: "Quincenal", moneda: "MXN", tipo_jornada: "Diurna", horas_semanales: 48,
  horario: "Entrada: 08:00 | Salida: 16:00 | Comida: 12:00 - 12:30", modalidad_trabajo: "Presencial", jefe_inmediato_id: null, dias_vacaciones: 12,
  aguinaldo_dias: 15, prima_vacacional: 25, prestaciones_superiores: "Vales de despensa", notas: null, congelado: false, fecha_ingreso: "2024-03-01",
};
const DETALLE = {
  contrato: CONTRATO, vigencia: { dias_para_vencer: null },
  sueldo: { salario_base: 6000, periodicidad_pago: "Quincenal", salario_diario: 400, salario_mensual: 12000, pago: { periodicidad: "Quincenal", monto: 6000 } },
  firma: { empleado: { firmado: false }, empresa: { firmado: false }, solicitud: null }, eventos: [], convenios: [], otros_vigentes: [],
};
const PUESTOS = [{ id_puesto: 1, nombre_puesto: "Cajera", id_empresa: 7, nombre_empresa: "Comercializadora Demo" }, { id_puesto: 2, nombre_puesto: "Almacenista", id_empresa: 7, nombre_empresa: "Comercializadora Demo" }];

function manejar({ ruta, json }) {
  const r = ruta.replace(/^\/checador/, "");
  if (r.startsWith("/empleados/activos")) return json({ data: PERSONAS });
  if (r.startsWith("/empleados/puestos")) return json([{ id: 1, nombre: "Cajera" }, { id: 2, nombre: "Almacenista" }]);
  if (r === "/empleados" || r.startsWith("/empleados?")) return json({ data: PERSONAS, total: PERSONAS.length, page: 1, totalPages: 1 });
  if (r.startsWith("/puestos")) return json({ puestos: PUESTOS, total: PUESTOS.length, page: 1, totalPages: 1 });
  if (ruta.startsWith("/calculos-lft/publico/vacaciones-ley")) return json({ dias: 12, anio_servicio: 1 });
  if (r === "/contratos/41/detalle") return json(DETALLE);
  return undefined;
}

const estilo = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { fondo: s.backgroundColor, borde: s.borderTopColor, ancho: s.borderTopWidth, alto: el.getBoundingClientRect().height, letra: s.fontSize, peso: s.fontWeight }; });
const AZUL = "rgb(37, 99, 235)";
const BLANCO = "rgb(255, 255, 255)";
// slate-200: en oklch si viene de la clase de Tailwind 4 (BotonTexto, campos) o en rgb si viene del token
// --adamia-borde-campo redefinido por TOKENS_ESTANDAR (<Button variant="outline"> de la ventana chica).
const BORDES_CAMPO = ["oklch(0.929 0.013 255.508)", "rgb(226, 232, 240)"];
const ESTANDAR = { estandar: true };

/** Guardar azul y Cancelar blanco con contorno slate-200, los dos de 36 px y 13 px, dentro de `zona`. */
async function revisarBotones(zona, donde, { principal, cancelar = "Cancelar", movil }) {
  await dormir(400); // los botones cambian de color con transición (transition-colors): se lee ya terminado
  const m = minimos(movil, ESTANDAR);
  const p = await estilo(zona.getByRole("button", { name: principal }).first());
  assert.equal(p.fondo, AZUL, `${donde}: «${principal}» en azul ADAMIA`);
  // (16/12/2026, regla 6 de las decisiones definitivas) En celular las piezas estándar (BotonTexto) miden 44 px: ahí se
  // pide «al menos»; en escritorio, la medida exacta.
  const mide = (alto, esperado) => (movil ? Math.round(alto) >= esperado : Math.round(alto) === esperado);
  assert.ok(mide(p.alto, m.principal), `${donde}: «${principal}» de ${m.principal} px${movil ? " o más" : ""} (mide ${p.alto})`);
  assert.deepEqual([p.peso, p.letra], ["600", "13px"], `${donde}: «${principal}» en 600 con letra de 13 px`);
  const c = await estilo(zona.getByRole("button", { name: cancelar }).first());
  assert.deepEqual([c.fondo, BORDES_CAMPO.includes(c.borde), c.ancho], [BLANCO, true, "1px"], `${donde}: «${cancelar}» blanco con contorno slate-200 (${c.borde})`);
  assert.ok(mide(c.alto, m.boton), `${donde}: «${cancelar}» de ${m.boton} px${movil ? " o más" : ""} (mide ${c.alto})`);
}

const { base, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
let ok = false;
try {
  const ANCHOS = (process.env.ANCHOS || "1440,390").split(",").map(Number);
  for (const [ancho, alto, sufijo] of ANCHOS.map((a) => [a, a < 1024 ? 844 : a >= 1600 ? 1080 : 900, String(a)])) {
    const movil = ancho < 1024;
    const { ctx, page } = await contexto(browser, { base, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));

    // 1. Contrato nuevo en UNA SOLA HOJA (28/11/2026): índice a la izquierda, secciones una debajo de otra, resumen a la
    //    derecha, campos «en línea» y la barra con Cancelar y Guardar.
    await page.goto(base + "/panel/contratos/nuevo", { waitUntil: "domcontentloaded" });
    await page.locator("#ct-id_empleado").waitFor({ timeout: 60000 });
    await dormir(600);
    await captura(page, `contrato-nuevo-${sufijo}`);
    if (!SOLO_CAPTURAS) {
      const enc = await estilo(page.locator("[data-encabezado-formulario]"));
      // Encabezado sobre el fondo blanco de la página: «← Contratos / Nuevo» y el título Outfit de 28 (22 en celular).
      assert.equal(enc.fondo, "rgba(0, 0, 0, 0)", "contrato: encabezado sin franja gris");
      assert.match(await page.locator("[data-encabezado-formulario] nav[aria-label=Ruta]").innerText(), /Contratos\s*\/\s*Nuevo/, "contrato: «← Contratos / Nuevo»");
      const h1 = await estilo(page.locator("[data-encabezado-formulario] h1"));
      assert.equal(h1.letra, movil ? "22px" : "28px", "contrato: título de página de 28/22 px");
      assert.match(await page.locator("[data-encabezado-formulario] h1").evaluate((el) => getComputedStyle(el).fontFamily), /outfit/i, "contrato: título en Outfit");
      assert.equal((await estilo(page.locator("[data-vista='formulario-contrato']"))).fondo, BLANCO, "contrato: página blanca");
      // Una sola hoja: las cinco secciones a la vista, sin pestañas ni «Continuar».
      assert.deepEqual(await page.locator("[data-seccion-formulario]").evaluateAll((els) => els.map((e) => e.dataset.panel)), ["persona", "sueldo", "jornada", "prestaciones", "documento"]);
      assert.equal(await page.locator("[data-pasos-pestanas], [data-pasos-movil], [data-accion='continuar'], [data-accion='atras']").count(), 0, "contrato: sin pasos ni Continuar/Atrás");
      // (28/11/2026, estilo ADAMIA) Sin índice ni resumen: solo el formulario a todo lo ancho.
      assert.equal(await page.locator("[data-indice-secciones], [data-indice-compacto], [data-resumen-formulario], [data-resumen-plegable]").count(), 0, `contrato ${sufijo}: sin índice ni resumen`);
      // Sección plana: sin fondo ni radio, sin ícono, título de 15 px en 700; la caja de adentro ya no dibuja nada.
      const sec = await page.locator("[data-seccion-formulario]").first().evaluate((el) => {
        const s = getComputedStyle(el); const h = getComputedStyle(el.querySelector("h2")); const c = getComputedStyle(el.querySelector("[data-caja-blanca]"));
        return [s.backgroundColor, s.borderTopLeftRadius, Boolean(el.querySelector("[data-icono-seccion]")), h.fontSize, h.fontWeight, c.backgroundColor, c.borderTopLeftRadius];
      });
      assert.deepEqual(sec, ["rgba(0, 0, 0, 0)", "0px", false, "15px", "700", "rgba(0, 0, 0, 0)", "0px"], `contrato ${sufijo}: sección plana del estándar`);
      const etiqueta = await estilo(page.locator("[data-campo='ct-salario_base'] label"));
      // (01/12/2026, aprobado por el dueño: en formularios todo el texto negro) Etiqueta en negritas slate-900.
      const colorEtiqueta = await page.locator("[data-campo='ct-salario_base'] label").evaluate((el) => getComputedStyle(el).color);
      assert.deepEqual([etiqueta.letra, etiqueta.peso, colorEtiqueta], ["13px", "600", "oklch(0.208 0.042 265.755)"], "contrato: etiqueta de 13 px en negritas (slate-900)");
      // Campo en caja: borde slate-200 de 1 px, radio 12, fondo blanco, 36 px, letra de 13 (16 en celular).
      const caja = await page.locator("#ct-salario_base").evaluate((el) => { const st = getComputedStyle(el); return { alto: el.getBoundingClientRect().height, letra: st.fontSize, arriba: st.borderTopWidth, abajo: st.borderBottomWidth, color: st.borderBottomColor, fondo: st.backgroundColor, radio: st.borderTopLeftRadius }; });
      assert.deepEqual([Math.round(caja.alto), caja.letra], [36, movil ? "16px" : "13px"], "contrato: campo de 36 px con letra de 13 (16 en celular)");
      // (01/12/2026, maqueta «versión A») Campo «en línea»: sin caja, solo la línea #cbd5e1 abajo, fondo transparente.
      assert.deepEqual([caja.arriba, caja.abajo, caja.color, caja.fondo, caja.radio], ["0px", "1px", "rgb(203, 213, 225)", "rgba(0, 0, 0, 0)", "0px"], "contrato: campo en línea (#cbd5e1 abajo)");
      const barra = page.locator("[data-barra-formulario]");
      await revisarBotones(barra, `contrato ${sufijo}`, { principal: "Guardar y ver contrato", movil });
      await revisarDiseno(page, movil, `contrato nuevo ${sufijo}`, "[data-vista]", ESTANDAR);
      // Grilla que se acomoda al ancho de la TARJETA: 1, 2 o 3 columnas (01/12/2026, homologación: máximo 3, como el estándar).
      const grilla = await page.locator("[data-panel='persona'] [data-caja-blanca] > div").first().evaluate((el) => ({ columnas: getComputedStyle(el).gridTemplateColumns.split(" ").length, ancho: el.closest("[data-caja-blanca]").getBoundingClientRect().width }));
      const esperadas = grilla.ancho >= 672 ? 3 : grilla.ancho >= 416 ? 2 : 1;
      assert.equal(grilla.columnas, esperadas, `contrato ${sufijo}: ${esperadas} columnas con la tarjeta de ${Math.round(grilla.ancho)} px`);
      if (!movil) assert.ok(grilla.columnas >= 2, `contrato ${sufijo}: en escritorio, al menos 2 columnas (${grilla.columnas})`);
      // Guardar vacío: el campo con error lleva el borde rojo y el mensaje debajo (12.5 px).
      await barra.getByRole("button", { name: "Guardar y ver contrato" }).click();
      await page.locator("#ct-salario_base-error").waitFor();
      // El borde cambia con transition-colors: se espera a que termine.
      await page.waitForFunction(() => getComputedStyle(document.querySelector("#ct-salario_base")).borderBottomColor === "rgb(220, 38, 38)", null, { timeout: 3000 }).catch(() => {});
      const conError = await page.locator("#ct-salario_base").evaluate((el) => { const st = getComputedStyle(el); return [st.borderBottomColor, /inset/.test(st.boxShadow)]; });
      assert.deepEqual(conError, ["rgb(220, 38, 38)", true], "con error, la línea en rojo #DC2626 de 2 px");
      assert.equal(await page.locator("#ct-salario_base-error").evaluate((el) => getComputedStyle(el).fontSize), "12.5px", "el error en 12.5 px");
      await captura(page, `contrato-error-${sufijo}`);
      await revisarDiseno(page, movil, `contrato con errores ${sufijo}`, "[data-vista]", ESTANDAR);
    }

    // 1b. Editar un contrato: todas las secciones completas (✓), se guarda con «Guardar cambios»; resumen con el sueldo del servidor.
    await page.goto(base + "/panel/contratos/41/editar", { waitUntil: "domcontentloaded" });
    await page.locator("#ct-puesto").waitFor({ timeout: 60000 });
    await dormir(600);
    await captura(page, `contrato-editar-${sufijo}`);
    if (!SOLO_CAPTURAS) {
      assert.deepEqual(await page.locator("[data-seccion-formulario]").evaluateAll((els) => els.map((e) => [e.querySelector("[data-icono-seccion]") ? "ícono" : "", getComputedStyle(e.querySelector("h2")).fontSize])),
        Array(5).fill(["", "15px"]), "editar: las cinco secciones planas, sin ícono y con título de 15 px");
      assert.equal(await page.locator("[data-encabezado-formulario] h1").innerText(), "Editar contrato", "editar: título «Editar contrato»");
      await revisarBotones(page.locator("[data-barra-formulario]"), `contrato editar ${sufijo}`, { principal: "Guardar y ver contrato", movil });
      await revisarDiseno(page, movil, `contrato editar ${sufijo}`, "[data-vista]", ESTANDAR);
      assert.equal(await page.locator("[data-indice-secciones], [data-resumen-formulario], [data-resumen-plegable]").count(), 0, "editar: sin índice ni resumen");
    }

    // 2. Alta de empleado. (29/11/2026, estilo ADAMIA) Ya no se abre encima de la lista: es la página
    //    /panel/empleados/nuevo, por pestañas, con campos «en línea» y «Guardar y ver empleado» (lo demás del alta, el
    //    payload y el detalle los revisa scripts/verify-empleado-adamia.mjs).
    await page.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });
    await page.getByRole("button", { name: movil ? /^Nuevo$/ : "Nuevo empleado" }).first().click({ timeout: 60000 });
    // Si la lista no tiene una empresa elegida, «Nuevo empleado» pide elegirla: se entra directo a la página de alta.
    if (!(await page.waitForURL(/\/panel\/empleados\/nuevo/, { timeout: 15000 }).then(() => true).catch(() => false))) {
      await page.goto(base + "/panel/empleados/nuevo?empresa=7", { waitUntil: "domcontentloaded" });
    }
    await page.getByRole("tab", { name: "Personal" }).waitFor({ timeout: 60000 });
    await dormir(600);
    await captura(page, `empleado-nuevo-${sufijo}`);
    if (!SOLO_CAPTURAS) {
      const barraEmp = page.locator("[data-barra-formulario]");
      await revisarBotones(barraEmp, `empleado ${sufijo}`, { principal: "Guardar y ver empleado", movil });
      // Títulos: h1 en 800 (EncabezadoFicha), secciones en 700.
      const titulos = await page.locator("[data-vista='formulario-empleado'] :is(h1,h2,h3)").evaluateAll((els) => els.filter((e) => e.offsetWidth).map((e) => getComputedStyle(e).fontWeight));
      assert.ok(titulos.length && titulos.every((p) => p === "700" || p === "800"), `empleado ${sufijo}: títulos en 700/800 (${titulos})`);
      const campoNombre = await estilo(page.locator("[data-vista='formulario-empleado'] input[data-control='campo']:visible").first());
      assert.deepEqual([Math.round(campoNombre.alto), campoNombre.letra], [36, movil ? "16px" : "13px"], `empleado ${sufijo}: campos en caja de 36 px con letra de 13 (16 en celular)`);
      const enc = await estilo(page.locator("[data-encabezado-formulario]").first());
      assert.equal(enc.fondo, "rgba(0, 0, 0, 0)", `empleado ${sufijo}: encabezado sin franja`);
      // Las 4 pestañas del alta, cada una con las reglas del sistema de diseño.
      for (const pestana of ["Personal", "Trabajo", "Checador y acceso", "Pago"]) {
        await page.getByRole("tab", { name: pestana }).click();
        await dormir(700);
        await revisarDiseno(page, movil, `empleado alta · ${pestana} ${sufijo}`, "[data-vista='formulario-empleado']", ESTANDAR);
      }
      await page.getByRole("tab", { name: "Personal" }).click();
    }

    // 3. Ventana chica: crear puesto.
    await page.goto(base + "/panel/catalogos/puestos", { waitUntil: "domcontentloaded" });
    const ventana = page.getByRole("dialog");
    // El botón se pinta antes de que la página termine de hidratarse: si el primer clic no abre la ventana, se repite.
    for (let i = 0; i < 4 && !(await ventana.isVisible()); i++) {
      await page.getByRole("button", { name: "Nuevo puesto" }).first().click({ timeout: 60000 });
      await ventana.waitFor({ timeout: 5000 }).catch(() => {});
    }
    await ventana.waitFor();
    await dormir(500);
    await captura(page, `ventana-puesto-${sufijo}`);
    if (!SOLO_CAPTURAS) {
      // (01/12/2026, estándar de editar) Encabezado blanco (sin franja gris) con la X de 32 px. (01/12/2026, parte 4,
      // ventanas flotantes) El título de todas las ventanas es de 17 px.
      const franja = await estilo(ventana.locator("[data-franja]"));
      assert.equal(franja.fondo, BLANCO, "ventana: encabezado blanco");
      assert.equal(await ventana.getByRole("heading").first().evaluate((el) => getComputedStyle(el).fontSize), "17px", "ventana: título de 17 px");
      const x = await estilo(ventana.getByRole("button", { name: "Cerrar" }));
      assert.ok(x.alto >= minimos(movil, ESTANDAR).icono - 0.5, `ventana: X de ${minimos(movil, ESTANDAR).icono} px (mide ${x.alto})`);
      // Vacía: Guardar deshabilitado en gris sólido (#E5E7EB), no azul desvanecido.
      assert.equal((await estilo(ventana.getByRole("button", { name: "Guardar" }))).fondo, "rgb(229, 231, 235)", "ventana vacía: Guardar deshabilitado en gris");
      await ventana.getByRole("combobox", { name: /Empresa/ }).click();
      await page.getByRole("option", { name: "Comercializadora Demo" }).click();
      await ventana.getByLabel(/Nombre del puesto/).fill("Supervisor de piso");
      await revisarBotones(ventana, `ventana ${sufijo}`, { principal: "Guardar", movil });
      await revisarDiseno(page, movil, `ventana puesto ${sufijo}`, "[role=dialog]", ESTANDAR);
      if (movil) await page.touchscreen.tap(6, 6); else await page.mouse.click(6, 6);
      await dormir(400);
      assert.equal(await ventana.count(), 1, "un clic afuera no cierra la ventana chica");
      assert.equal(await ventana.getByLabel(/Nombre del puesto/).inputValue(), "Supervisor de piso", "y no se pierde lo escrito");
      await page.keyboard.press("Escape");
      await ventana.waitFor({ state: "detached", timeout: 5000 });
      await page.getByRole("button", { name: "Nuevo puesto" }).first().click();
      await page.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
      await page.getByRole("dialog").waitFor({ state: "detached", timeout: 5000 });
    }

    assert.deepEqual(errores.filter((m) => !/ResizeObserver|hydrat/i.test(m)), [], `errores en la página (${sufijo})`);
    await ctx.close();
    console.log(`✔ ${sufijo}: ${SOLO_CAPTURAS ? "capturas «antes»" : "contrato con el estándar de editar (sin índice ni resumen, secciones planas, encabezado «← Contratos / …», campos en línea de 36 px, error, botones de 36 px), alta de empleado y ventana chica según el estándar"}`);
  }
  ok = true;
} finally {
  await browser.close();
  cerrar();
}
if (!ok) process.exit(1);
