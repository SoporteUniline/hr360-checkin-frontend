// Verificación en navegador de Ventas y partners (docs/ventas-partners.md) con el backend SIMULADO, a 1440 y 390:
//  1) /dashboard/prospectos (Admin): KPIs, etapas, origen «Partner · …», seguimiento vencido en rojo; un Recruiter no entra.
//  2) Tablero: arrastrar una tarjeta a otra columna cambia la etapa; «Mover a…» con teclado → Perdido pide el motivo.
//  3) Nuevo prospecto: WhatsApp de uno que ya existe → «Ya existe» con «Abrir el existente»; con otro, guarda y abre la ficha.
//  4) /dashboard/partners: lista con visitas, prospectos, ganados, comisión y por pagar; link, QR, «Marcar comisión pagada».
//  5) /p/<slug> (servidor de Next con su backend local): «Te recomienda», un canonical a sí misma, visita contada, cookie de
//     atribución con solo el slug, formulario con aviso obligatorio y noticias aparte → prospecto origen «partner»; 404.
//  6) /partner con enlace de un solo uso: KPIs, link, QR y sus prospectos SIN teléfonos, correos ni notas.
// (05/12/2026, estándar del panel) La lista sigue docs/estandar-listas.md (ResumenFranja que filtra, fila de filtros con
// etapa, etiqueta y «No contactar», BarraTabla, columnas nuevas y ColumnasSelector, menú «⋯» por fila con «No contactar»
// en VentanaChica) y se revisa con revisarListaEstandar (13 px); alta, importar y alta de partner con revisarDiseno
// { estandar: true }; partners: lista, ficha propia (/dashboard/partners/<id>) y alta en página (/nuevo).
// Sin desborde horizontal. CAPTURAS=<carpeta> guarda capturas.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-ventas.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import http from "node:http";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import { mkdirSync } from "node:fs";
import { revisarDiseno, revisarListaEstandar } from "./lib/reglasDiseno.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const NAVEGADOR = "https://api.prueba.invalid";
const libre = async () => { const s = createServer(); await new Promise((r) => s.listen(0, "127.0.0.1", r)); const p = s.address().port; await new Promise((r) => s.close(r)); return p; };
const port = await libre();
const puertoApi = await libre();
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo) => {
  const cuerpo = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, exp: Math.floor(Date.now() / 1000) + 3600 })}`;
  return `${cuerpo}.${crypto.createHmac("sha256", secreto).update(cuerpo).digest("base64url")}`;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const CAPTURAS = process.env.CAPTURAS || "";
if (CAPTURAS) mkdirSync(CAPTURAS, { recursive: true });
const SIN_FLOTANTES = '[aria-label="Aviso de cookies"], [data-popup-venta], .fixed.bottom-5.right-5 { display: none !important; }';
const capturar = async (pagina, nombre) => { if (CAPTURAS) { await pagina.addStyleTag({ content: SIN_FLOTANTES }).catch(() => {}); await pagina.screenshot({ path: `${CAPTURAS}/${nombre}.png`, fullPage: true }); } };

// ── Datos simulados (los de la maqueta) ────────────────────────────────────────────────────────────────────────
const LAURA = { slug: "laura-mendez", nombre: "C.P. Laura Méndez", despacho: "Despacho Méndez", tipo: "contador", tipo_texto: "Contador", ciudad: "Guadalajara", whatsapp: "+523344445566", correo: "laura@despachomendez.mx", foto_url: null };
const fila = (id, empresa, nombre, rango, canal, etapa, extra = {}) => ({
  id, empresa, nombre, contacto: nombre, celular: `+52331111${String(id).padStart(4, "0")}`, correo: `c${id}@ejemplo.mx`, origen_tipo: canal === "partner" ? "partner" : "contacto", origen_id: null,
  origen_titulo: null, acepta_noticias: false, creado_en: "2026-12-01 10:00:00", empleados_rango: rango, canal, partner_id: canal === "partner" ? 3 : null,
  partner_nombre: canal === "partner" ? "Laura Méndez" : null, etapa, siguiente_accion: null, siguiente_fecha: null, proxima_tarea: null, etiquetas: [], revision: 1,
  ubicacion: "Guadalajara, Jalisco", no_contactar: false, ...extra,
});
const estado = {
  prospectos: [
    fila(1, "Taller Ruiz", "Sofía Ruiz", "26-50", "partner", "diagnostico", { siguiente_accion: "diagnóstico", siguiente_fecha: "2026-12-06 10:00:00", etiquetas: ["zona occidente", "contador / socio potencial"], creado_en: "2026-12-04 09:00:00" }),
    fila(2, "Ferretería del Centro", "Ana Torres", "26-50", "partner", "propuesta", { siguiente_accion: "Llamar", siguiente_fecha: "2026-12-04 11:00:00", etiquetas: ["zona centro"] }),
    fila(3, "Logística Norte", "Ricardo Gil", "51-100", "whatsapp", "nuevo", { siguiente_accion: "Responder WhatsApp", siguiente_fecha: "2026-12-05 16:00:00", etiquetas: ["zona occidente"], ubicacion: "Monterrey, Nuevo León" }),
    fila(4, "Clínica Sana", "Dr. Peña", "26-50", "referido_cliente", "demo", { siguiente_accion: "Mandar propuesta", siguiente_fecha: "2026-12-05 18:00:00" }),
    fila(5, "Grupo Alfa", "Luis Mora", "51-100", "blog", "contactado", { siguiente_accion: "Agendar demo", siguiente_fecha: "2026-12-11 10:00:00" }),
    fila(6, "Panadería Lupita", "Rosa Díaz", "26-50", "partner", "ganado"),
  ],
  etapas: [], altas: [], pagos: [], partnersCreados: [], publicos: [], visitas: 0, aceptaciones: [], entradas: [], listados: [], cambios: [], importados: [],
};
const lista = (q) => {
  let filas = estado.prospectos;
  if (q.get("etapa")) filas = filas.filter((p) => p.etapa === q.get("etapa"));
  if (q.get("no_contactar")) filas = filas.filter((p) => Number(Boolean(p.no_contactar)) === Number(q.get("no_contactar")));
  if (q.get("buscar")) filas = filas.filter((p) => `${p.empresa} ${p.nombre}`.toLowerCase().includes(q.get("buscar").toLowerCase()));
  return {
    ok: true, crm_disponible: true, ahora: "2026-12-05 12:00:00", prospectos: filas, total: filas.length, pagina: 1, por_pagina: 50,
    kpis: { nuevos_semana: 12, sin_contactar: 4, vencidos: 2, por_partners_mes: 9, total: 6, con_noticias: 1 }, resumen: { total: 6, con_noticias: 1 },
    partners: [{ id: 3, nombre: "C.P. Laura Méndez", activo: true }],
    origenes: [{ origen_tipo: "contacto", origen_id: null, origen_titulo: "Página de contacto", total: 3 }],
  };
};
const partnerAdmin = { ...LAURA, id: 3, comision_tipo: "porcentaje", comision_porcentaje: 15, comision_meses: 6, comision_monto: null, comision_texto: "15 % mensual × 6 meses", acceso_panel: true, activo: true, notas: null, link: "https://adamia.com.mx/p/laura-mendez", visitas: 214, prospectos: 9, ganados: 3, por_pagar: 727.5, meses_gratis_por_dar: 0, programado: 1350, pagado: 270 };
const partnersLista = [
  partnerAdmin,
  { ...partnerAdmin, id: 4, slug: "despacho-ruiz", nombre: "Despacho Ruiz y Asoc.", despacho: "Consultoría laboral", tipo: "consultor", comision_tipo: "pago_unico", comision_monto: 1000, comision_texto: "Pago único $1,000.00", visitas: 88, prospectos: 4, ganados: 1, por_pagar: 0 },
  { ...partnerAdmin, id: 5, slug: "panaderia-lupita", nombre: "Panadería Lupita", despacho: null, tipo: "cliente", comision_tipo: "meses_gratis", comision_meses: 1, comision_texto: "1 mes gratis por cliente", visitas: 31, prospectos: 2, ganados: 1, por_pagar: 0, meses_gratis_por_dar: 1 },
];
const comisiones = [
  { id: 71, prospecto_id: 6, numero: 1, total: 6, periodo: "2026-11-01", tipo: "porcentaje", concepto: "15 % de $1,800.00 · mes 1 de 6", monto: 270, meses_gratis: 0, estado: "pagada", empresa: "Panadería Lupita", vencida: false },
  { id: 72, prospecto_id: 6, numero: 2, total: 6, periodo: "2026-12-01", tipo: "porcentaje", concepto: "15 % de $1,800.00 · mes 2 de 6", monto: 270, meses_gratis: 0, estado: "pendiente", empresa: "Panadería Lupita", vencida: true },
  { id: 73, prospecto_id: 6, numero: 3, total: 6, periodo: "2027-01-01", tipo: "porcentaje", concepto: "15 % de $1,800.00 · mes 3 de 6", monto: 270, meses_gratis: 0, estado: "pendiente", empresa: "Panadería Lupita", vencida: false },
];
const PANEL = {
  ok: true, partner: { nombre: "C.P. Laura Méndez", slug: "laura-mendez", link: "https://adamia.com.mx/p/laura-mendez", comision: "15 % mensual × 6 meses" },
  kpis: { visitas: 214, prospectos: 9, ganados: 3, por_cobrar: 727.5, meses_gratis: 0 },
  prospectos: [
    { empresa: "Panadería Lupita", desde: "2026-10-02", etapa: "Cliente", etapa_clave: "ganado", comision: "$270.00 / mes · mes 2 de 6" },
    { empresa: "Ferretería del Centro", desde: "2026-11-20", etapa: "Propuesta", etapa_clave: "propuesta", comision: null },
    { empresa: "Taller Ruiz", desde: "2026-12-04", etapa: "Diagnóstico agendado", etapa_clave: "diagnostico", comision: null },
  ],
};
const ENLACE = "E".repeat(43);

// Backend local para las lecturas del SERVIDOR de Next (perfil público del partner).
const apiServidor = http.createServer((req, res) => {
  const m = /^\/api\/checador\/partners\/publico\/([a-z0-9-]+)$/.exec(req.url.split("?")[0]);
  res.setHeader("content-type", "application/json");
  if (m && m[1] === LAURA.slug) return res.end(JSON.stringify({ ok: true, partner: LAURA }));
  res.statusCode = 404;
  return res.end(JSON.stringify({ ok: false }));
});
await new Promise((r) => apiServidor.listen(puertoApi, "127.0.0.1", r));
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto, PARTNERS_API_URL: `http://127.0.0.1:${puertoApi}/api` },
});

const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
async function contexto(browser, opciones = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX", ...opciones });
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== NAVEGADOR) return route.abort();
    const responde = (o) => route.fulfill({ ...o, headers: { ...cors, ...(o.headers ?? {}) } });
    if (req.method() === "OPTIONS") return responde({ status: 204 });
    const p = url.pathname;
    const m = req.method();
    if (p.endsWith("/users/verify/token")) return responde({ json: { user: { id_usuario: 1, tipo_usuario: "Admin", nombre: "Diego", empresas: [], empresas_detalle: [] } } });
    if (p === "/api/checador/ventas/prospectos" && m === "GET") { estado.listados.push(url.search); return responde({ json: lista(url.searchParams) }); }
    if (/^\/api\/checador\/ventas\/prospectos\/\d+$/.test(p) && m === "PATCH") {
      const id = Number(p.split("/").pop());
      const cuerpo = req.postDataJSON();
      estado.cambios.push({ id, ...cuerpo });
      const pr = estado.prospectos.find((x) => x.id === id);
      if (pr && "no_contactar" in cuerpo) Object.assign(pr, { no_contactar: cuerpo.no_contactar, no_contactar_motivo: cuerpo.no_contactar_motivo ?? null });
      return responde({ json: { ok: true } });
    }
    if (p === "/api/checador/ventas/importar/revisar") {
      return responde({ json: { ok: true, resumen: { ok: 2, duplicados: 1, errores: 1 }, filas: [
        { fila: 2, estado: "ok", datos: { empresa: "Despacho Fiscal Vega", contacto: "Marta Vega" }, mensaje: null },
        { fila: 3, estado: "ok", datos: { empresa: "Contadores Asociados del Bajío", contacto: "Julio Ramos" }, mensaje: null },
        { fila: 4, estado: "duplicado", datos: { empresa: "Taller Ruiz", contacto: "Sofía Ruiz" }, mensaje: "Ya existe por WhatsApp (Taller Ruiz)." },
        { fila: 5, estado: "error", datos: { empresa: "", contacto: "Sin nombre" }, mensaje: "Falta la empresa." },
      ] } });
    }
    if (p === "/api/checador/ventas/importar") { estado.importados.push(req.postDataJSON()); return responde({ json: { ok: true, creados: 2, omitidos: [4, 5] } }); }
    if (p === "/api/checador/ventas/prospectos/duplicado") {
      const dup = url.searchParams.get("whatsapp") === "+523311110001" ? { id: 1, por: "whatsapp", nombre: "Sofía Ruiz", empresa: "Taller Ruiz" } : null;
      return responde({ json: { ok: true, duplicado: dup } });
    }
    if (p === "/api/checador/ventas/prospectos" && m === "POST") { estado.altas.push(req.postDataJSON()); return responde({ status: 201, json: { ok: true, id: 99 } }); }
    const et = /^\/api\/checador\/ventas\/prospectos\/(\d+)\/etapa$/.exec(p);
    if (et) {
      const cuerpo = req.postDataJSON();
      estado.etapas.push({ id: Number(et[1]), ...cuerpo });
      if (cuerpo.etapa === "perdido" && !cuerpo.motivo_perdido) return responde({ status: 400, json: { ok: false, error: "Escribe por qué se perdió (es obligatorio).", campo: "motivo_perdido" } });
      const pr = estado.prospectos.find((x) => x.id === Number(et[1]));
      pr.etapa = cuerpo.etapa;
      return responde({ json: { ok: true, etapa: cuerpo.etapa, seguimientos: cuerpo.etapa === "propuesta" ? 3 : 0, comisiones: 0 } });
    }
    if (/^\/api\/checador\/ventas\/prospectos\/\d+$/.test(p) && m === "GET") {
      const id = Number(p.split("/").pop());
      const pr = estado.prospectos.find((x) => x.id === id) ?? { ...fila(id, "Taller Nuevo", "Pedro Nuevo", "26-50", "otro", "nuevo"), id };
      return responde({ json: { ok: true, prospecto: pr, historial: [{ id: 1, tipo: "alta", texto: "Captura manual.", por: "Diego", creado_en: "2026-12-05 11:00:00" }], tareas: [], comisiones: [], partners: [], ahora: "2026-12-05 12:00:00", canales: { whatsapp: false, correo: false } } });
    }
    if (p === "/api/checador/ventas/hoy") return responde({ json: { ok: true, ahora: "2026-12-05 12:00:00", vencidos: 1, de_hoy: 2, items: [
      { tipo: "accion", prospecto_id: 2, tarea_id: null, empresa: "Ferretería del Centro", nombre: "Ana Torres", titulo: "Llamar", vence_en: "2026-12-04 11:00:00", vencido: true },
      { tipo: "tarea", prospecto_id: 3, tarea_id: 41, empresa: "Logística Norte", nombre: "Ricardo Gil", titulo: "Responder WhatsApp", vence_en: "2026-12-05 16:00:00", vencido: false },
      { tipo: "accion", prospecto_id: 4, tarea_id: null, empresa: "Clínica Sana", nombre: "Dr. Peña", titulo: "Mandar propuesta", vence_en: "2026-12-05 18:00:00", vencido: false },
    ] } });
    if (p === "/api/checador/partners" && m === "GET") return responde({ json: { ok: true, partners: partnersLista } });
    if (p === "/api/checador/partners" && m === "POST") { estado.partnersCreados.push(req.postData() ?? ""); return responde({ status: 201, json: { ok: true, partner: { ...partnerAdmin, id: 9, slug: "jorge-lopez", nombre: "Jorge López", visitas: 0, prospectos: 0, ganados: 0, por_pagar: 0 } } }); }
    if (/^\/api\/checador\/partners\/\d+$/.test(p)) {
      const id = Number(p.split("/").pop());
      const pa = partnersLista.find((x) => x.id === id) ?? { ...partnerAdmin, id, slug: "jorge-lopez", nombre: "Jorge López" };
      return responde({ json: { ok: true, partner: pa, comisiones: id === 3 ? comisiones : [], prospectos: id === 3 ? [{ id: 6, nombre: "Rosa Díaz", empresa: "Panadería Lupita", etapa: "ganado" }] : [] } });
    }
    const pago = /^\/api\/checador\/partners\/comisiones\/(\d+)\/pagar$/.exec(p);
    if (pago) { estado.pagos.push(Number(pago[1])); comisiones.find((c) => c.id === Number(pago[1])).estado = "pagada"; return responde({ json: { ok: true, ya_estaba: false } }); }
    if (p === `/api/checador/partners/publico/${LAURA.slug}/visita`) { estado.visitas += 1; return responde({ status: 204, body: "" }); }
    if (p === "/api/checador/legal/aceptaciones") { estado.aceptaciones.push(req.postDataJSON()); return responde({ status: 201, json: { ok: true } }); }
    if (p === "/api/checador/prospectos/publico") { estado.publicos.push(req.postDataJSON()); return responde({ status: 202, json: { ok: true } }); }
    if (p === "/api/checador/partners/panel/entrar") { estado.entradas.push(req.postDataJSON()); return responde({ json: { ok: true, token: "sesion.de.partner" } }); }
    if (p === "/api/checador/partners/panel") {
      if (req.headers().authorization !== "Bearer sesion.de.partner") return responde({ status: 401, json: { ok: false, error: "Entra con el enlace" } });
      return responde({ json: PANEL });
    }
    return responde({ json: [] });
  });
  return ctx;
}
const sinDesborde = async (pagina, ancho, nombre) => {
  const w = await pagina.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= ancho, `${nombre}: sin desborde horizontal (${w} > ${ancho})`);
};

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const vigilar = (p) => p.on("pageerror", (e) => errores.push(e.message));

  // Un usuario de una empresa no entra a Ventas.
  const ctxR = await contexto(browser);
  await ctxR.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
  const pr = await ctxR.newPage();
  await pr.goto(base + "/dashboard/partners", { waitUntil: "domcontentloaded" });
  assert.doesNotMatch(new URL(pr.url()).pathname, /^\/dashboard/);
  await ctxR.close();

  for (const [ancho, alto, nombre] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    const movil = ancho < 500;
    const ctx = await contexto(browser, { viewport: { width: ancho, height: alto }, ...(movil ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    const pg = await ctx.newPage();
    vigilar(pg);

    // 1) Lista.
    await pg.goto(base + "/dashboard/prospectos", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Prospectos", exact: true }).waitFor({ timeout: 15000 });
    await pg.getByText("Ferretería del Centro").filter({ visible: true }).first().waitFor({ timeout: 8000 });
    // Una sola ResumenFranja con los 4 indicadores (cada uno filtra).
    assert.equal(await pg.locator("[data-resumen-franja]").count(), 1);
    for (const [dato, t] of [["semana", "Nuevos de la semana 12"], ["sin-contactar", "Sin contactar 4"], ["vencidos", "Seguimientos vencidos 2"], ["partners", "Por partners del mes 9"]]) {
      assert.equal((await pg.locator(`[data-resumen-franja] [data-segmento=${dato}]`).innerText()).replace(/\s+/g, " ").trim(), t, t);
    }
    assert.ok(await pg.getByText("Partner · Laura Méndez").filter({ visible: true }).first().isVisible());
    const vencido = pg.getByText("Llamar · venció ayer 11:00").filter({ visible: true }).first();
    assert.equal(await vencido.evaluate((n) => getComputedStyle(n).color), "rgb(185, 28, 28)", "vencido en rojo");
    if (!movil) {
      assert.deepEqual(await pg.locator("table th").allTextContents(), ["Empresa", "Contacto", "WhatsApp", "Empleados", "Ciudad", "Etiquetas", "Origen", "Etapa", "Siguiente acción", "Acciones"]);
      assert.ok(await pg.getByRole("cell", { name: "33 1111 0001" }).isVisible(), "WhatsApp legible");
      assert.equal(await pg.getByRole("cell", { name: "Monterrey", exact: true }).getAttribute("title"), "Monterrey, Nuevo León", "ciudad (completa en el title)");
      // Menú del dashboard: grupo «Ventas» con Prospectos y Partners (14/01/2027: el menú del Super Admin va por grupos).
      assert.ok(await pg.locator("[data-menu-grupo='Ventas']").first().isVisible());
      assert.ok(await pg.getByRole("button", { name: "Partners", exact: true }).first().isVisible());
      // Columnas: Correo, Partner y Alta salen ocultas; se prenden con ColumnasSelector.
      await pg.getByRole("button", { name: /Columnas/ }).click();
      await pg.getByRole("dialog").getByText("Correo", { exact: true }).click();
      await pg.locator("table th", { hasText: "Correo" }).waitFor({ timeout: 3000 });
      assert.ok(await pg.getByRole("cell", { name: "c2@ejemplo.mx" }).isVisible());
      await pg.getByRole("dialog").getByText("Correo", { exact: true }).click();
      await pg.locator("table th", { hasText: "Correo" }).waitFor({ state: "detached", timeout: 3000 });
      // A 1440 la tabla con las columnas de omisión cabe sin desplazarse de lado (Etapa y Siguiente acción a la vista).
      const tabla = await pg.locator("[data-pagina=prospectos] table").evaluate((t) => [t.parentElement.scrollWidth, t.parentElement.clientWidth]);
      assert.ok(tabla[0] <= tabla[1] + 1, `la tabla cabe (${tabla})`);
      // Una sola fila de filtros (buscador, origen, noticias, etapa, etiqueta, «No contactar» y Columnas).
      const arriba = await pg.locator("[data-pagina=prospectos] [role=search]").evaluate((f) => [...new Set([...f.children].filter((c) => c.getBoundingClientRect().height > 0).map((c) => { const r = c.getBoundingClientRect(); return Math.round(r.top + r.height / 2); }))]);
      assert.equal(arriba.length, 1, `filtros en un renglón (${arriba})`);
      await pg.keyboard.press("Escape");
      await pg.getByRole("dialog").waitFor({ state: "detached", timeout: 3000 });
      await revisarListaEstandar(pg, "[data-pagina=prospectos]", { nombre: `lista ${nombre}` });
    } else {
      assert.equal(await pg.locator("table").isVisible(), false, "en celular, renglones en lugar de la tabla");
      assert.equal(await pg.getByRole("list", { name: "Prospectos" }).getByRole("listitem").count(), 6);
      await revisarListaEstandar(pg, "[data-pagina=prospectos]", { nombre: `lista ${nombre}` });
    }
    // Etapa (selector en la fila de filtros).
    await pg.locator("select[aria-label=Etapa]").selectOption("propuesta");
    await pg.getByText("Taller Ruiz").first().waitFor({ state: "detached", timeout: 4000 });
    assert.ok(estado.listados.includes("?etapa=propuesta"), `etapa llega al API (${estado.listados})`);
    await pg.locator("select[aria-label=Etapa]").selectOption("");
    // Indicador «Sin contactar»: etapa Nuevo sin «No contactar».
    await pg.locator("[data-resumen-franja] [data-segmento=sin-contactar]").click();
    for (let i = 0; i < 30 && !estado.listados.includes("?etapa=nuevo&no_contactar=0"); i++) await dormir(100);
    assert.ok(estado.listados.includes("?etapa=nuevo&no_contactar=0"), `sin contactar (${estado.listados})`);
    assert.equal(await pg.locator("[data-resumen-franja] [data-segmento=sin-contactar]").getAttribute("aria-pressed"), "true");
    await pg.getByText("Ferretería del Centro").first().waitFor({ state: "detached", timeout: 4000 });
    await pg.locator("[data-resumen-franja] [data-segmento=sin-contactar]").click();
    // Etiqueta (zona, «contador / socio potencial»): la lista se filtra.
    const etiquetaSel = pg.locator("select[aria-label=Etiqueta]");
    await etiquetaSel.locator("option", { hasText: "zona occidente (2)" }).waitFor({ state: "attached", timeout: 5000 });
    await etiquetaSel.selectOption("zona occidente");
    await pg.getByText("Ferretería del Centro").first().waitFor({ state: "detached", timeout: 4000 });
    assert.ok(await pg.getByText("Logística Norte").filter({ visible: true }).first().isVisible());
    assert.equal(await pg.locator("[data-barra-tabla] [data-rango]").innerText(), "1–2 de 2");
    await pg.getByRole("button", { name: "Limpiar" }).click();
    await pg.getByText("Ferretería del Centro").filter({ visible: true }).first().waitFor({ timeout: 4000 });
    // Menú «⋯» de la fila: «Marcar No contactar» pide el motivo en una ventana (antes, window.prompt).
    await pg.getByRole("button", { name: "Acciones de Clínica Sana" }).filter({ visible: true }).first().click();
    for (const t of ["Abrir", "Mover de etapa…", "WhatsApp", "Marcar «No contactar»"]) assert.ok(await pg.getByRole("menuitem", { name: t }).isVisible(), `menú: ${t}`);
    await pg.getByRole("menuitem", { name: "Marcar «No contactar»" }).click();
    const vNo = pg.getByRole("dialog");
    await vNo.getByLabel("¿Por qué no hay que contactarlo? (opcional)").fill("Pidió que no le llamen");
    await vNo.getByRole("button", { name: "Marcar «No contactar»" }).click();
    for (let i = 0; i < 30 && !estado.cambios.some((c) => c.id === 4); i++) await dormir(100);
    assert.deepEqual(estado.cambios.findLast((c) => c.id === 4), { id: 4, no_contactar: true, no_contactar_motivo: "Pidió que no le llamen" });
    await vNo.waitFor({ state: "detached", timeout: 4000 });
    await pg.getByText("No contactar", { exact: true }).filter({ visible: true }).first().waitFor({ timeout: 4000 });
    estado.prospectos.find((x) => x.id === 4).no_contactar = false;
    await sinDesborde(pg, ancho, `lista ${nombre}`);
    await capturar(pg, `prospectos-lista-${nombre}`);

    // Hoy: vencidos y lo de hoy en renglones de 13 px.
    await pg.getByRole("tab", { name: "Hoy" }).click();
    await pg.locator("[data-vista-hoy]").getByText("Ferretería del Centro").waitFor({ timeout: 5000 });
    assert.equal(await pg.locator("[data-resumen-hoy]").innerText(), "1 vencidos · 2 para hoy");
    assert.ok(await pg.getByRole("button", { name: "Marcar hecha" }).isVisible());
    await revisarListaEstandar(pg, "[data-pagina=prospectos]", { nombre: `hoy ${nombre}` });
    await sinDesborde(pg, ancho, `hoy ${nombre}`);
    await capturar(pg, `prospectos-hoy-${nombre}`);

    // 2) Tablero: arrastrar (escritorio) y «Mover a…» (teclado, ambos tamaños).
    await pg.getByRole("tab", { name: "Tablero" }).click();
    await pg.locator("[data-columna=contactado]").waitFor({ timeout: 5000 });
    if (!movil) {
      const tarjeta = pg.locator("[data-tarjeta='5'] [aria-roledescription]");
      const destino = pg.locator("[data-columna=demo]");
      const a = await tarjeta.boundingBox();
      await destino.scrollIntoViewIfNeeded();
      const b = await destino.boundingBox();
      await pg.mouse.move(a.x + 20, a.y + 10);
      await pg.mouse.down();
      await pg.mouse.move(a.x + 40, a.y + 20, { steps: 4 });
      await pg.mouse.move(b.x + b.width / 2, b.y + 40, { steps: 12 });
      await pg.mouse.up();
      for (let i = 0; i < 30 && !estado.etapas.some((e) => e.id === 5 && e.etapa === "demo"); i++) await dormir(100);
      assert.ok(estado.etapas.some((e) => e.id === 5 && e.etapa === "demo"), `arrastrar cambia la etapa (${JSON.stringify(estado.etapas)})`);
      await pg.locator("[data-columna=demo] [data-tarjeta='5']").waitFor({ timeout: 5000 });
      await revisarListaEstandar(pg, "[data-pagina=prospectos]", { nombre: `tablero ${nombre}` });
      await capturar(pg, `prospectos-tablero-${nombre}`);
    }
    // «Mover a…» → Perdido pide el motivo (ventana); sin motivo no se mueve.
    const id = movil ? 3 : 4;
    await pg.locator(`#mover-${id}`).selectOption("perdido");
    const dialogo = pg.getByRole("dialog");
    await dialogo.waitFor({ timeout: 4000 });
    assert.ok(await dialogo.getByLabel("¿Por qué se perdió? (obligatorio)").isVisible());
    if (movil) await capturar(pg, `prospectos-tablero-dialogo-${nombre}`);
    await dialogo.getByLabel("¿Por qué se perdió? (obligatorio)").fill("Se fue con otro proveedor");
    await dialogo.getByRole("button", { name: "Mover a Perdido" }).click();
    for (let i = 0; i < 30 && !estado.etapas.some((e) => e.id === id && e.etapa === "perdido"); i++) await dormir(100);
    assert.deepEqual(estado.etapas.findLast((e) => e.id === id), { id, etapa: "perdido", motivo_perdido: "Se fue con otro proveedor" });
    await dialogo.waitFor({ state: "detached", timeout: 4000 });
    await sinDesborde(pg, ancho, `tablero ${nombre}`);
    if (movil) await capturar(pg, `prospectos-tablero-${nombre}`);

    // 3) Nuevo prospecto con aviso de duplicado.
    await pg.goto(base + "/dashboard/prospectos/nuevo", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Nuevo prospecto" }).waitFor({ timeout: 10000 });
    await pg.locator("#alta-empresa").fill("Taller Ruiz");
    await pg.locator("#alta-whatsapp").fill("33 1111 0001");
    await pg.getByLabel("Correo", { exact: true }).click();
    const aviso = pg.getByRole("alert").filter({ hasText: "Ya existe: Taller Ruiz" });
    await aviso.waitFor({ timeout: 4000 });
    assert.equal(await aviso.getByRole("link", { name: "Abrir el existente" }).getAttribute("href"), "/dashboard/prospectos/1");
    assert.ok(await pg.getByLabel("Me dio sus datos para que lo contacte (llamada, WhatsApp, evento)").isChecked());
    await sinDesborde(pg, ancho, `alta ${nombre}`);
    await revisarDiseno(pg, movil, `alta ${nombre}`, "[data-pagina=nuevo-prospecto]", { estandar: true });
    await capturar(pg, `prospectos-alta-duplicado-${nombre}`);
    await pg.locator("#alta-empresa").fill("Taller Nuevo");
    await pg.locator("#alta-whatsapp").fill("33 2222 3344");
    await pg.getByLabel("Siguiente acción").fill("Llamar para agendar diagnóstico");
    await pg.getByRole("button", { name: "Guardar", exact: true }).click();
    await pg.waitForURL(/\/dashboard\/prospectos\/99$/, { timeout: 8000 });
    const alta = estado.altas.at(-1);
    assert.deepEqual([alta.empresa, alta.whatsapp, alta.consentimiento_contacto, alta.acepta_noticias, alta.siguiente_accion], ["Taller Nuevo", "33 2222 3344", true, false, "Llamar para agendar diagnóstico"]);
    await pg.getByRole("heading", { name: "Historial" }).waitFor({ timeout: 8000 });
    await sinDesborde(pg, ancho, `ficha ${nombre}`);
    await capturar(pg, `prospectos-ficha-${nombre}`);
    // «✎ Editar» vuelve los datos un formulario (mismos campos).
    await pg.locator("[data-seccion=datos]").getByRole("button", { name: "Editar" }).click();
    await pg.getByLabel("Ciudad / estado").waitFor({ timeout: 3000 });
    await pg.getByRole("button", { name: "Descartar" }).click();

    // Importar: plantilla → revisar → importar (con la constancia de consentimiento).
    await pg.goto(base + "/dashboard/prospectos/importar", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Importar prospectos" }).waitFor({ timeout: 10000 });
    await pg.locator("#importar-archivo").setInputFiles({ name: "despachos.csv", mimeType: "text/csv", buffer: Buffer.from("Empresa,Contacto,WhatsApp\nDespacho Fiscal Vega,Marta Vega,33 5555 6666\n") });
    await pg.getByText("2 listas · 1 ya existen · 1 con error").waitFor({ timeout: 5000 });
    const importarBtn = pg.getByRole("button", { name: "Importar 2 prospectos" });
    assert.ok(await importarBtn.isDisabled(), "sin la constancia no importa");
    await pg.getByLabel(/Estas personas me dieron sus datos/).check();
    await revisarDiseno(pg, movil, `importar ${nombre}`, "[data-pagina=importar-prospectos]", { estandar: true });
    await sinDesborde(pg, ancho, `importar ${nombre}`);
    await capturar(pg, `prospectos-importar-${nombre}`);
    await importarBtn.click();
    await pg.getByText("Listo: 2 prospectos nuevos. 2 filas no se importaron.").waitFor({ timeout: 5000 });
    assert.equal(estado.importados.at(-1).consentimiento, true);

    // 4) Partners: lista a todo lo ancho, ficha propia y alta en página.
    await pg.goto(base + "/dashboard/partners", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Partners", exact: true }).waitFor({ timeout: 10000 });
    await pg.getByText("Despacho Ruiz y Asoc.").filter({ visible: true }).first().waitFor({ timeout: 8000 });
    if (!movil) {
      assert.deepEqual(await pg.locator("table th").allTextContents(), ["Partner", "Despacho", "Tipo", "Ciudad", "Visitas", "Prospectos", "Ganados", "Comisión", "Por pagar", "Acciones"]);
      assert.ok(await pg.getByRole("cell", { name: "$727.50" }).isVisible());
      assert.ok(await pg.getByRole("cell", { name: "1 mes", exact: true }).isVisible());
    }
    await revisarListaEstandar(pg, "[data-pagina=partners]", { nombre: `partners ${nombre}` });
    await sinDesborde(pg, ancho, `partners ${nombre}`);
    await capturar(pg, `partners-admin-${nombre}`);
    await pg.getByRole("link", { name: "C.P. Laura Méndez" }).filter({ visible: true }).first().click();
    await pg.waitForURL(/\/dashboard\/partners\/3$/, { timeout: 8000 });
    await pg.locator("[data-link-partner]").waitFor({ timeout: 8000 });
    assert.equal(await pg.locator("[data-link-partner]").textContent(), "adamia.com.mx/p/laura-mendez");
    await pg.getByRole("button", { name: "QR", exact: true }).click();
    const qr = pg.getByAltText("Código QR de https://adamia.com.mx/p/laura-mendez");
    await qr.waitFor({ timeout: 4000 });
    assert.match(await qr.getAttribute("src"), /^data:image\/gif;base64,/, "QR generado en el navegador");
    await pg.getByRole("button", { name: "Marcar comisión pagada" }).click();
    for (let i = 0; i < 30 && !estado.pagos.includes(72); i++) await dormir(100);
    assert.deepEqual(estado.pagos.slice(-1), [72], "solo la del mes que ya llegó");
    await sinDesborde(pg, ancho, `ficha partner ${nombre}`);
    await capturar(pg, `partners-detalle-${nombre}`);
    // Enlace de antes (?partner=3, desde la ficha del prospecto): lleva a la ficha.
    await pg.goto(base + "/dashboard/partners?partner=4", { waitUntil: "domcontentloaded" });
    await pg.waitForURL(/\/dashboard\/partners\/4$/, { timeout: 8000 });
    // Alta en página.
    await pg.goto(base + "/dashboard/partners/nuevo", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Nuevo partner" }).waitFor({ timeout: 10000 });
    await pg.locator("#partner-nombre").fill("Jorge López");
    await pg.getByLabel("Correo (con él entra a su panel)").fill("jorge@ejemplo.mx");
    assert.ok(await pg.getByText("adamia.com.mx/p/jorge-lopez").isVisible(), "slug automático desde el nombre");
    await revisarDiseno(pg, movil, `nuevo partner ${nombre}`, "[data-pagina=nuevo-partner]", { estandar: true });
    await sinDesborde(pg, ancho, `nuevo partner ${nombre}`);
    await capturar(pg, `partners-nuevo-${nombre}`);
    const creadosAntes = estado.partnersCreados.length;
    await pg.getByRole("button", { name: "Guardar partner" }).click();
    for (let i = 0; i < 30 && estado.partnersCreados.length === creadosAntes; i++) await dormir(100);
    assert.match(estado.partnersCreados.at(-1), /name="nombre"\r\n\r\nJorge López/);
    await pg.waitForURL(/\/dashboard\/partners\/9$/, { timeout: 8000 });
    comisiones[1].estado = "pendiente";
    await ctx.close();

    // 5) Página pública del partner.
    const ctxP = await contexto(browser, { viewport: { width: ancho, height: alto }, ...(movil ? { isMobile: true, hasTouch: true } : {}) });
    const pp = await ctxP.newPage();
    vigilar(pp);
    const visitasAntes = estado.visitas;
    const r404 = await pp.goto(base + "/p/no-existe", { waitUntil: "domcontentloaded" });
    assert.equal(r404.status(), 404);
    await pp.goto(base + "/p/laura-mendez", { waitUntil: "domcontentloaded" });
    await pp.getByRole("heading", { name: "Cumple la Ley 2027 sin papeles" }).waitFor({ timeout: 10000 });
    assert.ok(await pp.getByText("Te recomienda:").isVisible());
    assert.ok(await pp.getByRole("heading", { name: "C.P. Laura Méndez" }).isVisible());
    assert.match(await pp.getByRole("link", { name: "Escribirle por WhatsApp" }).getAttribute("href"), /^https:\/\/wa\.me\/523344445566\?text=/);
    const canonicals = await pp.locator('link[rel="canonical"]').evaluateAll((ls) => ls.map((l) => l.getAttribute("href")));
    assert.equal(canonicals.length, 1);
    assert.match(canonicals[0], /\/p\/laura-mendez$/);
    for (let i = 0; i < 30 && estado.visitas === visitasAntes; i++) await dormir(100);
    assert.equal(estado.visitas, visitasAntes + 1, "visita contada");
    const cookie = (await ctxP.cookies()).find((c) => c.name === "adamia_partner");
    assert.equal(cookie?.value, "laura-mendez", "cookie de atribución con solo el slug");
    assert.ok(cookie.expires * 1000 - Date.now() > 89 * 86400000, "90 días");
    // Aviso obligatorio.
    const enviadosAntes = estado.publicos.length;
    await pp.getByPlaceholder("Tu nombre").fill("Sofía Ruiz");
    await pp.getByPlaceholder("Empresa").fill("Taller Ruiz");
    await pp.getByPlaceholder("WhatsApp").fill("33 1111 2233");
    await pp.getByRole("button", { name: "Agendar mi diagnóstico" }).click();
    await pp.getByText("Para continuar, acepta el Aviso de privacidad.").waitFor({ timeout: 3000 });
    assert.equal(estado.publicos.length, enviadosAntes, "sin aviso no se envía");
    await pp.getByLabel("He leído y acepto el Aviso de privacidad.").check();
    assert.equal(await pp.getByLabel(/Quiero recibir noticias/).isChecked(), false, "noticias aparte y desmarcada");
    await sinDesborde(pp, ancho, `/p ${nombre}`);
    await capturar(pp, `partner-pagina-${nombre}`);
    await pp.getByRole("button", { name: "Agendar mi diagnóstico" }).click();
    await pp.getByRole("heading", { name: "¡Listo! Te contactamos pronto" }).waitFor({ timeout: 5000 });
    const enviado = estado.publicos.at(-1);
    assert.deepEqual(enviado, { nombre: "Sofía Ruiz", celular: "+523311112233", correo: null, empresa: "Taller Ruiz", empleados: "26-50", origen: { tipo: "partner" }, partner: "laura-mendez", aviso_version: enviado.aviso_version, acepta_noticias: false });
    assert.match(enviado.aviso_version, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(estado.aceptaciones.at(-1).contexto, "contacto");
    await capturar(pp, `partner-pagina-enviado-${nombre}`);
    await ctxP.close();

    // 6) Panel del partner.
    const ctxPa = await contexto(browser, { viewport: { width: ancho, height: alto }, ...(movil ? { isMobile: true, hasTouch: true } : {}) });
    const pa = await ctxPa.newPage();
    vigilar(pa);
    await pa.goto(base + "/partner", { waitUntil: "domcontentloaded" });
    await pa.getByRole("heading", { name: "Tu panel de partner" }).waitFor({ timeout: 10000 });
    await capturar(pa, `partner-entrar-${nombre}`);
    await pa.goto(`${base}/partner?acceso=${ENLACE}`, { waitUntil: "domcontentloaded" });
    await pa.getByRole("heading", { name: "Hola, Laura" }).waitFor({ timeout: 10000 });
    assert.deepEqual(estado.entradas.at(-1), { token: ENLACE });
    assert.equal(new URL(pa.url()).search, "", "el enlace sale de la barra de direcciones");
    for (const t of ["Visitas a tu página", "Tus prospectos", "Clientes ganados", "Comisión por cobrar", "$727.50", "Panadería Lupita", "$270.00 / mes · mes 2 de 6"]) {
      assert.ok(await pa.getByText(t, { exact: t !== "$270.00 / mes · mes 2 de 6" }).filter({ visible: true }).first().isVisible(), t);
    }
    const texto = await pa.locator("main").innerText();
    assert.doesNotMatch(texto, /\+52|331111|Sofía|Ana Torres|c\d@ejemplo/i, "sin teléfonos, correos ni notas de los prospectos");
    assert.ok(await pa.getByRole("link", { name: "Descargar QR" }).isVisible());
    await sinDesborde(pa, ancho, `/partner ${nombre}`);
    await capturar(pa, `partner-panel-${nombre}`);
    // La sesión queda en este navegador: recargar no pide entrar de nuevo.
    await pa.reload({ waitUntil: "domcontentloaded" });
    await pa.getByRole("heading", { name: "Hola, Laura" }).waitFor({ timeout: 10000 });
    await ctxPa.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK ventas y partners: lista estándar (ResumenFranja que filtra, etapa, etiqueta, «No contactar» con motivo, columnas y 13 px), Hoy, tablero (arrastrar y «Mover a…» con motivo de Perdido), alta con aviso de duplicado y «Abrir el existente», ficha con «Editar», importar con constancia, partners (lista, ficha con link, QR y «Marcar comisión pagada», alta en página), página pública con visita, cookie de 90 días y formulario origen partner (aviso obligatorio, noticias aparte), 404, panel del partner por enlace sin datos personales; 1440 y 390 sin desborde");
} finally {
  await browser.close();
  apiServidor.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
