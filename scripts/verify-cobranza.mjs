// Verificación en navegador de la cobranza de ADAMIA (18/01/2027, maqueta aprobada «cobranza», pestañas 1, 2, 3 y 5) con
// el backend SIMULADO, a 1440 y 390:
//  1) Franja del panel: ámbar (una factura, «Pagar» con el enlace de Stripe), roja (vencida, fecha de suspensión y
//     «Pagar» → Mi suscripción con varias), «Ya transferí» (sube el comprobante por multipart) → «Recibimos tu
//     comprobante», «Cerrar por hoy» (no vuelve al recargar). Un usuario con acceso no la ve; en la app nativa solo texto.
//  2) Mi suscripción: saldo a la fecha (vencido / por vencer), comprobantes con su estado, invitación al pago automático y
//     el lugar de «Forma de pago».
//  3) Empresa suspendida: el login responde 403 con la llave de cobro → /reactivar con el desglose, pago con Stripe (la
//     más antigua primero), transferencia, WhatsApp y «Ya transferí» con la LLAVE; al pagar, consulta y entra al panel.
//  4) Por cobrar (Super Admin): ResumenFranja (5 indicadores que filtran), tabla, «Confirmar pago» con el dictamen de la IA
//     → pago externo de cada factura + confirmar; WhatsApp con texto; menú Cobranza › Por cobrar.
// Sin desborde horizontal ni errores de página. CAPTURAS=<carpeta> guarda capturas.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-cobranza.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import { mkdirSync } from "node:fs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const NAVEGADOR = "https://api.prueba.invalid";
const libre = async () => { const s = createServer(); await new Promise((r) => s.listen(0, "127.0.0.1", r)); const p = s.address().port; await new Promise((r) => s.close(r)); return p; };
const port = await libre();
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo, extra = {}) => {
  const cuerpo = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, id_usuario: 1, correo: "ana@valle.mx", exp: Math.floor(Date.now() / 1000) + 3600, ...extra })}`;
  return `${cuerpo}.${crypto.createHmac("sha256", secreto).update(cuerpo).digest("base64url")}`;
};
const LLAVE_COBRO = "llave.de.cobro.simulada";
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const CAPTURAS = process.env.CAPTURAS || "";
if (CAPTURAS) mkdirSync(CAPTURAS, { recursive: true });
const SIN_FLOTANTES = '[aria-label="Aviso de cookies"], [data-popup-venta], .fixed.bottom-5.right-5 { display: none !important; }';
const capturar = async (pagina, nombre) => { if (CAPTURAS) { await pagina.addStyleTag({ content: SIN_FLOTANTES }).catch(() => {}); await pagina.screenshot({ path: `${CAPTURAS}/${nombre}.png`, fullPage: true }); } };
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==", "base64");

// ── Datos simulados (los de la maqueta) ────────────────────────────────────────────────────────────────────────
const AMBAR = { hoy: "2026-12-05", nivel: "por_vencer", saldo: 2340, saldo_vencido: 0, saldo_por_vencer: 2340, facturas_pendientes: 1, facturas_vencidas: 0, proximo_vencimiento: "2026-12-08",
  suspension_estimada: "2027-02-01", meses_con_saldo: 1, factura_mas_vieja: { id: 12, total: 2340, periodo: "Diciembre 2026" }, enlace_pago: "https://pay.stripe.prueba/dic", comprobante_en_revision: null };
const ROJA = { ...AMBAR, nivel: "vencida", saldo: 4620, saldo_vencido: 2280, saldo_por_vencer: 2340, facturas_pendientes: 2, facturas_vencidas: 1, suspension_estimada: "2027-01-01", meses_con_saldo: 2,
  factura_mas_vieja: { id: 11, total: 2280, periodo: "Noviembre 2026" }, enlace_pago: null };
const FACTURAS = [
  { id: 11, periodo: "Noviembre 2026", periodo_inicio: "2026-11-01", periodo_fin: "2026-11-30", total: 2280, estado: "Vencida", fecha_vencimiento: "2026-11-08", hosted_invoice_url: "https://pay.stripe.prueba/nov" },
  { id: 12, periodo: "Diciembre 2026", periodo_inicio: "2026-12-01", periodo_fin: "2026-12-31", total: 2340, estado: "Pendiente", fecha_vencimiento: "2026-12-08", hosted_invoice_url: "https://pay.stripe.prueba/dic" },
];
// La de diciembre vence en 3 días (relativo a hoy: la página calcula lo vencido con la fecha del navegador).
const EN_3_DIAS = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10);
const CUENTA = { banco: "BBVA", titular: "Uniline SA de CV", clabe: "012345678901234567", cuenta: null };
const miSuscripcion = () => ({
  suscripcion: { id: 1, contrato_id: "CT-7", nombre_empresa: "Grupo Valle Alto", estado_empresa: "Activo", estado_contrato: "Activo", mensualidad_actual: 2340, empleados_activos: 39, empleados_archivados: 0, precio_empleado_activo: 60, precio_empleado_archivado: 15, origen: "Stripe" },
  resumen: { saldo_pendiente: 4620, facturas_pendientes: 2, total_pagado: 13200, estatus_financiero: "En segundo adeudo" },
  facturas: [
    { id: 12, periodo_inicio: "2026-12-01", periodo_fin: "2026-12-31", concepto: "Factura mensual ADAMIA", total: 2340, estado: "Pendiente", fecha_vencimiento: EN_3_DIAS, hosted_invoice_url: "https://pay.stripe.prueba/dic", invoice_pdf: "https://pay.stripe.prueba/dic.pdf" },
    { id: 11, periodo_inicio: "2026-11-01", periodo_fin: "2026-11-30", concepto: "Factura mensual ADAMIA", total: 2280, estado: "Vencida", fecha_vencimiento: "2026-11-08", hosted_invoice_url: "https://pay.stripe.prueba/nov", invoice_pdf: null },
    { id: 10, periodo_inicio: "2026-10-01", periodo_fin: "2026-10-31", concepto: "Factura mensual ADAMIA", total: 2200, estado: "Pagada Externa", fecha_vencimiento: "2026-10-08", hosted_invoice_url: null, invoice_pdf: null },
  ],
  pagos: [{ id: 1, monto: 2200, metodo_pago: "Transferencia", referencia: "SPEI 123", fecha_pago: "2026-10-07", periodo_cubierto: "2026-10-01 - 2026-10-31" }],
});
const comprobantesCliente = [{ id: 5, monto: 2280, referencia: "MBAN0100", estado: "validado_ia", creado_en: "2026-12-09 10:00:00" }, { id: 4, monto: 1000, referencia: null, estado: "rechazado", motivo_rechazo: "No aparece en el banco", creado_en: "2026-11-20 10:00:00" }];
const fila = (x) => ({ facturas: [], comprobantes: [], pausa: null, domiciliacion: null, ultimo_aviso: null, whatsapp: null, situacion_base: x.situacion, ...x });
const CARTERA = {
  hoy: "2026-12-10", total: 4, pagina: 1, limite: 10,
  resumen: { total: 48960, empresas: 17, por_vencer: 9, vencidas: 5, por_suspender: 2, suspendidas: 1, comprobantes: 2 },
  filas: [
    fila({ empresa_id: 8, empresa: "Ferretería del Centro", situacion: "por_suspender", suspension_estimada: "2027-01-01", atraso_dias: 38, saldo: 4620, forma_pago: "enlace",
      facturas: [{ id: 81, mes: "nov", periodo: "Noviembre 2026", total: 2280, stripe_invoice_id: "in_81", contratacion_id: 3 }, { id: 82, mes: "dic", periodo: "Diciembre 2026", total: 2340, stripe_invoice_id: "in_82", contratacion_id: 3 }],
      ultimo_aviso: { tipo: "vencida", canal: "whatsapp", creado_en: "2026-12-09 09:02:00" }, whatsapp: { telefono: "523171234567", texto: "Hola, te escribimos de ADAMIA. Ferretería del Centro tiene un saldo de $4,620.00." } }),
    fila({ empresa_id: 9, empresa: "Taller Ruiz", situacion: "comprobante", situacion_base: "vencida", atraso_dias: 3, saldo: 1260, forma_pago: "transferencia",
      facturas: [{ id: 91, mes: "dic", periodo: "Diciembre 2026", total: 1260, stripe_invoice_id: "in_91", contratacion_id: 4 }], comprobantes: [{ id: 77, monto: 1260, ia_estado: "coincide", creado_en: "2026-12-10 08:00:00" }] }),
    fila({ empresa_id: 10, empresa: "Clínica Sana", situacion: "vencida", atraso_dias: 2, saldo: 3000, forma_pago: "enlace", facturas: [{ id: 101, mes: "dic", periodo: "Diciembre 2026", total: 3000 }],
      ultimo_aviso: { tipo: "vencida", canal: "correo", creado_en: "2026-12-09 09:02:00" }, whatsapp: { telefono: "523170000000", texto: "Hola" } }),
    fila({ empresa_id: 11, empresa: "Logística Norte", situacion: "por_vencer", proximo_vencimiento: "2026-12-08", atraso_dias: 0, saldo: 5400, forma_pago: "domiciliado",
      facturas: [{ id: 111, mes: "dic", periodo: "Diciembre 2026", total: 5400 }], domiciliacion: { activa: true, ultimo_cargo_fallo: true, reintentar: { metodo: "POST", ruta: "/stripe/domiciliacion/admin/facturas/111/reintentar" } } }),
  ],
};
const COMPROBANTE = {
  comprobante: { id: 77, empresa_id: 9, estado: "en_revision", ia_estado: "coincide", archivo_tipo: "image/png", url_archivo: `data:image/png;base64,${PNG.toString("base64")}`, cep_url: "https://www.banxico.org.mx/cep/",
    monto_declarado: 1260, referencia_declarada: null, creado_en: "2026-12-10 08:00:00",
    ia_datos: { monto: 1260, fecha: "2026-12-09", hora: "18:40", banco_emisor: "Banorte", clabe_destino: "012345678901234567", beneficiario: "Uniline SA de CV", clave_rastreo: "MBAN01002612100012345", referencia: "1234567" },
    ia_motivos: ["El monto $1,260.00 coincide con el saldo.", "La CLABE de destino es la cuenta activa de ADAMIA.", "Fecha 09/12/2026."] },
  empresa: { id_empresa: 9, nombre: "Taller Ruiz" },
  facturas: [{ id: 91, periodo: "Diciembre 2026", total: 1260, estado: "Vencida" }],
};

const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };
let estadoCobro = AMBAR;
const registro = { comprobantes: [], pagosExternos: [], confirmados: [], porCobrar: [], reanudar: 0, estadosSuspendida: 0 };

async function contexto(browser, opciones, { tipo = "Recruiter", acceso = false } = {}) {
  const ctx = await browser.newContext({ locale: "es-MX", ...opciones });
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== NAVEGADOR) return route.abort();
    const responde = (o) => route.fulfill({ ...o, headers: { ...cors, ...(o.headers ?? {}) } });
    if (req.method() === "OPTIONS") return responde({ status: 204 });
    const p = url.pathname.replace(/^\/api/, "");
    const auth = req.headers().authorization ?? "";
    if (p === "/users/verify/token") return responde({ json: { user: { id_usuario: 1, tipo_usuario: tipo, esAcceso: acceso, correo: "ana@valle.mx", nombre: "Ana", id_empresa: 7, empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Grupo Valle Alto" }] }, ...(acceso ? { permisos: { modulos: {}, empresas: [7] } } : {}) } });
    if (p === "/users/login") return responde({ status: 403, json: { error: "La empresa está suspendida por falta de pago.", code: "EMPRESA_SUSPENDIDA", modo_cobro: true, token_cobro: LLAVE_COBRO, empresa: { id_empresa: 9, nombre: "Taller Ruiz" } } });
    if (p === "/cobranza/cliente/estado") {
      if (auth === `Bearer ${LLAVE_COBRO}`) {
        registro.estadosSuspendida += 1;
        return responde({ json: { ...ROJA, nivel: registro.estadosSuspendida >= 2 ? "ninguno" : "suspendida" } });
      }
      return responde({ json: estadoCobro });
    }
    if (p === "/cobranza/cliente/detalle") {
      const suspendida = auth === `Bearer ${LLAVE_COBRO}`;
      return responde({ json: { ...ROJA, nivel: suspendida ? "suspendida" : "vencida", modo: suspendida ? "suspendida" : "normal", empresa: { id_empresa: 9, nombre: suspendida ? "Taller Ruiz" : "Grupo Valle Alto", estado: suspendida ? "Suspendido" : "Activo" },
        facturas: FACTURAS, cuenta: CUENTA, whatsapp: "523171288029", comprobantes: comprobantesCliente } });
    }
    if (p === "/cobranza/cliente/comprobantes" && req.method() === "POST") {
      const cuerpo = req.postDataBuffer()?.toString("latin1") ?? "";
      registro.comprobantes.push({ auth, multipart: /name="archivo"/.test(cuerpo), monto: /name="monto"\r\n\r\n([^\r]*)/.exec(cuerpo)?.[1] ?? null });
      estadoCobro = { ...estadoCobro, comprobante_en_revision: { id: 9, estado: "en_revision" } };
      return responde({ status: 201, json: { id: 9, estado: "en_revision", mensaje: "Recibimos tu comprobante, lo estamos confirmando." } });
    }
    if (p === "/cobranza/cliente/reanudar") {
      registro.reanudar += 1;
      return responde({ json: { token: jwt("Recruiter"), tipo_usuario: "Recruiter", activa: true } });
    }
    if (p === "/stripe/mi-suscripcion") return responde({ json: miSuscripcion() });
    if (p === "/cobranza/admin/por-cobrar") {
      registro.porCobrar.push(url.search);
      const situacion = url.searchParams.get("situacion");
      const filas = situacion ? CARTERA.filas.filter((f) => (situacion === "comprobante" ? f.comprobantes.length : f.situacion_base === situacion)) : CARTERA.filas;
      return responde({ json: { ...CARTERA, filas, total: filas.length } });
    }
    // (22/12/2026, INC-COBRANZA-001) Ya pagada la 91, el detalle la trae en facturas_pagadas y no en las pendientes.
    if (p === "/cobranza/admin/comprobantes/77") {
      const pagada = registro.pagosExternos.some((x) => x.id === 91);
      return responde({ json: pagada ? { ...COMPROBANTE, facturas: [], facturas_pagadas: [{ id: 91, periodo: "Diciembre 2026", total: 1260, estado: "Pagada Externa" }] } : COMPROBANTE });
    }
    const ext = /^\/stripe\/facturas\/(\d+)\/pago-externo$/.exec(p);
    if (ext) { registro.pagosExternos.push({ id: Number(ext[1]), ...req.postDataJSON() }); return responde({ json: { message: "ok" } }); }
    if (p === "/cobranza/admin/comprobantes/77/confirmar") {
      // La primera vez falla la red DESPUÉS de registrar el pago: al reintentar no se paga otra vez y sí se confirma.
      if (!registro.confirmarFallo) { registro.confirmarFallo = true; return responde({ status: 500, json: { error: "No se pudo confirmar el comprobante." } }); }
      registro.confirmados.push(req.postDataJSON());
      return responde({ json: { ok: true } });
    }
    if (p === "/auth/autenticador") return responde({ json: { disponible: true, activo: true, codigos_restantes: 7 } });
    return responde({ json: [] });
  });
  return ctx;
}
const sinDesborde = async (pagina, ancho, nombre) => {
  const w = await pagina.evaluate(() => document.documentElement.scrollWidth);
  assert.ok(w <= ancho, `${nombre}: sin desborde horizontal (${w} > ${ancho})`);
};

const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto },
});

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const vigilar = (p, donde) => p.on("pageerror", (e) => errores.push(`${donde}: ${e.message}`));

  for (const [ancho, alto, nombre] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    const movil = ancho < 500;
    const opciones = { viewport: { width: ancho, height: alto }, ...(movil ? { isMobile: true, hasTouch: true } : {}) };
    Object.assign(registro, { comprobantes: [], pagosExternos: [], confirmados: [], porCobrar: [], reanudar: 0, estadosSuspendida: 0, confirmarFallo: false });

    // 1) Franja ámbar.
    estadoCobro = AMBAR;
    const ctx = await contexto(browser, opciones);
    await ctx.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
    const pg = await ctx.newPage();
    vigilar(pg, "panel");
    await pg.goto(base + "/panel/mi-suscripcion", { waitUntil: "domcontentloaded" });
    const franja = pg.locator("[data-franja-cobro]");
    await franja.waitFor({ timeout: 20000 });
    assert.equal(await franja.getAttribute("data-franja-cobro"), "ambar");
    assert.match(await franja.innerText(), /Tienes una factura de \$2,340 por pagar/);
    assert.match(await franja.innerText(), /vence el martes 8 de diciembre/);
    assert.match(await franja.innerText(), /¿Prefieres que se cobre solo\? Activa el pago automático/);
    assert.equal(await pg.locator("[data-franja-pagar]").getAttribute("href"), "https://pay.stripe.prueba/dic", "una factura: Pagar con su enlace");
    await sinDesborde(pg, ancho, `franja ámbar ${nombre}`);
    await capturar(pg, `franja-ambar-${nombre}`);

    // Franja roja (2 facturas: Pagar lleva a Mi suscripción) y fecha de suspensión de la regla real.
    estadoCobro = ROJA;
    await pg.reload({ waitUntil: "domcontentloaded" });
    await pg.locator("[data-franja-cobro=roja]").waitFor({ timeout: 20000 });
    const roja = await pg.locator("[data-franja-cobro]").innerText();
    assert.match(roja, /Tu factura de noviembre está vencida · \$2,280/);
    assert.match(roja, /se suspende el 1 de enero/);
    assert.match(await pg.locator("[data-franja-pagar]").innerText(), /Pagar \$4,620/);
    assert.equal(await pg.locator("[data-franja-pagar]").getAttribute("href"), "/panel/mi-suscripcion");
    await capturar(pg, `franja-roja-${nombre}`);

    // 2) Mi suscripción.
    await pg.locator("[data-saldo-total]").waitFor({ timeout: 10000 });
    assert.equal(await pg.locator("[data-saldo-total]").innerText(), "$4,620.00");
    assert.match(await pg.locator("[data-saldo-vencido]").innerText(), /Vencido \$2,280\.00/);
    assert.match(await pg.locator("[data-saldo-por-vencer]").innerText(), /Por vencer \$2,340\.00/);
    assert.match(await pg.locator("[data-saldo-suspension]").innerText(), /1 de enero/);
    assert.ok(await pg.locator("[data-invitacion-domiciliado]").isVisible());
    assert.match(await pg.locator("[data-saldo-fecha]").innerText(), /Pagar la más antigua · \$2,280\.00/, "noviembre primero");
    assert.equal(await pg.locator("#forma-de-pago").count(), 1, "lugar de «Forma de pago»");
    // (16/12/2026) Desde 62238481 (12/12/2026) Mi suscripción tiene 3 pestañas: los comprobantes viven en «Facturas»
    // (montada pero oculta al entrar). Se abre esa pestaña, como lo hace el dueño, y se exige que se VEAN.
    const pestanaFacturas = pg.getByRole("tab", { name: /^Facturas/ });
    assert.equal(await pg.locator("[data-pendientes]").innerText(), "2", "contador de facturas pendientes en la pestaña");
    await pestanaFacturas.click();
    assert.equal(await pestanaFacturas.getAttribute("aria-selected"), "true");
    await pg.locator("[data-comprobante=validado_ia]").waitFor({ timeout: 10000 });
    assert.match(await pg.locator("[data-comprobante=validado_ia]").innerText(), /Validado por IA/);
    assert.match(await pg.locator("[data-comprobante=rechazado]").innerText(), /No aparece en el banco/);
    await sinDesborde(pg, ancho, `mi suscripción ${nombre}`);
    await capturar(pg, `mi-suscripcion-${nombre}`);

    // «Ya transferí» desde la franja: archivo + monto por multipart; luego «Recibimos tu comprobante».
    await pg.locator("[data-franja-cobro] [data-ya-transferi]").click();
    const dialogo = pg.getByRole("dialog");
    await dialogo.waitFor();
    await dialogo.locator("[data-comprobante-archivo]").setInputFiles({ name: "comprobante.png", mimeType: "image/png", buffer: PNG });
    await dialogo.locator("#comprobante-monto").fill("2280");
    await dormir(400);
    await capturar(pg, `ya-transferi-${nombre}`);
    await dialogo.getByRole("button", { name: "Enviar comprobante" }).click();
    for (let i = 0; i < 50 && !registro.comprobantes.length; i++) await dormir(100);
    assert.equal(registro.comprobantes.length, 1);
    assert.equal(registro.comprobantes[0].multipart, true);
    assert.equal(registro.comprobantes[0].monto, "2280");
    await pg.locator("[data-franja-comprobante]").waitFor({ timeout: 10000 });
    // Cerrar por hoy: no vuelve al recargar.
    await pg.locator("[data-franja-cerrar]").click();
    assert.equal(await pg.locator("[data-franja-cobro]").count(), 0);
    await pg.reload({ waitUntil: "domcontentloaded" });
    await pg.locator("[data-saldo-total]").waitFor({ timeout: 15000 });
    await dormir(500);
    assert.equal(await pg.locator("[data-franja-cobro]").count(), 0, "cerrada por hoy");
    await ctx.close();

    // Usuario con acceso (RH): sin franja. App nativa: solo texto, sin Pagar ni Mi suscripción.
    estadoCobro = ROJA;
    const ctxAcceso = await contexto(browser, opciones, { acceso: true });
    await ctxAcceso.addCookies([{ name: "token", value: jwt("Recruiter", { esAcceso: true }), url: base }]);
    const pa = await ctxAcceso.newPage();
    await pa.goto(base + "/panel/mi-suscripcion", { waitUntil: "domcontentloaded" });
    await pa.locator("[data-hoja-panel]").waitFor({ timeout: 15000 });
    await dormir(1500);
    assert.equal(await pa.locator("[data-franja-cobro]").count(), 0, "un usuario con acceso no ve la franja");
    await ctxAcceso.close();
    const ctxNativa = await contexto(browser, { ...opciones, userAgent: "Mozilla/5.0 AdamiaAppNative" });
    await ctxNativa.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
    const pn = await ctxNativa.newPage();
    await pn.goto(base + "/panel/seguridad?native=true", { waitUntil: "domcontentloaded" });
    await pn.locator("[data-franja-cobro]").waitFor({ timeout: 20000 });
    assert.equal(await pn.locator("[data-franja-pagar]").count(), 0, "nativa: sin Pagar");
    assert.equal(await pn.locator("[data-franja-cobro] a").count(), 0, "nativa: sin enlaces a Mi suscripción");
    await capturar(pn, `franja-nativa-${nombre}`);
    await ctxNativa.close();

    // 3) Empresa suspendida: login → /reactivar con la llave de cobro.
    const ctxS = await contexto(browser, opciones);
    const ps = await ctxS.newPage();
    vigilar(ps, "reactivar");
    await ps.goto(base + "/login", { waitUntil: "domcontentloaded" });
    await ps.getByPlaceholder("ejemplo@empresa.com").fill("ruben@ruiz.mx");
    await ps.getByPlaceholder("Ingresa tu contraseña").fill("Clave2026");
    await ps.getByRole("button", { name: "Ingresar", exact: true }).click();
    await ps.waitForURL(/\/reactivar$/, { timeout: 15000 });
    await ps.locator("[data-total-reactivar]").waitFor({ timeout: 15000 });
    assert.equal(await ps.locator("[data-total-reactivar]").innerText(), "$4,620.00");
    assert.match(await ps.getByRole("heading", { level: 1 }).innerText(), /Reactiva ADAMIA de Taller Ruiz/);
    assert.equal(await ps.locator("[data-factura-reactivar]").count(), 2);
    assert.equal(await ps.locator("[data-pagar-stripe]").getAttribute("href"), "https://pay.stripe.prueba/nov", "la más antigua primero");
    assert.match(await ps.locator("[data-cuenta-transferencia]").innerText(), /BBVA · CLABE 012345678901234567 · a nombre de Uniline SA de CV/);
    assert.match(await ps.locator("[data-whatsapp-adamia]").getAttribute("href"), /^https:\/\/wa\.me\/523171288029\?text=/);
    await sinDesborde(ps, ancho, `reactivar ${nombre}`);
    await capturar(ps, `reactivar-${nombre}`);
    // «Ya transferí» con la llave de cobro.
    await ps.locator("main [data-ya-transferi]").click();
    const dlg = ps.getByRole("dialog");
    await dlg.locator("[data-comprobante-archivo]").setInputFiles({ name: "c.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 prueba") });
    await dlg.getByRole("button", { name: "Enviar comprobante" }).click();
    for (let i = 0; i < 50 && !registro.comprobantes.length; i++) await dormir(100);
    assert.equal(registro.comprobantes.at(-1).auth, `Bearer ${LLAVE_COBRO}`, "sube con la llave de cobro");
    // Paga con Stripe (pestaña nueva) → consulta cada 5 s → ya activa → reanudar → /panel.
    const [popup] = await Promise.all([ps.waitForEvent("popup").catch(() => null), ps.locator("[data-pagar-stripe]").click()]);
    await popup?.close().catch(() => {});
    await ps.locator("[data-esperando-pago]").waitFor({ timeout: 5000 });
    await ps.waitForURL(/\/panel/, { timeout: 25000 });
    assert.equal(registro.reanudar, 1);
    assert.ok((await ctxS.cookies()).some((c) => c.name === "token"), "ya con la sesión normal");
    await ctxS.close();

    // 4) Por cobrar (Super Admin).
    const ctxA = await contexto(browser, opciones, { tipo: "Admin" });
    await ctxA.addCookies([{ name: "token", value: jwt("Admin", { autenticador: true }), url: base }]);
    const pd = await ctxA.newPage();
    vigilar(pd, "por cobrar");
    await pd.addInitScript(() => { window.__abiertas = []; window.open = (u) => { window.__abiertas.push(String(u)); return null; }; });
    await pd.goto(base + "/dashboard/cobranza", { waitUntil: "domcontentloaded" });
    await pd.getByRole("heading", { name: "Por cobrar", exact: true }).waitFor({ timeout: 20000 });
    await pd.locator("[data-subtitulo]", { hasText: "Saldo total $48,960 · 17 empresas" }).waitFor({ timeout: 10000 });
    for (const [s, n] of [["por_vencer", 9], ["vencida", 5], ["por_suspender", 2], ["suspendida", 1], ["comprobante", 2]]) {
      assert.match(await pd.locator(`[data-segmento=${s}]`).innerText(), new RegExp(`${n}`), s);
    }
    const sel = movil ? "[data-empresa-cobro-movil]" : "[data-empresa-cobro]";
    await pd.locator(sel).first().waitFor();
    assert.equal(await pd.locator(sel).count(), 4);
    const primera = await pd.locator(sel).first().innerText();
    assert.match(primera, /Ferretería del Centro/);
    assert.match(primera, /Se suspende el 1\/ene/);
    assert.match(primera, /\$4,620/);
    if (!movil) {
      assert.match(primera, /38 días/);
      assert.match(primera, /nov, dic/);
      assert.match(await pd.locator(`${sel}[data-empresa-cobro="11"]`).innerText(), /Domiciliado · cargo falló[\s\S]*Reintentar cargo/);
    }
    await sinDesborde(pd, ancho, `por cobrar ${nombre}`);
    await capturar(pd, `por-cobrar-${nombre}`);
    // WhatsApp con texto prellenado.
    await pd.locator(`${sel} [data-rapida=whatsapp]`).first().click();
    assert.match((await pd.evaluate(() => window.__abiertas))[0], /^https:\/\/wa\.me\/523171234567\?text=Hola%2C%20te%20escribimos%20de%20ADAMIA/);
    // Filtro por indicador.
    await pd.locator("[data-segmento=comprobante]").click();
    for (let i = 0; i < 50 && !registro.porCobrar.some((q) => /situacion=comprobante/.test(q)); i++) await dormir(100);
    await pd.locator(sel).first().filter({ hasText: "Taller Ruiz" }).waitFor({ timeout: 10000 });
    assert.equal(await pd.locator(sel).count(), 1);
    // Confirmar pago: comprobante con el dictamen → pago externo de la factura + confirmar.
    await pd.locator(`${sel} [data-rapida=confirmar]`).click();
    const v = pd.locator("[data-ventana-comprobante]");
    await v.locator("[data-dictamen=coincide]").waitFor({ timeout: 10000 });
    assert.match(await v.innerText(), /MBAN01002612100012345/);
    assert.match(await v.innerText(), /coincide con el saldo/);
    assert.equal(await v.locator("[data-cep]").getAttribute("href"), "https://www.banxico.org.mx/cep/");
    await dormir(400); // termina la animación de la ventana
    await capturar(pd, `confirmar-comprobante-${nombre}`);
    await v.locator("[data-accion=confirmar]").click();
    await v.getByText("No se pudo confirmar el comprobante.").waitFor({ timeout: 10000 });
    // Reintento: la factura ya pagada queda elegida (marcada «ya registrada») y el botón sigue disponible.
    await v.locator("[data-factura-pagada='91']").waitFor({ timeout: 10000 });
    await v.locator("[data-accion=confirmar]").click();
    for (let i = 0; i < 50 && !registro.confirmados.length; i++) await dormir(100);
    assert.deepEqual(registro.pagosExternos.map((x) => [x.id, x.metodo_pago, x.referencia_pago, x.fecha_pago]), [[91, "Transferencia", "MBAN01002612100012345", "2026-12-09"]]);
    assert.deepEqual(registro.confirmados, [{ facturas: [91] }]);
    // Menú: Cobranza › Por cobrar.
    if (!movil) assert.ok(await pd.getByRole("button", { name: "Por cobrar", exact: true }).first().isVisible(), "menú: Cobranza › Por cobrar");
    await ctxA.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK Cobranza: franja ámbar y roja (con fecha de suspensión), «Ya transferí» por multipart, cerrar por hoy, sin franja para accesos y solo texto en la app nativa; Mi suscripción con saldo, comprobantes e invitación al pago automático; empresa suspendida → /reactivar con la llave de cobro, pago y entrada al panel; Por cobrar con indicadores, filtros, WhatsApp y confirmar pago con el dictamen de la IA; 1440 y 390 sin desborde");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
