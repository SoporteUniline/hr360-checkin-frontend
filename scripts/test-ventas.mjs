// Ventas y partners (docs/ventas-partners.md): reglas puras de pantalla. Uso: node --test scripts/test-ventas.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as V from "../src/lib/ventas/reglas.mjs";

test("lista: consulta al API (lo vacío no se manda; Origen = canal o formulario)", () => {
  assert.equal(V.consultaVentas({}), "");
  assert.equal(V.consultaVentas({ buscar: " carmen " }), "?buscar=carmen");
  assert.equal(V.consultaVentas({ noticias: "1", origen: "popup:7" }), "?noticias=1&origen=popup%3A7");
  assert.equal(V.consultaVentas({ origen: "canal:partner", etapa: "propuesta" }), "?etapa=propuesta&canal=partner");
  assert.equal(V.consultaVentas({ buscar: "muchos", pagina: 2 }), "?buscar=muchos&pagina=2");
  assert.equal(V.consultaVentas({ porPagina: 500 }), "?por_pagina=500");
  // (05/12/2026, estándar del panel) «No contactar» (lo filtra el backend) y etiqueta (se manda; hoy la filtra el navegador).
  assert.equal(V.consultaVentas({ etapa: "nuevo", noContactar: "0" }), "?etapa=nuevo&no_contactar=0");
  assert.equal(V.consultaVentas({ noContactar: "x", etiqueta: "  zona centro " }), "?etiqueta=zona+centro");
});

test("lista: nuevos de la semana y etiquetas por uso", () => {
  const ahora = "2026-12-05 12:00:00";
  assert.equal(V.llegoHaceMenos("2026-11-28 12:00:00", ahora), true);
  assert.equal(V.llegoHaceMenos("2026-11-28 11:59:00", ahora), false);
  assert.equal(V.llegoHaceMenos("2026-12-05 09:00:00", ahora), true);
  assert.equal(V.llegoHaceMenos(null, ahora), false);
  assert.deepEqual(V.etiquetasDe([{ etiquetas: ["zona norte", "contador"] }, { etiquetas: ["contador", " contador "] }, { etiquetas: [] }, {}]),
    [{ etiqueta: "contador", n: 2 }, { etiqueta: "zona norte", n: 1 }]);
});

test("origen y siguiente acción como en la maqueta", () => {
  assert.equal(V.textoOrigenVenta({ canal: "partner", partner_nombre: "Laura Méndez" }), "Partner · Laura Méndez");
  assert.equal(V.textoOrigenVenta({ canal: "whatsapp" }), "WhatsApp");
  assert.equal(V.textoOrigenVenta({ canal: "otro", origen_tipo: "investigacion", origen_titulo: "Investigación web dic-2026" }), "Investigación web dic-2026");
  assert.equal(V.textoOrigenVenta({ canal: "formulario_web", origen_tipo: "popup", origen_titulo: "Buen Fin" }), "Pop-up: Buen Fin");
  assert.equal(V.textoOrigenVenta({ canal: "formulario_web", origen_tipo: "contacto" }), "Página de contacto");
  const ahora = "2026-12-05 12:00:00";
  assert.deepEqual(V.siguienteAccion({ etapa: "diagnostico", siguiente_accion: "diagnóstico", siguiente_fecha: "2026-12-06 10:00:00" }, ahora), { texto: "Mañana 10:00 · diagnóstico", vencida: false });
  assert.deepEqual(V.siguienteAccion({ etapa: "propuesta", siguiente_accion: "Llamar", siguiente_fecha: "2026-12-04 10:00:00" }, ahora), { texto: "Llamar · venció ayer 10:00", vencida: true });
  assert.equal(V.siguienteAccion({ etapa: "ganado", siguiente_fecha: "2020-01-01" }, ahora).texto, "—");
  assert.equal(V.siguienteAccion({ etapa: "nuevo", proxima_tarea: "2026-12-07 09:00:00" }, ahora).texto, "7 dic 09:00 · Seguimiento");
  assert.equal(V.fechaRelativa("2027-01-02 09:00:00", ahora), "2 ene 2027 09:00");
});

test("alta: empresa + WhatsApp o correo; duplicado lo revisa el servidor; noticias pide correo", () => {
  assert.deepEqual(V.erroresAlta({ empresa: "Taller Ruiz", whatsapp: "33 1111 2233" }), {});
  assert.ok(V.erroresAlta({ empresa: "", whatsapp: "3311112233" }).empresa);
  assert.match(V.erroresAlta({ empresa: "Taller" }).whatsapp, /WhatsApp o un correo/);
  assert.ok(V.erroresAlta({ empresa: "Taller", whatsapp: "123" }).whatsapp);
  assert.ok(V.erroresAlta({ empresa: "Taller", whatsapp: "3311112233", acepta_noticias: true }).correo);
  assert.ok(V.erroresAlta({ empresa: "Taller", correo: "a@b.mx", canal: "partner" }).partner_id);
  assert.ok(V.erroresAlta({ empresa: "Taller", correo: "a@b.mx", etapa: "perdido" }).motivo_perdido);
  const c = V.cuerpoAlta({ empresa: " Taller ", whatsapp: "33 1111 2233", siguiente_fecha: "2026-12-06T10:00", etiquetas: "ley 2027, nómina", consentimiento_contacto: true, acepta_noticias: true, correo: "a@b.mx", partner_id: "3" }, { noticiasVersion: "2026-11-27" });
  assert.deepEqual([c.empresa, c.siguiente_fecha, c.etiquetas, c.partner_id, c.noticias_version, c.consentimiento_contacto], ["Taller", "2026-12-06 10:00", ["ley 2027", "nómina"], 3, "2026-11-27", true]);
  assert.equal(V.celularVenta("33 1111 2233"), "+523311112233");
  assert.equal(V.celularVenta(""), null);
  assert.equal(V.celularVenta("12"), undefined);
});

test("tablero: Perdido pide motivo; Ganado de partner con porcentaje pide mensualidad", () => {
  const partners = [{ id: 3, comision_tipo: "porcentaje" }, { id: 4, comision_tipo: "pago_unico" }];
  assert.equal(V.pideAlMover({ etapa: "demo" }, "perdido", partners), "motivo");
  assert.equal(V.pideAlMover({ etapa: "propuesta", partner_id: 3 }, "ganado", partners), "monto");
  assert.equal(V.pideAlMover({ etapa: "propuesta", partner_id: 3, monto_estimado: 1800 }, "ganado", partners), null);
  assert.equal(V.pideAlMover({ etapa: "propuesta", partner_id: 4 }, "ganado", partners), null);
  assert.equal(V.pideAlMover({ etapa: "propuesta" }, "ganado", partners), null);
  assert.equal(V.pideAlMover({ etapa: "nuevo" }, "propuesta", partners), null);
  const col = V.columnasTablero([{ id: 1, etapa: "demo" }, { id: 2, etapa: "x" }]);
  assert.deepEqual(Object.keys(col), V.ETAPAS.map((e) => e.clave));
  assert.equal(col.nuevo[0].id, 2, "etapa desconocida cae en Nuevo");
});

test("importar CSV: separador , o ;, comillas y BOM", () => {
  assert.deepEqual(V.leerCsv('﻿Empresa,Teléfono\r\n"Taller ""Ruiz""",33 1111 2233\r\n\r\n'), [{ Empresa: 'Taller "Ruiz"', "Teléfono": "33 1111 2233" }]);
  assert.deepEqual(V.leerCsv("Empresa;Ciudad\nAlfa;\"Zapopan, Jalisco\""), [{ Empresa: "Alfa", Ciudad: "Zapopan, Jalisco" }]);
});

test("partners: slug, comisión, validación e iniciales", () => {
  assert.equal(V.slugDe("C.P. Laura Méndez"), "c-p-laura-mendez");
  assert.equal(V.textoComision({ comision_tipo: "porcentaje", comision_porcentaje: 15, comision_meses: 6 }), "15 % mensual × 6 meses");
  assert.equal(V.textoComision({ comision_tipo: "pago_unico", comision_monto: 1000 }), "Pago único $1,000.00");
  assert.equal(V.textoComision({ comision_tipo: "meses_gratis", comision_meses: 1 }), "1 mes gratis por cliente");
  assert.deepEqual(V.erroresPartner({ nombre: "Laura", comision_tipo: "porcentaje", comision_porcentaje: "15", comision_meses: "6" }), {});
  assert.ok(V.erroresPartner({ nombre: "Laura", comision_tipo: "pago_unico" }).comision_monto);
  assert.ok(V.erroresPartner({ nombre: "Laura", comision_tipo: "meses_gratis", comision_meses: 1, acceso_panel: true }).correo, "el panel pide correo");
  assert.ok(V.erroresPartner({ nombre: "Laura", comision_tipo: "meses_gratis", comision_meses: 1, slug: "Con Espacio" }).slug);
  assert.equal(V.iniciales("C.P. Laura Méndez"), "LM");
  assert.equal(V.telefonoLegible("+523344445566"), "33 4444 5566");
  assert.equal(V.enlaceWhatsapp("+52 33 4444 5566", "Hola"), "https://wa.me/523344445566?text=Hola");
});

test("atribución: cookie funcional de 90 días con SOLO el slug; gana el primer partner", () => {
  const c = V.cookiePartner("laura-mendez", "");
  assert.equal(c, "adamia_partner=laura-mendez; Max-Age=7776000; Path=/; SameSite=Lax; Secure");
  assert.equal(V.cookiePartner("otro", "x=1; adamia_partner=laura-mendez"), null, "no reemplaza al primero");
  assert.equal(V.cookiePartner("../malo", ""), null);
  assert.equal(V.partnerDeCookie("a=1; adamia_partner=laura-mendez; b=2"), "laura-mendez");
  assert.equal(V.partnerDeCookie("adamia_partner=<script>"), null);
  assert.deepEqual(V.utmDe("?utm_source=google&utm_campaign=ley2027&x=1"), { source: "google", medium: null, campaign: "ley2027" });
  assert.equal(V.utmDe("?x=1"), null);
});

test("formulario del partner: aviso obligatorio, noticias aparte, WhatsApp requerido; cuerpo con origen partner", () => {
  const base = { nombre: "Sofía Ruiz", empresa: "Taller Ruiz", whatsapp: "33 1111 2233", correo: "", aviso: true };
  assert.deepEqual(V.erroresPartnerPublico(base), {});
  assert.ok(V.erroresPartnerPublico({ ...base, aviso: false }).aviso);
  assert.ok(V.erroresPartnerPublico({ ...base, whatsapp: "" }).whatsapp);
  assert.ok(V.erroresPartnerPublico({ ...base, noticias: true }).correo);
  const cuerpo = V.cuerpoPartner({ ...base, empleados: "26-50", noticias: true, slug: "laura-mendez", avisoVersion: "2026-12-03", noticiasVersion: "2026-11-27", utm: null });
  assert.deepEqual(cuerpo, {
    nombre: "Sofía Ruiz", celular: "+523311112233", correo: null, empresa: "Taller Ruiz", empleados: "26-50",
    origen: { tipo: "partner" }, partner: "laura-mendez", aviso_version: "2026-12-03", acepta_noticias: false,
  }, "sin correo no hay noticias");
  const conCorreo = V.cuerpoPartner({ ...base, correo: "S@X.MX", noticias: true, slug: "laura-mendez", avisoVersion: "2026-12-03", noticiasVersion: "2026-11-27" });
  assert.deepEqual([conCorreo.correo, conCorreo.acepta_noticias, conCorreo.noticias_version], ["s@x.mx", true, "2026-11-27"]);
});

test("panel del partner: no pide ni muestra datos de contacto de los prospectos", () => {
  const codigo = readFileSync(new URL("../src/app/partner/page.jsx", import.meta.url), "utf8");
  assert.doesNotMatch(codigo, /\.celular|\.correo\b(?!Privacidad)|\.notas|\.nombre\b(?=.*prospecto)/);
  assert.ok(V.enlaceAccesoValido("A".repeat(43)));
  assert.equal(V.enlaceAccesoValido("corto"), false);
});

test("la página pública es canónica a sí misma y usa los datos de contacto del sitio (no inventa correos)", () => {
  const pagina = readFileSync(new URL("../src/app/(public)/p/[slug]/page.jsx", import.meta.url), "utf8");
  assert.match(pagina, /alternates: \{ canonical: url \}/);
  assert.match(pagina, /RESPONSABLE\.correoPrivacidad/);
  assert.match(pagina, /WHATSAPP_VENTAS/);
  assert.doesNotMatch(pagina, /@adamia\.(mx|com)/);
});
