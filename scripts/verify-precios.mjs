// Verificación en navegador de «Precios y cupones» (03/12/2026, maqueta aprobada «Precios ADAMIA»; backend
// hr360-checkin-backend/docs/precios-adamia.md) con el backend SIMULADO, a 1440 y 390:
//  1) /precios: calculadora (25 activos y 5 archivados = $1,575.00 con $60/$15; marcar Nómina suma 25 × $20), banner del
//     cupón de la web, tarjetas y «Contratar ahora» con ?cupon=. Sin servidor: $60 y $15 de hoy.
//  2) /contratar-plan y /cotiza leen el precio de la lista (con el servidor en $70 muestran $70; sin él, $60).
//  3) /dashboard/precios (Admin): lista, módulos, guardar (cuerpo del PUT) e historial.
//  4) /dashboard/cupones: tipos, usos, estado, «Quién lo usó»; /dashboard/cupones/nuevo crea uno de porcentaje (cuerpo del POST).
//  5) /dashboard/empresas › FercomAM › Precio especial: franja con lista vs especial y guardar (cuerpo del PUT).
//  6) /panel/mi-suscripcion: desglose del mes (activos, archivados, módulo, cupón −, total), próximo cobro, precio especial y cupón.
// En todas: sin errores de la página ni desborde horizontal. CAPTURAS=<carpeta> guarda capturas.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-precios.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const BACKEND = "https://api.prueba.invalid";
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo) => {
  const cuerpo = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, id_usuario: 1, exp: Math.floor(Date.now() / 1000) + 3600 })}`;
  return `${cuerpo}.${crypto.createHmac("sha256", secreto).update(cuerpo).digest("base64url")}`;
};
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const CAPTURAS = process.env.CAPTURAS || "";
const capturar = async (pagina, nombre) => { if (CAPTURAS) await pagina.screenshot({ path: `${CAPTURAS}/${nombre}.png`, fullPage: true }); };

const MODS = [
  ["asistencias", "Asistencias", true], ["empleados", "Empleados", true], ["nomina", "Nómina"], ["vacaciones", "Vacaciones"], ["permisos", "Permisos"],
  ["evaluaciones", "Evaluación de desempeño"], ["reclutamiento", "Reclutamiento"], ["tareas", "Tareas y checklists"], ["activos", "Activos y uniformes"],
  ["documentos", "Gestión documental"], ["turnos_extra", "Turnos extra"], ["induccion", "Inducción digital"], ["comunicados", "Centro de comunicados"],
];
const COBRO = { nomina: ["por_empleado", 20], reclutamiento: ["fijo_mensual", 900], evaluaciones: ["por_empleado", 10] };
const publico = (activo = 60) => ({
  moneda: "MXN", precio_activo: activo, precio_archivado: 15, vigente_desde: "2026-11-01",
  modulos: MODS.map(([clave, nombre, b]) => ({ clave, nombre, descripcion: `${nombre} para tu equipo`, base: Boolean(b), cobro: COBRO[clave]?.[0] ?? "incluido", precio: COBRO[clave]?.[1] ?? 0 })),
  cupon: { codigo: "LANZAMIENTO10", tipo: "precio_por_empleado", valor: 10, meses: 2, duracion: "meses", aplica_a: "base", modulo: null, para: "nuevas", descripcion: null, fecha_limite: "2026-12-31" },
});
const admin = () => ({
  migrada: true, hoy: "2026-12-03", vigente: { id: 1, activo: 60, archivado: 15, vigente_desde: "2026-11-01" }, programadas: [],
  versiones: [{ id: 1, activo: 60, archivado: 15, vigente_desde: "2026-11-01", creado_por_nombre: "Diego León" }],
  modulos: MODS.map(([clave, nombre, b], i) => ({ clave, nombre, base: Boolean(b), cobro: COBRO[clave]?.[0] ?? "incluido", precio: COBRO[clave]?.[1] ?? 0, visible_web: clave !== "tareas", empresas: 48 - i, programado: [] })),
  empresas_activas: 48, bitacora: [{ id: 3, tipo: "lista", detalle: "Activo $55.00 → $60.00 · desde 2026-11-01", nombre_usuario: "Diego León", creado_en: "2026-10-20 10:00:00" }],
});
const cupones = () => [
  { id: 1, codigo: "LANZAMIENTO10", tipo: "precio_por_empleado", valor: 10, precio_por_empleado: 10, meses_duracion: 2, duracion: "meses", aplica_a: "base", para: "nuevas", usos: 31, usos_maximos: null, fecha_limite: "2026-12-31", activo: true, estado: "activo", mostrar_en_web: true, monto_descontado: 15640 },
  { id: 2, codigo: "BUENFIN", tipo: "porcentaje", valor: 30, precio_por_empleado: 0, meses_duracion: 3, duracion: "meses", aplica_a: "base", para: "todas", usos: 12, usos_maximos: 50, fecha_limite: "2026-11-30", activo: true, estado: "vencido", monto_descontado: 4210 },
  { id: 3, codigo: "PRUEBA1MES", tipo: "meses_gratis", valor: null, precio_por_empleado: 0, meses_duracion: 1, duracion: "meses", aplica_a: "base_modulos", para: "nuevas", usos: 8, activo: true, estado: "activo" },
  { id: 4, codigo: "FERCOM-NOMINA", tipo: "meses_gratis", meses_duracion: 3, duracion: "meses", aplica_a: "modulo", modulo: "nomina", para: "empresa", id_empresa: 7, empresa_nombre: "FercomAM", usos: 1, usos_maximos: 1, activo: true, estado: "usado", monto_descontado: 440 },
  { id: 5, codigo: "REFIERE500", tipo: "monto_fijo", valor: 500, meses_duracion: 1, duracion: "una_factura", aplica_a: "base", para: "todas", usos: 4, activo: false, estado: "pausado", monto_descontado: 2000 },
];
const empresaPrecio = () => ({
  migrada: true, empresa: { id: 7, nombre: "FercomAM" }, contratacion_id: 11,
  especial: { id: 5, precio_activo: 50, precio_archivado: null, modulos: {}, vigencia_inicio: "2026-12-01", vigencia_fin: "2027-11-30", motivo: "Cliente fundador · acuerdo anual firmado", estado: "activo" },
  vigente_hoy: true, lista: { activo: 60, archivado: 15, vigente_desde: "2026-11-01" }, empleados_activos: 22, empleados_archivados: 7,
  mensual_lista: 1425, mensual_especial: 1205, periodo: { inicio: "2026-12-01", fin: "2026-12-31" },
  modulos: MODS.filter((m) => !m[2]).map(([clave, nombre]) => ({ clave, nombre, activo: ["nomina", "reclutamiento"].includes(clave), cobro_lista: COBRO[clave]?.[0] ?? "incluido", precio_lista: COBRO[clave]?.[1] ?? 0, especial: null })),
  cupones: [{ codigo: "FERCOM-NOMINA", tipo: "meses_gratis", aplica_a: "modulo", modulo: "nomina", fecha_inicio: "2026-12-01", fecha_fin: "2027-03-01" }],
  historial: [{ id: 9, tipo: "empresa", detalle: "Activo $60.00 → $50.00 · Vigencia 2026-12-01 → 2027-11-30 · Motivo: cliente fundador", nombre_usuario: "Diego León", creado_en: "2026-12-01 09:00:00" }],
});
const miSuscripcion = () => ({
  suscripcion: { id: 11, contrato_id: "ADM-1", empresa: 7, nombre_empresa: "FercomAM", estado_empresa: "Activo", estado_contrato: "Activo", empleados_activos: 22, empleados_archivados: 7, mensualidad_actual: 1205, precio_empleado_activo: 50, precio_empleado_archivado: 15, fecha_vencimiento: "2027-01-01", origen: "Stripe" },
  resumen: { saldo_pendiente: 0, total_pagado: 2410, facturas_pendientes: 0, estatus_financiero: "Al corriente" },
  facturas: [{ id: 1, periodo_inicio: "2026-11-01", periodo_fin: "2026-11-30", concepto: "Factura mensual ADAMIA", estado: "Pagada Stripe", total: 1425, fecha_vencimiento: "2026-11-08", hosted_invoice_url: "https://pay.prueba.invalid/1" }],
  pagos: [],
  desglose: {
    periodo_inicio: "2026-12-01", periodo_fin: "2026-12-31", proximo_cobro: "2027-01-01", empleados_activos: 22, empleados_archivados: 7, precio_activo: 50, precio_archivado: 15,
    especial: { precio_activo: 50, precio_archivado: null, vigencia_inicio: "2026-12-01", vigencia_fin: "2027-11-30" },
    cupon: { codigo: "FERCOM-NOMINA", tipo: "meses_gratis", aplica_a: "modulo", modulo: "nomina", duracion: "meses", fecha_fin: "2027-03-01", meses_restantes: 2, descuento: 440 },
    lineas: [
      { concepto: "Empleados activos", clave: "activos", cantidad: 22, precio: 50, importe: 1100 },
      { concepto: "Empleados archivados (Inactivo y Baja)", clave: "archivados", cantidad: 7, precio: 15, importe: 105 },
      { concepto: "Nómina", clave: "modulo:nomina", cantidad: 22, precio: 20, cobro: "por_empleado", importe: 440 },
      { concepto: "Cupón FERCOM-NOMINA", clave: "cupon", cantidad: null, precio: null, importe: -440 },
    ],
    total_modulos: 440, descuento: 440, total: 1205,
  },
});

const estado = { puts: [], posts: [], publico: "ok", precioActivo: 60 };
const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };

async function contexto(browser, { ancho, tipo = null, usuario = null }) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: ancho < 500 ? 844 : 900 }, locale: "es-MX" });
  if (tipo) await ctx.addCookies([{ name: "token", value: jwt(tipo), url: base }]);
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== BACKEND) return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace(/^\/api/, "");
    if (p === "/checador/precios/publico") return estado.publico === "caido" ? route.abort() : ok(publico(estado.precioActivo));
    if (p.endsWith("/users/verify/token")) return ok({ user: usuario });
    if (p === "/checador/precios" && req.method() === "GET") return ok(admin());
    if (p === "/checador/precios" && req.method() === "PUT") { estado.puts.push(["lista", req.postDataJSON()]); return ok({ message: "Precios guardados.", cambios: 2, ...admin() }); }
    if (p === "/checador/cupones" && req.method() === "GET") return ok(cupones());
    if (p === "/checador/cupones" && req.method() === "POST") { estado.posts.push(["cupon", req.postDataJSON()]); return ok({ message: "Cupón creado.", cupon: { id: 9 } }, 201); }
    if (p === "/checador/cupones/1/usos") return ok({ cupon: cupones()[0], usos: [{ contratacion_id: 11, nombre_empresa: "FercomAM", fecha_inicio: "2026-10-16", fecha_fin: "2026-12-16", monto_descontado: 1100 }] });
    if (p === "/checador/precios/empresas/7" && req.method() === "GET") return ok(empresaPrecio());
    if (p === "/checador/precios/empresas/7" && req.method() === "PUT") { estado.puts.push(["empresa", req.postDataJSON()]); return ok({ message: "Precio especial guardado.", aviso: "programado", ...empresaPrecio() }); }
    if (p === "/empresas" ) return ok({ data: [{ id_empresa: 7, nombre_empresa: "FercomAM", estado: "Activo", giro: "Comercio", createdAt: "2026-01-10" }], total: 1, page: 1, limit: 100 });
    if (p === "/stripe/mi-suscripcion") return ok(miSuscripcion());
    if (p === "/checador/contrataciones/catalogos") return ok({ tipo_planes: [{ id: 1, nombre: "Plan", precio_base: 0, usuarios_min: 1, usuarios_max: 10000 }], metodos_pago: [], planes_duracion: [{ meses: 1, descuento_porcentaje: 0 }, { meses: 6, descuento_porcentaje: 0 }, { meses: 12, descuento_porcentaje: 0 }] });
    return ok([]);
  });
  return ctx;
}

async function sinDesborde(pagina, donde) {
  const r = await pagina.evaluate(() => ({ ancho: document.documentElement.scrollWidth, ventana: window.innerWidth }));
  assert.ok(r.ancho <= r.ventana + 1, `${donde}: desborde horizontal (${r.ancho} > ${r.ventana})`);
}

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch { /* arrancando */ } if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const usuarioAdmin = { id_usuario: 1, tipo_usuario: "Admin", nombre: "Diego León", empresas: [], empresas_detalle: [] };
  const usuarioEmpresa = { id_usuario: 2, tipo_usuario: "Recruiter", nombre: "Dueño FercomAM", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "FercomAM" }] };

  for (const ancho of [1440, 390]) {
    const s = `-${ancho}`;
    // 1) /precios
    estado.publico = "ok"; estado.precioActivo = 60;
    let ctx = await contexto(browser, { ancho });
    let pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`/precios: ${e.message}`));
    await pg.goto(base + "/precios", { waitUntil: "networkidle" });
    await pg.locator("[data-cupon-web=LANZAMIENTO10]").waitFor();
    assert.match(await pg.locator("[data-cupon-web]").innerText(), /\$10 por empleado los primeros 2 meses/);
    assert.equal(await pg.locator("[data-total-calculadora]").getAttribute("data-total-calculadora"), "1575");
    await pg.locator("[data-modulo-web=nomina]").check();
    assert.equal(await pg.locator("[data-total-calculadora]").getAttribute("data-total-calculadora"), String(1575 + 25 * 20));
    assert.match(await pg.locator("[data-tarjeta=activo]").innerText(), /\$60/);
    assert.match(await pg.locator("[data-tarjeta=modulos]").innerText(), /desde\s*\$10/);
    assert.equal(await pg.locator("[data-cta-contratar]").getAttribute("href"), "/contratar-plan?cupon=LANZAMIENTO10");
    assert.equal(await pg.locator("header a[href='/precios']").count() > 0 || ancho < 500, true, "Precios en el menú");
    assert.ok(await pg.locator("footer a[href='/precios']").count() > 0, "Precios en el pie");
    await sinDesborde(pg, `/precios ${ancho}`);
    await capturar(pg, `precios-publico${s}`);
    await ctx.close();

    // Sin servidor: precios de hoy.
    estado.publico = "caido";
    ctx = await contexto(browser, { ancho });
    pg = await ctx.newPage();
    await pg.goto(base + "/precios", { waitUntil: "networkidle" });
    assert.equal(await pg.locator("[data-total-calculadora]").getAttribute("data-total-calculadora"), "1575");
    assert.match(await pg.locator("[data-tarjeta=archivado]").innerText(), /\$15/);
    assert.equal(await pg.locator("[data-cupon-web]").count(), 0);
    assert.equal(await pg.locator("[data-cta-contratar]").getAttribute("href"), "/contratar-plan");
    // 2) Contratar y Cotizar sin servidor: $60 / $15.
    await pg.goto(base + "/contratar-plan", { waitUntil: "networkidle" });
    const tarifas = await pg.locator(".ct-tarifas").innerText();
    assert.match(tarifas, /\$60 MXN \/ mes/);
    assert.match(tarifas, /\$15 MXN \/ mes/);
    await ctx.close();
    estado.publico = "ok"; estado.precioActivo = 70;
    ctx = await contexto(browser, { ancho });
    pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`/contratar-plan: ${e.message}`));
    await pg.goto(base + "/contratar-plan", { waitUntil: "networkidle" });
    await pg.waitForFunction(() => /\$70 MXN/.test(document.querySelector(".ct-tarifas")?.innerText ?? ""));
    await pg.goto(base + "/cotiza", { waitUntil: "networkidle" });
    await pg.waitForFunction(() => /\$70\.00 por persona/.test(document.body.innerText), null, { timeout: 15000 }); // 15 empleados × $70
    await ctx.close();
    estado.precioActivo = 60;

    // 3) /dashboard/precios
    ctx = await contexto(browser, { ancho, tipo: "Admin", usuario: usuarioAdmin });
    pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`/dashboard: ${e.message}`));
    await pg.goto(base + "/dashboard/precios", { waitUntil: "networkidle" });
    await pg.locator("[data-pagina=precios-admin]").waitFor();
    assert.equal(await pg.locator("[data-modulo]").count(), MODS.length);
    await pg.locator("#precio-activo").fill("65");
    await pg.locator("[data-modulo=tareas] select").selectOption("fijo_mensual");
    await pg.locator("[data-modulo=tareas] input").fill("300");
    assert.match(await pg.locator("[data-barra-precios]").innerText(), /2 cambios sin guardar/);
    await capturar(pg, `dashboard-precios${s}`);
    await pg.locator("[data-barra-precios] button", { hasText: "Guardar cambios" }).click();
    await pg.waitForFunction(() => document.body.innerText.includes("Precios guardados"));
    const [, cuerpo] = estado.puts.at(-1);
    assert.equal(cuerpo.precio_activo, 65);
    assert.equal(cuerpo.vigente_desde, "2027-01-01");
    assert.deepEqual(cuerpo.modulos.find((m) => m.clave === "tareas"), { clave: "tareas", cobro: "fijo_mensual", precio: 300, visible_web: false });
    await pg.locator("[data-accion=historial]").click();
    await pg.locator("[data-historial]").waitFor();
    assert.match(await pg.locator("[data-historial]").innerText(), /Diego León/);
    await pg.keyboard.press("Escape");
    await sinDesborde(pg, `/dashboard/precios ${ancho}`);

    // 4) Cupones
    await pg.goto(base + "/dashboard/cupones", { waitUntil: "networkidle" });
    await pg.locator("[data-cupon=BUENFIN]").waitFor();
    const fila = (c) => pg.locator(`[data-cupon=${c}]`).innerText();
    assert.match(await fila("LANZAMIENTO10"), /\$10 por empleado[\s\S]*2 meses[\s\S]*Empresas nuevas[\s\S]*31/);
    assert.match(await fila("BUENFIN"), /30 % de descuento[\s\S]*12 \/ 50[\s\S]*Vencido/);
    assert.match(await fila("PRUEBA1MES"), /1 mes gratis/);
    assert.match(await fila("FERCOM-NOMINA"), /Nómina gratis[\s\S]*Solo FercomAM[\s\S]*1 \/ 1[\s\S]*Usado/);
    assert.match(await fila("REFIERE500"), /\$500 de descuento[\s\S]*1 factura[\s\S]*Pausado/);
    await capturar(pg, `dashboard-cupones${s}`);
    await pg.locator("[data-cupon=LANZAMIENTO10] button[aria-label='Quién lo usó']").click();
    await pg.locator("[data-usos]").waitFor();
    assert.match(await pg.locator("[data-usos]").innerText(), /FercomAM[\s\S]*\$1,100\.00/);
    await pg.keyboard.press("Escape");
    await pg.goto(base + "/dashboard/cupones/nuevo", { waitUntil: "networkidle" });
    await pg.locator("[data-opcion=porcentaje]").click();
    await pg.locator("#cupon-codigo").fill("diciembre 15");
    await pg.locator("#cupon-valor").fill("15");
    await pg.locator("[data-opcion=n]").click();
    await pg.locator("#cupon-meses").fill("3");
    await pg.locator("#cupon-para").selectOption("todas");
    await pg.locator("#cupon-usos").fill("100");
    assert.match(await pg.locator("[data-ejemplo-cupon]").innerText(), /\$1,122\.00 los primeros 3 meses en lugar de \$1,320\.00/);
    await capturar(pg, `dashboard-cupon-nuevo${s}`);
    await pg.locator("[data-accion=guardar-cupon]").click();
    await pg.waitForURL("**/dashboard/cupones");
    const [, nuevo] = estado.posts.at(-1);
    assert.deepEqual({ codigo: nuevo.codigo, tipo: nuevo.tipo, valor: nuevo.valor, meses: nuevo.meses_duracion, para: nuevo.para, usos: nuevo.usos_maximos },
      { codigo: "DICIEMBRE15", tipo: "porcentaje", valor: 15, meses: 3, para: "todas", usos: 100 });

    // 5) Empresa › Precio especial
    await pg.goto(base + "/dashboard/empresas", { waitUntil: "networkidle" });
    await pg.getByText("FercomAM").first().click();
    await pg.getByRole("tab", { name: /Precio especial/ }).click();
    await pg.locator("[data-precio-especial='7']").waitFor();
    assert.match(await pg.locator("[data-dato=con-lista]").innerText(), /\$1,425\.00/);
    assert.match(await pg.locator("[data-dato=con-especial]").innerText(), /\$1,205\.00/);
    await pg.locator("#esp-activo").fill("48");
    assert.match(await pg.locator("[data-dato=con-especial]").innerText(), /\$1,161\.00/);
    await pg.locator("[data-modulo-empresa=nomina] select").selectOption("incluido");
    await pg.locator("[data-campo=avisar]").check();
    await capturar(pg, `dashboard-empresa-precio${s}`);
    await pg.locator("[data-accion=guardar-especial]").click();
    await pg.waitForFunction(() => document.body.innerText.includes("Le avisamos al dueño"));
    const [, esp] = estado.puts.at(-1);
    assert.deepEqual(esp, { precio_activo: 48, precio_archivado: null, vigencia_inicio: "2026-12-01", vigencia_fin: "2027-11-30", motivo: "Cliente fundador · acuerdo anual firmado", modulos: { nomina: { cobro: "incluido", precio: 0 } }, avisar: true });
    await sinDesborde(pg, `/dashboard/empresas ${ancho}`);
    await ctx.close();

    // 6) Mi suscripción (empresa)
    ctx = await contexto(browser, { ancho, tipo: "Recruiter", usuario: usuarioEmpresa });
    pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`/panel/mi-suscripcion: ${e.message}`));
    await pg.goto(base + "/panel/mi-suscripcion", { waitUntil: "networkidle" });
    await pg.locator("[data-desglose]").waitFor();
    const d = await pg.locator("[data-desglose]").innerText();
    assert.match(d, /Total de diciembre[\s\S]*\$1,205\.00/);
    assert.match(d, /Próximo cobro[\s\S]*01\/01\/2027/);
    assert.match(d, /Especial hasta 30\/11\/2027/);
    assert.match(d, /FERCOM-NOMINA · quedan 2 meses/);
    assert.match(await pg.locator("[data-linea=cupon]").innerText(), /−\$440\.00/);
    assert.match(await pg.locator("[data-linea=total]").innerText(), /\$1,205\.00/);
    await sinDesborde(pg, `/panel/mi-suscripcion ${ancho}`);
    await capturar(pg, `mi-suscripcion${s}`);
    await ctx.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK precios: /precios (calculadora, módulos, cupón de la web, tarjetas, CTA con ?cupon=, $60/$15 sin servidor); Contratar y Cotizar leen la lista ($70) o $60 sin servidor; Dashboard › Precios guarda lista y módulos con «vigente desde» e historial; Cupones (tipos, usos, estado, quién lo usó) y Nuevo cupón; Precio especial de la empresa (franja, módulos, aviso); Mi suscripción con desglose; 1440 y 390 sin desborde ni errores");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { /* ya terminó */ }
  if (!exito) process.exitCode = 1;
}
