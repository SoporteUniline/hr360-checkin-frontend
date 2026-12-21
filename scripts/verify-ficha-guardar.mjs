// Verificación en navegador: editar la ficha del empleado y guardarla. Desde el 29/11/2026 (página completa por
// pestañas, docs/estandar-listas.md) el renglón de la tabla lleva al DETALLE (/panel/empleados/:id) y su «Editar» al
// formulario (/panel/empleados/:id/editar), que abre ya editable. «Guardar y ver empleado» sin cambios no hace PUT; con
// cambios hace el PUT y lleva al detalle. Con cambios sin guardar cualquier salida pregunta «Tienes cambios sin guardar.
// ¿Qué quieres hacer?»: «Cancelar», «← Empleados», menú lateral, enlace interno <a>, botón atrás del navegador y
// beforeunload (recargar/cerrar). «Guardar y salir» hace el PUT y sale; si el servidor falla, se queda. Abrir la ficha y
// recorrer sus pestañas (turno asignado, áreas, forma de cálculo) no marca cambios. Teléfono a 390 px. Backend simulado.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api NEXT_PUBLIC_RUTA_DOMAIN=https://dev.adamia.com.mx npm run build
//      && CAPTURAS=/ruta node scripts/verify-ficha-guardar.mjs
import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");

const secret = randomUUID();
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"],
  { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secret } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const captura = (pg, nombre, fullPage = false) => (process.env.CAPTURAS ? pg.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png`, fullPage }) : null);
function jwtRh() {
  const head = Buffer.from('{"alg":"HS256","typ":"JWT"}').toString("base64url");
  const payload = Buffer.from(JSON.stringify({ tipo_usuario: "Recruiter", id_usuario: -1, exp: Math.floor(Date.now() / 1000) + 3600 })).toString("base64url");
  return `${head}.${payload}.${createHmac("sha256", secret).update(`${head}.${payload}`).digest("base64url")}`;
}
const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" };

// ---- Backend simulado ----
const empresa = { id_empresa: 10, nombre: "Empacadora del Norte", nombre_empresa: "Empacadora del Norte", estado: "Activo" };
const usuario = { id_usuario: -1, tipo_usuario: "Recruiter", id_empresa: 10, nombre: "RH Prueba", empresas: [10], empresas_detalle: [empresa], zona_horaria: "America/Mexico_City" };
const dias = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes"];
// Como lo regresa la base: números en texto, fecha con hora, banderas 0/1, horarios por día, GPS activo.
const emp = {
  id_empleado: 15, id_empresa: 10, nombre: "Ana", apellido_paterno: "Torres", apellido_materno: "Ruiz", correo: "ana@prueba.mx",
  estado: "Activo", nip: "1234", puesto: "Supervisora", sucursal: "Centro", departamento: "Operación", telefono: "8112345678",
  fecha_ingreso: "2024-01-15T00:00:00.000Z", fecha_nacimiento: "1990-05-02T00:00:00.000Z",
  periodo_pago: "Quincenal", forma_pago: "Fijo", forma_calculo: "$", sueldo: "12000.00", porcentaje: "10.00",
  hrs_por_dia: "8.00", hrs_de_comida: "1.00", checar_gps: 1, solicitar_gps: 0, enviar_asistencia_automatica: 1, autoriza_horas_extra: 0,
  horarios: dias.map((dia) => ({ dia, entrada: "09:00", salida_comida: "14:00", regreso_comida: "15:00", salida: "18:00" })),
  cuenta_bancaria: { banco: "BBVA", numero_cuenta: "0123456789", tipo_cuenta: "Cuenta" },
  sexo: "F", // dato viejo que no está entre las opciones (24/11/2026)
};
const puts = [];
let fallarPut = false;
// (19/12/2026) Bonos de la pestaña Pago: solo en el paso 11 (los demás pasos ven la lista vacía, como antes).
let conConceptos = false;
const putsConceptos = [];

async function rutas(ctx) {
  await ctx.route("**/*", async (route) => {
    const req = route.request(); const url = new URL(req.url());
    if (url.origin === base && !url.pathname.startsWith("/api/")) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort();
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const json = (d, s = 200) => route.fulfill({ status: s, contentType: "application/json", headers: cors, body: JSON.stringify(d) });
    const p = url.pathname.replace("/api", "");
    if (p.endsWith("/users/verify/token")) return json({ user: usuario });
    if (p === "/checador/empleados/15" && req.method() === "PUT") {
      if (fallarPut) return json({ error: "El servidor no pudo guardar (prueba)." }, 500);
      puts.push(req.postData() ?? "");
      return json({ ok: true });
    }
    if (p === "/checador/empleados/15") return json(emp);
    if (p === "/checador/empleados") return json({ data: [emp], total: 1, page: 1, totalPages: 1 });
    if (p === "/checador/empleados/validar") return json({});
    if (p === "/checador/empleados/15/turno") return json({ id_turno: 3 });
    if (p === "/checador/turnos") return json({ turnos: [{ id_turno: 3, nombre: "Matutino", activo: 1, id_empresa: 10 }] });
    if (p === "/checador/empleados/area_check/15/areas") return json([{ id_area: 1 }]);
    if (p === "/checador/area_check2") return json({ data: [{ id_area: 1, nombre_area: "Planta", latitud: 25.6, longitud: -100.3 }, { id_area: 2, nombre_area: "Oficina", latitud: 25.7, longitud: -100.2 }] });
    if (p === "/checador/nomina/empleados/15/conceptos" && req.method() === "PUT") { putsConceptos.push(req.postData()); return json({ ok: true }); }
    if (p === "/checador/nomina/empleados/15/conceptos") return json({ ok: true, conceptos: conConceptos ? [{ id_concepto: 1, nombre: "Despensa", tipo: "percepcion", forma: "fijo", valor_catalogo: 200, valor: null, asignado: 0 }] : [] });
    return json({});
  });
}

const ficha = (pg) => pg.locator("#formulario-empleado");
const barra = (pg) => pg.locator("[data-barra-formulario]");
const botonGuardar = (pg) => barra(pg).getByRole("button", { name: "Guardar y ver empleado" });
const botonCancelar = (pg) => barra(pg).getByRole("button", { name: "Cancelar" });
// Aviso de la barra de abajo: «listo» (Sin cambios), «sin-guardar» (Tienes cambios sin guardar) o «errores».
const estado = (pg) => barra(pg).locator("[data-estado-barra]").first().getAttribute("data-estado-barra");
const esperarEstado = (pg, valor) => pg.waitForFunction((v) => document.querySelector("[data-barra-formulario] [data-estado-barra]")?.dataset.estadoBarra === v, valor, { timeout: 10000 });
const dialogo = (pg) => pg.getByRole("alertdialog");
const beforeunloadActivo = (pg) => pg.evaluate(() => {
  const e = new Event("beforeunload", { cancelable: true });
  window.dispatchEvent(e);
  return e.defaultPrevented;
});
// Espera a que terminen las animaciones de entrada (para medir y capturar el diálogo ya completo).
const sinAnimaciones = (pg) => pg.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => null))));
const nombre = (pg) => ficha(pg).locator('input[name="nombre"]');

const enDetalle = (pg) => pg.waitForURL(/\/panel\/empleados\/15$/, { timeout: 30000 }).catch((e) => { console.error("URL:", pg.url(), puts.length); throw e; })
  .then(() => pg.locator("[data-vista='detalle-empleado']").waitFor({ timeout: 30000 }));
// Del detalle, «Editar» abre el formulario ya editable con lo guardado.
async function editarDesdeDetalle(pg) {
  await pg.locator("[data-vista='detalle-empleado'] [data-accion='editar']:visible").first().click({ timeout: 30000 });
  await pg.waitForURL(/\/panel\/empleados\/15\/editar/, { timeout: 30000 });
  await nombre(pg).waitFor({ timeout: 30000 });
  await pg.waitForFunction(() => document.querySelector('#formulario-empleado input[name="nombre"]')?.value === "Ana", null, { timeout: 30000 });
  await barra(pg).locator("[data-estado-barra]").first().waitFor({ state: "attached" });
}
// Renglón de la tabla → detalle → «Editar».
async function abrirDesdeTabla(pg) {
  await pg.getByRole("cell", { name: /Ana/ }).first().click({ timeout: 30000 });
  await enDetalle(pg);
  assert.equal(await ficha(pg).count(), 0, "el renglón lleva al detalle, no al formulario");
  await editarDesdeDetalle(pg);
}
async function preguntaVisible(pg) {
  await dialogo(pg).waitFor({ timeout: 10000 });
  await dialogo(pg).getByText("Tienes cambios sin guardar").waitFor();
  await dialogo(pg).getByText("¿Qué quieres hacer?").waitFor();
  const botones = await dialogo(pg).getByRole("button").allInnerTexts();
  assert.deepEqual(botones.map((t) => t.trim()), ["Guardar y salir", "Salir sin guardar", "Seguir editando"]);
}
async function enTabla(pg) {
  await ficha(pg).waitFor({ state: "detached", timeout: 15000 });
  await pg.getByRole("cell", { name: /Ana/ }).first().waitFor({ timeout: 15000 });
}

const errores = [];
const pasos = [];
let exito = false;
let ultima = null; // página en curso, para la captura si algo falla
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/login")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }

  const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctx.addCookies([{ name: "token", value: jwtRh(), url: base }]);
  await rutas(ctx);
  const pg = await ctx.newPage();
  ultima = pg;
  pg.on("pageerror", (e) => errores.push(`1440: ${e.message}`));
  if (process.env.DEPURAR) pg.on("console", (msg) => { if (msg.type() === "error") console.error("consola:", msg.text().slice(0, 3000)); });
  await pg.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });

  // 1) Renglón → detalle → «Editar»: el formulario abre editable, sin «Ver detalles» ni «Actualizar».
  assert.equal(await pg.getByTitle("Ver detalles").count(), 0, "ya no hay «ver» de solo lectura");
  await abrirDesdeTabla(pg);
  assert.equal(await nombre(pg).isEditable(), true, "abre editable");
  await pg.getByRole("heading", { name: "Editar empleado" }).waitFor();
  assert.equal(await pg.getByRole("button", { name: "Actualizar" }).count(), 0, "ya no dice «Actualizar»");
  pasos.push("1 renglón → detalle → Editar abre editable");

  // 2) Sin cambios: «Sin cambios», sin beforeunload; recorrer pestañas no marca cambios. «Guardar» sin cambios no hace
  //    PUT (avisa y regresa al detalle).
  for (const t of ["Trabajo", "Checador y acceso", "Pago", "Personal"]) {
    await pg.getByRole("tab", { name: t }).click();
    await dormir(900); // deja llegar turno, áreas y la limpieza de la forma de cálculo
    assert.equal(await estado(pg), "listo", `pestaña ${t} sin cambios`);
  }
  assert.equal((await barra(pg).locator("[data-estado-barra]").first().innerText()).trim(), "Sin cambios");
  assert.equal(await beforeunloadActivo(pg), false, "beforeunload inactivo sin cambios");
  const largoSinCambios = await pg.evaluate(() => history.length);
  await captura(pg, "1440-sin-cambios");
  await botonGuardar(pg).click();
  await pg.getByText("No cambiaste ningún dato.").first().waitFor({ timeout: 10000 });
  await enDetalle(pg);
  assert.equal(puts.length, 0, "Guardar sin cambios no hace PUT");
  await editarDesdeDetalle(pg);
  pasos.push("2 sin cambios: sin PUT");

  // 3) Cambiar un campo marca «Tienes cambios sin guardar» y el aviso; volver al valor original lo apaga.
  await nombre(pg).fill("Ana María");
  assert.equal(await estado(pg), "sin-guardar");
  await barra(pg).getByText("Tienes cambios sin guardar").waitFor();
  assert.equal(await beforeunloadActivo(pg), true, "beforeunload activo con cambios");
  await captura(pg, "1440-con-cambios");
  await nombre(pg).fill("Ana");
  await esperarEstado(pg, "listo");
  assert.equal(await beforeunloadActivo(pg), false);
  await dormir(400);
  assert.equal(await pg.evaluate(() => history.state?.__cambiosPendientes ?? false), false, "sin entrada extra en el historial");
  await nombre(pg).fill("Ana María");
  pasos.push("3 cambiar marca cambios · 8 beforeunload");

  // 4 y 5) «Cancelar» pregunta: Seguir editando se queda; Salir sin guardar regresa al detalle sin PUT.
  await botonCancelar(pg).click();
  await preguntaVisible(pg);
  await sinAnimaciones(pg);
  await dormir(300);
  await captura(pg, "1440-dialogo");
  await dialogo(pg).getByRole("button", { name: "Seguir editando" }).click();
  await dialogo(pg).waitFor({ state: "hidden" });
  assert.equal(await nombre(pg).inputValue(), "Ana María", "se queda con lo escrito");
  await botonCancelar(pg).click();
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Salir sin guardar" }).click();
  await enDetalle(pg);
  assert.equal(await ficha(pg).count(), 0, "salió del formulario");
  assert.equal(puts.length, 0, "Salir sin guardar no hace PUT");
  assert.equal(await beforeunloadActivo(pg), false);
  pasos.push("4 Cancelar pregunta · 5a Seguir editando · 5b Salir sin guardar");

  // 5c) «Guardar y salir» con error del servidor: se queda. Luego bien: hace el PUT y sale.
  await editarDesdeDetalle(pg);
  await nombre(pg).fill("Ana María");
  fallarPut = true;
  await botonCancelar(pg).click();
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Guardar y salir" }).click();
  await dialogo(pg).waitFor({ state: "hidden" });
  await pg.getByText("El servidor no pudo guardar (prueba).").first().waitFor();
  assert.equal(await nombre(pg).inputValue(), "Ana María", "si falla, se queda en la ficha");
  assert.equal(await estado(pg), "sin-guardar");
  fallarPut = false;
  await botonCancelar(pg).click();
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Guardar y salir" }).click();
  await enDetalle(pg);
  assert.equal(puts.length, 1, "Guardar y salir hace el PUT");
  assert.match(puts[0], /Ana María/);
  pasos.push("5c Guardar y salir: falla → se queda; bien → PUT y sale");

  // 6) Menú lateral, «← Empleados» del encabezado y enlace interno <a> preguntan antes de navegar.
  await editarDesdeDetalle(pg);
  await nombre(pg).fill("Ana Lucía");
  await pg.getByRole("link", { name: /Empleados/ }).and(pg.locator('[href="/panel/empleados"]')).first().click();
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Seguir editando" }).click();
  assert.match(pg.url(), /\/panel\/empleados\/15\/editar/, "«← Empleados» no navegó");
  const inicio = pg.locator('[data-sidebar="menu-button"]', { hasText: "Resumen" }).first();
  await inicio.click();
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Seguir editando" }).click();
  assert.match(pg.url(), /\/panel\/empleados\/15\/editar/);
  assert.equal(await nombre(pg).inputValue(), "Ana Lucía");
  // Enlace interno <a> (como <Link>): también pregunta.
  await pg.evaluate(() => {
    const a = document.createElement("a");
    a.href = "/panel/vacaciones"; a.textContent = "Ir a vacaciones (prueba)"; a.id = "enlace-prueba";
    a.style.cssText = "position:fixed;bottom:8px;left:300px;z-index:40;background:#fff";
    document.body.appendChild(a);
  });
  await pg.locator("#enlace-prueba").click();
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Seguir editando" }).click();
  assert.match(pg.url(), /\/panel\/empleados\/15\/editar/, "el enlace no navegó");
  await pg.evaluate(() => document.getElementById("enlace-prueba")?.remove());
  await inicio.click();
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Salir sin guardar" }).click();
  await pg.waitForURL(/\/panel\/dashboard/, { timeout: 15000 });
  assert.equal(puts.length, 1, "sin PUT al salir sin guardar");
  pasos.push("6 menú lateral, ← Empleados y enlace <a> preguntan");

  // 7) Botón atrás del navegador pregunta; «Seguir editando» se queda; «Salir sin guardar» regresa de verdad.
  await pg.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });
  await abrirDesdeTabla(pg);
  await nombre(pg).fill("Ana Sofía");
  await pg.waitForFunction(() => history.state?.__cambiosPendientes === true);
  await pg.evaluate(() => history.back());
  await preguntaVisible(pg);
  assert.match(pg.url(), /\/panel\/empleados\/15\/editar/, "no se fue");
  await dialogo(pg).getByRole("button", { name: "Seguir editando" }).click();
  assert.equal(await nombre(pg).inputValue(), "Ana Sofía");
  await pg.evaluate(() => history.back());
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Salir sin guardar" }).click();
  await enDetalle(pg); // la página anterior en el historial: el detalle
  pasos.push("7 botón atrás pregunta");

  // 9) Guardar hace el PUT, avisa «Cambios guardados», lleva al detalle y limpia el estado (sin entrada extra en el
  //    historial ni pregunta al salir).
  await editarDesdeDetalle(pg);
  const largoAntes = await pg.evaluate(() => history.length);
  await nombre(pg).fill("Ana Paula");
  await botonGuardar(pg).click();
  await pg.getByText("Cambios guardados").first().waitFor({ timeout: 15000 });
  await enDetalle(pg);
  assert.equal(puts.length, 2);
  assert.match(puts[1], /Ana Paula/);
  assert.equal(await beforeunloadActivo(pg), false);
  await pg.waitForFunction(() => !history.state?.__cambiosPendientes);
  assert.ok(await pg.evaluate(() => history.length) >= largoAntes);
  await pg.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });
  await enTabla(pg);
  assert.equal(await dialogo(pg).count(), 0, "sin cambios no pregunta");
  assert.ok(largoSinCambios > 0);
  pasos.push("9 guardar: PUT, aviso, detalle y limpia");

  // 11) Fechas que llegan con hora se ven en el campo; el turno elegido no se pierde al cambiar de pestaña.
  await abrirDesdeTabla(pg);
  await pg.getByRole("tab", { name: "Personal" }).click();
  await pg.waitForFunction(() => document.querySelector('#formulario-empleado input[name="fecha_nacimiento"]')?.value === "1990-05-02", null, { timeout: 5000 })
    .catch(async () => assert.fail(`fecha de nacimiento visible: «${await ficha(pg).locator('input[name="fecha_nacimiento"]').inputValue()}»`));
  await pg.getByRole("tab", { name: "Trabajo" }).click();
  const ingreso = ficha(pg).locator('input[name="fecha_ingreso"]');
  if (await ingreso.count()) assert.equal(await ingreso.inputValue(), "2024-01-15", "fecha de ingreso visible");
  await dormir(900);
  assert.equal(await estado(pg), "listo", "fechas normalizadas no cuentan como cambio");
  const personalizado = ficha(pg).getByRole("radio", { name: /Horario personalizado/ });
  const marcado = async (b) => (await b.getAttribute("aria-checked")) === "true";
  assert.equal(await marcado(ficha(pg).getByRole("radio", { name: /Turno existente/ })), true, "abre con su turno");
  await personalizado.click();
  assert.equal(await marcado(personalizado), true);
  assert.equal(await estado(pg), "sin-guardar");
  await pg.getByRole("tab", { name: "Personal" }).click();
  await dormir(500);
  await pg.getByRole("tab", { name: "Trabajo" }).click();
  await dormir(1200); // tiempo de sobra para que llegue el turno del servidor
  assert.equal(await marcado(ficha(pg).getByRole("radio", { name: /Horario personalizado/ })), true, "el cambio de turno se conserva al volver a la pestaña");
  assert.equal(await estado(pg), "sin-guardar", "sigue contando como cambio sin guardar");
  await botonCancelar(pg).click();
  await preguntaVisible(pg);
  await dialogo(pg).getByRole("button", { name: "Salir sin guardar" }).click();
  await enDetalle(pg);
  pasos.push("11 fechas con hora y turno al cambiar de pestaña");

  // 12) Abrir por enlace directo (?id=&modo=editar) a alguien con un dato que no está en la lista (sexo «F»): no marca
  //     cambios, solo cuenta lo que se tocó y el dato se conserva y se manda tal cual al guardar.
  await pg.goto(base + "/panel/empleados?id=15&modo=editar", { waitUntil: "domcontentloaded" });
  await pg.waitForURL(/\/panel\/empleados\/15\/editar/, { timeout: 30000 });
  await nombre(pg).waitFor({ timeout: 30000 });
  await dormir(2500);
  assert.equal(await estado(pg), "listo", "abrir no marca cambios");
  assert.match(await ficha(pg).locator("button[role=combobox]", { hasText: /^F$/ }).first().innerText(), /^F$/, "el sexo guardado se ve");
  const antesPut = puts.length;
  await nombre(pg).fill("Ana Sofía");
  assert.equal(await estado(pg), "sin-guardar");
  await nombre(pg).fill("Ana");
  await esperarEstado(pg, "listo"); // si el sexo «F» contara como cambio, no volvería a «Sin cambios»
  await nombre(pg).fill("Ana Sofía");
  await botonGuardar(pg).click();
  await pg.getByText("Cambios guardados").first().waitFor({ timeout: 15000 });
  assert.equal(puts.length, antesPut + 1);
  assert.match(puts.at(-1), /"sexo":"F"|name="sexo"\r\n\r\nF\r\n/, "no borra el sexo al guardar");
  await enDetalle(pg);
  pasos.push("12 enlace directo con dato fuera de lista: sin cambios falsos y sin perder el dato");
  await ctx.close();

  // 10) Teléfono a 390 px: de la lista al detalle y a «Editar»; barra inferior con Guardar; el diálogo cabe.
  const ctxM = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctxM.addCookies([{ name: "token", value: jwtRh(), url: base }]);
  await rutas(ctxM);
  const m = await ctxM.newPage();
  ultima = m;
  m.on("pageerror", (e) => errores.push(`390: ${e.message}`));
  await m.goto(base + "/panel/empleados", { waitUntil: "domcontentloaded" });
  await m.getByRole("button", { name: /Ana Torres/ }).first().click({ timeout: 30000 });
  await enDetalle(m);
  await editarDesdeDetalle(m);
  assert.equal(await nombre(m).isEditable(), true, "en el teléfono también abre editable");
  assert.equal(await estado(m), "listo");
  await nombre(m).fill("Ana María");
  assert.equal(await estado(m), "sin-guardar");
  const alto = (await botonGuardar(m).boundingBox()).height;
  // (01/12/2026, docs/estandar-editar.md: «las mismas medidas en celular») Botones de 36 px; antes 44 px.
  assert.ok(alto >= 36, `Guardar de al menos 36 px: ${alto}`);
  assert.ok(await m.evaluate(() => document.documentElement.scrollWidth <= 390), "sin desborde horizontal");
  await captura(m, "390-con-cambios");
  await botonCancelar(m).click();
  await preguntaVisible(m);
  await sinAnimaciones(m); // termina la animación de entrada (zoom 95 % → 100 %)
  await dormir(300);
  const caja = await dialogo(m).boundingBox();
  assert.ok(caja.x >= 0 && caja.x + caja.width <= 390, `el diálogo cabe: ${JSON.stringify(caja)}`);
  const altos = await dialogo(m).getByRole("button").evaluateAll((bs) => bs.map((b) => Math.round(b.getBoundingClientRect().height)));
  assert.ok(altos.every((h) => h >= 44), `botones de 44 px: ${altos}`);
  await captura(m, "390-dialogo");
  await dialogo(m).getByRole("button", { name: "Salir sin guardar" }).click();
  await enDetalle(m);
  assert.equal(puts.length, 3, "sin PUT al salir sin guardar en el teléfono");
  pasos.push("10 teléfono 390 px");
  await ctxM.close();

  // 13) (19/12/2026) Pestaña Pago: un valor de bono mayor a $10,000,000 no se envía y se explica.
  conConceptos = true;
  const ctxB = await browser.newContext({ viewport: { width: 1440, height: 1000 }, locale: "es-MX", timezoneId: "America/Mexico_City" });
  await ctxB.addCookies([{ name: "token", value: jwtRh(), url: base }]);
  await rutas(ctxB);
  const b = await ctxB.newPage();
  ultima = b;
  b.on("pageerror", (e) => errores.push(`bonos: ${e.message}`));
  await b.goto(base + "/panel/empleados/15", { waitUntil: "domcontentloaded" });
  await enDetalle(b);
  await editarDesdeDetalle(b);
  await b.getByRole("tab", { name: "Pago" }).click();
  await b.getByRole("checkbox", { name: /Despensa/ }).check({ timeout: 15000 });
  await b.getByLabel("Valor de Despensa").fill("10000001");
  await b.getByRole("button", { name: "Guardar bonos y descuentos" }).click();
  await b.getByText("Revisa los importes: cada uno debe ser de $0 a $10,000,000.").first().waitFor();
  assert.equal(putsConceptos.length, 0, "no se envía");
  await b.getByLabel("Valor de Despensa").fill("250");
  await b.getByRole("button", { name: "Guardar bonos y descuentos" }).click();
  await b.getByText("Bonos y descuentos guardados.").first().waitFor();
  assert.deepEqual(JSON.parse(putsConceptos[0]).conceptos, [{ id_concepto: 1, asignado: true, valor: 250 }]);
  pasos.push("13 tope de importe en bonos de la ficha");
  await ctxB.close();

  assert.deepEqual(errores, []);
  exito = true;
  console.log(`OK ficha guardar: ${pasos.join(" · ")}`);
} finally {
  if (!exito && ultima) { console.error("errores de página:", errores); await captura(ultima, "falla", true)?.catch(() => {}); }
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
