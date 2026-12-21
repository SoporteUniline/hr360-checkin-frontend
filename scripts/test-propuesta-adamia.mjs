// «Propuesta ADAMIA» (15/12/2026, docs/propuesta-adamia.md): reglas puras de la pantalla y los armadores del PDF y el
// PowerPoint con un modelo de prueba (sin navegador). El cálculo debe dar EXACTAMENTE lo mismo que el servidor
// (backend tests/propuestaAdamia.test.cjs usa las mismas cifras). Corre con: node --test scripts/test-propuesta-adamia.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import JSZip from "jszip";
import {
  asuntoInicial, calcularPropuesta, cotizacionParaPdf, cuerpoPropuesta, datosPresentacion, empresaCorta, erroresPropuesta, estadoInicial,
  fechaPortada, mensajeInicial, nombresAdjuntos, resumenBarra, textoIva,
} from "../src/lib/propuesta/calculo.mjs";
import { color, sombras } from "../src/lib/propuesta/modelo.mjs";
import { armarPdfPresentacion, capasSombra, FUENTES_PDF, letraPdf } from "../src/lib/propuesta/pdf.mjs";
import { armarPptxPresentacion, recorteLamina } from "../src/lib/propuesta/pptx.mjs";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const LISTA = { precio_activo: 60, precio_archivado: 15, vigente_desde: "2026-12-01", modulos: [], cupon: null };

test("cálculo: 24 activos y 6 archivados con IVA = $1,774.80 (como la maqueta y el servidor)", () => {
  const c = calcularPropuesta({ activos: 24, archivados: 6, conIva: true }, LISTA);
  assert.deepEqual(c.renglones.map((r) => [r.clave, r.cantidad, r.precio, r.importe]), [["activos", 24, 60, 1440], ["archivados", 6, 15, 90]]);
  assert.deepEqual([c.subtotal, c.iva, c.total], [1530, 244.8, 1774.8]);
  const sin = calcularPropuesta({ activos: 10, archivados: 3, conIva: false }, { ...LISTA, precio_activo: 72.5, precio_archivado: 18 });
  assert.deepEqual([sin.subtotal, sin.iva, sin.total], [779, 0, 779], "lista vigente distinta y sin IVA");
  assert.equal(calcularPropuesta({ activos: 5 }, null), null, "sin la lista no se inventan precios");
  assert.equal(calcularPropuesta({ activos: 5 }, { precio_activo: 60 }), null);
});

test("cálculo: módulos con costo como renglón aparte (incluidos por omisión, se pueden quitar) y cupón informativo", () => {
  const lista = { ...LISTA, modulos: [
    { clave: "nomina", nombre: "Nómina", cobro: "por_empleado", precio: 20 },
    { clave: "reclutamiento", nombre: "Reclutamiento", cobro: "fijo_mensual", precio: 900 },
    { clave: "permisos", nombre: "Permisos", cobro: "incluido", precio: 0 },
  ] };
  const todos = calcularPropuesta({ activos: 10, archivados: 0, conIva: false }, lista);
  assert.deepEqual(todos.renglones.map((r) => [r.concepto, r.cantidad, r.importe]), [
    ["Empleados activos", 10, 600], ["Empleados archivados", 0, 0], ["Módulo Nómina", 10, 200], ["Módulo Reclutamiento", 1, 900],
  ]);
  assert.equal(todos.total, 1700);
  assert.equal(calcularPropuesta({ activos: 10, conIva: false, modulos: ["nomina"] }, lista).total, 800);
  const web = calcularPropuesta({ activos: 20, archivados: 0, conIva: true }, { ...LISTA, cupon: { codigo: "WEB40", tipo: "precio_por_empleado", valor: 40, meses: 2, duracion: "meses" } });
  assert.equal(web.total, 1392, "el total mensual es el precio normal");
  assert.deepEqual(web.cupon, { codigo: "WEB40", texto: "$40 por empleado los primeros 2 meses", descuento: 400, total: 928 });
  const pct = calcularPropuesta({ activos: 10, archivados: 10, conIva: false }, { ...LISTA, cupon: { codigo: "MITAD", tipo: "porcentaje", valor: 50, meses: 1, duracion: "meses", aplica_a: "base" } });
  assert.deepEqual(pct.cupon, { codigo: "MITAD", texto: "50 % de descuento el primer mes", descuento: 375, total: 375 });
  const fijo = calcularPropuesta({ activos: 2, conIva: false }, { ...LISTA, cupon: { codigo: "MIL", tipo: "monto_fijo", valor: 1000, aplica_a: "base" } });
  assert.deepEqual([fijo.cupon.descuento, fijo.cupon.total], [120, 0]);
});

test("empresa corta y nombres de los adjuntos (los mismos que pone el servidor)", () => {
  assert.equal(empresaCorta("Empresa Demo S.A. de C.V."), "Empresa Demo");
  assert.equal(empresaCorta("Ferretería La Esquina, S. de R.L. de C.V."), "Ferretería La Esquina");
  assert.equal(empresaCorta("ACME SAPI de CV"), "ACME");
  assert.equal(empresaCorta("Grupo SAC"), "Grupo SAC");
  assert.equal(empresaCorta("S.A. de C.V."), "S.A. de C.V.");
  assert.deepEqual(nombresAdjuntos("Empresa Demo S.A. de C.V."), {
    cotizacion: "Cotización ADAMIA — Empresa Demo.pdf", presentacion: "Presentación ADAMIA — Empresa Demo.pdf", presentacion_pptx: "Presentación ADAMIA — Empresa Demo.pptx",
  });
});

test("textos iniciales de la maqueta, cuerpo para el servidor, errores y resumen", () => {
  assert.equal(asuntoInicial("Empresa Demo S.A. de C.V."), "Gracias por la reunión: la propuesta de ADAMIA para Empresa Demo");
  assert.match(mensajeInicial("Diego Demo"), /^Hola \{nombre\},\n\nMuchas gracias por el tiempo que nos diste en la presentación de ADAMIA\.[\s\S]*\n\nSaludos,\nDiego$/);
  const e = { ...estadoInicial("Diego"), nombre: "Persona Uno Demo", empresa: "Empresa Demo", correo: "uno@empresa-demo.mx", prospecto_id: 4, activos: 24, archivados: 6 };
  const c = calcularPropuesta(e, LISTA);
  assert.deepEqual(cuerpoPropuesta(e, c), {
    para: { nombre: "Persona Uno Demo", empresa: "Empresa Demo", correo: "uno@empresa-demo.mx", prospecto_id: 4 },
    activos: 24, archivados: 6, con_iva: true, asunto: e.asunto, mensaje: e.mensaje, total_visto: 1774.8,
  });
  assert.deepEqual(cuerpoPropuesta({ ...e, modulos: ["nomina"] }, null).modulos, ["nomina"]);
  assert.deepEqual(Object.keys(erroresPropuesta(estadoInicial())), ["nombre", "empresa", "correo"]);
  assert.deepEqual(Object.keys(erroresPropuesta({ ...estadoInicial(), nombre: "A", empresa: "B" }, { conCorreo: false })), [], "la prueba no pide correo");
  assert.equal(erroresPropuesta({ ...e, correo: "no-es" }).correo, "Ese correo no es válido.");
  assert.equal(erroresPropuesta({ ...e, activos: 0 }).activos, "Los empleados activos van de 1 en adelante.");
  assert.equal(resumenBarra(e, c), "1 destinatario · 3 adjuntos automáticos · total $1,774.80 al mes");
  assert.equal(textoIva(false), "más IVA");
});

test("datos de la presentación y de la cotización", () => {
  const e = { ...estadoInicial(), nombre: "Persona Uno Demo", empresa: "Empresa Demo S.A. de C.V.", correo: "uno@empresa-demo.mx", activos: 24, archivados: 6 };
  const c = calcularPropuesta(e, LISTA);
  const d = datosPresentacion({ e, calculo: c, vendedor: "Diego Demo", correo: "sistema@adamia.com.mx", ahora: new Date("2026-12-15T18:00:00Z") });
  assert.deepEqual(d, {
    empresa: "Empresa Demo", empresaMayus: "EMPRESA DEMO", activos: 24, archivados: 6, precioActivo: "$60", precioArchivado: "$15", total: "$1,774.80",
    iva: "IVA incluido", conModulos: false, vendedor: "Diego", correo: "sistema@adamia.com.mx", fecha: "Diciembre 2026",
  });
  assert.equal(fechaPortada(new Date("2027-01-01T03:00:00Z")), "Diciembre 2026", "fecha de la Ciudad de México");
  const cot = cotizacionParaPdf({ e, calculo: c, asesor: "Diego" });
  assert.deepEqual(cot.conceptos.map((x) => [x.concepto, x.cantidad, x.precio, x.importe]), [["Empleados activos", 24, 60, 1440], ["Empleados archivados", 6, 15, 90]]);
  assert.deepEqual([cot.subtotal, cot.iva, cot.total, cot.cliente.empresa], [1530, 244.8, 1774.8, "Empresa Demo S.A. de C.V."]);
});

test("modelo: colores y sombras calculadas de CSS", () => {
  assert.deepEqual(color("rgba(9, 14, 46, 0.66)"), { r: 9, g: 14, b: 46, a: 0.66 });
  assert.deepEqual(color("rgb(255, 255, 255)"), { r: 255, g: 255, b: 255, a: 1 });
  assert.equal(color("rgba(0, 0, 0, 0)"), null);
  assert.deepEqual(sombras("rgba(11, 16, 51, 0.22) 0px 24px 60px 0px, rgba(11, 16, 51, 0.06) 0px 0px 0px 1px"), [
    { x: 0, y: 24, blur: 60, spread: 0, color: { r: 11, g: 16, b: 51, a: 0.22 } },
    { x: 0, y: 0, blur: 0, spread: 1, color: { r: 11, g: 16, b: 51, a: 0.06 } },
  ]);
  const capas = capasSombra({ x: 0, y: 24, blur: 60, spread: 0, color: { r: 0, g: 0, b: 0, a: 0.22 } });
  assert.equal(capas.length, 12);
  assert.ok(Math.abs(1 - (1 - capas[0].a) ** 12 - 0.22) < 1e-9, "en el centro se acumula la opacidad de la sombra");
  assert.deepEqual(letraPdf({ fuente: "Jakarta", peso: 600 }, true), ["JakartaSemi", "normal"]);
  assert.deepEqual(letraPdf({ fuente: "Outfit", peso: 700 }, false), ["helvetica", "bold"]);
  assert.deepEqual(recorteLamina({ x: -60, y: 80, w: 780, h: 500 }), { x: 0, y: 80, w: 720, h: 500 });
});

// Modelo de prueba: dos láminas con caja con sombra, borde, imagen recortada, texto con renglones y un dispositivo.
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const negro = { r: 11, g: 16, b: 51, a: 1 };
const linea = (texto, extra = {}) => ({ x: 72, base: 120, texto, fuente: "Jakarta", peso: 400, tam: 19, color: negro, alfa: 1, espacio: 0, ...extra });
const modelo = {
  ancho: 1280, alto: 720,
  laminas: [
    { fondo: { r: 255, g: 255, b: 255, a: 1 }, items: [
      { t: "caja", x: 40, y: 40, w: 300, h: 200, r: 16, fondo: { r: 240, g: 245, b: 255, a: 1 }, borde: null, lados: [{ x: 40, y: 40, w: 6, h: 200, color: { r: 37, g: 99, b: 235, a: 1 } }], sombras: sombras("rgba(11, 16, 51, 0.22) 0px 24px 60px 0px"), alfa: 1, clips: [] },
      { t: "img", src: "/x.png", x: 400, y: 40, w: 200, h: 120, sx: 0, sy: 0, sw: 1, sh: 1, nw: 1, nh: 1, alfa: 1, clips: [{ x: 400, y: 40, w: 200, h: 120, r: 14 }] },
      { t: "texto", x: 72, y: 80, w: 500, h: 60, alinear: "left", interlineado: 29.45,
        runs: [{ texto: "Recursos Humanos", fuente: "Outfit", peso: 700, tam: 46, color: negro, alfa: 1, espacio: -0.92, salto: true }, { texto: "sin complicaciones para ACME", fuente: "Outfit", peso: 700, tam: 46, color: negro, alfa: 1, espacio: -0.92 }],
        lineas: [linea("Recursos Humanos", { fuente: "Outfit", peso: 700, tam: 46, espacio: -0.92 }), linea("sin complicaciones para ACME", { base: 170, fuente: "Outfit", peso: 700, tam: 46 })] },
    ] },
    { fondo: { r: 245, g: 247, b: 252, a: 1 }, items: [
      { t: "grupo", tipo: "tel", x: 440, y: 330, w: 190, h: 420, r: 34, sombras: sombras("rgba(11, 16, 51, 0.28) 0px 24px 50px 0px"), fondoDetras: { r: 245, g: 247, b: 252, a: 1 }, items: [
        { t: "caja", x: 440, y: 330, w: 190, h: 420, r: 34, fondo: { r: 255, g: 255, b: 255, a: 1 }, borde: { ancho: 9, color: negro }, lados: [], sombras: [], alfa: 1, clips: [] },
      ] },
      { t: "texto", x: 72, y: 60, w: 400, h: 30, alinear: "left", interlineado: 27.55,
        runs: [{ texto: "Pide permisos con su saldo — 100 %", fuente: "Jakarta", peso: 600, tam: 19, color: negro, alfa: 0.85, espacio: 0 }],
        lineas: [linea("Pide permisos con su saldo — 100 %", { peso: 600, alfa: 0.85 })] },
    ] },
  ],
};
const fuentes = Object.fromEntries(FUENTES_PDF.map((f) => [f.archivo, readFileSync(path.join(RAIZ, "public/fonts", f.archivo)).toString("base64")]));
const recursos = { imagen: () => ({ data: PNG, formato: "PNG", clave: "x" }), grupo: () => ({ data: PNG }), fuentes };

test("PDF de la presentación: páginas 16:9 horizontales, fuentes incrustadas y el texto como texto", async () => {
  const doc = await armarPdfPresentacion(modelo, recursos, { titulo: "Presentación ADAMIA — ACME", autor: "Diego" });
  const bytes = new Uint8Array(doc.output("arraybuffer"));
  const crudo = Buffer.from(bytes).toString("latin1");
  assert.equal(doc.getNumberOfPages(), 2);
  assert.match(crudo, /\/MediaBox \[0 0 960\.?\d* 540\.?\d*\]/);
  for (const nombre of ["Outfit", "JakartaSemi"]) assert.match(crudo, new RegExp(`/BaseFont /${nombre}`), nombre);
  assert.match(crudo, /\/FontFile2/, "TTF incrustado");
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const pdf = await pdfjs.getDocument({ data: bytes, useSystemFonts: false, disableFontFace: true }).promise;
  const textos = [];
  for (let i = 1; i <= pdf.numPages; i++) textos.push((await (await pdf.getPage(i)).getTextContent()).items.map((x) => x.str).join(" "));
  assert.equal((await pdf.getMetadata()).info.Title, "Presentación ADAMIA — ACME");
  const vp = (await pdf.getPage(1)).getViewport({ scale: 1 });
  assert.deepEqual([vp.width, vp.height], [960, 540], "horizontal");
  assert.match(textos[0], /Recursos Humanos/);
  assert.match(textos[0], /sin complicaciones para ACME/);
  assert.match(textos[1], /Pide permisos con su saldo — 100 %/);
});

test("PowerPoint: una lámina por página, 16:9, texto EDITABLE con su letra y las imágenes", async () => {
  const pptx = await armarPptxPresentacion(modelo, recursos, { titulo: "Presentación ADAMIA — ACME", autor: "Diego" });
  const buf = await pptx.write({ outputType: "nodebuffer" });
  const zip = await JSZip.loadAsync(buf);
  const laminas = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
  assert.equal(laminas.length, 2);
  const pres = await zip.file("ppt/presentation.xml").async("string");
  assert.match(pres, /<p:sldSz cx="12192000" cy="6858000"/, "LAYOUT_WIDE 13.33 × 7.5 in");
  const uno = await zip.file("ppt/slides/slide1.xml").async("string");
  assert.match(uno, /<a:t>Recursos Humanos<\/a:t>/);
  assert.match(uno, /<a:t>sin complicaciones para ACME<\/a:t>/);
  assert.match(uno, /typeface="Outfit"/);
  assert.match(uno, /<p:pic>/, "imagen");
  assert.match(uno, /prstGeom prst="roundRect"/, "caja redondeada");
  assert.match(uno, /outerShdw/, "sombra");
  const dos = await zip.file("ppt/slides/slide2.xml").async("string");
  assert.match(dos, /<a:t>Pide permisos con su saldo — 100 %<\/a:t>/);
  assert.match(dos, /typeface="Plus Jakarta Sans"/);
  assert.match(dos, /<p:bg>[\s\S]*F5F7FC/i, "fondo de la lámina");
  const core = await zip.file("docProps/core.xml").async("string");
  assert.match(core, /Presentación ADAMIA — ACME/);
});

// (21/12/2026, INC-COTIZACION-001) Igual que el servidor: el descuento de una línea no pasa de su importe.
import { calcularTotales as totalesCotizacion } from "../src/lib/cotizaciones/totales.mjs";
test("cotización: descuento de línea mayor que su importe no deja totales negativos (igual que el servidor)", () => {
  const r = totalesCotizacion([{ concepto: "A", cantidad: 1, precio: 100, descuento: 500 }, { concepto: "B", cantidad: 2, precio: 50 }], { descuentoGeneral: 10 });
  assert.equal(r.items[0].descuento, 100);
  assert.equal(r.items[0].importe, 0);
  assert.deepEqual([r.subtotal, r.descuento, r.iva, r.total], [200, 110, 14.4, 104.4]);
});
