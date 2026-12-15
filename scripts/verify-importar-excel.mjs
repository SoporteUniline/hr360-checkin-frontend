// Verificación en navegador de «Importar desde Excel» (04/12/2026, maqueta aprobada por el dueño) con el backend
// SIMULADO (datos de demostración; nada sale a internet), a 1440 y 390 px (ANCHOS=…). Revisa:
//   · «Importar empleados» de la lista lleva a /panel/empleados/importar?empresa=7;
//   · los 3 tipos (Empleados nuevos, Actualizar empleados, Saldos de vacaciones) con sus 4 pasos;
//   · descargar la plantilla de cada tipo (GET con id_empresa) y subir el Excel → POST de revisión (multipart con
//     file e id_empresa; en nuevos también el ZIP de fotos);
//   · la revisión: conteos, filtros Todas / Con error / Con aviso / Listas, celda con error marcada, mensajes;
//   · «Descargar filas con error (.xlsx)» manda el mismo archivo y baja el .xlsx;
//   · importar: POST al endpoint del tipo (nuevos: la importación de siempre, POST /importar) y la franja «Listo»;
//   · un empleado no entra (SinPermiso); estándar de diseño (scripts/lib/reglasDiseno.mjs, { estandar: true }) y sin
//     desborde horizontal; en 390 la tabla se apila en tarjetas.
// Guarda capturas en CAPTURAS (si se da) y las de la guía de ayuda en public/ayuda/capturas/empleados/.
// Uso (después de «NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build»):
//   CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node-tools/node_modules/playwright node scripts/verify-importar-excel.mjs
import assert from "node:assert/strict";
import { chromium, contexto, dormir, guardar, levantarNext } from "./capturas-ayuda/comun.mjs";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";
import { RH, backendEmpleados, leerMultipart } from "./lib/empleado-simulado.mjs";

const OUT = process.env.CAPTURAS || null;
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const VISTA = "[data-vista='importar-excel']";

// ─── Respuestas simuladas de la revisión (como las regresa el servidor) ─────────────────────────────────────────
const fila = (n, estado, datos, mensajes = []) => ({ fila: n, estado, mensajes, datos });
const NUEVOS = {
  totalFilas: 7,
  resumen: { ok: 3, aviso: 1, error: 3 },
  fotosNoAsociadas: [],
  filas: [
    fila(9, "ok", { nombre: "Ana López Martínez", correo: "ana.lopez@demo.mx", puesto: "Cajera", horario: "Turno Matutino", sueldo: "9200", periodo_pago: "Quincenal" }),
    fila(10, "error", { nombre: "Luis Ramírez Soto", correo: "luis.r@demo", puesto: "Almacenista", horario: "L,M,Mi,J,V 08:00–17:00", sueldo: "8500", periodo_pago: "Quincenal" }, [{ tipo: "error", texto: "\"Correo\" no tiene un formato válido", columna: "correo" }]),
    fila(11, "ok", { nombre: "María Díaz Cruz", correo: "maria.diaz@demo.mx", puesto: "Supervisor", horario: "Turno Matutino", sueldo: "12000", periodo_pago: "Quincenal" }),
    fila(12, "error", { nombre: "Jorge Peña Ruiz", correo: "jorge.pena@demo.mx", puesto: "Chofer", horario: "L,M,Mi,J,V,S 7:00–15:00", sueldo: "7900", periodo_pago: "Quincenal" }, [{ tipo: "error", texto: "\"Hora de Entrada\" debe tener formato HH:mm (24h)", columna: "hora_entrada" }]),
    fila(13, "aviso", { nombre: "Rosa Gómez Vega", correo: "rosa.gomez@demo.mx", puesto: "Cajera", horario: "Turno Matutino", sueldo: "9200", periodo_pago: "Quincenal" }, [{ tipo: "aviso", texto: "Ya hay un empleado con este código (NIP)", columna: "nip" }]),
    fila(14, "error", { nombre: "Pedro Luna Mora", correo: "pedro.luna@demo.mx", puesto: "Gerente de piso", horario: "Turno Matutino", sueldo: "15000", periodo_pago: "Quincenal" }, [{ tipo: "error", texto: "El puesto \"Gerente de piso\" no existe en el catálogo de esta empresa; selecciona uno de la lista de puestos existentes", columna: "puesto" }]),
    fila(15, "ok", { nombre: "Carla Ríos Paz", correo: "carla.rios@demo.mx", puesto: "Cajera", horario: "Turno Matutino", sueldo: "9200", periodo_pago: "Quincenal" }),
  ],
};
const ACTUALIZAR = {
  totalFilas: 5,
  resumen: { ok: 2, aviso: 1, error: 1, sin_cambios: 1, cambios: 4 },
  filas: [
    { fila: 7, id_empleado: "15", nombre: "Ana López Martínez", estado: "ok", cambios: [{ campo: "sueldo", etiqueta: "Sueldo", antes: "9200", despues: "9800" }], mensajes: [] },
    { fila: 8, id_empleado: "16", nombre: "Luis Ramírez Soto", estado: "ok", cambios: [{ campo: "puesto", etiqueta: "Puesto", antes: "Almacenista", despues: "Supervisor" }, { campo: "hora_entrada", etiqueta: "Hora de Entrada", antes: "08:00", despues: "07:00" }], mensajes: [] },
    { fila: 9, id_empleado: "17", nombre: "Rosa Gómez Vega", estado: "aviso", cambios: [{ campo: "sueldo", etiqueta: "Sueldo", antes: "9200", despues: "92000" }], mensajes: [{ tipo: "aviso", texto: "El sueldo sube 10 veces. ¿Es correcto?", columna: "sueldo" }] },
    { fila: 10, id_empleado: "451", nombre: "", estado: "error", cambios: [], mensajes: [{ tipo: "error", texto: "No encontramos a nadie con el ID 451 en esta empresa", columna: "id_empleado" }] },
    { fila: 11, id_empleado: "18", nombre: "María Díaz Cruz", estado: "sin_cambios", cambios: [], mensajes: [] },
  ],
};
const VACACIONES = {
  totalFilas: 4,
  resumen: { ok: 2, aviso: 1, error: 1, sin_cambios: 0 },
  filas: [
    { fila: 7, id_empleado: "15", nombre: "Ana López Martínez", antiguedad: "3 años", periodo: "04/03/2026 – 03/03/2027", dias_periodo: 16, registrados: 1, antes: 1, estado: "ok", tomados: 4, diferencia: 3, ajuste: -3, saldo: 12, mensajes: [] },
    { fila: 8, id_empleado: "16", nombre: "Luis Ramírez Soto", antiguedad: "1 año", periodo: "01/04/2026 – 31/03/2027", dias_periodo: 12, registrados: 0, antes: 0, estado: "ok", tomados: 12, diferencia: 12, ajuste: -12, saldo: 0, mensajes: [] },
    { fila: 9, id_empleado: "17", nombre: "María Díaz Cruz", antiguedad: "6 años", periodo: "10/01/2026 – 09/01/2027", dias_periodo: 20, registrados: 2, antes: 2, estado: "error", tomados: 25, diferencia: 0, ajuste: 0, saldo: -5, mensajes: [{ tipo: "error", texto: "Tomó más días de los que le tocan (25 de 20)", columna: "tomados" }] },
    { fila: 10, id_empleado: "18", nombre: "Jorge Peña Ruiz", antiguedad: "8 meses", periodo: "02/04/2026 – 01/04/2027", dias_periodo: 12, registrados: 0, antes: 0, estado: "aviso", tomados: 2, diferencia: 2, ajuste: -2, saldo: 10, mensajes: [{ tipo: "aviso", texto: "Aún no cumple su primer año: sus días se cargan en su aniversario (mientras, su saldo queda en negativo)", columna: "antiguedad" }] },
  ],
};
const RESULTADOS = {
  nuevos: { totalFilas: 7, insertados: 4, omitidos: 3, errores: NUEVOS.filas.filter((f) => f.estado === "error").map((f) => ({ fila: f.fila, correo: f.datos.correo, motivo: f.mensajes[0].texto })), fotosNoAsociadas: [] },
  actualizar: { totalFilas: 5, aplicados: 3, conError: 1, sinCambios: 1, filas: [{ fila: 10, id_empleado: "451", nombre: "", estado: "error", mensaje: "No encontramos a nadie con el ID 451 en esta empresa" }] },
  vacaciones: { totalFilas: 4, aplicados: 3, sinCambios: 0, conError: 1, filas: [{ fila: 9, id_empleado: "17", nombre: "María Díaz Cruz", estado: "error", mensaje: "Tomó más días de los que le tocan (25 de 20)" }] },
};
const REVISIONES = { nuevos: NUEVOS, actualizar: ACTUALIZAR, vacaciones: VACACIONES };

/** Backend: el de empleados (lista y catálogos) + las rutas de «Importar desde Excel». Registra cada llamada. */
function backend() {
  const emp = backendEmpleados();
  const llamadas = [];
  async function manejar(a) {
    const { ruta, metodo, route, url } = a;
    const req = route.request();
    const m = /^\/checador\/empleados\/importar(\/actualizar|\/vacaciones)?(\/plantilla|\/validar|\/errores)?$/.exec(ruta);
    if (m) {
      const tipo = m[1] === "/actualizar" ? "actualizar" : m[1] === "/vacaciones" ? "vacaciones" : "nuevos";
      const accion = m[2]?.slice(1) || "importar";
      const partes = metodo === "POST" ? leerMultipart(req.postDataBuffer(), req.headers()["content-type"]) : [];
      llamadas.push({ tipo, accion, metodo, empresa: url.searchParams.get("id_empresa") ?? partes.find((p) => p.name === "id_empresa")?.value, archivos: partes.filter((p) => p.filename != null).map((p) => `${p.name}:${p.filename}`) });
      const xlsx = () => route.fulfill({ status: 200, contentType: XLSX, headers: { ...a.cors, "Access-Control-Expose-Headers": "Content-Disposition" }, body: Buffer.from("PK-simulado") }).then(() => true);
      if (accion === "plantilla" || accion === "errores") return xlsx();
      if (accion === "validar") return a.json(REVISIONES[tipo]);
      return a.json(RESULTADOS[tipo]);
    }
    return emp.manejar(a);
  }
  return { manejar, llamadas };
}

const sinDesborde = async (page, donde) => {
  const r = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, ventana: window.innerWidth }));
  assert.ok(r.doc <= r.ventana + 1, `${donde}: desborde horizontal (${r.doc} > ${r.ventana})`);
};
const captura = async (page, nombre) => {
  if (!OUT) return;
  await dormir(250);
  await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true });
};
const tocar = async (page, loc, movil) => { await loc.scrollIntoViewIfNeeded(); if (movil) await loc.tap(); else await loc.click(); };
const excel = (nombre) => ({ name: nombre, mimeType: XLSX, buffer: Buffer.from("PK-excel-simulado") });

const { base, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
try {
  const ANCHOS = (process.env.ANCHOS || "1440,390").split(",").map(Number);
  for (const ancho of ANCHOS) {
    const alto = ancho < 1024 ? 844 : 900;
    const back = backend();
    const { ctx, page, movil } = await contexto(browser, { base, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar: back.manejar });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));
    const donde = `${ancho}px`;

    // La lista lleva a la página de importar con la empresa elegida.
    await page.goto(`${base}/panel/empleados`, { waitUntil: "domcontentloaded" });
    if (!movil) {
      const boton = page.getByRole("button", { name: "Importar empleados" });
      await boton.waitFor({ timeout: 30000 });
      await boton.click();
      await page.waitForURL(/\/panel\/empleados\/importar\?empresa=7$/, { timeout: 15000 });
    } else {
      await page.goto(`${base}/panel/empleados/importar?empresa=7`, { waitUntil: "domcontentloaded" });
    }
    await page.locator(VISTA).waitFor({ timeout: 30000 });
    await page.getByRole("heading", { name: "Importar desde Excel", level: 1 }).waitFor();
    assert.equal(await page.locator("[data-paso]").count(), 4, `${donde}: 4 pasos`);
    assert.deepEqual(await page.locator("[data-tipo]").evaluateAll((b) => b.map((x) => [x.dataset.tipo, x.getAttribute("aria-pressed")])), [["nuevos", "true"], ["actualizar", "false"], ["vacaciones", "false"]]);
    await revisarDiseno(page, movil, `${donde} inicio`, VISTA, { estandar: true });
    await captura(page, `${ancho}-0-inicio`);

    for (const tipo of ["nuevos", "actualizar", "vacaciones"]) {
      const d = `${donde} ${tipo}`;
      if (tipo !== "nuevos") {
        await tocar(page, page.locator(`[data-tipo='${tipo}']`), movil);
        assert.equal(await page.locator(`[data-tipo='${tipo}']`).getAttribute("aria-pressed"), "true", `${d}: tipo elegido`);
        assert.equal(await page.locator("[data-revision] table").count(), 0, `${d}: al cambiar de tipo empieza de nuevo`);
      }
      // 1. Plantilla.
      const [bajada] = await Promise.all([page.waitForEvent("download"), tocar(page, page.getByRole("button", { name: "Descargar plantilla" }), movil)]);
      assert.match(bajada.suggestedFilename(), /\.xlsx$/, `${d}: plantilla .xlsx`);
      const plantilla = back.llamadas.filter((l) => l.tipo === tipo && l.accion === "plantilla").at(-1);
      assert.deepEqual([plantilla?.metodo, plantilla?.empresa], ["GET", "7"], `${d}: GET de la plantilla con id_empresa`);
      assert.equal(await page.locator("[data-paso='1']").getAttribute("data-hecho"), "si", `${d}: paso 1 hecho`);
      // 2. Subir (en nuevos, con fotos).
      if (tipo === "nuevos") await page.locator("input[data-entrada='zip']").setInputFiles({ name: "fotos.zip", mimeType: "application/zip", buffer: Buffer.from("PK-zip") });
      await page.locator("input[data-entrada='excel']").setInputFiles(excel(`${tipo}-demo.xlsx`));
      await page.locator("[data-revision] table").waitFor({ timeout: 15000 });
      const validar = back.llamadas.filter((l) => l.tipo === tipo && l.accion === "validar").at(-1);
      assert.equal(validar.empresa, "7", `${d}: revisión con id_empresa`);
      assert.deepEqual(validar.archivos, tipo === "nuevos" ? ["file:nuevos-demo.xlsx", "fotos:fotos.zip"] : [`file:${tipo}-demo.xlsx`], `${d}: manda el Excel (y el ZIP)`);
      assert.equal(back.llamadas.filter((l) => l.tipo === tipo && l.accion === "importar").length, 0, `${d}: revisar no importa`);
      // 3. Revisión: filtros y celdas.
      const total = await page.locator("tbody tr[data-estado]").count();
      for (const [filtro, estado] of [["error", "error"], ["aviso", "aviso"], ["ok", "ok"]]) {
        await tocar(page, page.locator(`[data-filtro='${filtro}']`), movil);
        const estados = await page.locator("tbody tr[data-estado]").evaluateAll((t) => t.map((x) => x.dataset.estado));
        assert.ok(estados.length > 0 && estados.every((e) => e === estado), `${d}: filtro ${filtro} → ${estados}`);
        if (filtro === "error") {
          assert.ok(await page.locator("tbody td[data-mal='si']").count() > 0, `${d}: celda con error marcada`);
          assert.ok(await page.locator("[data-mensaje='error']").count() > 0, `${d}: mensaje del error`);
          await revisarDiseno(page, movil, `${d} con error`, VISTA, { estandar: true });
          await sinDesborde(page, `${d} con error`);
          await captura(page, `${ancho}-${tipo}-1-revision-errores`);
        }
      }
      await tocar(page, page.locator("[data-filtro='todas']"), movil);
      assert.equal(await page.locator("tbody tr[data-estado]").count(), total, `${d}: Todas`);
      if (movil) {
        assert.equal(await page.locator("thead").evaluate((t) => getComputedStyle(t).display), "none", `${d}: en celular la tabla va en tarjetas`);
      }
      await revisarDiseno(page, movil, `${d} revisión`, VISTA, { estandar: true });
      await sinDesborde(page, `${d} revisión`);
      await captura(page, `${ancho}-${tipo}-2-revision`);
      if (ancho === 1440) {
        const nombre = tipo === "nuevos" ? "importar-empleados" : tipo === "actualizar" ? "importar-actualizar" : "importar-vacaciones";
        await guardar(page, "empleados", nombre, { objetivo: page.locator(tipo === "nuevos" ? VISTA : "[data-revision]") });
      }
      // Descargar filas con error.
      const [conError] = await Promise.all([page.waitForEvent("download"), tocar(page, page.locator("[data-accion='errores']"), movil)]);
      assert.match(conError.suggestedFilename(), /filas_con_error\.xlsx$/, `${d}: archivo de errores`);
      const err = back.llamadas.filter((l) => l.tipo === tipo && l.accion === "errores").at(-1);
      assert.deepEqual([err.metodo, err.empresa, err.archivos[0]], ["POST", "7", `file:${tipo}-demo.xlsx`], `${d}: el mismo archivo para las filas con error`);
      // 4. Importar.
      const importar = page.locator("[data-accion='importar']");
      const esperado = { nuevos: "Importar 4 filas", actualizar: "Guardar cambios de 3 empleados", vacaciones: "Guardar 3 saldos" }[tipo];
      assert.equal((await importar.textContent()).trim(), esperado, `${d}: texto del botón`);
      await tocar(page, importar, movil);
      await page.locator("[data-resultado]").waitFor({ timeout: 15000 });
      const imp = back.llamadas.filter((l) => l.tipo === tipo && l.accion === "importar");
      assert.equal(imp.length, 1, `${d}: un POST de importar`);
      assert.deepEqual([imp[0].metodo, imp[0].empresa], ["POST", "7"]);
      if (tipo === "nuevos") assert.deepEqual(imp[0].archivos, ["file:nuevos-demo.xlsx", "fotos:fotos.zip"], `${d}: la importación de siempre con el ZIP`);
      assert.match(await page.locator("[data-resultado]").textContent(), /^Listo: /, `${d}: franja «Listo»`);
      assert.equal(await importar.isDisabled(), true, `${d}: no se importa dos veces`);
      assert.equal(await page.locator("[data-paso='4']").getAttribute("data-hecho"), "si");
      await revisarDiseno(page, movil, `${d} resultado`, VISTA, { estandar: true });
      await sinDesborde(page, `${d} resultado`);
      await captura(page, `${ancho}-${tipo}-3-resultado`);
    }
    assert.deepEqual(errores, [], `${donde}: errores de JavaScript`);
    await ctx.close();
  }

  // Un empleado no entra.
  {
    const back = backend();
    const EMPLEADO = { ...RH, tipo_usuario: "Empleado", esEmpleado: true, id_empleado: 15 };
    const { ctx, page } = await contexto(browser, { base, ancho: 1440, alto: 900, cookie: firmar("Empleado", { id_usuario: 15, id_empleado: 15 }), usuario: () => EMPLEADO, manejar: back.manejar });
    await page.goto(`${base}/panel/empleados/importar?empresa=7`, { waitUntil: "domcontentloaded" });
    await dormir(2500);
    assert.equal(await page.locator(VISTA).count(), 0, "un empleado no ve la página");
    assert.equal(back.llamadas.length, 0, "ni llama a la importación");
    await ctx.close();
  }
  console.log("verify-importar-excel: todo bien");
} finally {
  await browser.close();
  cerrar();
}
