// Verificación en navegador de Empresas › <empresa> › Cupones (17/12/2026, mockups aprobados «CuponVistaPrevia»,
// «CuponExcepcion», «CuponHistorial», «CuponCelular»; backend: hr360-checkin-backend/docs/cupones-y-stripe.md).
// Backend SIMULADO. A 1440 y 390:
//  1) Beneficio vigente vacío, historial y «cómo cuentan las facturas» (Pagada, Cubierta por cupón, Anulada, Pendiente).
//  2) Código inexistente → el error se queda escrito junto al botón (no se borra solo) hasta cambiar el código.
//  3) «Ver impacto» de un cupón que cumple: chip verde, franja ($720 / 1 mes gratis / 16/12/2026 → 16/01/2027 / $348.39),
//     diciembre «Ya emitida» intacta, enero −$348.39 = $371.61 «Próximo cobro», febrero $720, total y aviso de la pendiente.
//     «Aplicar cupón» manda SOLO el código.
//  4) Cupón que no cumple (ya pagó): chip ámbar y «Aplicar como excepción…» → ventana: sin motivo no guarda; con motivo
//     y sin casilla tampoco; con los dos manda { excepcion: true, confirmo: true, motivo }.
// En todas: sin errores de la página ni desborde horizontal. CAPTURAS=<carpeta> guarda capturas.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-cupones-empresa.mjs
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

const historial = () => ({
  empresa_id: 7, contratacion_id: 93, vigente: null, deuda: 371.61, meses_cubiertos: [],
  beneficios: [{ fuente: "legado", id: 4, codigo: "LANZA10", para: "nuevas", tipo: "precio_por_empleado", valor: 10, duracion: "meses", meses: 2,
    beneficio: "$10.00 por empleado por 2 meses", fecha_inicio: "2026-10-01", fecha_fin: "2026-12-01", vigente: false, origen: "contratacion",
    como: "Al contratar", motivo: null, quien: null, aplicado_en: "2026-10-01 09:12", ahorro: 1200 }],
  facturas: [
    { id: 71, periodo_inicio: "2026-11-01", periodo_fin: "2026-11-30", total: 720, estado: "Pagada Stripe", clase: { clave: "pagada", texto: "Pagada" } },
    { id: 82, periodo_inicio: "2026-12-01", periodo_fin: "2026-12-15", total: 0, estado: "Pagada Externa", clase: { clave: "cubierta", texto: "Cubierta por cupón" } },
    { id: 90, periodo_inicio: "2026-12-01", periodo_fin: "2026-12-15", total: 371.61, estado: "Cancelada", clase: { clave: "anulada", texto: "Anulada" } },
    { id: 93, periodo_inicio: "2026-12-16", periodo_fin: "2026-12-31", total: 371.61, estado: "Pendiente", clase: { clave: "deuda", texto: "Pendiente" } },
  ],
});
const vista = (cumple) => ({
  empresa_id: 7, contratacion_id: 93,
  cupon: { id: 5, codigo: cumple ? "MESGRATIS" : "SOLONUEVAS", tipo: "meses_gratis", para: "nuevas", valor: null, duracion: "meses", meses: 1, beneficio: "1 mes gratis" },
  fecha_inicio: "2026-12-16", fecha_fin: "2027-01-16",
  regla: cumple ? { cumple: true, razones: [] } : { cumple: false, razones: [{ clave: "ya_pago", texto: "Ya hizo un pago con dinero." }] },
  requiere_excepcion: !cumple, bloqueo: null, empleados_activos: 12, empleados_archivados: 0, precio_original: 720,
  periodos: [
    { tipo: "emitida", factura_id: 93, periodo_inicio: "2026-12-16", periodo_fin: "2026-12-31", estado: "Pendiente", original: 371.61, descuento: 0, final: 371.61 },
    { tipo: "futuro", periodo_inicio: "2027-01-01", periodo_fin: "2027-01-31", original: 720, descuento: 348.39, final: 371.61 },
    { tipo: "futuro", periodo_inicio: "2027-02-01", periodo_fin: "2027-02-28", original: 720, descuento: 0, final: 720 },
  ],
  facturas_pendientes: [{ id: 93, periodo_inicio: "2026-12-16", periodo_fin: "2026-12-31", estado: "Pendiente", total: 371.61 }],
  aviso_pendientes: "Hay facturas ya emitidas pendientes de pago.",
  proximo_cobro: { fecha: "2027-01-01", original: 720, descuento: 348.39, importe: 371.61 },
  ahorro_total: 348.39,
  nota_calculo: "Calculado con 12 empleados activos y 0 archivados de hoy; si cambian, cambia el cobro.",
});
const estado = { posts: [] };

const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };

async function contexto(browser, { ancho, usuario }) {
  const ctx = await browser.newContext({ viewport: { width: ancho, height: ancho < 500 ? 844 : 900 }, locale: "es-MX" });
  await ctx.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== BACKEND) return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace(/^\/api/, "");
    if (p.endsWith("/users/verify/token")) return ok({ user: usuario });
    if (p === "/empresas") return ok({ data: [{ id_empresa: 7, nombre_empresa: "Comercializadora Demo", estado: "Activo", giro: "Comercio", createdAt: "2026-12-16" }], total: 1, page: 1, limit: 100 });
    if (p === "/checador/precios/empresas/7/cupones") return ok(historial());
    if (p === "/checador/precios/empresas/7/cupon/vista-previa") {
      const { codigo } = req.postDataJSON();
      if (codigo === "NOEXISTE") return ok({ message: "El cupón no existe o ya no está activo.", codigo: "CUPON_NO_EXISTE" }, 400);
      return ok(vista(codigo === "MESGRATIS"));
    }
    if (p === "/checador/precios/empresas/7/cupon") {
      const cuerpo = req.postDataJSON();
      estado.posts.push(cuerpo);
      const h = historial();
      h.vigente = { codigo: cuerpo.codigo, beneficio: "1 mes gratis", fecha_inicio: "2026-12-16", fecha_fin: "2027-01-16", origen: cuerpo.excepcion ? "admin_excepcion" : "admin_regla", como: cuerpo.excepcion ? "Excepción" : "Admin · cumple la regla" };
      return ok({ message: `Cupón ${cuerpo.codigo} aplicado.`, origen: h.vigente.origen, beneficios: h });
    }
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
  const usuario = { id_usuario: 1, tipo_usuario: "Admin", nombre: "Ana", apellido_paterno: "Torres", empresas: [], empresas_detalle: [] };
  for (const ancho of [1440, 390]) {
    const s = `-${ancho}`;
    const ctx = await contexto(browser, { ancho, usuario });
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(`${ancho}: ${e.message}`));
    await pg.goto(base + "/dashboard/empresas", { waitUntil: "networkidle" });
    await pg.getByText("Comercializadora Demo").first().click();
    await pg.getByRole("tab", { name: /Cupones/ }).click();
    await pg.locator("[data-cupones-empresa='7']").waitFor();

    // 1) Vigente, historial y facturas.
    assert.match(await pg.locator("[data-beneficio-vigente]").innerText(), /Sin cupón vigente/);
    assert.match(await pg.locator("[data-historial-beneficios]").innerText(), /LANZA10[\s\S]*Al contratar[\s\S]*El cliente[\s\S]*\$1,200\.00/);
    const clases = await pg.locator("[data-clase-factura]").evaluateAll((f) => f.map((x) => x.getAttribute("data-clase-factura")));
    assert.deepEqual(clases, ["pagada", "cubierta", "anulada", "deuda"]);
    assert.match(await pg.locator("[data-clase-factura=anulada]").innerText(), /Anulada[\s\S]*Nunca es deuda/);
    await capturar(pg, `cupones-historial${s}`);

    // 2) Error que se queda.
    await pg.locator("#cupon-codigo").fill("noexiste");
    await pg.locator("[data-accion=ver-impacto]").click();
    await pg.locator("[data-error-cupon]").waitFor();
    await dormir(5000);
    assert.match(await pg.locator("[data-error-cupon]").innerText(), /no existe o ya no está activo/, "el error no se borra solo");
    await pg.locator("#cupon-codigo").fill("MESGRATIS");
    assert.equal(await pg.locator("[data-error-cupon]").count(), 0, "cambiar el código quita el error");

    // 3) Cumple la regla.
    await pg.locator("[data-accion=ver-impacto]").click();
    await pg.locator("[data-impacto-cupon=MESGRATIS]").waitFor();
    assert.equal(await pg.locator("[data-regla=exito]").innerText(), "Cumple la regla: empresa nueva");
    const franja = await pg.locator("[data-franja-cupon]").innerText();
    assert.match(franja, /\$720\.00 \/ mes[\s\S]*1 mes gratis[\s\S]*16\/12\/2026 → 16\/01\/2027[\s\S]*\$348\.39/);
    const filas = await pg.locator("[data-tabla-impacto] tbody tr").evaluateAll((t) => t.map((x) => x.innerText.replace(/\s+/g, " ").trim()));
    assert.match(filas[0], /16 al 31 dic 2026 Ya emitida · Pendiente \$371\.61 — \$371\.61 Ya emitida: el cupón no la modifica/);
    assert.match(filas[1], /Enero 2027 Próximo cobro Se emite el 01\/01\/2027 \$720\.00 −\$348\.39 \$371\.61 Descuento del 1 al 15 de enero/);
    assert.match(filas[2], /Febrero 2027 .*\$720\.00 — \$720\.00 El cupón ya terminó/);
    assert.match(filas[3], /Total \$1,811\.61 −\$348\.39 \$1,463\.22 Ahorro del cliente: \$348\.39/);
    assert.match(await pg.locator("[data-aviso-ficha=aviso]").innerText(), /1 factura pendiente: 16 al 31 dic 2026 · \$371\.61[\s\S]*no la modifica[\s\S]*Ver opciones en Facturas/);
    await sinDesborde(pg, `impacto ${ancho}`);
    await capturar(pg, `cupones-impacto${s}`);
    await pg.locator("[data-accion=aplicar-cupon]").click();
    await pg.waitForFunction(() => document.body.innerText.includes("Cupón MESGRATIS aplicado"));
    assert.deepEqual(estado.posts.at(-1), { codigo: "MESGRATIS" });
    assert.match(await pg.locator("[data-beneficio-vigente]").innerText(), /MESGRATIS[\s\S]*Admin · cumple la regla/);

    // 4) No cumple → excepción.
    await pg.locator("#cupon-codigo").fill("SOLONUEVAS");
    await pg.locator("[data-accion=ver-impacto]").click();
    await pg.locator("[data-impacto-cupon=SOLONUEVAS]").waitFor();
    assert.equal(await pg.locator("[data-regla=aviso]").innerText(), "No cumple: ya pagó");
    assert.equal(await pg.locator("[data-accion=aplicar-cupon]").count(), 0);
    await pg.locator("[data-accion=aplicar-excepcion]").click();
    const ventana = pg.getByRole("dialog");
    await ventana.waitFor();
    assert.match(await ventana.innerText(), /Aplicar SOLONUEVAS como excepción[\s\S]*Ya hizo un pago con dinero[\s\S]*Próximo cobro[\s\S]*01\/01\/2027 · \$371\.61 \(antes \$720\.00\)[\s\S]*no cambia[\s\S]*Se registrará: Ana Torres \(Super Admin\)/);
    const posts = estado.posts.length;
    await ventana.locator("[data-accion=guardar]").click();
    await ventana.getByText(/mínimo 10 caracteres/).waitFor();
    await ventana.locator("[data-campo=motivo-excepcion]").fill("Compensación por falla del reloj, autorizada por Dirección");
    await ventana.locator("[data-accion=guardar]").click();
    await ventana.locator("[data-error-excepcion]").waitFor();
    assert.equal(estado.posts.length, posts, "sin motivo o sin casilla no se manda nada");
    await ventana.locator("[data-campo=confirmo-excepcion]").check();
    await sinDesborde(pg, `excepción ${ancho}`);
    await capturar(pg, `cupones-excepcion${s}`);
    await ventana.locator("[data-accion=guardar]").click();
    await pg.waitForFunction(() => document.body.innerText.includes("Cupón SOLONUEVAS aplicado"));
    assert.deepEqual(estado.posts.at(-1), { codigo: "SOLONUEVAS", excepcion: true, confirmo: true, motivo: "Compensación por falla del reloj, autorizada por Dirección" });
    assert.match(await pg.locator("[data-beneficio-vigente]").innerText(), /SOLONUEVAS[\s\S]*Excepción/);
    await sinDesborde(pg, `cupones ${ancho}`);
    await ctx.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK cupones de la empresa: historial y clases de factura; error persistente; vista previa (emitida intacta, enero $371.61, febrero $720, total, pendiente); aplicar por regla; excepción con motivo y casilla obligatorios y quién; 1440 y 390 sin desborde ni errores");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { /* ya terminó */ }
  if (!exito) process.exitCode = 1;
}
