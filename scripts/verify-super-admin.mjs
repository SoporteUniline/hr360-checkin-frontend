// Verificación en navegador del Super Admin ordenado (14/01/2027, maqueta «Super Admin ordenado») con el backend
// SIMULADO, a 1440 y 390:
//  1) Menú del Super Admin en 7 grupos (Resumen, Clientes, Ventas, Cobranza, Marketing, WhatsApp, Sistema) con las rutas de
//     antes; RH sigue con su menú.
//  2) Resumen (/dashboard): 4 indicadores de endpoints que ya existían y tarjetas por grupo con accesos rápidos.
//  3) Activar el autenticador en el login (3 pasos): QR generado en el navegador + clave, código, 8 códigos de respaldo y
//     «Descargar e ir al panel» (.txt) → /dashboard.
//  4) Entrar cada vez: 6 dígitos; código incorrecto (cuadros rojos, «Te quedan 4 intentos»), «Usar un código de respaldo».
//  5) Bloqueo después de 5 fallos («Autenticador bloqueado», 15 minutos, «Volver a iniciar sesión»).
//  6) Sistema › Seguridad: estado, códigos que quedan, generar códigos nuevos y cambiar de celular (piden el código), sin
//     «desactivar»; /panel/seguridad de RH sin la sección del autenticador.
// Sin desborde horizontal. CAPTURAS=<carpeta> guarda capturas.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-super-admin.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import { mkdirSync, readFileSync } from "node:fs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const NAVEGADOR = "https://api.prueba.invalid";
const libre = async () => { const s = createServer(); await new Promise((r) => s.listen(0, "127.0.0.1", r)); const p = s.address().port; await new Promise((r) => s.close(r)); return p; };
const port = await libre();
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo, extra = {}) => {
  const cuerpo = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, id_usuario: 1, correo: "diego@adamia.com.mx", exp: Math.floor(Date.now() / 1000) + 3600, ...extra })}`;
  return `${cuerpo}.${crypto.createHmac("sha256", secreto).update(cuerpo).digest("base64url")}`;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const CAPTURAS = process.env.CAPTURAS || "";
if (CAPTURAS) mkdirSync(CAPTURAS, { recursive: true });
const SIN_FLOTANTES = '[aria-label="Aviso de cookies"], [data-popup-venta], .fixed.bottom-5.right-5 { display: none !important; }';
const capturar = async (pagina, nombre) => { if (CAPTURAS) { await pagina.addStyleTag({ content: SIN_FLOTANTES }).catch(() => {}); await pagina.screenshot({ path: `${CAPTURAS}/${nombre}.png`, fullPage: true }); } };

// ── Datos simulados (los de la maqueta) ────────────────────────────────────────────────────────────────────────
const CODIGOS = ["7KQ2-MX9P", "R4TD-8WZL", "HN3C-Q6YB", "2VJE-PL7S", "W8FA-K3NU", "D5GM-Y2XR", "B9TQ-JC4H", "L6PW-E8VK"];
const OTPAUTH = "otpauth://totp/ADAMIA:diego%40adamia.com.mx?secret=JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP&issuer=ADAMIA&algorithm=SHA1&digits=6&period=30";
const empresas = Array.from({ length: 45 }, (_, i) => ({ id_empresa: i + 1, nombre_empresa: `Empresa ${i + 1}`, estado: i < 42 ? "Activo" : "Suspendido" }));
const estado = { configurar: true, fallos: 0, logins: [], activar: [], verificar: [], regenerar: [], cambios: [] };
const sesionAdmin = () => ({ token: jwt("Admin", { autenticador: true }), tipo_usuario: "Admin", esEmpleado: false });

const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
async function contexto(browser, opciones = {}, tipo = "Admin") {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX", acceptDownloads: true, ...opciones });
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== NAVEGADOR) return route.abort();
    const responde = (o) => route.fulfill({ ...o, headers: { ...cors, ...(o.headers ?? {}) } });
    if (req.method() === "OPTIONS") return responde({ status: 204 });
    const p = url.pathname;
    const cuerpo = () => { try { return req.postDataJSON() ?? {}; } catch { return {}; } };
    if (p.endsWith("/users/verify/token")) return responde({ json: { user: { id_usuario: 1, tipo_usuario: tipo, correo: "diego@adamia.com.mx", nombre: "Diego", empresas: [7], empresas_detalle: [] } } });
    // Login: contraseña correcta del Super Admin → el servidor pide el autenticador (sin token).
    if (p === "/api/users/login") {
      estado.logins.push(cuerpo());
      return responde({ json: { requiere_autenticador: true, configurar: estado.configurar, reto: "reto.de.prueba" } });
    }
    if (p === "/api/auth/autenticador/configurar") return responde({ json: { otpauth: OTPAUTH, clave: "JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP", emisor: "ADAMIA", cuenta: "diego@adamia.com.mx" } });
    if (p === "/api/auth/autenticador/activar") {
      const c = cuerpo();
      estado.activar.push(c);
      if (c.reto !== "reto.de.prueba" || c.codigo !== "482913") return responde({ status: 400, json: { code: "CODIGO_INCORRECTO", error: "El código no coincide. Te quedan 4 intentos; después se bloquea 15 minutos.", intentos_restantes: 4 } });
      estado.configurar = false;
      return responde({ json: { ...sesionAdmin(), codigos_respaldo: CODIGOS } });
    }
    if (p === "/api/auth/autenticador/verificar") {
      const c = cuerpo();
      estado.verificar.push(c);
      if (c.codigo_respaldo === "R4TD-8WZL" || c.codigo === "135072") return responde({ json: { ...sesionAdmin(), codigos_restantes: 7 } });
      estado.fallos += 1;
      if (estado.fallos >= 5) return responde({ status: 429, json: { code: "AUTENTICADOR_BLOQUEADO", error: "Demasiados intentos.", segundos_restantes: 900 } });
      const quedan = 5 - estado.fallos;
      return responde({ status: 400, json: { code: c.codigo_respaldo ? "RESPALDO_INCORRECTO" : "CODIGO_INCORRECTO", error: `El código no coincide. Te quedan ${quedan} ${quedan === 1 ? "intento" : "intentos"}; después se bloquea 15 minutos.`, intentos_restantes: quedan } });
    }
    if (p === "/api/auth/autenticador" && req.method() === "GET") {
      if (tipo !== "Admin") return responde({ status: 403, json: { code: "SOLO_ADMIN" } });
      return responde({ json: { disponible: true, activo: true, activado_en: "2026-12-05 09:30:00", codigos_restantes: 7, bloqueado: false, segundos_bloqueo: 0 } });
    }
    if (p === "/api/auth/autenticador/codigos") {
      const c = cuerpo();
      estado.regenerar.push(c);
      if (c.codigo !== "246810") return responde({ status: 400, json: { code: "CODIGO_INCORRECTO", error: "El código no coincide. Te quedan 4 intentos; después se bloquea 15 minutos.", intentos_restantes: 4 } });
      return responde({ json: { codigos_respaldo: CODIGOS.map((x) => x.split("").reverse().join("").replace(/^(.{4})-?(.{0,4}).*$/, "$1-$2").slice(0, 9)) } });
    }
    if (p === "/api/auth/autenticador/cambiar/iniciar") {
      estado.cambios.push(["iniciar", cuerpo()]);
      return responde({ json: { otpauth: OTPAUTH.replace("JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP", "KRSXG5CTMVRXEZLUKRSXG5CTMVRXEZLU"), clave: "KRSX G5CT MVRX EZLU KRSX G5CT MVRX EZLU", cambio: "cambio.de.prueba" } });
    }
    if (p === "/api/auth/autenticador/cambiar/confirmar") {
      estado.cambios.push(["confirmar", cuerpo()]);
      return responde({ json: { ok: true } });
    }
    // Indicadores del Resumen (endpoints que ya existían).
    if (p === "/api/empresas") return responde({ json: { total: empresas.length, page: 1, limit: 100, data: empresas } });
    if (p === "/api/checador/ventas/hoy") return responde({ json: { ok: true, ahora: "2026-12-05 12:00:00", items: Array.from({ length: 7 }, (_, i) => ({ prospecto_id: i + 1, vencido: i < 2 })), vencidos: 2, de_hoy: 5 } });
    if (p === "/api/stripe/dashboard-financiero") return responde({ json: { resumen: { total_facturas: 30, saldo_pendiente: 38400, total_cobrado: 120000, facturas_pendientes: 9, facturas_vencidas: 3, empresas_con_adeudo: 8, empresas_suspendidas: 3 }, top_adeudos: [] } });
    if (p === "/api/checador/partners") return responde({ json: { ok: true, partners: [{ id: 3, nombre: "Laura", por_pagar: 1350 }, { id: 4, nombre: "Ruiz", por_pagar: 270 }, { id: 5, nombre: "Lupita", por_pagar: 0 }] } });
    if (p === "/api/auth/passkeys") return responde({ json: { passkeys: [] } });
    if (p === "/api/auth/sesiones") return responde({ json: { sesiones: [] } });
    return responde({ json: [] });
  });
  return ctx;
}
const sinDesborde = async (pagina, ancho, nombre) => {
  const w = await pagina.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= ancho, `${nombre}: sin desborde horizontal (${w} > ${ancho})`);
};
const escribir = async (pg, texto) => {
  const campo = pg.locator("[data-codigo-autenticador]").first();
  await campo.click();
  await campo.fill("");
  await pg.keyboard.type(texto, { delay: 20 });
};

const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto },
});

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const vigilar = (p) => p.on("pageerror", (e) => errores.push(e.message));

  for (const [ancho, alto, nombre] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    const movil = ancho < 500;
    const opciones = { viewport: { width: ancho, height: alto }, ...(movil ? { isMobile: true, hasTouch: true } : {}) };
    Object.assign(estado, { configurar: true, fallos: 0 });

    // 1 y 2) Menú agrupado y Resumen.
    const ctx = await contexto(browser, opciones);
    await ctx.addCookies([{ name: "token", value: jwt("Admin", { autenticador: true }), url: base }]);
    const pg = await ctx.newPage();
    vigilar(pg);
    await pg.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Resumen", exact: true }).waitFor({ timeout: 15000 });
    assert.equal(new URL(pg.url()).pathname, "/dashboard", "/dashboard ya no salta a Empresas: es el Resumen");
    const kpi = async (id) => {
      const v = pg.locator(`[data-kpi=${id}] [data-kpi-valor]`);
      for (let i = 0; i < 60 && /^(…|)$/.test((await v.textContent()).trim()); i++) await dormir(100);
      return (await v.textContent()).trim();
    };
    assert.equal(await kpi("empresas"), "42");
    assert.equal(await kpi("seguimientos"), "7");
    assert.equal(await kpi("facturas"), "$38,400");
    assert.equal(await kpi("comisiones"), "$1,620");
    for (const t of ["Empresas activas", "Seguimientos de hoy", "Facturas por cobrar", "Comisiones por pagar"]) assert.ok(await pg.getByText(t, { exact: true }).isVisible(), t);
    assert.deepEqual(await pg.locator("[data-grupo-resumen]").evaluateAll((n) => n.map((x) => x.dataset.grupoResumen)), ["Clientes", "Ventas", "Cobranza", "Marketing", "WhatsApp", "Sistema"]);
    assert.equal(await pg.locator("[data-grupo-resumen=Cobranza] a").count(), 6, "Cobranza: Por cobrar + las 5 de antes");
    assert.equal(await pg.locator("[data-grupo-resumen=Sistema] a", { hasText: "Seguridad" }).getAttribute("href"), "/dashboard/seguridad");
    await pg.locator("[data-autenticador-activo]").waitFor({ timeout: 5000 });
    if (movil) {
      await pg.getByRole("button", { name: "Toggle Sidebar" }).first().click();
      await pg.locator("[data-menu-grupo]").first().waitFor({ timeout: 5000 });
    }
    const grupos = await pg.locator("[data-menu-grupo]").evaluateAll((n) => n.filter((x) => x.offsetParent).map((x) => x.dataset.menuGrupo));
    assert.deepEqual(grupos, ["Resumen", "Clientes", "Ventas", "Cobranza", "Marketing", "WhatsApp", "Sistema"]);
    // Por omisión solo está abierto el grupo de la pantalla (en /dashboard, Resumen) y el menú empieza arriba.
    const abiertos = async () => pg.locator("[data-menu-grupo]").evaluateAll((n) => n.filter((x) => x.offsetParent && x.getAttribute("aria-expanded") === "true").map((x) => x.dataset.menuGrupo));
    const scrollMenu = async () => pg.locator('[data-sidebar="content"]').evaluateAll((n) => n.filter((x) => x.offsetParent).map((x) => x.scrollTop));
    assert.deepEqual(await abiertos(), ["Resumen"], "en /dashboard solo Resumen abierto");
    await dormir(200);
    assert.deepEqual(await scrollMenu(), [0], "el menú no se desplaza solo");
    assert.ok(await pg.getByRole("button", { name: "Resumen", exact: true }).first().isVisible(), "Resumen visible, no tapado");
    if (movil) await capturar(pg, `menu-${nombre}`);
    else {
      await sinDesborde(pg, ancho, `resumen ${nombre}`);
      await capturar(pg, `resumen-menu-${nombre}`);
    }
    // Los demás se abren con clic y muestran sus pantallas.
    for (const g of ["Clientes", "Ventas", "Cobranza"]) await pg.locator(`[data-menu-grupo='${g}']`).click();
    for (const t of ["Empresas", "Usuarios", "Checadores", "Módulos por plan", "Prospectos", "Partners", "Cotizaciones", "Cupones", "Facturación", "Precios", "Cuentas bancarias", "Timbres de nómina", "Créditos de Adamia AI"]) {
      assert.ok(await pg.getByRole("button", { name: t, exact: true }).first().isVisible(), `menú: ${t}`);
    }
    await pg.locator("[data-menu-grupo='Sistema']").click();
    for (const t of ["Tablas fiscales", "Seguridad y autenticador", "Mi cuenta"]) assert.ok(await pg.getByRole("button", { name: t, exact: true }).first().isVisible(), `menú: ${t}`);
    if (movil) {
      await pg.keyboard.press("Escape");
      await sinDesborde(pg, ancho, `resumen ${nombre}`);
      await capturar(pg, `resumen-menu-${nombre}`);
    }

    // 6) Seguridad y autenticador.
    await pg.goto(base + "/dashboard/seguridad", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Seguridad y autenticador" }).waitFor({ timeout: 15000 });
    if (!movil) {
      // Al cambiar de pantalla: solo «Sistema» abierto y «Seguridad y autenticador» a la vista.
      assert.deepEqual(await abiertos(), ["Sistema"], "en Seguridad solo Sistema abierto");
      const activo = pg.locator('[data-sidebar="content"] [aria-current="page"]').first();
      await dormir(200);
      const [caja, item] = await Promise.all([pg.locator('[data-sidebar="content"]').first().boundingBox(), activo.boundingBox()]);
      assert.ok(item.y >= caja.y && item.y + item.height <= caja.y + caja.height, "entrada activa a la vista");
    }
    const seccion = pg.locator("[data-seccion-autenticador]");
    await seccion.locator("[data-estado-autenticador=activo]").waitFor({ timeout: 8000 });
    assert.match(await seccion.innerText(), /Activo\s*desde el 05\/12\/2026/);
    assert.equal(await seccion.locator("[data-codigos-restantes]").innerText(), "Quedan 7 códigos de respaldo");
    assert.equal(await pg.getByRole("button", { name: /desactivar/i }).count(), 0, "no hay botón para desactivarlo");
    assert.ok(await seccion.getByText("No hay botón para desactivarlo: para el Super Admin es obligatorio.", { exact: false }).isVisible());
    await sinDesborde(pg, ancho, `seguridad ${nombre}`);
    await capturar(pg, `seguridad-${nombre}`);
    await seccion.getByRole("button", { name: "Generar códigos nuevos" }).click();
    await escribir(pg, "111111");
    await seccion.getByRole("button", { name: "Generar códigos nuevos" }).click();
    await seccion.getByText("Te quedan 4 intentos", { exact: false }).waitFor({ timeout: 5000 });
    await escribir(pg, "246810");
    await seccion.getByRole("button", { name: "Generar códigos nuevos" }).click();
    await seccion.locator("[data-codigos-nuevos] li").first().waitFor({ timeout: 5000 });
    assert.equal(await seccion.locator("[data-codigos-nuevos] li").count(), 8);
    assert.deepEqual(estado.regenerar.slice(-2), [{ codigo: "111111" }, { codigo: "246810" }]);
    await capturar(pg, `seguridad-codigos-${nombre}`);
    await seccion.getByRole("button", { name: "Listo, ya los guardé" }).click();
    await seccion.getByRole("button", { name: "Cambiar de celular" }).click();
    await escribir(pg, "246810");
    await seccion.getByRole("button", { name: "Continuar" }).click();
    await seccion.locator("[data-cambio-celular] img").waitFor({ timeout: 5000 });
    assert.match(await seccion.locator("[data-cambio-celular] img").getAttribute("src"), /^data:image\/gif;base64,/);
    await escribir(pg, "975310");
    await capturar(pg, `seguridad-cambiar-celular-${nombre}`);
    await seccion.getByRole("button", { name: "Cambiar de celular" }).click();
    await pg.getByText("Listo: desde ahora usa el código de tu celular nuevo.").waitFor({ timeout: 5000 });
    assert.deepEqual(estado.cambios.slice(-2), [["iniciar", { codigo: "246810" }], ["confirmar", { cambio: "cambio.de.prueba", codigo: "975310" }]]);
    await ctx.close();

    // RH: su menú y /panel/seguridad no cambian (sin autenticador).
    const ctxR = await contexto(browser, opciones, "Recruiter");
    await ctxR.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
    const pr = await ctxR.newPage();
    vigilar(pr);
    await pr.goto(base + "/panel/seguridad", { waitUntil: "domcontentloaded" });
    await pr.getByRole("heading", { name: "Seguridad: dispositivos y Face ID" }).waitFor({ timeout: 15000 });
    await pr.locator("#seccion-passkeys").waitFor({ timeout: 8000 });
    assert.equal(await pr.locator("[data-seccion-autenticador]").count(), 0, "RH sin autenticador");
    if (!movil) assert.equal(await pr.locator("[data-menu-grupo='Cobranza']").count(), 0, "RH no ve los grupos del Super Admin");
    await ctxR.close();

    // 3) Activar en el login (3 pasos).
    const ctxL = await contexto(browser, opciones);
    const pl = await ctxL.newPage();
    vigilar(pl);
    const entrarConContrasena = async () => {
      await pl.goto(base + "/login", { waitUntil: "networkidle" });
      await pl.getByPlaceholder("ejemplo@empresa.com").fill("diego@adamia.com.mx");
      await pl.getByPlaceholder("Ingresa tu contraseña").fill("Clave2026");
      await pl.getByRole("button", { name: "Ingresar", exact: true }).click();
    };
    await entrarConContrasena();
    await pl.getByRole("heading", { name: "Protege tu cuenta" }).waitFor({ timeout: 10000 });
    assert.equal(await pl.locator("[data-pasos]").getAttribute("data-pasos"), "1");
    const qr = pl.locator("[data-qr-autenticador]");
    await qr.waitFor({ timeout: 5000 });
    assert.match(await qr.getAttribute("src"), /^data:image\/gif;base64,/, "QR generado en el navegador (qrcode-generator, como el de partners)");
    assert.equal(await pl.locator("[data-clave-autenticador]").textContent(), "JBSW Y3DP EHPK 3PXP JBSW Y3DP EHPK 3PXP");
    assert.equal((await ctxL.cookies()).some((c) => c.name === "token"), false, "sin sesión todavía");
    await sinDesborde(pl, ancho, `activar QR ${nombre}`);
    await capturar(pl, `activar-1-qr-${nombre}`);
    await pl.getByRole("button", { name: "Siguiente" }).click();
    await pl.getByRole("heading", { name: "Escribe el código" }).waitFor({ timeout: 5000 });
    await escribir(pl, "482");
    await capturar(pl, `activar-2-codigo-${nombre}`);
    await pl.keyboard.type("913");
    await pl.getByRole("heading", { name: "Guarda tus códigos de respaldo" }).waitFor({ timeout: 5000 });
    assert.deepEqual(estado.activar.at(-1), { reto: "reto.de.prueba", codigo: "482913" });
    assert.deepEqual(await pl.locator("[data-codigos-respaldo] li").allTextContents(), CODIGOS);
    await sinDesborde(pl, ancho, `activar códigos ${nombre}`);
    await capturar(pl, `activar-3-respaldo-${nombre}`);
    const [descarga] = await Promise.all([pl.waitForEvent("download"), pl.getByRole("button", { name: "Descargar e ir al panel" }).click()]);
    assert.match(descarga.suggestedFilename(), /^adamia-codigos-respaldo-\d{4}-\d{2}-\d{2}\.txt$/);
    const texto = readFileSync(await descarga.path(), "utf8");
    for (const c of CODIGOS) assert.ok(texto.includes(c), c);
    assert.match(texto, /Cuenta: diego@adamia\.com\.mx/);
    await pl.waitForURL(/\/dashboard$/, { timeout: 10000 });
    assert.ok((await ctxL.cookies()).some((c) => c.name === "token"), "sesión después de los códigos");
    await ctxL.close();

    // 4) Entrar cada vez: código incorrecto → respaldo.
    const ctxV = await contexto(browser, opciones);
    const pv = await ctxV.newPage();
    vigilar(pv);
    const pl2 = pv;
    const entrar2 = async () => {
      await pl2.goto(base + "/login", { waitUntil: "networkidle" });
      await pl2.getByPlaceholder("ejemplo@empresa.com").fill("diego@adamia.com.mx");
      await pl2.getByPlaceholder("Ingresa tu contraseña").fill("Clave2026");
      await pl2.getByRole("button", { name: "Ingresar", exact: true }).click();
    };
    await entrar2();
    await pv.getByRole("heading", { name: "Verificación en dos pasos" }).waitFor({ timeout: 10000 });
    assert.ok(await pv.getByRole("button", { name: "Usar un código de respaldo" }).isVisible());
    await capturar(pv, `verificar-${nombre}`);
    await escribir(pv, "991204");
    await pv.getByRole("heading", { name: "Código incorrecto" }).waitFor({ timeout: 5000 });
    assert.match(await pv.locator("[data-falla]").innerText(), /Te quedan 4 intentos; después se bloquea 15 minutos\./);
    assert.equal(await pv.locator("[data-error]").count(), 6, "cuadros en rojo");
    assert.ok(await pv.getByRole("button", { name: "Intentar de nuevo" }).isVisible());
    await sinDesborde(pv, ancho, `código incorrecto ${nombre}`);
    await dormir(400); // termina la transición de color de los cuadros y del botón
    await capturar(pv, `verificar-error-${nombre}`);
    await pv.getByRole("button", { name: "Intentar de nuevo" }).click();
    await pv.getByRole("heading", { name: "Verificación en dos pasos" }).waitFor({ timeout: 5000 });
    await pv.getByRole("button", { name: "Usar un código de respaldo" }).click();
    await pv.getByRole("heading", { name: "Usa un código de respaldo" }).waitFor({ timeout: 5000 });
    await pv.getByLabel("Código de respaldo").fill("r4td8wzl");
    assert.equal(await pv.getByLabel("Código de respaldo").inputValue(), "R4TD-8WZL");
    await capturar(pv, `verificar-respaldo-${nombre}`);
    await pv.getByRole("button", { name: "Entrar", exact: true }).click();
    await pv.waitForURL(/\/dashboard$/, { timeout: 10000 });
    assert.deepEqual(estado.verificar.at(-1), { reto: "reto.de.prueba", codigo_respaldo: "R4TD-8WZL" });
    await ctxV.close();

    // 5) Bloqueo: 5 fallos.
    estado.fallos = 0;
    const ctxB = await contexto(browser, opciones);
    const pb = await ctxB.newPage();
    vigilar(pb);
    await pb.goto(base + "/login", { waitUntil: "networkidle" });
    await pb.getByPlaceholder("ejemplo@empresa.com").fill("diego@adamia.com.mx");
    await pb.getByPlaceholder("Ingresa tu contraseña").fill("Clave2026");
    await pb.getByRole("button", { name: "Ingresar", exact: true }).click();
    await pb.getByRole("heading", { name: "Verificación en dos pasos" }).waitFor({ timeout: 10000 });
    for (let i = 1; i <= 5; i++) {
      await escribir(pb, "000000");
      if (i < 5) {
        await pb.locator("[data-falla]").filter({ hasText: `Te quedan ${5 - i}` }).waitFor({ timeout: 5000 });
        await pb.getByRole("button", { name: "Intentar de nuevo" }).click();
      }
    }
    await pb.getByRole("heading", { name: "Autenticador bloqueado" }).waitFor({ timeout: 5000 });
    assert.match(await pb.locator("[data-falla]").innerText(), /Vuelve a intentarlo en 15 minutos\./);
    assert.equal(await pb.getByRole("button", { name: "Entrar", exact: true }).count(), 0, "bloqueado: no hay «Entrar»");
    assert.ok(await pb.getByRole("button", { name: "Volver a iniciar sesión" }).isVisible());
    await sinDesborde(pb, ancho, `bloqueo ${nombre}`);
    await dormir(400); // termina la transición de color de los cuadros y del botón
    await capturar(pb, `verificar-bloqueo-${nombre}`);
    await pb.getByRole("button", { name: "Volver a iniciar sesión" }).click();
    await pb.getByRole("heading", { name: "Iniciar sesión" }).waitFor({ timeout: 5000 });
    assert.equal((await ctxB.cookies()).some((c) => c.name === "token"), false, "sin sesión");
    await ctxB.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK Super Admin: menú en 7 grupos con las rutas de antes, Resumen con 4 indicadores de endpoints existentes y accesos por grupo, activar el autenticador en 3 pasos (QR en el navegador, código, 8 códigos y .txt) antes de la sesión, verificar con código o respaldo, código incorrecto con intentos, bloqueo de 15 minutos, Seguridad (estado, códigos nuevos y cambio de celular con el código, sin desactivar) y RH sin cambios; 1440 y 390 sin desborde");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
