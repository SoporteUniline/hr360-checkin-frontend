// (16/12/2026) Piloto de homologación visual — «Decisiones definitivas» del dueño (docs/sistema-diseno.md §10).
// Verificación en navegador con el backend SIMULADO (datos de demostración; nada sale a internet), a 1440 y 390 px, de las
// 7 vistas del piloto: Proyectos, Checklists, Revisar, Detalle de revisión, Cumplimiento, Tareas (tablero) y celular.
//   · El alta («Nuevo…») está arriba a la derecha del encabezado (regla 5) y no en la barra de la tabla.
//   · Filtros y buscador CON CAJA en una fila role=search (regla 3); la paginación va ENCIMA de la tabla.
//   · Sin desborde horizontal de la página a 1440 ni a 390; a 390 todo lo táctil mide ≥ 44 px (regla 6).
//   · Colores por intención (regla 7): Archivar azul, Restaurar y Aprobar verdes (componente oficial), crear azul.
//   · Revisar → detalle → volver conserva búsqueda, filtros, página y la fila (y el botón Atrás también); nada se abre solo.
//   · Reintentar cuando falla la lista o el detalle; el comentario del revisor no se pierde al recargar ni si falla guardar.
//   · Aprobar manda la MISMA petición de siempre (POST /checador/tareas/envios/<id>/revisar con aprobar, comentario,
//     correcciones y versión).
// Uso (después de «NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build»):
//   CAPTURAS=/ruta PLAYWRIGHT_MODULE_PATH=/opt/node22/lib/node_modules/playwright node scripts/verify-piloto-homologacion.mjs
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium, contexto, dormir, levantarNext } from "./capturas-ayuda/comun.mjs";

const OUT = process.env.CAPTURAS || null;
if (OUT) mkdirSync(OUT, { recursive: true });
const ANCHOS = (process.env.ANCHOS || "1440,390").split(",").map(Number);
const ZONA = "America/Mexico_City";
const HOY = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(new Date());
const dia = (n) => new Date(Date.parse(`${HOY}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);

// ── Datos de demostración ───────────────────────────────────────────────────────────────────────────────────────────
const EMPRESA = { id_empresa: 7, nombre: "Comercializadora Demo", zona_horaria: ZONA };
const RH = { id_usuario: 1, tipo_usuario: "Recruiter", nombre: "Usuario", apellido_paterno: "Demo", correo: "rh@demo.mx", id_empresa: 7, id_empleado: 16, empresas: [7], empresas_detalle: [EMPRESA], zona_horaria: ZONA };
const NOMBRES = ["Lucía Herrera Paz", "Marco Díaz Lugo", "Renata Solís Vega", "Tomás Ibarra Celis", "Paula Ochoa Rey", "Iván Robles Mena", "Sara Quintero Gil",
  "Hugo Navarro Pons", "Elena Varela Cruz", "Diego Lozano Sanz", "Marina Cabrera Luna", "Óscar Peralta Ruiz", "Valeria Montes Ruiz", "Julio Campos Ortiz"];
const PUESTOS = [{ id: 1, nombre: "Cajera" }, { id: 2, nombre: "Encargado de turno" }, { id: 3, nombre: "Almacenista" }, { id: 4, nombre: "Vendedor" }];
const SUCURSALES = ["Matriz", "Sucursal Norte", "Sucursal Sur"];
const PERSONAS = NOMBRES.map((nombre, i) => ({ id: 101 + i, nombre, puesto: PUESTOS[i % 4].nombre, id_puesto: PUESTOS[i % 4].id, sucursal: SUCURSALES[i % 3],
  departamento: ["Ventas", "Operación", "Almacén"][i % 3], hoy: ["en_jornada", "salio", "sin_checar"][i % 3], id_jefe_inmediato: null }));
const PROYECTOS = [
  { id: 1, nombre: "Apertura sucursal Norte", descripcion: "Todo lo necesario para abrir la nueva sucursal en la zona norte de la ciudad.", color: "#2563eb", id_responsable_empleado: 102, fecha_fin: dia(6) },
  { id: 2, nombre: "Inventario de fin de año", descripcion: "Conteo físico y ajustes en las tres sucursales.", color: "#059669", id_responsable_empleado: 104, fecha_fin: dia(14) },
  { id: 3, nombre: "Remodelación de cocina", descripcion: "", color: "#d97706", id_responsable_empleado: null, fecha_fin: null },
];
const ARCHIVADOS = [{ id: 9, nombre: "Campaña de verano", descripcion: "Promociones de julio y agosto.", color: "#7c3aed", fecha_fin: "2026-08-31", tareas: 4, hechas: 4 }];
const T = (id, titulo, estado, resp, fecha, o = {}) => ({ id, titulo, descripcion: "", id_proyecto: null, id_responsable: resp, prioridad: "media", estado, fecha_limite: fecha, pide_foto: 0, version: 1, pasos: [], comentarios: [], fotos: [], historial: [], ...o });
const TAREAS = [
  T(1, "Limpiar bodega", "por_hacer", 101, dia(-1), { prioridad: "baja" }), T(2, "Decorar el comedor", "por_hacer", 103, dia(5)),
  T(3, "Revisar extintores", "en_proceso", 102, dia(1), { id_proyecto: 1, prioridad: "alta" }), T(4, "Inventario de playeras", "en_revision", 104, HOY, { id_proyecto: 2 }),
  T(5, "Configurar terminal de cobro", "hecho", 105, dia(-3), { id_proyecto: 1 }), T(6, "Pintar fachada", "por_hacer", 106, dia(-2), { id_proyecto: 1, prioridad: "alta" }),
];
const opc = (id, texto, valor) => ({ id, texto, valor, activo: true });
const P = (id, texto, tipo, o = {}) => ({ id, texto, tipo, peso: 1, obligatoria: 1, permite_na: 0, pide_foto: 0, correcta: "si", minimo: null, maximo: null, unidad: null, opciones: [], ...o });
const NOMBRES_CK = ["Apertura de sucursal", "Cierre de caja", "Limpieza de baños", "Recepción de mercancía", "Revisión de extintores", "Orden de bodega",
  "Exhibición de tienda", "Corte de caja intermedio", "Seguridad al cierre", "Revisión de refrigeradores", "Atención en mostrador"];
const CHECKLISTS = NOMBRES_CK.map((nombre, i) => ({
  id: 201 + i, nombre, version: 1, frecuencia: i % 3 === 1 ? "semanal" : "diario", dias_semana: i % 3 === 1 ? "1,3,5" : "", fecha_unica: null,
  hora_limite: ["09:30", "21:00", "12:00"][i % 3], revisa: "jefe_inmediato", solo_si_checo: 1, asignaciones: [{ tipo: "puesto", id_puesto: PUESTOS[i % 4].id, sucursal: i % 2 ? "Matriz" : null }],
  preguntas: [P(1000 + i * 10, "¿Se abrió la cortina a tiempo?", "si_no"), P(1001 + i * 10, "¿Cómo está el área de cajas?", "opcion", { opciones: [opc(1, "Bien", 100), opc(2, "Regular", 50), opc(3, "Mal", 0)] })],
}));
// 24 envíos por revisar (tres páginas de 10). Los pares llegaron a tiempo; los nones, tarde.
const POR_REVISAR = [...NOMBRES, ...NOMBRES.slice(0, 10)].map((persona, i) => ({
  id: 301 + i, id_checklist: 201 + (i % 5), checklist: NOMBRES_CK[i % 5], id_empleado: 101 + (i % NOMBRES.length), nombre: persona.split(" ")[0], apellido_paterno: persona.split(" ")[1], persona,
  sucursal: SUCURSALES[i % 3], fecha: dia(-(i % 6)), enviado_en: `${dia(-(i % 6))} ${String(15 + (i % 6)).padStart(2, "0")}:14:00`, estado: "por_revisar",
  a_tiempo: i % 2 === 0 ? 1 : 0, calificacion: [83, 75, 100, 67, 92, 50, 88][i % 7], version: 1,
}));
const detalleEnvio = (e) => {
  const pr = [P(9001, "¿Se abrió la cortina a tiempo?", "si_no"), P(9002, "¿Cómo está el área de cajas?", "opcion", { opciones: [opc(11, "Bien", 100), opc(12, "Regular", 50), opc(13, "Mal", 0)] }),
    P(9003, "Temperatura del refrigerador", "numero", { minimo: 2, maximo: 6, unidad: "°C" }), P(9004, "Foto del área", "foto"), P(9005, "Firma de quien revisa", "firma", { peso: 0 })];
  const resp = { 9001: { valor: "si" }, 9002: { valor: 12 }, 9003: { valor: 4 }, 9004: { valor: "evidencia/foto-1.png" }, 9005: { valor: "evidencia/firma-1.png" } };
  return { envio: { ...e, checklist_nombre: e.checklist, calificacion_persona: e.calificacion, nota: "El refri 3 hace ruido.",
    respuestas: pr.map((p) => ({ id_pregunta: p.id, pregunta_texto: p.texto, tipo: p.tipo, peso: p.peso, pregunta: p, respuesta: resp[p.id] })) } };
};
const CUMPLIMIENTO = {
  personas: PERSONAS.map((p, i) => ({ id_empleado: p.id, nombre: p.nombre, puesto: p.puesto, sucursal: p.sucursal, asignados: 12, enviados: 12 - (i % 4), a_tiempo: 12 - (i % 4) - (i % 3), tarde: i % 3,
    no_enviados: i % 4, por_revisar: i % 2, promedio: [96, 78, 64, 91, 100, 85, 72, 94, 58, 88, 99, 81, 90, 70][i] })),
  fallas: [{ id_pregunta: 1, pregunta: "¿Cómo está el área de cajas?", checklist: "Apertura de sucursal", promedio: 62, veces: 22, porcentaje_mal: 41 },
    { id_pregunta: 2, pregunta: "Temperatura del refrigerador", checklist: "Revisión de refrigeradores", promedio: 74, veces: 18, porcentaje_mal: 22 }],
};
const PANEL = { hoy: HOY, tareas: TAREAS, proyectos: PROYECTOS, personas: PERSONAS, checklists: CHECKLISTS, puestos: PUESTOS, sucursales: SUCURSALES, departamentos: ["Ventas", "Operación", "Almacén"] };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

/** Backend simulado. fallas: { lista, detalle, revisar } (cuántas veces responder 500 antes de servir). */
function crearManejar(estado) {
  return ({ ruta, metodo, url, cuerpo, json, route, cors }) => {
    const r = ruta.replace(/^\/checador/, "");
    if (metodo !== "GET") estado.peticiones.push({ metodo, ruta, cuerpo });
    if (r.startsWith("/tareas/modulo")) return json({ activo: true, derecho: true });
    if (r.startsWith("/tareas/panel")) return json(PANEL);
    if (r.startsWith("/tareas/proyectos/archivados")) return json({ proyectos: ARCHIVADOS });
    if (r.startsWith("/tareas/archivo")) return route.fulfill({ status: 200, contentType: "image/png", headers: cors, body: PNG }).then(() => true);
    if (r.startsWith("/tareas/cumplimiento")) return json(CUMPLIMIENTO);
    const rev = /^\/tareas\/envios\/(\d+)\/revisar$/.exec(r);
    if (rev && metodo === "POST") {
      if (estado.fallas.revisar > 0) { estado.fallas.revisar--; return json({ error: "No se pudo guardar la revisión." }, 500); }
      return json({ ok: true, envio: { id: Number(rev[1]), estado: cuerpo?.aprobar ? "aprobado" : "regresado", calificacion: 90 } });
    }
    const env = /^\/tareas\/envios\/(\d+)$/.exec(r);
    if (env) {
      estado.detalles++;
      if (estado.fallas.detalle > 0) { estado.fallas.detalle--; return json({ error: "Falla simulada" }, 500); }
      const e = POR_REVISAR.find((x) => String(x.id) === env[1]);
      return e ? json(detalleEnvio(e)) : json({ error: "No existe" }, 404);
    }
    if (r.startsWith("/tareas/envios")) {
      if (url.searchParams.get("estado") === "por_revisar") {
        estado.consultas.push(url.search);
        if (estado.fallas.lista > 0) { estado.fallas.lista--; return json({ error: "Falla simulada" }, 500); }
        return json({ envios: POR_REVISAR });
      }
      return json({ envios: [] });
    }
    return undefined;
  };
}

// ── Utilidades de medición ──────────────────────────────────────────────────────────────────────────────────────────
const resultado = [];
const ok = (texto) => { resultado.push(texto); console.log(`  ✔ ${texto}`); };
async function captura(page, nombre) {
  if (!OUT) return;
  await dormir(400);
  await page.screenshot({ path: path.join(OUT, `${nombre}.png`), fullPage: true });
}
const caja = (loc) => loc.evaluate((el) => { const b = el.getBoundingClientRect(); return { x: b.left, y: b.top + scrollY, r: b.right, b: b.bottom + scrollY, w: b.width, h: b.height }; });

/** El alta va en el encabezado de la página, a la derecha (en celular, en la línea del título). */
async function altaEnEncabezado(page, selector, movil) {
  const alta = page.locator(selector).filter({ visible: true }).first();
  await alta.waitFor({ timeout: 30000 });
  assert.equal(await alta.evaluate((el) => Boolean(el.closest("[data-encabezado-pagina]"))), true, `${selector} dentro del encabezado`);
  assert.equal(await alta.evaluate((el) => Boolean(el.closest("[data-barra-tabla], [data-fila-filtros]"))), false, `${selector} fuera de la barra de la tabla y de los filtros`);
  const a = await caja(alta);
  const enc = await caja(page.locator("[data-encabezado-pagina]").first());
  const h1 = await caja(page.locator("[data-encabezado-pagina] h1").first());
  assert.ok(enc.r - a.r <= 4, `${selector} pegado a la derecha (${Math.round(enc.r - a.r)} px)`);
  assert.ok(a.y < h1.b + (movil ? 8 : 40), `${selector} arriba, a la altura del título`);
  if (!movil) assert.ok(a.h >= 32 && a.h <= 40, `alta de 36 px en escritorio (${a.h})`);
  return a;
}

/** Filtros con caja en una fila role=search, antes de la tabla. */
async function filtrosConCaja(page, minimo = 1) {
  const fila = page.locator("[data-fila-filtros]").filter({ visible: true }).first();
  await fila.waitFor();
  assert.equal(await fila.getAttribute("role"), "search");
  const controles = await fila.locator("[data-filtro-caja]").evaluateAll((els) => els.filter((el) => el.getBoundingClientRect().width > 0).map((el) => {
    const s = getComputedStyle(el);
    const borde = parseFloat(s.borderTopWidth) > 0 && parseFloat(s.borderBottomWidth) > 0 && parseFloat(s.borderLeftWidth) > 0;
    return { borde, alto: Math.round(el.getBoundingClientRect().height), radio: parseFloat(s.borderTopLeftRadius) };
  }));
  assert.ok(controles.length >= minimo, `al menos ${minimo} filtros con caja (${controles.length})`);
  for (const c of controles) assert.ok(c.borde && c.radio >= 8, `filtro con caja completa y esquinas redondeadas (${JSON.stringify(c)})`);
  return controles;
}

/** La barra de paginación queda ENCIMA de la tabla (o de las tarjetas en celular). */
async function paginacionEncima(page, tabla) {
  const barra = page.locator("[data-barra-tabla]").filter({ visible: true }).first();
  const contenido = page.locator(tabla).filter({ visible: true }).first();
  const b = await caja(barra);
  const t = await caja(contenido);
  assert.ok(b.b <= t.y + 1, `paginación encima de ${tabla} (${Math.round(b.b)} ≤ ${Math.round(t.y)})`);
}

async function sinDesborde(page, donde) {
  const m = await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, ancho: innerWidth }));
  assert.ok(m.doc <= m.ancho + 1, `${donde}: la página no se desborda (${m.doc} > ${m.ancho})`);
}

/** A 390: todo lo que se toca en el contenido mide ≥ 44 px de alto (y de ancho los íconos). */
async function tactil(page, donde) {
  const chicos = await page.evaluate(() => {
    const main = document.querySelector("[data-modulo-tareas]") ?? document.querySelector("main");
    const visible = (el) => { const b = el.getBoundingClientRect(); const s = getComputedStyle(el); return b.width > 0 && b.height > 0 && s.visibility !== "hidden"; };
    return [...main.querySelectorAll("button, a[href], input:not([type=checkbox]):not([type=radio]), select, textarea, [role=combobox]")].filter(visible)
      .filter((el) => !el.closest("nav[aria-label='Ruta']") && !el.closest("[aria-hidden=true]") && getComputedStyle(el).pointerEvents !== "none")
      .map((el) => ({ e: (el.getAttribute("aria-label") || el.textContent || el.tagName).trim().slice(0, 40), w: Math.round(el.getBoundingClientRect().width), h: Math.round(el.getBoundingClientRect().height) }))
      .filter((x) => x.h < 44 || x.w < 44);
  });
  assert.deepEqual(chicos, [], `${donde}: controles de menos de 44 px a 390`);
}

const fondo = (loc) => loc.evaluate((el) => getComputedStyle(el).backgroundColor);
// bg-green-600 de Tailwind 4 (oklch); en navegadores viejos, rgb.
const esVerde = (c) => /^oklch\(0\.627 0\.194 149|^rgb\(22, 163, 74\)/.test(c);

// ── Escenarios ──────────────────────────────────────────────────────────────────────────────────────────────────────
async function nueva(browser, srv, ancho, fallas = {}) {
  const estado = { peticiones: [], consultas: [], detalles: 0, fallas: { lista: 0, detalle: 0, revisar: 0, ...fallas } };
  const { ctx, page, movil } = await contexto(browser, { base: srv.base, ancho, alto: ancho < 1024 ? 844 : 900, cookie: srv.firmar("Recruiter"), usuario: () => RH, manejar: crearManejar(estado) });
  const errores = [];
  page.on("pageerror", (e) => errores.push(e.message));
  return { ctx, page, movil, estado, errores };
}
const ir = async (page, srv, ruta, selector) => { await page.goto(srv.base + ruta, { waitUntil: "domcontentloaded" }); await page.locator(selector).filter({ visible: true }).first().waitFor({ timeout: 60000 }); };

async function proyectos(browser, srv, ancho) {
  const { ctx, page, movil, errores } = await nueva(browser, srv, ancho);
  await ir(page, srv, "/panel/tareas/proyectos", movil ? "[data-proyectos-movil] li" : "tr[data-proyecto]");
  await altaEnEncabezado(page, "[data-accion='nuevo-proyecto']", movil);
  await filtrosConCaja(page, 2);
  await paginacionEncima(page, movil ? "[data-proyectos-movil]" : "table");
  await sinDesborde(page, `Proyectos ${ancho}`);
  if (movil) await tactil(page, "Proyectos");
  else {
    const archivar = page.locator("tr[data-proyecto] [aria-label='Archivar proyecto']").first();
    assert.equal(await archivar.getAttribute("data-tono"), "azul", "Archivar en azul (regla 2)");
  }
  // La búsqueda filtra la lista (en el navegador).
  await page.locator("[data-buscar-proyectos]").filter({ visible: true }).fill("inventario");
  await page.locator(movil ? "[data-proyectos-movil] li" : "tr[data-proyecto]").filter({ visible: true }).first().waitFor();
  assert.equal(await page.locator(movil ? "[data-proyectos-movil] > li" : "tr[data-proyecto]").filter({ visible: true }).count(), 1, "buscar «inventario» deja 1 proyecto");
  await page.locator("[data-buscar-proyectos]").filter({ visible: true }).fill("");
  await captura(page, `01-proyectos-${ancho}`);
  // Archivados: Restaurar en verde.
  await page.locator("[data-filtro-proyectos] button", { hasText: "Archivados" }).click();
  await page.locator("[data-lista-proyectos-archivados]").waitFor();
  const restaurar = page.getByRole("button", { name: /Restaurar proyecto/ }).filter({ visible: true }).first();
  await restaurar.waitFor();
  if (movil) assert.ok(esVerde(await fondo(restaurar)), "Restaurar verde (celular)");
  else assert.equal(await restaurar.getAttribute("data-tono"), "verde", "Restaurar verde (regla 7)");
  await sinDesborde(page, `Proyectos archivados ${ancho}`);
  if (movil) await tactil(page, "Proyectos archivados");
  await captura(page, `01-proyectos-archivados-${ancho}`);
  assert.deepEqual(errores, []);
  ok(`Proyectos ${ancho}: alta en el encabezado, filtros con caja, paginación encima, sin desborde${movil ? ", táctil ≥ 44" : ", Archivar azul"}, Restaurar verde`);
  await ctx.close();
}

async function checklists(browser, srv, ancho) {
  const { ctx, page, movil, errores } = await nueva(browser, srv, ancho);
  await ir(page, srv, "/panel/checklists", "tr[data-checklist], [data-checklist]");
  await altaEnEncabezado(page, "[data-accion='nuevo-checklist']", movil);
  await filtrosConCaja(page, 2);
  await page.locator("[data-por-revisar]").filter({ visible: true }).first().waitFor();
  await paginacionEncima(page, "table");
  await sinDesborde(page, `Checklists ${ancho}`);
  assert.equal(await page.locator("[data-barra-tabla] [data-rango]").first().textContent(), "1–10 de 11", "10 por página");
  await page.locator("[data-buscar-checklists], [role=search] input[type=search]").first().fill("caja");
  await dormir(300);
  assert.equal(await page.locator("[data-barra-tabla] [data-rango]").first().textContent(), "1–2 de 2", "buscar «caja» deja 2 checklists");
  if (movil) await tactil(page, "Checklists");
  await page.locator("[role=search] input[type=search]").first().fill("");
  await captura(page, `02-checklists-${ancho}`);
  assert.deepEqual(errores, []);
  ok(`Checklists ${ancho}: alta en el encabezado, filtros con caja e indicador «por revisar», paginación encima (1–10 de 11), búsqueda, sin desborde`);
  await ctx.close();
}

async function revisar(browser, srv, ancho) {
  const { ctx, page, movil, estado, errores } = await nueva(browser, srv, ancho);
  const filas = movil ? "[data-revisar-movil] > li" : "tr[data-envio]";
  await ir(page, srv, "/panel/checklists/revisar", filas);
  // Nada se abre solo: la lista no abre un envío ni navega.
  await dormir(800);
  assert.equal(new URL(page.url()).pathname, "/panel/checklists/revisar");
  assert.equal(await page.locator("[data-detalle-revision]").count(), 0, "nada se abre solo");
  assert.equal(estado.detalles, 0, "no se pidió ningún detalle al abrir la lista");
  // La consulta al servidor es la de siempre (mismos parámetros).
  const q = new URLSearchParams(estado.consultas[0]);
  assert.deepEqual([...q.keys()].sort(), ["desde", "empresa", "estado", "hasta"], "mismos parámetros que antes");
  assert.equal(q.get("hasta"), HOY);
  assert.equal(q.get("desde"), dia(-30), "periodo por omisión: 30 días, como antes");
  await filtrosConCaja(page, 4);
  // Al abrir, ningún filtro se marca como «aplicado» (azul): «Últimos 30 días» es el valor inicial, no un filtro.
  assert.equal(await page.locator("[data-filtros-revisar] [data-activo]").filter({ visible: true }).count(), 0, "sin filtros marcados al abrir");
  await paginacionEncima(page, movil ? "[data-revisar-movil]" : "[data-tabla-revisar] table");
  await sinDesborde(page, `Revisar ${ancho}`);
  if (movil) await tactil(page, "Revisar");
  await captura(page, `03-revisar-${ancho}`);
  assert.equal(await page.locator("[data-barra-tabla] [data-rango]").first().textContent(), "1–10 de 24");

  // Filtro de puntualidad + página 2 + abrir una fila.
  await page.locator("[data-filtro='puntualidad']").selectOption("tarde");
  await dormir(200);
  assert.equal(await page.locator("[data-barra-tabla] [data-rango]").first().textContent(), "1–10 de 12", "12 llegaron tarde");
  await page.locator("[data-buscar-revisar]").fill("r");
  await dormir(200);
  const rangoBuscado = await page.locator("[data-barra-tabla] [data-rango]").first().textContent();
  await page.locator("[data-buscar-revisar]").fill("");
  await page.locator("[data-filtro='puntualidad']").selectOption("");
  await page.getByRole("button", { name: "Siguiente", exact: true }).filter({ visible: true }).first().click();
  await dormir(200);
  assert.equal(await page.locator("[data-barra-tabla] [data-rango]").first().textContent(), "11–20 de 24");
  // Filtro + búsqueda (vuelven a la página 1) y luego la página 2: eso es lo que debe conservarse.
  await page.locator("[data-filtro='puntualidad']").selectOption("a_tiempo");
  await page.locator("[data-buscar-revisar]").fill("a");
  await dormir(300);
  assert.equal(await page.locator("[data-barra-tabla] [data-rango]").first().textContent(), "1–10 de 12");
  await page.getByRole("button", { name: "Siguiente", exact: true }).filter({ visible: true }).first().click();
  await dormir(300);
  const rango = await page.locator("[data-barra-tabla] [data-rango]").first().textContent();
  const urlLista = page.url();
  assert.match(urlLista, /puntualidad=a_tiempo/);
  assert.match(urlLista, /q=a/);
  assert.match(urlLista, /pagina=2/);
  assert.equal(rango, "11–12 de 12");
  const primera = page.locator(filas).filter({ visible: true }).nth(1);
  const idEnvio = await primera.getAttribute("data-envio");
  await primera.locator("[data-revisar]").click();
  await page.waitForURL(`**/panel/checklists/revisar/${idEnvio}`);
  await page.locator(`[data-detalle-revision='${idEnvio}']`).waitFor({ timeout: 30000 });

  // Detalle: «← Revisar checklists», Aprobar verde, Regresar sin comentario deshabilitado, comentario en línea.
  const volver = page.getByRole("link", { name: "Revisar checklists" });
  assert.equal(new URL(await volver.getAttribute("href"), srv.base).search, new URL(urlLista).search, "«← Revisar checklists» lleva a la lista con sus filtros");
  const aprobar = page.locator("[data-accion='aprobar']");
  assert.ok(esVerde(await fondo(aprobar)), "Aprobar en verde (componente oficial)");
  assert.equal(await page.locator("[data-accion='regresar']").isDisabled(), true, "Regresar pide comentario");
  assert.equal(await page.locator("[data-comentario]").getAttribute("data-variante"), "linea", "comentario con línea inferior (regla 4)");
  const bordeComentario = await page.locator("[data-comentario]").evaluate((el) => { const s = getComputedStyle(el); return [s.borderTopWidth, s.borderBottomWidth]; });
  assert.equal(bordeComentario[0], "0px", "sin caja: solo línea inferior");
  assert.notEqual(bordeComentario[1], "0px");
  await sinDesborde(page, `Detalle ${ancho}`);
  if (movil) await tactil(page, "Detalle de revisión");
  await captura(page, `04-revisar-detalle-${ancho}`);
  // Corregir una respuesta recalcula la nota.
  if (!movil) {
    const antes = await page.locator("[data-calificacion]").textContent();
    await page.locator("tr[data-pregunta='9002'] [data-corregir]").click();
    await page.getByRole("button", { name: "Bien", exact: true }).first().click();
    await page.locator("tr[data-pregunta='9002'] [data-corregida]").waitFor();
    assert.notEqual(await page.locator("[data-calificacion]").textContent(), antes, "la nota se recalcula al corregir");
    await page.locator("tr [data-listo]").click();
  }

  // El comentario no se pierde: recargar la página lo conserva.
  await page.locator("[data-comentario]").fill("En la foto el área de cajas no se ve limpia.");
  assert.equal(await page.locator("[data-accion='regresar']").isEnabled(), true);
  await page.reload({ waitUntil: "domcontentloaded" });
  await page.locator(`[data-detalle-revision='${idEnvio}']`).waitFor({ timeout: 30000 });
  assert.equal(await page.locator("[data-comentario]").inputValue(), "En la foto el área de cajas no se ve limpia.", "comentario conservado al recargar");

  // Volver con «←»: misma búsqueda, filtro, página y la fila marcada a la vista.
  await page.getByRole("link", { name: "Revisar checklists" }).click();
  await page.waitForURL((u) => u.pathname === "/panel/checklists/revisar");
  await page.locator(`[data-envio='${idEnvio}']`).filter({ visible: true }).first().waitFor({ timeout: 30000 });
  assert.equal(page.url(), urlLista, "la dirección vuelve igual");
  assert.equal(await page.locator("[data-buscar-revisar]").inputValue(), "a");
  assert.equal(await page.locator("[data-filtro='puntualidad']").inputValue(), "a_tiempo");
  assert.equal(await page.locator("[data-barra-tabla] [data-rango]").first().textContent(), rango, "misma página y total");
  const fila = page.locator(`[data-envio='${idEnvio}']`).filter({ visible: true }).first();
  assert.match(await fila.getAttribute("class"), /bg-blue-50/, "la fila abierta queda marcada");
  await page.waitForFunction((id) => [...document.querySelectorAll(`[data-envio="${id}"]`)].some((el) => { const b = el.getBoundingClientRect(); return b.height > 0 && b.top >= 0 && b.bottom <= innerHeight; }),
    idEnvio, { timeout: 3000 }); // la fila queda a la vista
  assert.equal(await page.evaluate((id) => Boolean(document.activeElement?.hasAttribute("data-revisar") && document.activeElement.closest(`[data-envio="${id}"]`)), idEnvio), true, "el foco vuelve a su «Revisar»");
  assert.equal(await page.locator("[data-detalle-revision]").count(), 0, "al volver nada se abre solo");

  // Con el botón Atrás del navegador también se conserva.
  await fila.locator("[data-revisar]").click();
  await page.locator(`[data-detalle-revision='${idEnvio}']`).waitFor({ timeout: 30000 });
  await page.goBack();
  await page.waitForURL((u) => u.pathname === "/panel/checklists/revisar");
  await page.locator(`[data-envio='${idEnvio}']`).filter({ visible: true }).first().waitFor({ timeout: 30000 });
  assert.equal(page.url(), urlLista, "Atrás conserva búsqueda, filtros y página");

  // Aprobar: si el servidor falla, el comentario sigue; luego aprueba con la MISMA petición de siempre y vuelve a la lista.
  await page.locator(`[data-envio='${idEnvio}'] [data-revisar]`).filter({ visible: true }).first().click();
  await page.locator(`[data-detalle-revision='${idEnvio}']`).waitFor({ timeout: 30000 });
  assert.equal(await page.locator("[data-comentario]").inputValue(), "En la foto el área de cajas no se ve limpia.");
  estado.fallas.revisar = 1;
  await page.locator("[data-accion='aprobar']").click();
  await dormir(800);
  assert.equal(new URL(page.url()).pathname, `/panel/checklists/revisar/${idEnvio}`, "si falla, se queda en el detalle");
  assert.equal(await page.locator("[data-comentario]").inputValue(), "En la foto el área de cajas no se ve limpia.", "el comentario no se pierde si falla guardar");
  await page.locator("[data-accion='aprobar']").click();
  await page.waitForURL((u) => u.pathname === "/panel/checklists/revisar");
  const posts = estado.peticiones.filter((p) => p.metodo === "POST");
  assert.equal(posts.length, 2, "un POST por intento");
  assert.equal(posts[1].ruta, `/checador/tareas/envios/${idEnvio}/revisar`);
  assert.deepEqual(Object.keys(posts[1].cuerpo).sort(), ["aprobar", "comentario", "correcciones", "version"], "mismo contrato que antes");
  assert.equal(posts[1].cuerpo.aprobar, true);
  assert.equal(posts[1].cuerpo.version, 1);
  await page.locator("[data-aviso-ficha='exito']").waitFor();
  assert.match(await page.locator("[data-aviso-ficha='exito']").textContent(), /Aprobado con 90 %/);
  assert.equal(page.url(), urlLista, "tras aprobar vuelve a la lista con sus filtros");
  assert.equal(await page.evaluate((id) => sessionStorage.getItem(`revisar:comentario:${id}`), idEnvio), null, "el borrador del comentario se borra al guardar");
  assert.deepEqual(errores, []);
  ok(`Revisar ${ancho}: lista con filtros con caja (búsqueda «r» → ${rangoBuscado}), paginación encima, nada se abre solo, misma consulta (empresa/desde/hasta/estado); detalle con Aprobar verde, comentario en línea conservado al recargar y al fallar; volver con «←» y con Atrás conserva búsqueda/filtro/página (${rango}) y la fila; Aprobar manda el mismo POST`);
  await ctx.close();
}

async function errores(browser, srv, ancho) {
  const { ctx, page, estado } = await nueva(browser, srv, ancho, { lista: 1, detalle: 1 });
  await ir(page, srv, "/panel/checklists/revisar", "[data-aviso-ficha='error']");
  await captura(page, `03-revisar-error-${ancho}`);
  await page.locator("[data-aviso-ficha='error']").getByRole("button", { name: "Reintentar" }).click();
  await page.locator(ancho < 1024 ? "[data-revisar-movil] > li" : "tr[data-envio]").filter({ visible: true }).first().waitFor({ timeout: 30000 });
  assert.equal(await page.locator("[data-aviso-ficha='error']").count(), 0);
  await ir(page, srv, "/panel/checklists/revisar/303", "[data-detalle-revision='error']");
  assert.match(await page.locator("[data-aviso-ficha='error']").textContent(), /No se pudo abrir este checklist\./);
  assert.equal(await page.getByRole("link", { name: "Revisar checklists" }).count(), 1, "«← Revisar checklists» sigue a la vista");
  await captura(page, `04-revisar-detalle-error-${ancho}`);
  const antes = estado.detalles;
  await page.getByRole("button", { name: "Reintentar" }).click();
  await page.locator("[data-detalle-revision='303']").waitFor({ timeout: 30000 });
  assert.ok(estado.detalles > antes, "Reintentar vuelve a pedir el envío");
  ok(`Errores ${ancho}: la lista y el detalle muestran el aviso con «Reintentar» y se recuperan`);
  await ctx.close();
}

async function cumplimiento(browser, srv, ancho) {
  const { ctx, page, movil, errores } = await nueva(browser, srv, ancho);
  await ir(page, srv, "/panel/checklists/cumplimiento", "table tbody tr td");
  await filtrosConCaja(page, 4);
  await paginacionEncima(page, "table");
  await page.getByRole("button", { name: "Exportar personas" }).waitFor();
  await page.getByRole("button", { name: "Exportar preguntas" }).waitFor();
  await sinDesborde(page, `Cumplimiento ${ancho}`);
  if (movil) await tactil(page, "Cumplimiento");
  await captura(page, `05-cumplimiento-${ancho}`);
  assert.deepEqual(errores, []);
  ok(`Cumplimiento ${ancho}: filtros con caja, paginación encima, Exportar personas/preguntas, sin desborde`);
  await ctx.close();
}

async function tablero(browser, srv, ancho) {
  const { ctx, page, movil, errores } = await nueva(browser, srv, ancho);
  await ir(page, srv, "/panel/tareas", "[data-tablero]");
  await altaEnEncabezado(page, "[data-accion='nueva-tarea']", movil);
  await filtrosConCaja(page, 3);
  await sinDesborde(page, `Tareas ${ancho}`);
  if (movil) await tactil(page, "Tareas");
  await captura(page, `06-tareas-${ancho}`);
  assert.deepEqual(errores, []);
  ok(`Tareas ${ancho}: alta en el encabezado, filtros con caja, sin desborde`);
  await ctx.close();
}

const srv = await levantarNext();
const browser = await chromium.launch({ args: ["--lang=es-MX"] });
try {
  for (const ancho of ANCHOS) {
    console.log(`— ${ancho} px`);
    await proyectos(browser, srv, ancho);
    await checklists(browser, srv, ancho);
    await revisar(browser, srv, ancho);
    await errores(browser, srv, ancho);
    await cumplimiento(browser, srv, ancho);
    await tablero(browser, srv, ancho);
  }
  console.log(`\nOK · ${resultado.length} comprobaciones del piloto de homologación (${ANCHOS.join(" y ")} px).`);
} finally {
  await browser.close();
  srv.cerrar();
}
