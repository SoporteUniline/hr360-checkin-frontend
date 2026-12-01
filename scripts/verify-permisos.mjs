// Verificación en navegador de PERMISOS en el estilo ADAMIA (28/11/2026, pedido del dueño: «hazme Permisos con ese
// estilo»). Backend SIMULADO con datos de demostración (nada sale a internet), a 1920, 1366 y 390 px (ANCHOS=…). Revisa:
//   · lista: título Outfit sin caja, «+ Nuevo permiso» azul, tarjetas #F5F6FB que FILTRAN (la activa con borde azul),
//     una barra de filtros de 40 px (48 en celular), buscador por persona/área/empresa, tabla con encabezado suave,
//     tipo con ícono, estado en etiqueta redonda (ámbar, verde, rojo), acciones a la vista (estándar 01/12/2026):
//     Aprobar y Rechazar SOLO en pendientes, luego Editar y Eliminar (botones de ícono con aria-label);
//   · aprobar y rechazar desde la lista (PATCH de siempre) y que el renglón cambie de estado;
//   · picar el renglón abre la ficha /panel/permisos/[id] (estándar de fichas: EncabezadoFicha, FranjaDatos y secciones
//     Persona · Motivo y goce · Fechas · Observaciones y seguimiento);
//   · aprobar y rechazar desde la ficha (Editar es la principal azul);
//   · nuevo: UN solo empleado con lista desplegable con buscador (sin casillas), ?empleado= preseleccionado, errores en
//     rojo con el foco al primero, por horas, y «Guardar y ver permiso» manda UN arreglo de una persona y lleva al detalle;
//   · las reglas de diseño (scripts/lib/reglasDiseno.mjs) en lista, formulario y detalle, sin desborde.
// Uso (después de «NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build»):
//   CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-permisos.mjs
import assert from "node:assert/strict";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";
import { elegir } from "./lib/desplegable.mjs";
import { minimos, revisarDiseno } from "./lib/reglasDiseno.mjs";

const OUT = process.env.CAPTURAS || null;
const ZONA = "America/Mexico_City";
const EMPRESA = [{ id_empresa: 7, nombre: "Comercializadora Demo", zona_horaria: ZONA }];
const RH = { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Usuario", apellido_paterno: "Demo", correo: "rh@demo.mx", id_empresa: 7, id_empleado: 16,
  empresas: [7], empresas_detalle: EMPRESA, zona_horaria: ZONA };
const PERSONAS = [
  { id_empleado: 15, id_empresa: 7, nombre: "Persona", apellido_paterno: "Uno", apellido_materno: "Demo", puesto: "Cajera", estado: "Activo", dias_trabajo: "Lunes,Martes,Miércoles,Jueves,Viernes" },
  { id_empleado: 16, id_empresa: 7, nombre: "Persona", apellido_paterno: "Dos", apellido_materno: "Demo", puesto: "Jefa de RH", estado: "Activo", dias_trabajo: "Lunes,Martes,Miércoles,Jueves,Viernes" },
  { id_empleado: 17, id_empresa: 7, nombre: "Persona", apellido_paterno: "Tres", apellido_materno: "Demo", puesto: "Almacenista", estado: "Activo", dias_trabajo: "Lunes,Martes,Miércoles,Jueves,Viernes,Sábado" },
];
const T = (id, nombre, alcance, goce, horas, cambia, o = {}) => ({ id, clave: `T${id}`, nombre, id_empresa: null, es_base: true, alcance, goce_sueldo: goce,
  horas_no_trabajadas: horas, cambia_al_aplicar: cambia, fijo_ley: 0, cuenta_como_asistencia: alcance === "dia" ? 0 : 1, es_permiso: alcance === "dia" ? 0 : 1, ...o });
const TIPOS = [
  T(1, "✅ Asistencia", "dia", 1, null, 0, { cuenta_como_asistencia: 1 }),
  T(2, "❌ Falta injustificada", "dia", 0, null, 0, { fijo_ley: 1 }),
  T(3, "📝 Falta justificada", "dia", 0, null, 1, { es_permiso: 1 }),
  T(4, "⌚ Entrada después de tiempo", "entrada", 1, "reponen", 1),
];
const MOTIVOS = [{ id: 1, nombre: "Visita al médico", global: true }, { id: 2, nombre: "Permiso personal", global: true }, { id: 6, nombre: "Otro", global: true }];
const base = (id, o) => ({
  id, id_empresa: 7, empleado_id_empresa: 7, modalidad: "dias", tipo_horas: null, tratamiento: null, hora_inicio: null, hora_fin: null,
  marca_tiempo: "2026-11-25 09:30:00", fecha_actualizacion: null, actualizado_por_nombre: null, notas: null, dias_trabajo: "Lunes,Martes,Miércoles,Jueves,Viernes",
  empresa_nombre: "Comercializadora Demo", ...o,
});
const inicial = () => [
  base(501, { id_empleado: 15, empleado_nombre: "Persona Uno Demo", departamento: "Ventas", puesto: "Cajera", id_tipo_permiso: 3, tipo_permiso_nombre: "📝 Falta justificada",
    fecha_inicio: "2026-12-07", fecha_fin: "2026-12-09", estado: "Pendiente", motivo: "Trámite en el banco", id_motivo_permiso: 2, motivo_permiso: "Permiso personal", goce_sueldo: 0 }),
  base(502, { id_empleado: 16, empleado_nombre: "Persona Dos Demo", departamento: "Recursos Humanos", puesto: "Jefa de RH", id_tipo_permiso: 3, tipo_permiso_nombre: "📝 Falta justificada",
    fecha_inicio: "2026-12-10", fecha_fin: "2026-12-10", estado: "Pendiente", motivo: null, id_motivo_permiso: 1, motivo_permiso: "Visita al médico", goce_sueldo: 1 }),
  base(503, { id_empleado: 17, empleado_nombre: "Persona Tres Demo", departamento: "Almacén", puesto: "Almacenista", id_tipo_permiso: 4, tipo_permiso_nombre: "⌚ Entrada después de tiempo",
    fecha_inicio: "2026-12-02", fecha_fin: "2026-12-02", estado: "Aprobado", modalidad: "horas", tipo_horas: "llega_tarde", hora_fin: "11:00:00", motivo_permiso: "Visita al médico",
    goce_sueldo: 1, horas_no_trabajadas: "reponen", actualizado_por_nombre: "Usuario Demo", fecha_actualizacion: "2026-11-26 10:00:00" }),
  base(504, { id_empleado: 15, empleado_nombre: "Persona Uno Demo", departamento: "Ventas", puesto: "Cajera", id_tipo_permiso: 3, tipo_permiso_nombre: "📝 Falta justificada",
    fecha_inicio: "2026-11-16", fecha_fin: "2026-11-17", estado: "Rechazado", motivo: "Sin aviso previo", id_motivo_permiso: 2, motivo_permiso: "Permiso personal", goce_sueldo: 0,
    actualizado_por_nombre: "Usuario Demo", fecha_actualizacion: "2026-11-15 12:00:00" }),
];
let PERMISOS = inicial();
const pet = { masivo: [], crear: [], estado: [], listas: [] };
const stats = (filas) => ({ total: filas.length, pendientes: filas.filter((p) => p.estado === "Pendiente").length,
  aprobados: filas.filter((p) => p.estado === "Aprobado").length, rechazados: filas.filter((p) => p.estado === "Rechazado").length, cancelados: 0 });

function manejar({ ruta, metodo, url, cuerpo, json }) {
  const r = ruta.replace(/^\/checador/, "");
  if (r.startsWith("/empleados/activos")) return json({ data: PERSONAS });
  const emp = /^\/empleados\/(\d+)$/.exec(r);
  if (emp) return json(PERSONAS.find((p) => String(p.id_empleado) === emp[1]) ?? {});
  if (r.startsWith("/tiposPermiso")) return json({ tiposPermiso: TIPOS, total: TIPOS.length });
  if (r.startsWith("/motivos-permiso")) return json({ ok: true, motivos: MOTIVOS });
  if (r.startsWith("/holidays")) return json({ festivos: [{ fecha: "2026-12-08", descripcion: "Festivo de prueba" }] });
  if (r.startsWith("/vacaciones/saldo")) return json({ saldo: null });
  if (r.startsWith("/solicitudes-permiso/whatsapp")) return json({ ok: true, respuestas: [], total: 0 });
  if (r === "/solicitudes-permiso/masivo" && metodo === "POST") {
    pet.masivo.push(cuerpo);
    const p = PERSONAS.find((x) => x.id_empleado === cuerpo.ids_empleados[0]);
    PERMISOS.unshift(base(901, { id_empleado: p.id_empleado, empleado_nombre: `${p.nombre} ${p.apellido_paterno} ${p.apellido_materno}`, departamento: "Ventas", puesto: p.puesto,
      id_tipo_permiso: cuerpo.id_tipo_permiso, tipo_permiso_nombre: TIPOS.find((t) => t.id === cuerpo.id_tipo_permiso).nombre, fecha_inicio: cuerpo.fecha_inicio,
      fecha_fin: cuerpo.fecha_fin, estado: "Aprobado", motivo: cuerpo.motivo, id_motivo_permiso: cuerpo.id_motivo_permiso, motivo_permiso: "Permiso personal", goce_sueldo: 0 }));
    return json({ message: "Permisos creados y aprobados correctamente.", ids: [901] });
  }
  if (r === "/solicitudes-permiso" && metodo === "POST") { pet.crear.push(cuerpo); return json({ message: "Solicitud creada", id: 902 }); }
  const est = /^\/solicitudes-permiso\/(\d+)\/estado$/.exec(r);
  if (est && metodo === "PATCH") {
    pet.estado.push({ id: Number(est[1]), ...cuerpo });
    const p = PERMISOS.find((x) => String(x.id) === est[1]);
    if (p) Object.assign(p, { estado: cuerpo.estado, actualizado_por_nombre: "Usuario Demo", fecha_actualizacion: "2026-11-28 10:00:00" });
    return json({ ok: true });
  }
  const uno = /^\/solicitudes-permiso\/(\d+)$/.exec(r);
  if (uno && metodo === "GET") {
    const p = PERMISOS.find((x) => String(x.id) === uno[1]);
    return p ? json({ ...p }) : json({ error: "Permiso no encontrado" }, 404);
  }
  if (r === "/solicitudes-permiso") {
    pet.listas.push(url.search);
    const desde = url.searchParams.get("desde");
    const hasta = url.searchParams.get("hasta");
    const filas = PERMISOS.filter((p) => (!desde || (p.fecha_fin ?? p.fecha_inicio) >= desde) && (!hasta || p.fecha_inicio <= hasta));
    const limit = Number(url.searchParams.get("limit") || 10);
    const page = Number(url.searchParams.get("page") || 1);
    return json({ success: true, data: filas.slice((page - 1) * limit, page * limit), total: filas.length, estadisticas: stats(filas), page, limit });
  }
  return undefined;
}

const estilo = (loc) => loc.evaluate((el) => { const s = getComputedStyle(el); return { fondo: s.backgroundColor, borde: s.borderTopColor, ancho: s.borderTopWidth, radio: s.borderTopLeftRadius, alto: el.getBoundingClientRect().height, letra: s.fontSize, peso: s.fontWeight, familia: s.fontFamily }; });
const AZUL = "rgb(37, 99, 235)";
const SUAVE = "rgb(245, 246, 251)";
async function esperar(cond, texto) {
  for (let i = 0; i < 100; i++) { if (cond()) return; await dormir(100); }
  throw new Error(`No llegó: ${texto}`);
}
const captura = async (page, nombre) => { if (OUT) { await dormir(400); await page.screenshot({ path: `${OUT}/${nombre}.png`, fullPage: true }); } };
const filasVisibles = (page, movil) => page.locator(movil ? "[data-permiso-movil]" : "tr[data-permiso]");
const idsVisibles = async (page, movil) => (await filasVisibles(page, movil).evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => Number(e.dataset.permiso ?? e.dataset.permisoMovil))));

const { base: url, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
let ok = false;
try {
  const ANCHOS = (process.env.ANCHOS || "1920,1366,390").split(",").map(Number);
  for (const ancho of ANCHOS) {
    const movil = ancho < 1024;
    const tabla = ancho >= 768;
    const alto = movil ? 844 : ancho >= 1900 ? 1080 : 900;
    const sufijo = String(ancho);
    PERMISOS = inicial();
    for (const k of Object.keys(pet)) pet[k].length = 0;
    const { ctx, page } = await contexto(browser, { base: url, ancho, alto, cookie: firmar("Recruiter", { id_usuario: 1 }), usuario: () => RH, manejar });
    const errores = [];
    page.on("pageerror", (e) => errores.push(e.message));

    // ——— 1. Lista ———
    await page.goto(url + "/panel/permisos", { waitUntil: "domcontentloaded" });
    const lista = page.locator("[data-vista='lista-permisos']");
    await lista.waitFor({ timeout: 60000 });
    await filasVisibles(page, !tabla).first().waitFor({ timeout: 60000 });
    const h1 = await estilo(page.locator("[data-encabezado-pagina] h1"));
    assert.match(h1.familia, /outfit/i, `lista ${sufijo}: título en Outfit`);
    assert.equal(h1.letra, movil ? "28px" : "34px", `lista ${sufijo}: título de 34 (28 en celular)`);
    assert.equal((await estilo(page.locator("[data-encabezado-pagina]"))).fondo, "rgba(0, 0, 0, 0)", `lista ${sufijo}: título sin caja gris`);
    const titulo = await page.locator("[data-encabezado-pagina]").boundingBox();
    assert.ok(titulo.height <= (movil ? 260 : 120), `lista ${sufijo}: el encabezado no roba espacio (${Math.round(titulo.height)} px)`);
    assert.equal((await estilo(page.getByRole("button", { name: "Nuevo permiso" }))).fondo, AZUL, "«+ Nuevo permiso» azul");
    assert.equal(await page.locator("[data-vista-opcion]").count(), 2, "Tabla y Calendario como selector suave");
    // Tarjetas: fondo suave, la activa con borde azul y los números del servidor.
    const tarjeta = (clave) => page.locator(`[data-tarjeta-filtro="${clave}"]`);
    const todos = await estilo(tarjeta("todos"));
    assert.deepEqual([todos.fondo, todos.borde, todos.ancho], [SUAVE, AZUL, "2px"], `lista ${sufijo}: «Todos» activa con borde azul`);
    assert.equal((await estilo(tarjeta("Pendiente"))).borde, "rgba(0, 0, 0, 0)", "las demás sin borde");
    assert.deepEqual(await page.locator("[data-valor-tarjeta]").allInnerTexts(), ["4", "2", "1", "1"], `lista ${sufijo}: números de las tarjetas`);
    assert.match((await estilo(page.locator("[data-valor-tarjeta]").first())).familia, /outfit/i, "número en Outfit");
    // Una sola barra de filtros con todo del mismo alto (Tabla · Calendario es el selector de vista, no un filtro).
    const altos = await page.locator("[data-filtros-permisos]").evaluate((el) => [...el.querySelectorAll("input, button:not([role=tab])")].filter((x) => x.offsetParent).map((x) => Math.round(x.getBoundingClientRect().height)));
    assert.ok(altos.length >= 4 && altos.every((a) => a === (movil ? 48 : 40)), `lista ${sufijo}: filtros del mismo tamaño (${altos})`);
    // Estado en etiqueta redonda con su color, tipo con ícono y sin columna de unidad.
    if (tabla) {
      const ths = await page.locator("[data-tabla-adamia] thead th").allInnerTexts();
      assert.deepEqual(ths.map((t) => t.trim()).filter(Boolean), ["Empleado", "Tipo", "Fechas", "Días totales", "Días hábiles", "Estado", "Acciones"], "columnas (Acciones solo para el lector de pantalla)");
      const th = await estilo(page.locator("[data-tabla-adamia] thead tr"));
      assert.equal(th.fondo, SUAVE, "encabezado de fondo suave");
      const formatos = await page.locator("[data-tabla-adamia] thead th").evaluateAll((els) => [...new Set(els.map((e) => { const s = getComputedStyle(e); return `${s.fontSize}/${s.fontWeight}/${s.color}`; }))]);
      assert.equal(formatos.length, 1, `todos los títulos con el mismo formato (${formatos})`);
      assert.match(formatos[0], /^15px\/600\//, `títulos de 15 px en 600 como el mockup (${formatos})`);
      if (ancho >= 1366) {
        const sobra = await page.locator("[data-tabla-permisos] > div").first().evaluate((el) => el.scrollWidth - el.clientWidth);
        assert.ok(sobra <= 1, `lista ${sufijo}: la tabla cabe sin desplazarse (sobran ${sobra} px)`);
      }
      const fila501 = page.locator('tr[data-permiso="501"]');
      assert.match(await fila501.innerText(), /Persona Uno Demo\s*Ventas · Comercializadora Demo/, "área y empresa chiquitas debajo del nombre");
      assert.equal(await fila501.locator("svg").first().count(), 1, "tipo con ícono");
      assert.equal(await fila501.locator("[data-dias-totales]").innerText(), "3");
      assert.equal(await fila501.locator("[data-dias-habiles]").innerText(), "2", "días hábiles sin el festivo del 8");
    }
    const etiqueta = async (id) => estilo(page.locator(`${tabla ? "tr[data-permiso" : "[data-permiso-movil"}="${id}"] [data-estado]`).first());
    assert.deepEqual([(await etiqueta(501)).fondo, (await etiqueta(503)).fondo, (await etiqueta(504)).fondo],
      ["rgb(254, 243, 199)", "rgb(220, 252, 231)", "rgb(254, 226, 226)"], "Pendiente ámbar, Aprobado verde, Rechazado rojo");
    assert.ok(parseFloat((await etiqueta(501)).radio) >= 999, "etiqueta redonda");
    const fila = (id) => page.locator(`${tabla ? "tr[data-permiso" : "[data-permiso-movil"}="${id}"]`);
    const boton = (id, nombre) => fila(id).getByRole("button", { name: nombre, exact: true });
    const nombresAcciones = (id) => fila(id).locator("[data-no-row-click] button").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")));
    assert.equal(await boton(503, "Aprobar").count(), 0, "un aprobado no se aprueba otra vez");
    assert.equal(await boton(501, "Aprobar").count(), 1, "pendiente: Aprobar");
    assert.deepEqual(await nombresAcciones(501), ["Aprobar", "Rechazar", "Editar", "Eliminar"], "pendiente: Aprobar · Rechazar · Editar · Eliminar a la vista");
    assert.deepEqual(await nombresAcciones(503), ["Editar", "Eliminar"], "aprobado: Editar · Eliminar a la vista");
    await captura(page, `lista-${sufijo}`);
    await revisarDiseno(page, movil, `lista ${sufijo}`, "[data-vista='lista-permisos']");

    // Filtrar con las tarjetas.
    await tarjeta("Pendiente").click();
    await esperar(async () => true, "");
    await page.waitForFunction(() => document.querySelector('[data-tarjeta-filtro="Pendiente"]')?.getAttribute("aria-pressed") === "true");
    await dormir(300);
    assert.deepEqual((await idsVisibles(page, !tabla)).sort(), [501, 502], `lista ${sufijo}: Pendientes`);
    assert.equal((await estilo(tarjeta("Pendiente"))).borde, AZUL, "la activa cambia a Pendientes");
    await captura(page, `lista-pendientes-${sufijo}`);
    await tarjeta("Rechazado").click();
    await dormir(300);
    assert.deepEqual(await idsVisibles(page, !tabla), [504], "Rechazados");
    await tarjeta("todos").click();
    await dormir(300);
    // Buscar por persona y por área.
    await page.locator("[data-buscar-permisos]").fill("dos demo");
    await dormir(300);
    assert.deepEqual(await idsVisibles(page, !tabla), [502], "buscar «dos demo»");
    await page.locator("[data-buscar-permisos]").fill("almacen");
    await dormir(300);
    assert.deepEqual(await idsVisibles(page, !tabla), [503], "buscar por área sin acento");
    assert.deepEqual(await page.locator("[data-valor-tarjeta]").allInnerTexts(), ["1", "0", "1", "0"], "con buscador las tarjetas cuentan lo que coincide");
    await page.getByRole("button", { name: "Limpiar" }).click();
    await dormir(300);
    assert.equal((await idsVisibles(page, !tabla)).length, 4, "Limpiar regresa todo");

    // Aprobar y rechazar desde la lista.
    await boton(501, "Aprobar").click();
    await esperar(() => pet.estado.length === 1, "PATCH aprobar");
    assert.deepEqual(pet.estado[0], { id: 501, estado: "Aprobado", actualizado_por: 1 }, "aprobar: el mismo PATCH de siempre");
    await page.waitForFunction((sel) => document.querySelector(sel)?.getAttribute("data-estado") === "exito", `${tabla ? "tr[data-permiso" : "[data-permiso-movil"}="501"] [data-estado]`, { timeout: 10000 });
    await boton(502, "Rechazar").click();
    await esperar(() => pet.estado.length === 2, "PATCH rechazar");
    assert.deepEqual(pet.estado[1], { id: 502, estado: "Rechazado", actualizado_por: 1 });
    await page.waitForFunction((sel) => document.querySelector(sel)?.getAttribute("data-estado") === "error", `${tabla ? "tr[data-permiso" : "[data-permiso-movil"}="502"] [data-estado]`, { timeout: 10000 });
    // Sin «⋯» en la fila: todas las acciones caben a la vista (máximo 4).
    assert.equal(await fila(503).getByRole("button", { name: "Más acciones" }).count(), 0, "sin menú ⋯ en la fila");

    // ——— 2. Picar el renglón abre el detalle ———
    PERMISOS.find((p) => p.id === 502).estado = "Pendiente"; // otra vez pendiente para aprobarlo en el detalle
    await page.reload({ waitUntil: "domcontentloaded" });
    await fila(502).waitFor({ timeout: 60000 });
    await fila(502).locator("td, div").filter({ hasText: /Falta justificada/ }).first().click();
    await page.waitForURL(/\/panel\/permisos\/502$/, { timeout: 30000 });
    const detalle = page.locator("[data-vista='detalle-permiso']");
    await detalle.waitFor({ timeout: 30000 });
    assert.equal((await detalle.locator("h1").innerText()).trim(), "Persona Dos Demo");
    assert.equal(await detalle.getAttribute("data-estado-permiso"), "Pendiente");
    for (const t of ["Persona", "Motivo y goce", "Fechas", "Observaciones y seguimiento"]) {
      assert.equal(await detalle.getByRole("heading", { level: 2, name: t, exact: true }).count(), 1, `sección ${t}`);
    }
    assert.equal((await detalle.locator("[data-dias-destacado]").innerText()).trim(), "1", "días hábiles en la franja");
    assert.match(await page.locator("[data-goce-detalle]").innerText(), /Con goce/, "goce del permiso");
    await captura(page, `detalle-${sufijo}`);
    await revisarDiseno(page, movil, `detalle ${sufijo}`, "[data-vista='detalle-permiso']");
    // Aprobar desde la ficha (encabezado, igual en escritorio y celular). Editar es la principal (azul).
    assert.equal((await estilo(detalle.getByRole("link", { name: "Editar", exact: true }))).fondo, AZUL, "Editar es la principal (azul)");
    const aprobarDetalle = detalle.getByRole("button", { name: "Aprobar", exact: true });
    await aprobarDetalle.click();
    await esperar(() => pet.estado.length === 3, "PATCH aprobar en detalle");
    assert.deepEqual(pet.estado[2], { id: 502, estado: "Aprobado", actualizado_por: 1 });
    await page.waitForFunction(() => document.querySelector("[data-estado-permiso]")?.getAttribute("data-estado-permiso") === "Aprobado", null, { timeout: 10000 });
    assert.equal(await detalle.getByRole("button", { name: "Aprobar", exact: true }).count(), 0, "aprobado: ya no se ofrece Aprobar");
    assert.match(await page.locator("[data-ultimo-cambio]").innerText(), /Usuario Demo/, "quién lo cambió");
    // Rechazar desde el detalle (otro pendiente).
    PERMISOS.find((p) => p.id === 501).estado = "Pendiente";
    await page.goto(url + "/panel/permisos/501", { waitUntil: "domcontentloaded" });
    await detalle.waitFor({ timeout: 30000 });
    await detalle.getByRole("button", { name: "Rechazar", exact: true }).click();
    await esperar(() => pet.estado.length === 4, "PATCH rechazar en detalle");
    assert.deepEqual(pet.estado[3], { id: 501, estado: "Rechazado", actualizado_por: 1 });
    await page.waitForFunction(() => document.querySelector("[data-estado-permiso]")?.getAttribute("data-estado-permiso") === "Rechazado", null, { timeout: 10000 });
    // Un folio que no existe (u otra empresa: el servidor responde 404).
    await page.goto(url + "/panel/permisos/999", { waitUntil: "domcontentloaded" });
    await page.getByText("No encontramos este permiso").waitFor({ timeout: 30000 });

    // ——— 3. Nuevo: un solo empleado con lista desplegable con buscador ———
    await page.goto(url + "/panel/permisos", { waitUntil: "domcontentloaded" });
    await filasVisibles(page, !tabla).first().waitFor({ timeout: 60000 });
    await page.getByRole("button", { name: "Nuevo permiso" }).click();
    await page.waitForURL(/\/panel\/permisos\/nuevo/, { timeout: 30000 });
    const vista = page.locator("[data-vista='formulario-permiso']");
    await vista.waitFor({ timeout: 30000 });
    assert.equal(await vista.locator("input[type=checkbox]").count(), 0, "sin casillas: una sola persona");
    const persona = vista.locator("#permiso-empleado");
    await page.waitForFunction(() => !document.querySelector("#permiso-empleado")?.disabled, null, { timeout: 15000 });
    assert.equal(await persona.getAttribute("role"), "combobox", "persona: lista desplegable");
    assert.equal(await persona.getAttribute("data-variante"), "linea", "en línea como los demás campos");
    // A los lados no quedan huecos: las secciones usan todo el ancho de la página.
    const sec = await vista.locator("[data-seccion-formulario]").first().boundingBox();
    assert.ok(sec.width >= ancho - (movil ? 40 : 360), `nuevo ${sufijo}: la sección usa el ancho (${Math.round(sec.width)} de ${ancho})`);
    // «Qué pasó», «Motivo» y «Goce» en línea, con su ícono.
    const quePaso = await estilo(vista.getByLabel("Qué pasó"));
    assert.deepEqual([quePaso.ancho, quePaso.fondo], ["0px", "rgba(0, 0, 0, 0)"], "«Qué pasó» sin caja (solo línea abajo)");
    assert.ok(quePaso.alto >= minimos(movil).campoLinea - 0.5, `«Qué pasó» del alto de un campo en línea (${quePaso.alto})`);
    await captura(page, `nuevo-vacio-${sufijo}`);
    await revisarDiseno(page, movil, `nuevo vacío ${sufijo}`, "[data-vista='formulario-permiso']");
    // Guardar vacío: errores en rojo y el foco al primero (Persona).
    await page.getByRole("button", { name: "Guardar y ver permiso" }).click();
    const faltan = vista.locator("[data-errores-permiso]");
    await faltan.waitFor({ timeout: 5000 });
    assert.match(await faltan.innerText(), /Selecciona un empleado\.[\s\S]*Selecciona el tipo de permiso\./, "lo que falta, en el orden de la hoja");
    assert.equal(await persona.getAttribute("aria-invalid"), "true", "persona en rojo");
    await page.waitForFunction(() => document.activeElement?.id === "permiso-empleado", null, { timeout: 5000 });
    assert.equal(pet.masivo.length, 0, "sin datos no se manda nada");
    await captura(page, `nuevo-errores-${sufijo}`);
    await revisarDiseno(page, movil, `nuevo con errores ${sufijo}`, "[data-vista='formulario-permiso']");
    // Elegir persona escribiendo en el buscador.
    await persona.click();
    await page.getByRole("searchbox", { name: "Buscar por nombre o puesto" }).fill("tres");
    await page.getByRole("option", { name: /Persona Tres Demo/ }).click();
    assert.equal(await persona.getAttribute("data-valor"), "17");
    await persona.click();
    await page.getByRole("searchbox", { name: "Buscar por nombre o puesto" }).fill("cajera");
    await page.getByRole("option", { name: /Persona Uno Demo/ }).click();
    assert.equal(await persona.getAttribute("data-valor"), "15", "cambiar de persona: solo queda una");
    // Por horas (captura) y de regreso a días.
    await vista.getByRole("radio", { name: "Por horas" }).click();
    await elegir(vista.getByLabel("Qué pasó"), "3");
    await elegir(vista.getByLabel("Motivo", { exact: true }), { label: "Visita al médico" });
    await vista.locator("#permiso-dia").fill("2026-12-14");
    await elegir(vista.getByLabel("Tipo de permiso por horas"), "sale_regresa");
    await vista.getByLabel("Desde qué hora").fill("10:00");
    await vista.getByLabel("Hasta qué hora").fill("12:00");
    assert.match(await vista.locator("[data-dato-permiso]").innerText(), /2 h/, "por horas: las horas en grande");
    await captura(page, `nuevo-por-horas-${sufijo}`);
    await revisarDiseno(page, movil, `nuevo por horas ${sufijo}`, "[data-vista='formulario-permiso']");
    await vista.getByRole("radio", { name: "Días completos" }).click();
    await elegir(vista.getByLabel("Motivo", { exact: true }), { label: "Permiso personal" });
    await vista.locator("#permiso-fecha-inicio").fill("2026-12-14");
    await vista.locator("#permiso-fecha-fin").fill("2026-12-18");
    assert.match(await vista.locator("[data-dato-permiso]").innerText(), /5\s*días hábiles[\s\S]*de 5 días naturales/, "días hábiles en grande");
    await vista.locator("#permiso-observaciones").fill("Trámite personal");
    await page.getByRole("button", { name: "Guardar y ver permiso" }).click();
    await esperar(() => pet.masivo.length === 1, "POST masivo");
    assert.deepEqual(pet.masivo[0], { ids_empleados: [15], id_tipo_permiso: 3, fecha_inicio: "2026-12-14", fecha_fin: "2026-12-18",
      motivo: "Trámite personal", id_motivo_permiso: 2, goce: "sin" }, "un arreglo de UNA persona, como espera el backend");
    await page.waitForURL(/\/panel\/permisos\/901$/, { timeout: 15000 });
    await page.locator("[data-vista='detalle-permiso']").waitFor({ timeout: 30000 });
    assert.equal((await page.locator("[data-vista='detalle-permiso'] h1").innerText()).trim(), "Persona Uno Demo", "«Guardar y ver permiso» lleva al detalle");

    // ——— 4. ?empleado= preseleccionado ———
    await page.goto(url + "/panel/permisos/nuevo?empleado=16", { waitUntil: "domcontentloaded" });
    await vista.waitFor({ timeout: 30000 });
    await page.waitForFunction(() => document.querySelector("#permiso-empleado")?.dataset.valor === "16", null, { timeout: 15000 });
    assert.equal(await page.locator("[data-sin-guardar]").count(), 0, "la persona de la dirección no cuenta como cambio");

    assert.deepEqual(errores.filter((m) => !/ResizeObserver|hydrat/i.test(m)), [], `errores en la página (${sufijo})`);
    await ctx.close();
    console.log(`✔ ${sufijo}: lista (tarjetas que filtran, buscador, etiquetas, aprobar y rechazar), detalle (aprobar y rechazar, 404), nuevo con una sola persona (buscador, errores, por horas, guardar → detalle) y ?empleado=`);
  }
  ok = true;
} finally {
  await browser.close();
  cerrar();
}
if (!ok) process.exit(1);
