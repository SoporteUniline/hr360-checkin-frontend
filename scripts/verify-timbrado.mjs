// Verificación en navegador del timbrado de nómina (CFDI 4.0 + Nómina 1.2 con Facturama) con el backend simulado en
// memoria, a 1920, 1366 y 390 px, estilo ADAMIA (reglas de scripts/lib/reglasDiseno.mjs):
//  1) Nómina › Timbrado: pestaña nueva, CSD por vencer (aviso de 30 días), subir .cer/.key/contraseña (valida antes de
//     mandar y manda multipart), datos para timbrar (solo lo que cambió), lo que falta y los timbres del mes sin cobro.
//  2) Detalle de una nómina autorizada → «Timbrar recibos (CFDI)» → su página: lo que falta y a quién; «Timbrar recibos»
//     arranca el lote y la página muestra el avance hasta: Ana timbrada (UUID, XML, PDF), Beto con el error del PAC en
//     español; cancelar Ana con el motivo 02 en la página (no en ventana); reenviar.
//  3) Una nómina que no se puede timbrar: el botón deshabilitado y la razón a la vista. Sin migración: «falta configurar».
//  4) Mis recibos (empleado): «Timbrado», el UUID y el XML timbrado.
//  5) /dashboard/timbres (administrador de ADAMIA): consumo por empresa y mes, «Todavía no se cobra».
// (29/11/2026) Venta de timbres (1920, 1366 y 390):
//  6) Mis timbres: saldo grande, consumo del mes, paquetes del admin (con ahorro) y cantidad libre de 100 en 100 con atajos
//     y total a $1.16 IVA incluido; «Pagar con tarjeta» manda id_paquete o cantidad con el total que se vio y va a Stripe.
//  7) Timbrar sin timbres suficientes: botón deshabilitado, «Te faltan N timbres» y «Comprar timbres»; «Descargar todo
//     (ZIP)» y «Vista previa del PDF»; logo del recibo en Nómina › Timbrado.
//  8) Admin: cobro de timbres, precio de venta, paquetes (advertencia de margen), resumen del mes y regalo/ajuste.
// (01/12/2026, homologación: docs/homologacion.md) Nómina › Timbrado, Timbrar recibos y Mis timbres ya son del estándar
// (secciones planas, 13 px, botones de 36 px, los recibos en una tabla con XML / PDF / Reenviar / Cancelar en la columna
// de acciones): se revisan con scripts/lib/estandarNomina.mjs. /dashboard/timbres (administración de ADAMIA) sigue con
// scripts/lib/reglasDiseno.mjs, con { estandar: true } (sus secciones y campos son las piezas compartidas ya homologadas).
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-timbrado.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";
import { revisarDiseno } from "./lib/reglasDiseno.mjs";
import { revisarEstandarNomina } from "./lib/estandarNomina.mjs";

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
    compras: [], zips: 0, vistas: 0, logos: 0, precios: [], paquetesNuevos: [], movimientos: [],
  };
};
reiniciar();
const faltantesEmpresa = () => [
  ...(!estado.empresa.razon_social ? [{ quien: "timbrado", campo: "razon_social", texto: "Razón social de la empresa, tal como aparece en su constancia de situación fiscal." }] : []),
  ...(!estado.empresa.riesgo_puesto ? [{ quien: "timbrado", campo: "riesgo_puesto", texto: "Clase de riesgo de trabajo del registro patronal (I a V)." }] : []),
];
const PAQUETES = [
  { id: 3, nombre: "Paquete empresa", cantidad: 1000, etiqueta: "Más vendido", activo: true, orden: 1, total_mxn: 990, subtotal_mxn: 853.45, iva_mxn: 136.55, precio_por_timbre_mxn: 0.99, ahorro_mxn: 170, descuento_pct: 14.7 },
  { id: 4, nombre: "Arranque", cantidad: 200, etiqueta: null, activo: true, orden: 2, total_mxn: 232, subtotal_mxn: 200, iva_mxn: 32, precio_por_timbre_mxn: 1.16, ahorro_mxn: 0, descuento_pct: 0 },
];
const venta = () => ({
  ok: true, disponible: true, cobro_activo: true, saldo: 380, apartados: 0, ultima_recarga: 500, saldo_bajo: false, umbral_bajo: 50, necesarios: 0, faltan: 0,
  precio_con_iva: 1.16, minimo: 100, multiplo: 100, cantidad_libre: true, atajos: [100, 500, 1000, 5000], paquetes: PAQUETES, maximo: 100000,
  consumo_mes: { mes: "2026-11", timbrados: 84, cancelados: 1, descontados: 84, recibidos: 500 },
  movimientos: [
    { id: 4, tipo: "consumo", cantidad: -1, saldo_despues: 380, concepto: "Recibo timbrado · UUID 6F1C2B3A-4D5E-4F60-8A9B-0C1D2E3F4A5B", creado_en: "2026-11-28 18:00:00" },
    { id: 3, tipo: "compra", cantidad: 500, saldo_despues: 381, concepto: "Compra con Stripe · folio TIM-12", creado_en: "2026-11-20 17:00:00" },
    { id: 1, tipo: "regalo", cantidad: 50, saldo_despues: 50, concepto: "Bienvenida a nómina timbrada", creado_en: "2026-11-02 17:00:00" },
  ],
  hay_mas: false, compra: null,
});
const adminVenta = () => ({
  ok: true, mes: "2026-11", cobro_activo: true,
  costos: { tramos: [{ hasta: 10000, precio: 0.5 }, { hasta: 50000, precio: 0.45 }, { hasta: null, precio: 0.4 }], modulo_anual: 1650, con_iva: true, confirmado: false, fuente: "https://apisandbox.facturama.mx/costos", consultado: "2026-11-29" },
  precio: { precio_con_iva: 1.16, minimo: 100, multiplo: 100, cantidad_libre: true, por_omision: true, advertencia: null },
  paquetes: [...PAQUETES.map((p) => ({ ...p, advertencia: null })), { id: 5, nombre: "Remate", cantidad: 10000, etiqueta: null, activo: false, orden: 3, total_mxn: 4000, precio_por_timbre_mxn: 0.4, ahorro_mxn: 7600, descuento_pct: 65.5,
    advertencia: { codigo: "MARGEN_NEGATIVO", texto: "El precio por timbre ($0.40) queda por debajo del costo de Facturama ($0.50 con IVA): cada timbre deja pérdida." } }],
  totales: { emitidos: 124, cancelados: 3, cobrados: 120, no_cubiertos: 0, comprados: 1500, regalados: 50, ajustes: -10, compras: 3, ventas_total_mxn: 1740, ventas_subtotal_mxn: 1500, ventas_iva_mxn: 240, saldo: 1416,
    precio_folio: 0.5, costo_folios_sin_iva_mxn: 53.45, costo_modulo_sin_iva_mxn: 118.53, costo_sin_iva_mxn: 171.98, ingreso_sin_iva_mxn: 120, margen_mxn: -51.98 },
  empresas: [
    { id_empresa: 7, empresa: "Empacadora", emitidos: 84, cobrados: 84, cancelados: 1, no_cubiertos: 0, comprados: 500, regalados: 50, ajustes: 0, compras: 1, ventas_total_mxn: 580, saldo: 380, costo_sin_iva_mxn: 36.21, margen_mxn: 47.79 },
    { id_empresa: 9, empresa: "Comercializadora del Norte", emitidos: 40, cobrados: 36, cancelados: 2, no_cubiertos: 0, comprados: 1000, regalados: 0, ajustes: -10, compras: 2, ventas_total_mxn: 1160, saldo: 1036, costo_sin_iva_mxn: 17.24, margen_mxn: 18.76 },
  ],
});
const cobroAdmin = () => ({ ok: true, migracion: true, panel: true, variable: null, efectivo: true, fuente: "panel", nota_variable: null, cambio: { por: "Equipo ADAMIA (#2)", en: "2026-11-29 10:00:00", motivo: "Arranque" }, historial: [], advertencias: [], cache_segundos: 30, puede_encender: true, confirmacion: "ENCENDER" });
const periodo12 = () => ({ ...periodo7(), periodo: { ...periodo7().periodo, id: 12, formal: 1 }, puede_timbrar: false, codigo_razon: "SIN_TIMBRES", bloqueos: [],
  razon: "Te faltan 3 timbres para timbrar los 5 recibos listos.", listos: 5,
  timbres: { disponible: true, cobro_activo: true, saldo: 2, apartados: 0, necesarios: 5, faltan: 3, saldo_bajo: true, umbral_bajo: 50 } });
const configuracion = () => ({
  ok: true, disponible: true, pac: { configurado: true, ambiente: "sandbox" }, empresa: estado.empresa, csd: estado.csd, faltantes: faltantesEmpresa(),
  avisos: estado.csd.por_vencer ? ["El CSD vence el 2026-12-20: renuévalo en el SAT y súbelo antes."] : [],
  consumo: { precio: 1.16, cobro_activo: false, meses: [{ id_empresa: 7, mes: "2026-11", timbrados: 12, cancelados: 1, importe: 13.92 }, { id_empresa: 7, mes: "2026-10", timbrados: 10, cancelados: 0, importe: 11.6 }] },
  catalogos: { riesgo_puesto: [{ clave: "1", texto: "Clase I" }, { clave: "2", texto: "Clase II" }], estados: [{ clave: "JAL", texto: "Jalisco" }, { clave: "CMX", texto: "Ciudad de México" }] },
  logo: estado.logos ? { url: LOGO_URL, tipo: "png", apto_pdf: true } : { url: null, tipo: null, apto_pdf: false },
  timbres: { disponible: true, cobro_activo: false, saldo: 380, apartados: 0, necesarios: 0, faltan: 0, saldo_bajo: false, umbral_bajo: 50 },
});
const LOGO_URL = "https://api.prueba.invalid/logo-empresa.png";
const PNG_LOGO = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const timbreAna = (estadoT = "timbrado") => ({ id: 101, id_recibo: 21, version: 1, llave: "N21-1", estado: estadoT, intentos: 1, uuid: UUID_ANA, fecha_timbrado: "2026-12-16T10:00:00", pac: "Facturama", pac_ambiente: "sandbox",
  total: 4772.49, error: null, avisos: [], tiene_xml: true, tiene_pdf: true, tiene_acuse: estadoT === "cancelado",
  cancelacion: estadoT === "cancelado" ? { motivo: "02", uuid_sustituto: null, estado: "canceled", en: "2026-12-17T09:00:00", por: "RH Prueba" } : null, correo: { estado: "enviado", en: "2026-12-16T10:01:00" } });
// (19/12/2026, INC-NOMINA-CFDI-001) Cancelación pedida y el SAT aún no la confirma: sigue «timbrado».
const anaPendiente = () => ({ ...timbreAna("timbrado"), cancelacion: { motivo: "02", uuid_sustituto: null, estado: "pending", en: null, por: "RH Prueba" } });
function periodo5() {
  const sin = estado.lote === "nuevo";
  const enCurso = estado.lote === "corriendo";
  if (enCurso) { estado.consultas += 1; if (estado.consultas >= 2) estado.lote = "listo"; }
  const ana = sin ? null : enCurso ? { ...timbreAna(), estado: "en_proceso", uuid: null, tiene_xml: false, tiene_pdf: false } : (estado.anaCancelada ? timbreAna("cancelado") : estado.anaPendiente ? anaPendiente() : timbreAna("timbrado"));
  const beto = sin ? null : enCurso ? { id: 102, id_recibo: 22, version: 1, llave: "N22-1", estado: "pendiente", avisos: [] }
    : { id: 102, id_recibo: 22, version: 1, llave: "N22-1", estado: "error", intentos: 1, uuid: null, error: "El SAT no reconoce el RFC: revísalo contra la constancia de situación fiscal.", avisos: [], tiene_xml: false };
  const recibos = [
    { id_recibo: 21, id_empleado: 15, nombre: "Ana Torres Ruiz", neto: 4772.49, correo: true, faltantes: [], avisos: [], timbre: ana },
    { id_recibo: 22, id_empleado: 16, nombre: "Beto Ruiz Salinas de la Garza", neto: 5370.28, correo: true, faltantes: [], avisos: [], timbre: beto },
    { id_recibo: 23, id_empleado: 17, nombre: "Carla Díaz", neto: 4536.95, correo: true, faltantes: [{ quien: "ficha", campo: "curp", texto: "Falta la CURP." }, { quien: "persona", campo: "cp_fiscal", texto: "Código postal fiscal (el de su constancia de situación fiscal)." }], avisos: [], timbre: null },
  ];
  const cuenta = (e) => recibos.filter((r) => (r.timbre?.estado ?? "sin_timbrar") === e).length;
  return { ok: true, periodo: { id: 5, id_empresa: 7, periodicidad: "Quincenal", fecha_inicio: "2026-12-01", fecha_fin: "2026-12-15", estado: "autorizado", formal: 1 },
    timbres: { disponible: true, cobro_activo: true, saldo: 380, apartados: 0, necesarios: 2, faltan: 0, saldo_bajo: false, umbral_bajo: 50 }, codigo_razon: null,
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
    if (url.href === LOGO_URL) return route.fulfill({ status: 200, body: PNG_LOGO, headers: { "Content-Type": "image/png", "Access-Control-Allow-Origin": "*" } });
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
    if (p === `${T}/periodos/12`) return ok(periodo12());
    if (p === `${T}/periodos/5/zip`) { estado.zips += 1; return archivo(Buffer.from("PK\u0005\u0006" + "\u0000".repeat(18), "latin1"), "application/zip"); }
    if (p === `${T}/configuracion/7/vista-previa`) { estado.vistas += 1; return archivo("%PDF-1.4\n%%EOF", "application/pdf"); }
    if (p === `${T}/configuracion/7/logo`) {
      assert.match(req.headers()["content-type"] ?? "", /^multipart\/form-data; boundary=/);
      assert.match(req.postDataBuffer()?.toString("latin1") ?? "", /name="logo"; filename="logo\.png"/);
      estado.logos += 1;
      return ok({ ok: true, logo: { url: LOGO_URL, tipo: "png", apto_pdf: true } });
    }
    if (p === `${T}/venta`) { assert.equal(url.searchParams.get("empresa"), "7"); return ok(venta()); }
    if (p === `${T}/venta/comprar`) { estado.compras.push(req.postDataJSON()); return ok({ ok: true, url: `${base}/panel/nomina/timbres?compra=ok&folio=77&simulada=1`, id_compra: 77 }); }
    if (p === `${T}/admin/venta`) return ok(adminVenta());
    if (p === `${T}/admin/venta/cobro`) return ok(cobroAdmin());
    if (p === `${T}/admin/venta/precio`) { estado.precios.push(req.postDataJSON()); return ok({ ok: true, ...adminVenta() }); }
    if (p === `${T}/admin/venta/paquetes`) { estado.paquetesNuevos.push(req.postDataJSON()); return ok({ ok: true, id: 6, paquete: { id: 6, advertencia: null } }, 201); }
    if (/^\/checador\/nomina\/timbrado\/admin\/venta\/empresas\/\d+\/movimientos$/.test(p)) { estado.movimientos.push(req.postDataJSON()); return ok({ ok: true, saldo: 400 }, 201); }
    if (p === `${T}/periodos/9`) return ok({ ok: false, codigo: "FALTA_CONFIGURAR", error: "Falta configurar el timbrado: el equipo de ADAMIA debe correr la migración 20270106_timbrado_nomina.sql. La nómina sigue funcionando igual." }, 503);
    if (p === `${T}/periodos/5/timbrar`) { estado.timbrar += 1; estado.lote = "corriendo"; estado.consultas = 0; return ok({ ok: true, en_curso: true, recibos: 3 }, 202); }
    if (p === `${T}/timbres/101/xml`) return archivo(`<cfdi:Comprobante><tfd:TimbreFiscalDigital UUID="${UUID_ANA}"/></cfdi:Comprobante>`, "application/xml");
    if (p === `${T}/timbres/101/pdf`) return archivo("%PDF-1.4\n%%EOF", "application/pdf");
    if (p === `${T}/timbres/101/cancelar`) { const b = req.postDataJSON(); estado.cancelaciones.push(b);
      if (!estado.anaPendiente) { estado.anaPendiente = true; return ok({ ok: true, cancelado: false, sin_confirmar: true, estado_pac: "pending", timbre: anaPendiente() }); }
      estado.anaCancelada = true; return ok({ ok: true, cancelado: true, sin_confirmar: false, timbre: timbreAna("cancelado") }); }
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
  for (const [ancho, alto] of [[1920, 1080], [1366, 768], [390, 844]]) {
    const movil = ancho === 390;
    const sufijo = `-${ancho}`;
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
    // (01/12/2026) Sin pestañas: «Timbrado» es la entrada activa del menú lateral (en celular el menú está cerrado).
    if (ancho >= 1024) assert.equal((await page.locator('[data-sidebar="menu-button"][aria-current="page"]').innerText()).trim(), "Timbrado", "entrada Timbrado activa");
    await raiz.locator("[data-seccion=csd]").getByText("Vence en 22 días").waitFor();
    await raiz.getByText("Ambiente de pruebas (sandbox)").waitFor();
    await raiz.locator("[data-faltantes-empresa]").getByText("Razón social de la empresa", { exact: false }).waitFor();
    await raiz.locator("[data-seccion=consumo]").getByText(/todavía no se cobra/).waitFor();
    assert.match(await raiz.locator("[data-seccion=consumo] [data-valor-destacado]").innerText(), /^12\s+a \$1\.16 c\/u$/);
    await revisarEstandarNomina(page, `timbrado ${ancho}`, "[data-pagina=timbrado-nomina]");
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
    // (29/11/2026) Logo del recibo y saldo de timbres en la configuración.
    await raiz.locator("[data-seccion=logo]").getByText("Sin logo").waitFor();
    await raiz.locator("[data-saldo-config]").getByText("380 timbres").waitFor();
    if (ancho === 1920) {
      await page.getByLabel("Imagen del logo (PNG, JPG o WebP, máximo 2 MB)").setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: PNG_LOGO });
      await page.getByRole("button", { name: "Guardar logo" }).click();
      await page.getByText("Logo guardado: así saldrá en los recibos timbrados.").waitFor();
      assert.equal(estado.logos, 1, "sube el logo en multipart");
      await raiz.locator("[data-logo-actual] img").waitFor();
      const [pdfPrevia] = await Promise.all([page.waitForEvent("popup"), page.getByRole("button", { name: "Vista previa del recibo (PDF)" }).click()]);
      await pdfPrevia.close();
      assert.equal(estado.vistas, 1, "pide la vista previa");
      await captura(page, `timbrado-configuracion-logo${sufijo}`);
    }

    // 2) Detalle de la nómina autorizada → su página de timbrado.
    await page.goto(base + "/panel/nomina/5", { waitUntil: "domcontentloaded" });
    await page.locator("[data-ir-timbrado]").click({ timeout: 20000 });
    await page.waitForURL("**/panel/nomina/5/timbrado");
    const vista = page.locator("[data-vista=timbrado-periodo]");
    await vista.getByRole("heading", { name: "Timbrar recibos" }).waitFor({ timeout: 20000 });
    await vista.locator("[data-faltantes]").getByText("Carla Díaz · Ficha de la persona").waitFor();
    await vista.locator("[data-faltantes]").getByText("Falta la CURP.").waitFor();
    await revisarEstandarNomina(page, `timbrar ${ancho}`, "[data-vista=timbrado-periodo]");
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
    await vista.locator("[data-saldo-periodo]").getByText("380").waitFor();
    if (!movil) {
      const [zip] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar todo (ZIP)" }).click()]);
      assert.equal(zip.suggestedFilename(), "Recibos-timbrados-N5.zip");
      assert.equal(estado.zips, 1);
      await page.getByRole("button", { name: "Vista previa del PDF" }).waitFor();
    }
    await revisarEstandarNomina(page, `timbrado resultado ${ancho}`, "[data-vista=timbrado-periodo]");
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
    await revisarEstandarNomina(page, `cancelar ${ancho}`, "[data-vista=timbrado-periodo]");
    await captura(page, `timbrado-cancelar${sufijo}`);
    await ana.getByRole("button", { name: "Sí, cancelar ante el SAT" }).click();
    // Primera respuesta: el SAT aún no confirma → NO dice «cancelado»; sigue vigente y se puede volver a pedir.
    await page.getByText("El SAT aún no confirma la cancelación: el recibo sigue vigente. Vuelve a intentarlo más tarde.").waitFor();
    assert.equal(await page.getByText("Recibo cancelado ante el SAT.").count(), 0);
    await ana.getByText("Cancelación sin confirmar").waitFor();
    await ana.getByText(/Pediste cancelarlo \(motivo 02\) y el SAT aún no lo confirma \(respuesta: pending\)/).waitFor();
    await ana.locator("[data-estado]").getByText("Timbrado", { exact: true }).waitFor();
    await ana.getByRole("button", { name: "Cancelar el recibo de Ana Torres Ruiz" }).click();
    await ana.getByRole("button", { name: "Sí, cancelar ante el SAT" }).click();
    await page.getByText("Recibo cancelado ante el SAT.").waitFor();
    assert.deepEqual(estado.cancelaciones, [{ motivo: "02" }, { motivo: "02" }]);
    await ana.locator("[data-estado]").getByText("Cancelado", { exact: true }).waitFor();
    await ana.getByRole("button", { name: "Acuse de cancelación" }).waitFor();

    // 3) No se puede timbrar: botón deshabilitado y la razón a la vista. Sin migración: falta configurar.
    await page.goto(base + "/panel/nomina/7/timbrado", { waitUntil: "domcontentloaded" });
    await page.locator("[data-razon]").getByText(/se calculó sin ISR ni IMSS/).waitFor({ timeout: 20000 });
    assert.equal(await page.getByRole("button", { name: "Timbrar recibos", exact: true }).isDisabled(), true, "deshabilitado con la razón");
    assert.equal(await page.getByRole("button", { name: "Timbrar recibos", exact: true }).getAttribute("aria-describedby"), "razon-timbrar");
    // (29/11/2026) Sin timbres suficientes: botón deshabilitado, «Te faltan 3 timbres» y «Comprar timbres».
    await page.goto(base + "/panel/nomina/12/timbrado", { waitUntil: "domcontentloaded" });
    await page.locator("[data-razon][data-codigo=SIN_TIMBRES]").getByText("Te faltan 3 timbres", { exact: true }).waitFor({ timeout: 20000 });
    assert.equal(await page.getByRole("button", { name: "Timbrar recibos", exact: true }).isDisabled(), true, "sin timbres no se timbra");
    await page.locator("[data-comprar]").getByText("Comprar timbres").waitFor();
    await revisarEstandarNomina(page, `sin timbres ${ancho}`, "[data-vista=timbrado-periodo]");
    await captura(page, `timbrado-sin-timbres${sufijo}`);
    await page.locator("[data-comprar]").click();
    await page.waitForURL("**/panel/nomina/timbres");
    await page.locator("[data-vista=mis-timbres] [data-saldo]").waitFor({ timeout: 20000 });
    await page.goto(base + "/panel/nomina/9/timbrado", { waitUntil: "domcontentloaded" });
    await page.getByText("Falta configurar el timbrado").waitFor({ timeout: 20000 });
    await page.getByText(/20270106_timbrado_nomina/).waitFor();
    assert.ok(await page.evaluate((w) => document.documentElement.scrollWidth <= w + 1, ancho), `sin desborde ${ancho}`);
    // 6) Mis timbres: saldo, consumo, paquetes y cantidad libre; pagar manda el pedido y el total que se vio.
    await page.goto(base + "/panel/nomina/timbres", { waitUntil: "domcontentloaded" });
    const mis = page.locator("[data-vista=mis-timbres]");
    await mis.getByRole("heading", { name: "Mis timbres" }).waitFor({ timeout: 20000 });
    assert.match(await mis.locator("[data-saldo]").innerText(), /^380\s+timbres$/);
    assert.equal(await mis.locator("[data-usados]").innerText(), "84");
    await mis.locator("[data-paquete='3']").getByText("Más vendido").waitFor();
    await mis.locator("[data-paquete='3']").getByText("ahorras $170.00", { exact: false }).waitFor();
    assert.equal(await mis.locator("[data-total]").innerText(), "$990.00", "el primer paquete viene elegido");
    await mis.getByRole("button", { name: "5,000" }).click();
    assert.equal(await mis.locator("[data-total]").innerText(), "$5,800.00");
    await mis.getByRole("button", { name: "Agregar 100" }).click();
    assert.equal(await mis.locator("[data-cantidad]").inputValue(), "5100");
    await mis.locator("[data-cantidad]").fill("150");
    await mis.getByText("Los timbres se compran de 100 en 100.").waitFor();
    assert.equal(await mis.getByRole("button", { name: "Pagar con tarjeta" }).isDisabled(), true, "150 no se puede");
    await mis.locator("[data-cantidad]").fill("500");
    assert.equal(await mis.locator("[data-total]").innerText(), "$580.00");
    await mis.locator("[data-historial]:visible, [data-historial-movil]:visible").getByText(/UUID 6F1C2B3A/).first().waitFor();
    await revisarEstandarNomina(page, `mis timbres ${ancho}`, "[data-vista=mis-timbres]");
    assert.ok(await page.evaluate((w) => document.documentElement.scrollWidth <= w + 1, ancho), `mis timbres sin desborde ${ancho}`);
    await captura(page, `mis-timbres${sufijo}`);
    await mis.getByRole("button", { name: "Pagar con tarjeta" }).click();
    await page.waitForURL("**/panel/nomina/timbres?compra=ok**");
    assert.deepEqual(estado.compras.at(-1), { empresa: 7, cantidad: 500, total_mxn: 580 });
    await page.locator("[data-vista=mis-timbres] [data-paquete='3']").click({ timeout: 20000 });
    await page.getByRole("button", { name: "Pagar con tarjeta" }).click();
    await page.waitForURL("**/panel/nomina/timbres?compra=ok**");
    assert.deepEqual(estado.compras.at(-1), { empresa: 7, id_paquete: 3, total_mxn: 990 }, "paquete: el servidor pone el total");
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
    await pa.getByRole("heading", { name: "Timbres de nómina", exact: true }).waitFor({ timeout: 20000 });
    await pa.locator("[data-consumo='2026-11-9']").getByText("Comercializadora del Norte").waitFor();
    await pa.getByText("Todavía no se cobra").waitFor();
    await pa.locator("tfoot").getByText("$60.32").waitFor();
    // (29/11/2026) Venta: cobro, resumen, precio, paquetes con advertencia, por empresa y regalo.
    await pa.getByRole("heading", { name: "Cobro de timbres de nómina" }).waitFor();
    await pa.locator("[data-kpi='Margen']").getByText("-$51.98").waitFor();
    await pa.locator("[data-paquete-admin='5'] [data-advertencia-margen]").getByText(/por debajo del costo de Facturama/).waitFor();
    await pa.locator("[data-empresa-timbres='9']").getByText("Comercializadora del Norte").waitFor();
    // (01/12/2026) Sus secciones (TarjetaAdamia) y campos (CampoFormulario) ya son del estándar: 15 px los títulos, 13 px
    // el texto y las etiquetas, 12 px las etiquetas de estado, botones y campos de 36 px.
    await revisarDiseno(pa, movil, `admin timbres ${ancho}`, "[data-vista=timbres-admin]", { estandar: true });
    assert.ok(await pa.evaluate((w) => document.documentElement.scrollWidth <= w + 1, ancho), `admin sin desborde ${ancho}`);
    await captura(pa, `timbrado-admin${sufijo}`);
    if (ancho === 1920) {
      await pa.getByLabel("Precio por timbre (con IVA)").fill("0");
      await pa.getByRole("button", { name: "Guardar precio" }).click();
      await pa.getByText("El precio por timbre debe ser mayor a $0.").waitFor();
      assert.equal(estado.precios.length, 0, "no manda un precio en 0");
      await pa.getByLabel("Precio por timbre (con IVA)").fill("1.50");
      await pa.locator("[data-cantidad-libre]").uncheck();
      await pa.getByRole("button", { name: "Guardar precio" }).click();
      await pa.waitForFunction(() => true);
      for (let i = 0; i < 50 && !estado.precios.length; i++) await dormir(50);
      assert.deepEqual(estado.precios[0], { precio_con_iva: 1.5, minimo: 100, multiplo: 100, cantidad_libre: false });
      const fp = pa.locator("[data-form-paquete]");
      await fp.getByLabel("Nombre").fill("Mayoreo");
      await fp.getByLabel("Timbres", { exact: true }).fill("5000");
      await fp.getByLabel("Precio total (con IVA)").fill("2000");
      await pa.locator("[data-cuenta-paquete]").getByText(/por debajo del costo de Facturama/).waitFor();
      await fp.getByLabel("Precio total (con IVA)").fill("5000");
      await pa.locator("[data-cuenta-paquete]").getByText("$1.00 por timbre · ahorro de $800.00 (13.8 %) contra $1.16 c/u").waitFor();
      await pa.getByRole("button", { name: "Agregar paquete" }).click();
      for (let i = 0; i < 50 && !estado.paquetesNuevos.length; i++) await dormir(50);
      assert.deepEqual(estado.paquetesNuevos[0], { nombre: "Mayoreo", cantidad: 5000, precio_total_mxn: 5000, etiqueta: null, activo: true, orden: 0 });
      await pa.getByRole("button", { name: "Regalo o ajuste a Empacadora" }).click();
      const fm = pa.locator("[data-form-movimiento='7']");
      await fm.getByLabel("Timbres", { exact: true }).fill("20");
      await fm.getByLabel("Motivo (lo ve el cliente)").fill("Cortesía por el arranque");
      await fm.getByRole("button", { name: "Registrar" }).click();
      await pa.getByText("Movimiento registrado en Empacadora.").waitFor();
      assert.equal(estado.movimientos[0].cantidad, 20);
      assert.match(estado.movimientos[0].clave, /^[\w-]{8,}$/, "con clave de idempotencia");
    }
    await ca.close();
  }
  assert.deepEqual(errores, []);
  exito = true;
  console.log("OK timbres: Mis timbres (saldo, paquetes con ahorro, cantidad de 100 en 100, total a $1.16, pagar), sin timbres = botón deshabilitado + «Te faltan N» + Comprar, ZIP, vista previa, logo, panel del admin (cobro, precio, paquetes con advertencia de margen, por empresa, regalo) a 1920, 1366 y 390");
  console.log("OK timbrado: CSD (por vencer, subir con validación), datos para timbrar, lo que falta, timbres del mes sin cobro; timbrar por lote con avance, error del PAC en español, UUID, XML, reenviar, cancelar en la página; botón deshabilitado con razón y «falta configurar»; Mis recibos con UUID; consumo del admin; a 1920, 1366 y 390");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch { next.kill(); }
  if (!exito) process.exitCode = 1;
}
