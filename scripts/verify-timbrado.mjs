// Verificación en navegador del timbrado de nómina (CFDI 4.0 + Nómina 1.2 con Facturama) con el backend simulado en
// memoria, a 1440 y 390 px, estilo ADAMIA (reglas de scripts/lib/reglasDiseno.mjs):
//  1) Nómina › Timbrado: pestaña nueva, CSD por vencer (aviso de 30 días), subir .cer/.key/contraseña (valida antes de
//     mandar y manda multipart), datos para timbrar (solo lo que cambió), lo que falta y los timbres del mes sin cobro.
//  2) Detalle de una nómina autorizada → «Timbrar recibos (CFDI)» → su página: lo que falta y a quién; «Timbrar recibos»
//     arranca el lote y la página muestra el avance hasta: Ana timbrada (UUID, XML, PDF), Beto con el error del PAC en
//     español; cancelar Ana con el motivo 02 en la página (no en ventana); reenviar.
//  3) Una nómina que no se puede timbrar: el botón deshabilitado y la razón a la vista. Sin migración: «falta configurar».
//  4) Mis recibos (empleado): «Timbrado», el UUID y el XML timbrado.
//  5) /dashboard/timbres (administrador de ADAMIA): consumo por empresa y mes, «Todavía no se cobra».
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-timbrado.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const reserva = createServer();
await new Promise((r) => reserva.listen(0, "127.0.0.1", r));
const port = reserva.address().port;
await new Promise((r) => reserva.close(r));
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo) => { const c = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, exp: Math.floor(Date.now() / 1000) + 3600 })}`; return `${c}.${crypto.createHmac("sha256", secreto).update(c).digest("base64url")}`; };
const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto } });
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const captura = (pg, nombre) => (process.env.CAPTURAS ? pg.screenshot({ path: `${process.env.CAPTURAS}/${nombre}.png`, fullPage: true }) : null);

// ── Backend simulado ───────────────────────────────────────────────────────────────────────────────────────────────
const UUID_ANA = "6F1C2B3A-4D5E-4F60-8A9B-0C1D2E3F4A5B";
let estado;
const reiniciar = () => {
  estado = {
    empresa: { rfc: "EKU9003173C9", regimen_fiscal: "601", cp_expedicion: "26015", registro_patronal: "Y5412345101", razon_social: null, riesgo_puesto: null, clave_ent_fed: null, serie: "N", nomina_formal: 1, nombre_empresa: "Empacadora" },
    csd: { estado: "cargado", rfc: "EKU9003173C9", no_certificado: "30001000000500003416", vigencia_desde: "2022-12-21T00:00:00", vigencia_hasta: "2026-12-20T00:00:00",
      cargado_por: "RH Prueba", cargado_en: "2026-11-20T10:00:00", dias_para_vencer: 22, por_vencer: true, vencido: false },
    puts: [], csds: [], timbrar: 0, consultas: 0, cancelaciones: [], reenvios: 0, lote: "nuevo",
  };
};
reiniciar();
const faltantesEmpresa = () => [
  ...(!estado.empresa.razon_social ? [{ quien: "timbrado", campo: "razon_social", texto: "Razón social de la empresa, tal como aparece en su constancia de situación fiscal." }] : []),
  ...(!estado.empresa.riesgo_puesto ? [{ quien: "timbrado", campo: "riesgo_puesto", texto: "Clase de riesgo de trabajo del registro patronal (I a V)." }] : []),
];
const configuracion = () => ({
  ok: true, disponible: true, pac: { configurado: true, ambiente: "sandbox" }, empresa: estado.empresa, csd: estado.csd, faltantes: faltantesEmpresa(),
  avisos: estado.csd.por_vencer ? ["El CSD vence el 2026-12-20: renuévalo en el SAT y súbelo antes."] : [],
  consumo: { precio: 1.16, cobro_activo: false, meses: [{ id_empresa: 7, mes: "2026-11", timbrados: 12, cancelados: 1, importe: 13.92 }, { id_empresa: 7, mes: "2026-10", timbrados: 10, cancelados: 0, importe: 11.6 }] },
  catalogos: { riesgo_puesto: [{ clave: "1", texto: "Clase I" }, { clave: "2", texto: "Clase II" }], estados: [{ clave: "JAL", texto: "Jalisco" }, { clave: "CMX", texto: "Ciudad de México" }] },
});
const timbreAna = (estadoT = "timbrado") => ({ id: 101, id_recibo: 21, version: 1, llave: "N21-1", estado: estadoT, intentos: 1, uuid: UUID_ANA, fecha_timbrado: "2026-12-16T10:00:00", pac: "Facturama", pac_ambiente: "sandbox",
  total: 4772.49, error: null, avisos: [], tiene_xml: true, tiene_pdf: true, tiene_acuse: estadoT === "cancelado",
  cancelacion: estadoT === "cancelado" ? { motivo: "02", uuid_sustituto: null, estado: "canceled", en: "2026-12-17T09:00:00", por: "RH Prueba" } : null, correo: { estado: "enviado", en: "2026-12-16T10:01:00" } });
function periodo5() {
  const sin = estado.lote === "nuevo";
  const enCurso = estado.lote === "corriendo";
  if (enCurso) { estado.consultas += 1; if (estado.consultas >= 2) estado.lote = "listo"; }
  const ana = sin ? null : enCurso ? { ...timbreAna(), estado: "en_proceso", uuid: null, tiene_xml: false, tiene_pdf: false } : timbreAna(estado.anaCancelada ? "cancelado" : "timbrado");
  const beto = sin ? null : enCurso ? { id: 102, id_recibo: 22, version: 1, llave: "N22-1", estado: "pendiente", avisos: [] }
    : { id: 102, id_recibo: 22, version: 1, llave: "N22-1", estado: "error", intentos: 1, uuid: null, error: "El SAT no reconoce el RFC: revísalo contra la constancia de situación fiscal.", avisos: [], tiene_xml: false };
  const recibos = [
    { id_recibo: 21, id_empleado: 15, nombre: "Ana Torres Ruiz", neto: 4772.49, correo: true, faltantes: [], avisos: [], timbre: ana },
    { id_recibo: 22, id_empleado: 16, nombre: "Beto Ruiz Salinas de la Garza", neto: 5370.28, correo: true, faltantes: [], avisos: [], timbre: beto },
    { id_recibo: 23, id_empleado: 17, nombre: "Carla Díaz", neto: 4536.95, correo: true, faltantes: [{ quien: "ficha", campo: "curp", texto: "Falta la CURP." }, { quien: "persona", campo: "cp_fiscal", texto: "Código postal fiscal (el de su constancia de situación fiscal)." }], avisos: [], timbre: null },
  ];
  const cuenta = (e) => recibos.filter((r) => (r.timbre?.estado ?? "sin_timbrar") === e).length;
  return { ok: true, periodo: { id: 5, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-12-01", fecha_fin: "2026-12-15", estado: "autorizado", formal: 1 },
    empresa: { nombre_empresa: "Empacadora", nomina_formal: 1 }, csd: estado.csd, pac: { configurado: true, ambiente: "sandbox" },
    puede_timbrar: sin, razon: sin ? null : "Ningún recibo tiene sus datos completos para timbrar.", bloqueos: [], faltantes_empresa: [], avisos: [], recibos, listos: sin ? 2 : 0,
    resumen: { total: 3, timbrados: cuenta("timbrado"), pendientes: cuenta("pendiente") + cuenta("en_proceso"), errores: cuenta("error"), cancelados: cuenta("cancelado"), sin_timbrar: cuenta("sin_timbrar") },
    en_curso: enCurso, motivos_cancelacion: [] };
}
const periodo7 = () => ({ ok: true, periodo: { id: 7, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-11-16", fecha_fin: "2026-11-30", estado: "autorizado", formal: 0 },
  empresa: { nombre_empresa: "Empacadora", nomina_formal: 1 }, csd: estado.csd, pac: { configurado: true, ambiente: "sandbox" }, puede_timbrar: false,
  razon: "Esta nómina se calculó sin ISR ni IMSS (antes de encender la nómina formal): no se puede timbrar.", bloqueos: ["Esta nómina se calculó sin ISR ni IMSS (antes de encender la nómina formal): no se puede timbrar."],
  faltantes_empresa: [], avisos: [], recibos: [{ id_recibo: 30, id_empleado: 15, nombre: "Ana Torres Ruiz", neto: 6000, correo: true, faltantes: [], avisos: [], timbre: null }], listos: 0,
  resumen: { total: 1, timbrados: 0, pendientes: 0, errores: 0, cancelados: 0, sin_timbrar: 1 }, en_curso: false, motivos_cancelacion: [] });

async function rutas(ctx, usuario) {
  const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,OPTIONS" };
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.hostname !== "api.prueba.invalid") return route.abort();
    const ok = (json, status = 200) => route.fulfill({ status, json, headers: cors });
    const archivo = (body, contentType) => route.fulfill({ status: 200, body, headers: { ...cors, "Content-Type": contentType } });
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    const p = url.pathname.replace("/api", "");
    const T = "/checador/nomina/timbrado";
    if (p.endsWith("/users/verify/token")) return ok({ user: usuario() });
    if (p === `${T}/configuracion`) { assert.equal(url.searchParams.get("empresa"), "7"); return ok(configuracion()); }
    if (p === `${T}/configuracion/7` && req.method() === "PUT") { const b = req.postDataJSON(); estado.puts.push(b); Object.assign(estado.empresa, b); return ok({ ok: true, empresa: estado.empresa }); }
    if (p === `${T}/configuracion/7/csd`) {
      const cuerpo = req.postDataBuffer()?.toString("latin1") ?? "";
      assert.match(req.headers()["content-type"] ?? "", /^multipart\/form-data; boundary=/, "multipart, no JSON");
      estado.csds.push({ cer: /name="cer"; filename="empresa\.cer"/.test(cuerpo), key: /name="key"; filename="empresa\.key"/.test(cuerpo), password: /name="password"\r\n\r\nclave-del-sat\r\n/.test(cuerpo) });
      Object.assign(estado.csd, { vigencia_hasta: "2030-12-20T00:00:00", dias_para_vencer: 1483, por_vencer: false, cargado_en: "2026-11-28T12:00:00" });
      return ok({ ok: true, csd: estado.csd });
    }
    if (p === `${T}/periodos/5`) return ok(periodo5());
    if (p === `${T}/periodos/7`) return ok(periodo7());
    if (p === `${T}/periodos/9`) return ok({ ok: false, codigo: "FALTA_CONFIGURAR", error: "Falta configurar el timbrado: el equipo de ADAMIA debe correr la migración 20270106_timbrado_nomina.sql. La nómina sigue funcionando igual." }, 503);
    if (p === `${T}/periodos/5/timbrar`) { estado.timbrar += 1; estado.lote = "corriendo"; estado.consultas = 0; return ok({ ok: true, en_curso: true, recibos: 3 }, 202); }
    if (p === `${T}/timbres/101/xml`) return archivo(`<cfdi:Comprobante><tfd:TimbreFiscalDigital UUID="${UUID_ANA}"/></cfdi:Comprobante>`, "application/xml");
    if (p === `${T}/timbres/101/pdf`) return archivo("%PDF-1.4\n%%EOF", "application/pdf");
    if (p === `${T}/timbres/101/cancelar`) { const b = req.postDataJSON(); estado.cancelaciones.push(b); estado.anaCancelada = true; return ok({ ok: true, cancelado: true, timbre: timbreAna("cancelado") }); }
    if (p === `${T}/timbres/101/reenviar`) { estado.reenvios += 1; return ok({ ok: true, correo: "enviado" }); }
    if (p === `${T}/mis-timbres`) return ok({ ok: true, timbres: [{ id: 101, id_recibo: 21, estado: "timbrado", uuid: UUID_ANA, fecha_timbrado: "2026-12-16T10:00:00", tiene_xml: true, tiene_pdf: true }] });
    if (p === `${T}/mis-timbres/101/xml`) return archivo(`<cfdi:Comprobante UUID="${UUID_ANA}"/>`, "application/xml");
    if (p === `${T}/admin/consumo`) return ok({ ok: true, precio: 1.16, cobro_activo: false, pac: { configurado: true, ambiente: "sandbox" }, meses: [{ id_empresa: 7, empresa: "Empacadora", mes: "2026-11", timbrados: 12, cancelados: 1, importe: 13.92 }, { id_empresa: 9, empresa: "Comercializadora del Norte", mes: "2026-11", timbrados: 40, cancelados: 2, importe: 46.4 }] });
    if (p === "/checador/nomina/mis-recibos") return ok({ ok: true, recibos: [{ id: 21, id_empresa: 7, folio: "N5-21", neto: 4772.49, transferencia: 0, efectivo: 4772.49, fecha_inicio: "2026-12-01", fecha_fin: "2026-12-15", firma_estatus: "firmado" }] });
    if (p === "/checador/nomina/periodos/5") {
      return ok({ ok: true, puede_autorizar: true, sueldos_por_revisar: [], formal_empresa: true, fiscal: null,
        periodo: { id: 5, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-12-01", fecha_fin: "2026-12-15", estado: "autorizado", version: 4, formal: 0, total_neto: 14679.72, total_transferencia: 0, total_efectivo: 14679.72, creado_por_nombre: "RH" },
        recibos: [] });
    }
    return ok([]);
  });
}

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/")).status) break; } catch { /* arrancando */ } if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];
  const rh = () => ({ id_usuario: 1, tipo_usuario: "Recruiter", nombre: "RH Prueba", empresas: [7], empresas_detalle: [{ id_empresa: 7, nombre: "Empacadora" }] });
  for (const [ancho, alto] of [[1440, 900], [390, 844]]) {
    const movil = ancho === 390;
    const sufijo = movil ? "-390" : "";
    reiniciar();
    const ctx = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX" });
    await ctx.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
    await rutas(ctx, rh);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => errores.push(e.message));

    // 1) Nómina › Timbrado
    await page.goto(base + "/panel/nomina/timbrado", { waitUntil: "domcontentloaded" });
    const raiz = page.locator("[data-pagina=timbrado-nomina]");
    await raiz.getByRole("heading", { name: "Sello digital (CSD)" }).waitFor({ timeout: 20000 });
    assert.equal(await page.getByRole("link", { name: "Timbrado", exact: true }).getAttribute("aria-current"), "page", "pestaña Timbrado activa");
    await raiz.locator("[data-seccion=csd]").getByText("Vence en 22 días").waitFor();
    await raiz.getByText("Ambiente de pruebas (sandbox)").waitFor();
    await raiz.locator("[data-faltantes-empresa]").getByText("Razón social de la empresa", { exact: false }).waitFor();
    await raiz.locator("[data-seccion=consumo]").getByText(/todavía no se cobra/).waitFor();
    assert.match(await raiz.locator("[data-seccion=consumo] [data-valor-destacado]").innerText(), /^12\s+a \$1\.16 c\/u$/);
    await revisarDiseno(page, movil, `timbrado ${ancho}`, "[data-pagina=timbrado-nomina]");
    await captura(page, `timbrado-configuracion${sufijo}`);
    if (!movil) {
      // Subir el CSD: sin archivos, no manda; con ellos, multipart con la contraseña.
      await page.getByRole("button", { name: "Cargar sello digital" }).click();
      await page.getByText("Elige el archivo .cer del sello digital.").waitFor();
      assert.equal(estado.csds.length, 0, "no manda sin archivos");
      await page.getByLabel("Certificado (.cer)").setInputFiles({ name: "empresa.cer", mimeType: "application/octet-stream", buffer: Buffer.from("cer") });
      await page.getByLabel("Llave privada (.key)").setInputFiles({ name: "empresa.key", mimeType: "application/octet-stream", buffer: Buffer.from("key") });
      await page.getByLabel("Contraseña de la llave").fill("clave-del-sat");
      await page.getByRole("button", { name: "Cargar sello digital" }).click();
      await page.getByText("Sello digital cargado en el PAC.").waitFor();
      assert.deepEqual(estado.csds[0], { cer: true, key: true, password: true }, "manda .cer, .key y contraseña");
      await raiz.locator("[data-seccion=csd]").getByText("Vigente", { exact: true }).waitFor();
      assert.equal(await page.getByLabel("Contraseña de la llave").inputValue(), "", "la contraseña no se queda en la pantalla");
      // Datos para timbrar: solo lo que cambió.
      assert.equal(await page.getByRole("button", { name: "Guardar datos para timbrar" }).isDisabled(), true);
      await page.getByLabel("Razón social").fill("Empacadora del Bajío");
      await page.getByLabel("Clase de riesgo de trabajo").selectOption("1");
      await page.getByRole("button", { name: "Guardar datos para timbrar" }).click();
      await page.getByText("Datos para timbrar guardados.").waitFor();
      assert.deepEqual(estado.puts[0], { razon_social: "Empacadora del Bajío", riesgo_puesto: "1" });
      await raiz.getByText("A la empresa no le falta nada para timbrar.").waitFor();
    }

    // 2) Detalle de la nómina autorizada → su página de timbrado.
    await page.goto(base + "/panel/nomina/5", { waitUntil: "domcontentloaded" });
    await page.locator("[data-ir-timbrado]").click({ timeout: 20000 });
    await page.waitForURL("**/panel/nomina/5/timbrado");
    const vista = page.locator("[data-vista=timbrado-periodo]");
    await vista.getByRole("heading", { name: "Timbrar recibos" }).waitFor({ timeout: 20000 });
    await vista.locator("[data-faltantes]").getByText("Carla Díaz · Ficha de la persona").waitFor();
    await vista.locator("[data-faltantes]").getByText("Falta la CURP.").waitFor();
    await revisarDiseno(page, movil, `timbrar ${ancho}`, "[data-vista=timbrado-periodo]");
    await captura(page, `timbrado-periodo${sufijo}`);
    const boton = page.getByRole("button", { name: "Timbrar recibos", exact: true });
    assert.equal(await boton.isDisabled(), false);
    await boton.click();
    // Avance: primero «Timbrando…» y después el resultado por recibo (consulta sola cada 1.5 s).
    await vista.getByText("Timbrando…").first().waitFor();
    const ana = vista.locator("[data-recibo='21']");
    await ana.locator("[data-estado=exito]").getByText("Timbrado", { exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await ana.locator("[data-uuid]").innerText(), UUID_ANA);
    await vista.locator("[data-recibo='22']").getByText(/El SAT no reconoce el RFC/).waitFor();
    await vista.locator("[data-razon]").getByText("Ningún recibo tiene sus datos completos para timbrar.").waitFor();
    assert.equal(estado.timbrar, 1);
    await revisarDiseno(page, movil, `timbrado resultado ${ancho}`, "[data-vista=timbrado-periodo]");
    await captura(page, `timbrado-resultado${sufijo}`);
    if (!movil) {
      const [descarga] = await Promise.all([page.waitForEvent("download"), ana.getByRole("button", { name: "Descargar XML de Ana Torres Ruiz" }).click()]);
      assert.equal(descarga.suggestedFilename(), "N21-1.xml");
      await ana.getByRole("button", { name: "Reenviar por correo" }).click();
      await page.getByText("Recibo reenviado a Ana Torres Ruiz.").waitFor();
      assert.equal(estado.reenvios, 1);
    }
    // Cancelar en la página (sin ventana): motivo 02 por omisión.
    await ana.getByRole("button", { name: "Cancelar el recibo de Ana Torres Ruiz" }).click();
    await ana.locator("[data-cancelar='101']").getByText("¿Cancelar este recibo ante el SAT?").waitFor();
    assert.equal(await page.getByRole("dialog").count(), 0, "se confirma en la página, no en una ventana");
    assert.equal(await ana.getByLabel("Motivo de cancelación").inputValue(), "02");
    await revisarDiseno(page, movil, `cancelar ${ancho}`, "[data-vista=timbrado-periodo]");
    await captura(page, `timbrado-cancelar${sufijo}`);
    await ana.getByRole("button", { name: "Sí, cancelar ante el SAT" }).click();
    await page.getByText("Recibo cancelado ante el SAT.").waitFor();
    assert.deepEqual(estado.cancelaciones[0], { motivo: "02" });
    await ana.locator("[data-estado]").getByText("Cancelado", { exact: true }).waitFor();
    await ana.getByRole("button", { name: "Acuse de cancelación" }).waitFor();

    // 3) No se puede timbrar: botón deshabilitado y la razón a la vista. Sin migración: falta configurar.
    await page.goto(base + "/panel/nomina/7/timbrado", { waitUntil: "domcontentloaded" });
    await page.locator("[data-razon]").getByText(/se calculó sin ISR ni IMSS/).waitFor({ timeout: 20000 });
    assert.equal(await page.getByRole("button", { name: "Timbrar recibos", exact: true }).isDisabled(), true, "deshabilitado con la razón");
    assert.equal(await page.getByRole("button", { name: "Timbrar recibos", exact: true }).getAttribute("aria-describedby"), "razon-timbrar");
    await page.goto(base + "/panel/nomina/9/timbrado", { waitUntil: "domcontentloaded" });
    await page.getByText("Falta configurar el timbrado").waitFor({ timeout: 20000 });
    await page.getByText(/20270106_timbrado_nomina/).waitFor();
    assert.ok(await page.evaluate((w) => document.documentElement.scrollWidth <= w + 1, ancho), `sin desborde ${ancho}`);
    await ctx.close();

    // 4) Mis recibos del empleado.
    const ce = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX" });
    await ce.addCookies([{ name: "token", value: jwt("Empleado"), url: base }]);
    await rutas(ce, () => ({ id_usuario: 15, id_empleado: 15, tipo_usuario: "Empleado", nombre: "Ana Torres", empresas: [7] }));
    const pe = await ce.newPage();
    pe.on("pageerror", (e) => errores.push(e.message));
    await pe.goto(base + "/empleado/panel/mis-recibos", { waitUntil: "domcontentloaded" });
    await pe.locator("[data-timbre=timbrado]").getByText("Timbrado").waitFor({ timeout: 20000 });
    assert.equal(await pe.locator("[data-uuid]").innerText(), UUID_ANA);
    await pe.getByRole("button", { name: "XML timbrado" }).waitFor();
    await pe.getByText(/son comprobantes fiscales \(CFDI\) ante el SAT/).waitFor();
    assert.ok(await pe.evaluate((w) => document.documentElement.scrollWidth <= w + 1, ancho), `mis recibos sin desborde ${ancho}`);
    await captura(pe, `timbrado-mis-recibos${sufijo}`);
    await ce.close();

    // 5) Administrador de ADAMIA: consumo por empresa y mes.
    const ca = await browser.newContext({ viewport: { width: ancho, height: alto }, locale: "es-MX" });
    await ca.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    await rutas(ca, () => ({ id_usuario: 2, tipo_usuario: "Admin", nombre: "Equipo ADAMIA", empresas: [], empresas_detalle: [] }));
    const pa = await ca.newPage();
    pa.on("pageerror", (e) => errores.push(e.message));
    await pa.goto(base + "/dashboard/timbres", { waitUntil: "domcontentloaded" });
    await pa.getByRole("heading", { name: "Timbres de nómina" }).waitFor({ timeout: 20000 });
    await pa.locator("[data-consumo='2026-11-9']").getByText("Comercializadora del Norte").waitFor();
    await pa.getByText("Todavía no se cobra").waitFor();
    await pa.locator("tfoot").getByText("$60.32").waitFor();
    await captura(pa, `timbrado-admin${sufijo}`);
    await ca.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK timbrado: CSD (por vencer, subir con validación), datos para timbrar, lo que falta, timbres del mes sin cobro; timbrar por lote con avance, error del PAC en español, UUID, XML, reenviar, cancelar en la página; botón deshabilitado con razón y «falta configurar»; Mis recibos con UUID; consumo del admin; a 1440 y 390");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
