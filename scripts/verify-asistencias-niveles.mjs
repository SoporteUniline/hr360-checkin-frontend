// (30/11/2026) Verificación en navegador real (Chromium + Next compilado) de Asistencias › Registros · «Agrupar por
// niveles» (src/lib/asistencia/agruparNiveles.mjs, AgruparNiveles.jsx):
//   1440: elegir Año → Empleado → Tipo de registro (un campo no se ofrece dos veces; con 3 ya no se agrega), encabezados
//         con sangría por nivel, orden (años descendente, nombres A→Z), número de registros y % de asistencia del grupo
//         (null → «Sin días laborables»); reordenar con el teclado (el foco sigue al nivel movido); plegar un grupo,
//         «Plegar todo», «Hasta Empleado» y «Desplegar todo»; quitar un nivel; se recuerda al recargar; con páginas de 10
//         los grupos cuentan TODO el periodo (consulta del periodo, no la página); «Sin agrupar» limpia; sin desbordes.
//   390:  botón «Agrupar» → hoja inferior con la lista vertical, grupos en las tarjetas del celular, sin desbordes.
// Nombres ficticios. Backend simulado con page.route; ninguna petición sale a internet.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build
//      PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-asistencias-niveles.mjs
// CAPTURAS=<carpeta> guarda capturas a 1440 y 390.
import assert from "node:assert/strict";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";
import { aplanarArbol, armarArbol } from "../src/lib/asistencia/agruparNiveles.mjs";

// (30/11/2026) Colores del Monitor (src/app/panel/monitor/comunes.jsx: PUNTO_GRUPO del encabezado y CHIP[TONO_GRUPO] del
// círculo de iniciales). Asistencias agrupada por «Situación de hoy» debe pintar exactamente estos.
const PUNTO_MONITOR = { atencion: "bg-red-500", permiso: "bg-violet-500", saldran_tarde: "bg-blue-500", jornada: "bg-green-500", proximos: "bg-slate-400", salieron: "bg-slate-300" };
const AVATAR_MONITOR = { atencion: "bg-red-100 text-red-800", permiso: "bg-violet-100 text-violet-800", saldran_tarde: "bg-blue-100 text-blue-800",
  jornada: "bg-green-100 text-green-800", proximos: "bg-slate-100 text-slate-700", salieron: "bg-slate-100 text-slate-700", neutro: "bg-slate-100 text-slate-700" };
// Color calculado de una clase de Tailwind en esta página (un elemento de prueba con esa clase).
const colorDe = (page, clase) => page.evaluate((c) => {
  const el = document.createElement("span");
  el.className = c;
  document.body.appendChild(el);
  const cs = getComputedStyle(el);
  const r = { fondo: cs.backgroundColor, texto: cs.color };
  el.remove();
  return r;
}, clase);
// Revisa puntos y círculos contra los colores del Monitor y contra el grupo que calcula la regla pura.
async function revisarColores(page, ambito, esperado) {
  const puntos = await page.locator(`${ambito} [data-punto-grupo]`).evaluateAll((els) => els.map((e) => ({ g: e.dataset.puntoGrupo, fondo: getComputedStyle(e).backgroundColor })));
  assert.ok(puntos.length > 0, "hay puntos de color en los encabezados");
  assert.deepEqual(puntos.map((p) => p.g), esperado.grupos, "un punto por grupo de situación, en orden");
  for (const p of puntos) assert.equal(p.fondo, (await colorDe(page, PUNTO_MONITOR[p.g])).fondo, `punto de ${p.g} igual al Monitor`);
  const avatares = await page.locator(`${ambito} [data-avatar-grupo]`).evaluateAll((els) => els.map((e) => ({ g: e.dataset.avatarGrupo, fondo: getComputedStyle(e).backgroundColor, texto: getComputedStyle(e).color, ini: e.innerText.trim() })));
  assert.deepEqual(avatares.map((a) => a.g), esperado.filas, "cada fila con el color de su grupo");
  for (const a of avatares) {
    const c = await colorDe(page, AVATAR_MONITOR[a.g]);
    assert.equal(a.fondo, c.fondo, `círculo de ${a.g}: fondo igual al Monitor`);
    assert.equal(a.texto, c.texto, `círculo de ${a.g}: texto igual al Monitor`);
    assert.match(a.ini, /^P[UDT]$/, "iniciales");
  }
  return puntos.length;
}
// Lo que la regla pura dice (mismo reloj fijo): grupos de situación en orden y el grupo de cada fila.
function esperadoSituacion(niveles) {
  const r = aplanarArbol(armarArbol(FILAS, niveles, { ahoraMs: AHORA.getTime(), zona: ZONA }));
  return { grupos: r.filter((x) => x.tipo === "grupo" && x.grupoMonitor).map((x) => x.grupoMonitor), filas: r.filter((x) => x.tipo === "fila").map((x) => x.grupoMonitor) };
}

const OUT = process.env.CAPTURAS || null;
const ZONA = "America/Mexico_City";
const AHORA = new Date("2026-11-30T18:00:00Z"); // mediodía en CDMX
const EMPRESA = [{ id_empresa: 10, nombre: "Empresa Demo", zona_horaria: ZONA }];
const RH = { id_usuario: -1, tipo_usuario: "Recruiter", nombre: "Persona", apellido_paterno: "RH Demo", id_empresa: 10, empresas: [10],
  empresas_detalle: EMPRESA, zona_horaria: ZONA };
const NORMAL = { tipo: "normal", nombre: "Día normal", pago: "" };

let n = 0;
const fila = (quien, fecha, tipo = "Asistencia", o = {}) => {
  const id = ++n;
  const asistio = tipo === "Asistencia";
  return {
    id, id_empleado: { Uno: 1, Dos: 2, Tres: 3 }[quien], id_empresa: 10, nombre: "Persona", apellido_paterno: quien, apellido_materno: "Demo",
    departamento: quien === "Tres" ? "Almacén" : "Ventas", fecha, zona_horaria: ZONA, tipo_registro_nombre: tipo, asistencia: asistio ? 1 : 0, goce_sueldo: 1,
    hora_entrada_programada: "09:00:00", hora_salida_programada: "17:00:00", entrada: asistio ? `${fecha} 09:00:00` : null,
    salida: asistio ? `${fecha} 17:00:00` : null, dia: NORMAL, checadas_vivas: asistio ? 1 : 0, minutos_trabajados: asistio ? 480 : null,
    minutos_extra: 0, minutos_extra_por_autorizar: 0, motivos_resumen: "", estadoAsistencia: asistio ? "Presente" : "Ausente",
    estado_calculado: asistio ? { clave: "ok", texto: "Asistió" } : { clave: "falta", texto: tipo }, ...o,
  };
};
// 2026: Uno trabajó 3 y faltó 1 (75 %); Dos trabajó 2, 1 vacaciones (100 %); Tres solo descansos (Sin días laborables).
// 2025: Uno trabajó 1 y faltó 1 (50 %); Dos trabajó 1.
const FILAS = [
  fila("Uno", "2026-11-27"), fila("Dos", "2026-11-27"), fila("Tres", "2026-11-29", "Día de descanso"),
  fila("Uno", "2026-11-26", "Falta injustificada"), fila("Dos", "2026-11-26", "Vacaciones"), fila("Tres", "2026-11-22", "Día de descanso"),
  fila("Uno", "2026-10-15"), fila("Dos", "2026-10-15"), fila("Uno", "2026-10-14"),
  fila("Uno", "2025-12-30"), fila("Uno", "2025-12-29", "Falta injustificada"), fila("Dos", "2025-12-29"),
];
const tiposPermiso = [
  { id: 1, nombre: "Asistencia", cuenta_como_asistencia: 1, rol: "asistencia", captura: 1 },
  { id: 2, nombre: "Falta injustificada", cuenta_como_asistencia: 0, rol: "inasistencia", captura: 1 },
  { id: 5, nombre: "Día de descanso", cuenta_como_asistencia: 0, goce_sueldo: 1, fijo_ley: 1 },
  { id: 6, nombre: "Vacaciones", cuenta_como_asistencia: 0, fijo_ley: 1, descuenta_vacaciones: 1 },
];
const pet = [];
function manejar({ ruta, metodo, url, json }) {
  if (ruta === "/checador/tiposPermiso") return json({ tiposPermiso });
  if (ruta === "/checador/motivos-permiso") return json({ ok: true, motivos: [] });
  if (ruta === "/checador/empleados") return json({ data: [], total: 0 });
  if (ruta === "/checador/asistencias" && metodo === "GET") {
    const q = Object.fromEntries(url.searchParams);
    pet.push(q);
    // Respeta page / limit como el servidor: así se prueba la tabla paginada.
    const limit = Number(q.limit || 10);
    const page = Number(q.page || 1);
    const regs = FILAS.slice((page - 1) * limit, page * limit);
    return json({ registros: regs, total: FILAS.length, page, aplicarPaginacion: true });
  }
  if (ruta.includes("eventos-checada")) return json({});
  if (metodo === "GET") return json([]);
  return undefined;
}

const errores = [];
const ignorar = (m) => /ResizeObserver|Failed to load resource|hydrat/i.test(m);
async function sinDesborde(loc, etiqueta) {
  const sobra = await loc.evaluate((el) => el.scrollWidth - el.clientWidth);
  assert.ok(sobra <= 1, `${etiqueta}: desplazamiento horizontal (${sobra}px)`);
}
async function esperar(cond, texto) {
  for (let i = 0; i < 100; i++) { if (await cond()) return; await dormir(100); }
  throw new Error(`No llegó: ${texto}`);
}
// Encabezados de grupo visibles: [nivel, «texto»].
const grupos = (page) => page.locator("tbody tr[data-grupo]").evaluateAll((trs) =>
  trs.map((tr) => [Number(tr.dataset.nivel), tr.innerText.replace(/\s+/g, " ").trim()]));
const filasDatos = (page) => page.locator("tbody tr:not([data-grupo])").evaluateAll((trs) => trs.filter((tr) => /Persona (Uno|Dos|Tres)/.test(tr.innerText)).length);
const nivelesElegidos = (page) => page.locator("[data-selector-niveles] [data-nivel-item]").evaluateAll((li) => li.map((x) => x.dataset.nivelItem));
async function elegirPeriodo(page, preset) {
  await page.locator("button:has(> svg.lucide-calendar-days):has(> svg.lucide-chevron-down.ml-1)").click();
  const dlg = page.getByRole("dialog", { name: "Seleccionar rango de fechas" });
  await dlg.getByRole("button", { name: preset, exact: true }).click();
  await dlg.getByRole("button", { name: "Aplicar" }).click();
  await dlg.waitFor({ state: "detached" });
}
const abrirAgrupar = async (page) => {
  await page.locator("[data-agrupar-boton]").click();
  await page.locator("[data-selector-niveles]").waitFor();
};
const cerrarMenu = async (page) => {
  await page.keyboard.press("Escape");
  await page.locator("[data-selector-niveles]").waitFor({ state: "detached" });
};

const { base, firmar, cerrar } = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
let ok = false;
try {
  // ——— Escritorio 1440 ———
  const { ctx, page } = await contexto(browser, { base, ancho: 1440, alto: 1000, cookie: firmar("Recruiter", { id_usuario: -1 }), usuario: () => RH, manejar });
  page.on("pageerror", (e) => errores.push(e.message));
  await page.clock.setFixedTime(AHORA);
  await page.goto(base + "/panel/registro-asistencia", { waitUntil: "domcontentloaded" });
  await page.getByRole("tab", { name: "Registros" }).click();
  await page.locator("tr", { hasText: "Persona Uno" }).first().waitFor({ timeout: 60000 }); // la tabla muestra nombre y primer apellido
  await elegirPeriodo(page, "Este año");
  await dormir(600);
  assert.equal(await page.locator("tr[data-grupo]").count(), 0, "fuera de Hoy arranca sin agrupar");
  assert.match(await page.locator("[data-agrupar-boton]").innerText(), /^Agrupar$/);

  // 1) Elegir Año → Empleado → Tipo de registro.
  await abrirAgrupar(page);
  const chips = await page.locator("[data-agregar-nivel]").evaluateAll((b) => b.map((x) => x.innerText.trim()));
  assert.deepEqual(chips, ["Empleado", "Día", "Mes", "Año", "Año-Mes", "Unidad de negocio", "Departamento", "Tipo de registro", "Estado"],
    "campos ofrecidos (sin «Situación de hoy» fuera de Hoy)");
  for (const c of ["anio", "empleado", "tipo"]) await page.locator(`[data-agregar-nivel="${c}"]`).click();
  assert.deepEqual(await nivelesElegidos(page), ["anio", "empleado", "tipo"]);
  assert.equal(await page.locator("[data-agregar-nivel]").count(), 0, "con 3 niveles ya no se agregan más");
  assert.match(await page.locator("[data-selector-niveles]").innerText(), /Ya tienes 3 niveles/);
  if (OUT) await page.screenshot({ path: `${OUT}/1440-selector-niveles.png` });
  // Un campo no se puede elegir dos veces: al quitar Tipo vuelve a ofrecerse, pero Año y Empleado no.
  await page.getByRole("button", { name: "Quitar Tipo de registro" }).click();
  const ofrecidos = await page.locator("[data-agregar-nivel]").evaluateAll((b) => b.map((x) => x.dataset.agregarNivel));
  assert.ok(!ofrecidos.includes("anio") && !ofrecidos.includes("empleado") && ofrecidos.includes("tipo"), `ofrecidos: ${ofrecidos}`);
  await page.locator('[data-agregar-nivel="tipo"]').click();
  await cerrarMenu(page);
  assert.match(await page.locator("[data-agrupar-boton]").innerText(), /Agrupar: Año › Empleado › Tipo de registro/);

  // 2) Árbol: años descendente, nombres A→Z, tipos A→Z; número de registros y % del grupo.
  await page.locator('tr[data-grupo="2026"]').waitFor({ timeout: 10000 });
  const g = await grupos(page);
  assert.deepEqual(g.filter(([nv]) => nv === 0).map(([, t]) => t), [
    "2026 · 9 registros 83% asistencia", // trabajaron 5 (Uno 3, Dos 2), faltó 1: 5/6
    "2025 · 3 registros 67% asistencia",
  ]);
  const de2026 = g.slice(0, g.findIndex(([nv, t]) => nv === 0 && t.startsWith("2025")));
  assert.deepEqual(de2026.filter(([nv]) => nv === 1).map(([, t]) => t), [
    "Persona Dos Demo · 3 registros 100% asistencia",
    "Persona Tres Demo · 2 registros Sin días laborables",
    "Persona Uno Demo · 4 registros 75% asistencia",
  ]);
  assert.deepEqual(de2026.filter(([nv]) => nv === 2).slice(0, 2).map(([, t]) => t), [
    "Asistencia · 2 registros 100% asistencia", "Vacaciones · 1 registro Sin días laborables",
  ]);
  assert.equal(await filasDatos(page), FILAS.length, "todas las filas debajo de sus grupos");
  // Sangría por nivel.
  const sangria = await page.locator("tbody tr[data-grupo] td > div").evaluateAll((ds) => ds.slice(0, 3).map((d) => parseFloat(getComputedStyle(d).paddingLeft)));
  assert.ok(sangria[0] < sangria[1] && sangria[1] < sangria[2], `sangría ${sangria}`);
  await sinDesborde(page.locator("html"), "1440 agrupada");
  const cortados = await page.locator("tbody tr[data-grupo] td").evaluateAll((tds) => tds.filter((td) => td.scrollWidth > td.clientWidth + 1).length);
  assert.equal(cortados, 0, "encabezados sin recortar");
  if (OUT) { await dormir(300); await page.screenshot({ path: `${OUT}/1440-anio-empleado-tipo.png`, fullPage: true }); }

  // 3) Reordenar con el teclado: «Subir Tipo de registro» dos veces → Tipo, Año, Empleado; el foco sigue al nivel.
  await abrirAgrupar(page);
  await page.getByRole("button", { name: "Subir Tipo de registro" }).focus();
  await page.keyboard.press("Enter");
  assert.deepEqual(await nivelesElegidos(page), ["anio", "tipo", "empleado"]);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Subir Tipo de registro", "el foco sigue a Tipo");
  await page.keyboard.press("Enter");
  assert.deepEqual(await nivelesElegidos(page), ["tipo", "anio", "empleado"]);
  // Ya es el primero: «Subir» queda deshabilitado y el foco pasa a «Bajar».
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Bajar Tipo de registro");
  await cerrarMenu(page);
  await esperar(async () => (await grupos(page))[0]?.[1].startsWith("Asistencia"), "primer nivel por tipo");
  assert.deepEqual((await grupos(page)).filter(([nv]) => nv === 0).map(([, t]) => t.split(" · ")[0]),
    ["Asistencia", "Día de descanso", "Falta injustificada", "Vacaciones"]);
  // De vuelta a Año → Empleado → Tipo.
  await abrirAgrupar(page);
  await page.getByRole("button", { name: "Bajar Tipo de registro" }).click();
  await page.getByRole("button", { name: "Bajar Tipo de registro" }).click();
  assert.deepEqual(await nivelesElegidos(page), ["anio", "empleado", "tipo"]);
  await cerrarMenu(page);
  await page.locator('tr[data-grupo="2026"]').waitFor();

  // 4) Plegar: un grupo con su flecha, «Plegar todo», «Hasta Empleado» y «Desplegar todo».
  const flecha2026 = page.getByRole("button", { name: "Plegar 2026", exact: true });
  await flecha2026.click();
  assert.equal(await page.getByRole("button", { name: "Desplegar 2026", exact: true }).getAttribute("aria-expanded"), "false");
  assert.equal(await filasDatos(page), 3, "plegado 2026: solo quedan las 3 filas de 2025");
  assert.deepEqual((await grupos(page)).map(([nv, t]) => [nv, t.split(" · ")[0]]).slice(0, 2), [[0, "2026"], [0, "2025"]]);
  await page.getByRole("button", { name: "Desplegar 2026", exact: true }).click();
  assert.equal(await filasDatos(page), FILAS.length);
  await page.getByRole("button", { name: "Plegar todo", exact: true }).click();
  assert.deepEqual((await grupos(page)).map(([nv]) => nv), [0, 0]);
  assert.equal(await filasDatos(page), 0);
  if (OUT) await page.screenshot({ path: `${OUT}/1440-plegado-todo.png` });
  await page.getByRole("button", { name: "Hasta Empleado", exact: true }).click();
  assert.deepEqual((await grupos(page)).map(([nv]) => nv), [0, 1, 1, 1, 0, 1, 1]);
  assert.equal(await filasDatos(page), 0);
  await page.getByRole("button", { name: "Desplegar todo", exact: true }).click();
  assert.equal(await filasDatos(page), FILAS.length);

  // 5) Quitar un nivel: Año → Empleado.
  await abrirAgrupar(page);
  await page.getByRole("button", { name: "Quitar Tipo de registro" }).click();
  await cerrarMenu(page);
  await esperar(async () => !(await grupos(page)).some(([nv]) => nv === 2), "sin tercer nivel");
  assert.match(await page.locator("[data-agrupar-boton]").innerText(), /Agrupar: Año › Empleado$/);

  // 6) Se recuerda al recargar (localStorage), aun con el periodo de hoy.
  assert.equal(await page.evaluate(() => localStorage.getItem("adamia-asistencia-agrupar-niveles")), '["anio","empleado"]');
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.getByRole("tab", { name: "Registros" }).click();
  await page.locator('tr[data-grupo="2026"]').waitFor({ timeout: 60000 });
  assert.match(await page.locator("[data-agrupar-boton]").innerText(), /Agrupar: Año › Empleado$/);
  assert.deepEqual((await grupos(page)).map(([nv]) => nv), [0, 1, 1, 1, 0, 1, 1]);

  // 6b) Colores del Monitor. Con Año → Empleado: círculos en gris neutro y encabezados sin punto.
  assert.equal(await page.locator("tbody [data-punto-grupo]").count(), 0, "sin situación no hay puntos");
  const neutros = await page.locator("tbody [data-avatar-grupo]").evaluateAll((els) => els.map((e) => e.dataset.avatarGrupo));
  assert.equal(neutros.length, FILAS.length);
  assert.ok(neutros.every((g) => g === "neutro"), "círculos en gris neutro");
  // Situación de hoy → Empleado (con Hoy): punto del grupo y círculo del color de su grupo, iguales al Monitor.
  await abrirAgrupar(page);
  await page.getByRole("button", { name: "Sin agrupar", exact: true }).click();
  for (const c of ["situacion", "empleado"]) await page.locator(`[data-agregar-nivel="${c}"]`).click();
  await cerrarMenu(page);
  await page.locator("tbody [data-punto-grupo]").first().waitFor({ timeout: 10000 });
  const nPuntos = await revisarColores(page, "tbody", esperadoSituacion(["situacion", "empleado"]));
  console.log(`  · colores del Monitor: ${nPuntos} encabezados con punto y ${FILAS.length} círculos con el color de su grupo`);
  if (OUT) { await dormir(300); await page.screenshot({ path: `${OUT}/1440-situacion-colores.png`, fullPage: true }); }
  await sinDesborde(page.locator("html"), "1440 situación con colores");

  // 7) Tabla paginada (10 por página): los grupos cuentan TODO el periodo, no la página.
  await abrirAgrupar(page);
  await page.getByRole("button", { name: "Sin agrupar" }).click();
  await cerrarMenu(page);
  await page.locator("tr[data-grupo]").first().waitFor({ state: "detached" });
  assert.equal(await page.evaluate(() => localStorage.getItem("adamia-asistencia-agrupar-niveles")), null, "«Sin agrupar» olvida la elección");
  await page.getByRole("button", { name: "Todos", exact: true }).click();
  await page.getByRole("menuitem", { name: "10 por página" }).click();
  await esperar(async () => (await filasDatos(page)) === 10, "página de 10");
  const antes = pet.length;
  await abrirAgrupar(page);
  await page.locator('[data-agregar-nivel="anio"]').click();
  await cerrarMenu(page);
  await page.locator('tr[data-grupo="2026"]').waitFor({ timeout: 10000 });
  assert.match(await page.locator('tr[data-grupo="2026"]').innerText(), /9 registros/);
  assert.match(await page.locator('tr[data-grupo="2025"]').innerText(), /3 registros/);
  assert.equal(await filasDatos(page), FILAS.length, "agrupado muestra todo el periodo");
  assert.match(await page.locator("[data-aviso-agrupado]").innerText(), /Agrupado con 12 registros del periodo/);
  assert.ok(pet.some((q) => Number(q.limit) >= 1000000), "se pidió el periodo completo");
  console.log(`  · paginada: ${pet.length - antes} petición(es) nuevas al agrupar (el periodo ya se había pedido para tarjetas y filtros)`);
  if (OUT) await page.screenshot({ path: `${OUT}/1440-paginada-agrupada.png`, fullPage: true });
  await sinDesborde(page.locator("html"), "1440 paginada agrupada");
  await ctx.close();

  // ——— Celular 390 ———
  const m = await contexto(browser, { base, ancho: 390, alto: 844, cookie: firmar("Recruiter", { id_usuario: -1 }), usuario: () => RH, manejar });
  const pm = m.page;
  pm.on("pageerror", (e) => errores.push(e.message));
  await pm.clock.setFixedTime(AHORA);
  await pm.goto(base + "/panel/registro-asistencia", { waitUntil: "domcontentloaded" });
  await pm.getByRole("tab", { name: "Registros" }).click();
  await pm.getByText("Persona Uno Demo").first().waitFor({ timeout: 60000 });
  await pm.getByRole("button", { name: "Agrupar", exact: true }).click();
  const hoja = pm.locator("[data-hoja-agrupar]");
  await hoja.waitFor({ timeout: 15000 });
  await dormir(500);
  for (const c of ["anio", "empleado"]) await hoja.locator(`[data-agregar-nivel="${c}"]`).click();
  assert.deepEqual(await hoja.locator("[data-nivel-item]").evaluateAll((li) => li.map((x) => x.dataset.nivelItem)), ["anio", "empleado"]);
  await sinDesborde(hoja, "hoja 390");
  const botones = await hoja.locator("[data-nivel-item] button").evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().height));
  assert.ok(botones.every((h) => h >= 43.5), `botones de 44 px en celular: ${botones}`);
  const caja = await hoja.boundingBox();
  assert.ok(caja.x >= 0 && caja.x + caja.width <= 390.5, `la hoja cabe (${caja.x}, ${caja.width})`);
  if (OUT) await pm.screenshot({ path: `${OUT}/390-hoja-agrupar.png` });
  await hoja.getByRole("button", { name: "Ver resultados" }).click();
  await hoja.waitFor({ state: "detached", timeout: 10000 });
  await pm.locator('[data-grupos-movil] [data-grupo="2026"]').waitFor({ timeout: 10000 });
  const gm = await pm.locator("[data-grupos-movil] [data-grupo]").evaluateAll((bs) => bs.map((b) => [Number(b.dataset.nivel), b.innerText.replace(/\s+/g, " ").trim()]));
  assert.deepEqual(gm.slice(0, 2), [[0, "2026 9 registros · 83% asistencia"], [1, "Persona Dos Demo 3 registros · 100% asistencia"]]);
  assert.match(await pm.locator("[data-agrupado-movil]").innerText(), /Agrupado: Año › Empleado/);
  await sinDesborde(pm.locator("html"), "página 390");
  await sinDesborde(pm.locator("body"), "body 390");
  if (OUT) await pm.screenshot({ path: `${OUT}/390-grupos.png` });
  assert.ok((await pm.locator("[data-grupos-movil] [data-avatar-grupo]").evaluateAll((e) => e.map((x) => x.dataset.avatarGrupo))).every((g) => g === "neutro"),
    "celular con Año → Empleado: círculos en gris neutro");
  // Colores del Monitor en celular: Situación de hoy → Empleado.
  await pm.getByRole("button", { name: /^Agrupar/ }).first().click();
  await hoja.waitFor({ timeout: 15000 });
  await dormir(400);
  await hoja.getByRole("button", { name: "Sin agrupar", exact: true }).click();
  for (const c of ["situacion", "empleado"]) await hoja.locator(`[data-agregar-nivel="${c}"]`).click();
  await hoja.getByRole("button", { name: "Ver resultados" }).click();
  await hoja.waitFor({ state: "detached", timeout: 10000 });
  await pm.locator("[data-grupos-movil] [data-punto-grupo]").first().waitFor({ timeout: 10000 });
  await revisarColores(pm, "[data-grupos-movil]", esperadoSituacion(["situacion", "empleado"]));
  await sinDesborde(pm.locator("html"), "390 situación con colores");
  if (OUT) await pm.screenshot({ path: `${OUT}/390-situacion-colores.png` });
  // Vuelve a Año → Empleado para lo que sigue.
  await pm.getByRole("button", { name: /^Agrupar/ }).first().click();
  await hoja.waitFor({ timeout: 15000 });
  await dormir(400);
  await hoja.getByRole("button", { name: "Sin agrupar", exact: true }).click();
  for (const c of ["anio", "empleado"]) await hoja.locator(`[data-agregar-nivel="${c}"]`).click();
  await hoja.getByRole("button", { name: "Ver resultados" }).click();
  await hoja.waitFor({ state: "detached", timeout: 10000 });
  await pm.locator('[data-grupos-movil] [data-grupo="2026"]').waitFor({ timeout: 10000 });
  // Plegar en celular y quitar.
  await pm.locator('[data-grupos-movil] [data-grupo="2026"]').click();
  assert.equal(await pm.locator('[data-grupos-movil] [data-grupo="2026"]').getAttribute("aria-expanded"), "false");
  await pm.locator("[data-agrupado-movil]").getByRole("button", { name: "Quitar" }).click();
  await pm.locator("[data-grupos-movil]").waitFor({ state: "detached" });
  await m.ctx.close();

  assert.deepEqual(errores.filter((e) => !ignorar(e)), [], `errores de JS: ${errores.join(" | ")}`);
  ok = true;
  console.log("OK Año → Empleado → Tipo con sangría, orden, conteo y % por grupo · sin campos repetidos ni más de 3 · reordenar con teclado (foco sigue) · plegar uno, todo, hasta Empleado y desplegar · quitar nivel · se recuerda al recargar · paginada de 10: grupos con todo el periodo · 390 con hoja inferior y grupos en tarjetas · sin desbordes · sin errores de JS");
} catch (e) {
  if (OUT) {
    for (const c of browser.contexts()) for (const p of c.pages()) await p.screenshot({ path: `${OUT}/fallo-${p.viewportSize().width}.png`, fullPage: true }).catch(() => {});
  }
  console.error("peticiones:", pet.length, "errores JS:", errores);
  throw e;
} finally {
  await browser.close();
  cerrar();
  await dormir(100);
  if (!ok) process.exitCode = 1;
}
