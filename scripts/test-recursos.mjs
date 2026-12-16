// Recursos RH del blog (05/12/2026, docs/marketing-rh.md): catálogo, filtros, formulario de descarga (mismo permiso de
// noticias que prospectos), «Hazlo con IA», plantillas de Word y de Excel (generan, traen «Instrucciones», fórmulas,
// listas y formato condicional, y NO compiten con los módulos de ADAMIA), guías del blog y citas de la LFT.
// node --test scripts/test-recursos.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { register } from "node:module";
import ExcelJS from "exceljs";
import JSZip from "jszip";

register(new URL("./lib/alias-src.mjs", import.meta.url));
const C = await import("../src/lib/recursos/catalogo.mjs");
const R = await import("../src/lib/recursos/reglas.mjs");
const { PLANTILLAS_WORD } = await import("../src/lib/recursos/plantillas.mjs");
const { LIBROS, libroXlsx, NOTA_ADAMIA } = await import("../src/lib/recursos/excel.mjs");
const { documentoDocx, partesDocx } = await import("../src/lib/recursos/docx.mjs");
const { NOTICIAS } = await import("../src/lib/prospectos/reglas.mjs");
const { GUIAS_RECURSOS, CATEGORIA_RECURSOS } = await import("../src/lib/blog/guiasRecursos.js");
const { deEstatico, jsonLdArticulo } = await import("../src/lib/blog/publico.mjs");

// Misma lista que el backend (modules/recursos/catalogo.js): el formulario manda origen { tipo: "recurso", slug }.
const BACKEND = [
  "plantilla-perfil-de-puesto", "plantilla-descripcion-de-puesto", "plantilla-politica-de-empresa", "plantilla-reglamento-interior-de-trabajo",
  "excel-organigrama-plantilla-de-personal", "excel-matriz-de-competencias", "excel-dnc-plan-de-capacitacion", "excel-scorecard-de-entrevista",
  "excel-presupuesto-anual-de-rh", "excel-encuesta-de-salida", "excel-indicadores-de-rh", "ia-politica", "ia-descripcion-puesto",
];

test("catálogo: slugs únicos, rutas, archivos y la misma lista que el backend", () => {
  const slugs = C.RECURSOS.map((r) => r.slug);
  assert.equal(new Set(slugs).size, slugs.length);
  assert.deepEqual(C.RECURSOS.filter((r) => r.tipo !== "guia" && r.tipo !== "ebook").map((r) => r.slug).sort(), [...BACKEND].sort());
  for (const r of C.RECURSOS) {
    assert.match(r.slug, /^[a-z0-9-]{3,80}$/);
    assert.ok(r.titulo && r.descripcion.length > 30, r.slug);
    if (r.tipo === "guia") assert.equal(r.ruta, `/blog/${r.slug}`);
    else if (r.tipo === "ebook") assert.equal(r.ruta, `/recursos/${r.slug}`);
    else assert.equal(r.ruta, `/blog/recursos/${r.slug}`);
    if (r.archivo) assert.ok(existsSync(new URL(`../public${r.archivo}`, import.meta.url)), `falta ${r.archivo} (corre node scripts/generar-recursos.mjs)`);
    if (r.tipo !== "guia") assert.ok(existsSync(new URL(`../public/og/recursos/${r.slug}.jpg`, import.meta.url)), `falta la og de ${r.slug} (node scripts/social/og.mjs)`);
    if (r.vista) assert.ok(existsSync(new URL(`../public${r.vista}`, import.meta.url)), `falta ${r.vista}`);
    for (const x of [r.guia, r.plantilla, r.generador].filter(Boolean)) assert.ok(C.recursoPorSlug(x), `${r.slug} → ${x}`);
  }
  assert.deepEqual(C.FILTROS.map((f) => f.id), ["todos", "ebook", "guia", "word", "excel", "ia"]);
  assert.equal(C.RECURSOS.filter((r) => r.tipo === "excel").length, 7);
});

test("filtros y buscador sin acentos", () => {
  assert.equal(C.filtrarRecursos(C.RECURSOS, { filtro: "excel" }).length, 7);
  assert.ok(C.filtrarRecursos(C.RECURSOS, { filtro: "ia" }).every((r) => r.tipo === "ia"));
  assert.deepEqual(C.filtrarRecursos(C.RECURSOS.filter((r) => r.tipo !== "ebook"), { buscar: "politica" }).map((r) => r.slug).sort(), ["como-redactar-una-politica-de-empresa", "ia-politica", "plantilla-politica-de-empresa"].sort());
  assert.ok(C.filtrarRecursos(C.RECURSOS, { buscar: "DESCRIPCIÓN puesto" }).length >= 3);
  assert.equal(C.filtrarRecursos(C.RECURSOS, { buscar: "zzz" }).length, 0);
});

test("las plantillas de Excel NO compiten con los módulos de ADAMIA (nombres, palabras clave y hojas)", async () => {
  assert.equal(C.tocaExcluido("Control de asistencia"), "asistencia");
  assert.equal(C.tocaExcluido("Cálculo de nómina e ISR"), "nomina");
  assert.equal(C.tocaExcluido("Checklist de onboarding"), "onboarding");
  assert.equal(C.tocaExcluido("Encuesta NOM-035"), "nom-035");
  assert.equal(C.tocaExcluido("Indicadores de ausentismo"), null, "ausentismo no es «asistencia»");
  for (const r of C.RECURSOS.filter((x) => x.tipo === "excel")) {
    for (const t of [r.slug, r.titulo, r.descripcion, ...(r.palabras_clave ?? []), ...(r.incluye ?? [])]) assert.equal(C.tocaExcluido(t), null, `${r.slug}: «${t}»`);
    const wb = await LIBROS[r.slug]();
    for (const h of wb.worksheets) assert.equal(C.tocaExcluido(h.name), null, `${r.slug} › hoja ${h.name}`);
  }
});

const formulasDe = (wb) => {
  const f = [];
  wb.eachSheet((h) => h.eachRow((fila) => fila.eachCell((c) => { if (c.formula) f.push({ hoja: h.name, ref: c.address, formula: c.formula }); })));
  return f;
};

test("cada Excel se genera, abre con exceljs, trae «Instrucciones», fórmulas sanas, listas, formato condicional y está listo para imprimir", async () => {
  for (const slug of Object.keys(LIBROS)) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(await libroXlsx(slug));
    assert.equal(wb.worksheets[0].name, "Instrucciones", slug);
    const ins = [];
    wb.worksheets[0].eachRow((f) => f.eachCell((c) => ins.push(String(c.value ?? ""))));
    assert.ok(ins.some((t) => t.startsWith("Paso 1")), `${slug}: pasos`);
    assert.ok(ins.includes(NOTA_ADAMIA), `${slug}: nota de ADAMIA`);
    const formulas = formulasDe(wb);
    assert.ok(formulas.length >= 10, `${slug}: ${formulas.length} fórmulas`);
    const hojas = new Set(wb.worksheets.map((h) => h.name));
    for (const { hoja, ref, formula } of formulas) {
      assert.doesNotMatch(formula, /#REF!|undefined|NaN|\[object/, `${slug} ${hoja}!${ref}`);
      assert.equal((formula.match(/\(/g) ?? []).length, (formula.match(/\)/g) ?? []).length, `${slug} ${hoja}!${ref}: paréntesis`);
      for (const m of formula.matchAll(/'([^']+)'!|(?<![A-Za-z_'])([A-Za-zÁÉÍÓÚáéíóúñ]+)!/g)) assert.ok(hojas.has(m[1] ?? m[2]), `${slug} ${hoja}!${ref}: hoja «${m[1] ?? m[2]}» no existe`);
    }
    let validaciones = 0;
    let ejemplos = 0;
    wb.eachSheet((h) => h.eachRow((f) => f.eachCell((c) => { if (c.dataValidation?.type) validaciones++; if (c.value === "EJEMPLO") ejemplos++; })));
    assert.ok(validaciones > 0, `${slug}: listas o validaciones`);
    assert.ok(ejemplos > 0, `${slug}: filas de ejemplo marcadas`);
    const principales = wb.worksheets.filter((h) => h.name !== "Instrucciones" && h.state !== "hidden");
    assert.ok(principales.some((h) => (h.conditionalFormattings ?? []).length > 0), `${slug}: formato condicional`);
    for (const h of principales) assert.equal(h.pageSetup.fitToWidth, 1, `${slug} › ${h.name}: 1 página de ancho`);
    const libro = await (await JSZip.loadAsync(await libroXlsx(slug))).file("xl/workbook.xml").async("string");
    assert.match(libro, /fullCalcOnLoad="1"/, `${slug}: Excel recalcula al abrir`);
  }
});

test("Excel: las fórmulas clave hacen lo que dice la hoja «Instrucciones»", async () => {
  const f = (wb, hoja, ref) => wb.getWorksheet(hoja).getCell(ref).formula;
  const ind = await LIBROS["excel-indicadores-de-rh"]();
  assert.match(f(ind, "Indicadores", "C5"), /'Datos del mes'!D5\/B5/, "rotación = bajas ÷ plantilla promedio");
  assert.match(f(ind, "Indicadores", "E5"), /'Datos del mes'!G5\/\(B5\*'Datos del mes'!F5\)/, "ausentismo");
  const sc = await LIBROS["excel-scorecard-de-entrevista"]();
  assert.match(f(sc, "Scorecard", "E20"), /SUMPRODUCT\(\$D\$9:\$D\$18,E9:E18\)\/5\*100/);
  assert.match(f(sc, "Scorecard", "E21"), /"Avanzar".*"Considerar".*"No avanzar"/);
  const org = await LIBROS["excel-organigrama-plantilla-de-personal"]();
  assert.match(f(org, "Plantilla de personal", "K5"), /I5\*\(1\+N\(J5\)\)/);
  const enc = await LIBROS["excel-encuesta-de-salida"]();
  assert.match(f(enc, "Análisis", "B12"), /COUNTIF\(Respuestas!\$G\$5:\$G\$304,A12\)/);
});

test("plantillas de Word: se generan con su estructura; el XML es válido y escapado", async () => {
  for (const [slug, doc] of Object.entries(PLANTILLAS_WORD)) {
    assert.ok(C.recursoPorSlug(slug)?.tipo === "word", slug);
    const zip = await JSZip.loadAsync(await documentoDocx(doc));
    const xml = await zip.file("word/document.xml").async("string");
    assert.ok(xml.includes(doc.titulo.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")), slug);
    assert.doesNotMatch(xml, /<w:t[^>]*>[^<]*[<>][^<]*<\/w:t>/);
    assert.ok(doc.bloques.some((b) => b.tipo === "nota" && /abogado/.test(b.texto)), `${slug}: aviso de no asesoría`);
  }
  const p = partesDocx({ titulo: "A & <B>", bloques: [{ tipo: "p", texto: "x\u0007y" }] });
  assert.match(p["word/document.xml"], /A &amp; &lt;B&gt;/);
  assert.doesNotMatch(p["word/document.xml"], /\u0007/);
});

// Artículos de la LFT que se citan en Recursos RH, revisados contra el texto de la Cámara de Diputados.
const VERIFICADOS = new Set(["24", "25", "58", "76", "77", "78", "79", "80", "81", "132", "133", "134", "153", "330", "422", "423", "424", "425"]);
test("citas de la LFT: solo artículos de la lista revisada (plantillas, guías y catálogo)", () => {
  const textos = [JSON.stringify(PLANTILLAS_WORD), JSON.stringify(GUIAS_RECURSOS), JSON.stringify(C.RECURSOS), readFileSync(new URL("../src/lib/recursos/excel.mjs", import.meta.url), "utf8")];
  for (const t of textos) {
    for (const m of t.matchAll(/\bart(?:[íi]culo)?s?\.?\s*(\d{1,3})/gi)) assert.ok(VERIFICADOS.has(m[1]), `art. ${m[1]} no está en la lista revisada`);
  }
});

test("guías del blog: categoría Recursos RH, fuentes https, aviso, pasos (HowTo) y migas con Recursos RH", () => {
  assert.equal(GUIAS_RECURSOS.length, 4);
  for (const g of GUIAS_RECURSOS) {
    assert.equal(g.categoria, CATEGORIA_RECURSOS);
    assert.ok(C.recursoPorSlug(g.slug)?.tipo === "guia", g.slug);
    assert.ok(g.fuentes.length && g.fuentes.every((f) => /^https:\/\//.test(f.url)), g.slug);
    assert.ok(g.secciones.length >= 4 && g.faq.length >= 2, g.slug);
    for (const s of g.recursos) assert.ok(C.recursoPorSlug(s), `${g.slug} → ${s}`);
    const a = deEstatico({ ...g, aviso_legal: "x" });
    const ld = jsonLdArticulo(a, { sitio: "https://adamia.com.mx" });
    const migas = ld.find((d) => d["@type"] === "BreadcrumbList").itemListElement;
    assert.deepEqual(migas.map((m) => m.name).slice(0, 3), ["Inicio", "Blog", "Recursos RH"]);
    if (g.pasos) assert.equal(ld.find((d) => d["@type"] === "HowTo").step.length, g.pasos.length);
  }
  const iso = GUIAS_RECURSOS.find((g) => g.slug === "sistema-de-gestion-de-calidad-iso-9001");
  assert.ok(iso.fuentes.every((f) => f.url.startsWith("https://www.iso.org/")));
});

test("formulario de descarga: aviso obligatorio, correo obligatorio y noticias APARTE con el texto de prospectos", () => {
  assert.equal(R.NOTICIAS, NOTICIAS, "mismo texto y versión que el formulario de prospectos");
  const documentos = readFileSync(new URL("../src/lib/legal/documentos.js", import.meta.url), "utf8");
  assert.ok(documentos.includes(NOTICIAS.texto), "el aviso de privacidad menciona la misma casilla");
  assert.deepEqual(R.revisarLead({ nombre: "Ana", correo: "ana@b.mx", aviso: true }), { valido: true, errores: {} });
  assert.deepEqual(Object.keys(R.revisarLead({ nombre: "", correo: "x", aviso: false }).errores).sort(), ["aviso", "correo", "nombre"]);
  const sin = R.cuerpoDescarga({ nombre: " Ana ", correo: "ANA@B.mx ", noticias: false, slug: "plantilla-perfil-de-puesto", avisoVersion: "2026-12-03" });
  assert.deepEqual(sin, { nombre: "Ana", celular: null, correo: "ana@b.mx", origen: { tipo: "recurso", slug: "plantilla-perfil-de-puesto" }, aviso_version: "2026-12-03", acepta_noticias: false });
  const con = R.cuerpoDescarga({ nombre: "Ana", correo: "ana@b.mx", noticias: true, slug: "x", avisoVersion: "2026-12-03" });
  assert.equal(con.noticias_version, NOTICIAS.version);
});

test("Hazlo con IA: cuerpo con trampa, temas y resultados (503 deja la plantilla)", () => {
  const b = R.cuerpoGenerador({ tipo: "politica", datos: { tema: "home_office", empresa: "Acme" }, nombre: "Ana", correo: "a@b.mx", noticias: false, avisoVersion: "2026-12-03" });
  assert.equal(b.sitio_web, "");
  assert.equal(b.origen, undefined, "el backend fija el origen del generador");
  assert.deepEqual(R.TEMAS_POLITICA.map((t) => t.id), ["asistencia", "vacaciones", "celular", "home_office", "vestimenta"]);
  assert.equal(R.resultadoGenerador(200, { documento: { titulo: "x" } }).tipo, "ok");
  assert.deepEqual(R.resultadoGenerador(503, { error: "No disponible", plantilla: "/descargas/recursos/plantilla-politica-de-empresa.docx" }), { tipo: "sin_ia", texto: "No disponible", plantilla: "/descargas/recursos/plantilla-politica-de-empresa.docx" });
  assert.equal(R.resultadoGenerador(429).tipo, "limite");
  assert.equal(R.resultadoGenerador(422).tipo, "rechazo");
  assert.equal(R.resultadoGenerador(0).tipo, "error");
  assert.equal(R.archivoDocx("Política de home office"), "politica-de-home-office.docx");
});

test("Gente que Suma público: enlaces de confirmar y de encuesta, y sus mensajes", () => {
  assert.ok(R.tokenConfirmarValido("c.16.5ab.abcdefghijABCDEFGHIJ_-"));
  assert.ok(!R.tokenConfirmarValido("e.16.5ab.abcdefghijABCDEFGHIJ_-"));
  assert.ok(R.tokenEncuestaValido("e.7.16.abcdefghijABCDEFGHIJ_-"));
  assert.equal(R.resultadoConfirmar(200, { ok: true, ya_estaba: false }).tipo, "listo");
  assert.equal(R.resultadoConfirmar(200, { ok: true, ya_estaba: true }).tipo, "ya");
  assert.equal(R.resultadoConfirmar(409, {}).tipo, "baja");
  assert.equal(R.resultadoConfirmar(410, {}).tipo, "vencido");
  assert.equal(R.resultadoConfirmar(404, {}).tipo, "invalido");
  assert.equal(R.resultadoEncuesta(200, { ok: true, elegida: "App" }).elegida, "App");
  assert.equal(R.resultadoEncuesta(404, {}).tipo, "invalido");
});

// (16/12/2026) La imagen para compartir lleva ?v= con el sha256 real del .jpg (si se regenera, cambia y las redes la
// vuelven a pedir). Si falla: pon el valor indicado en src/lib/recursos/og-versiones.json.
test("og:image de recursos con ?v= del archivo real", async () => {
  const { createHash } = await import("node:crypto");
  const { readdirSync } = await import("node:fs");
  const { ogDeRecurso } = await import("../src/lib/recursos/catalogo.mjs");
  const versiones = JSON.parse(readFileSync(new URL("../src/lib/recursos/og-versiones.json", import.meta.url), "utf8"));
  const dir = new URL("../public/og/recursos/", import.meta.url);
  const jpgs = readdirSync(dir).filter((f) => f.endsWith(".jpg"));
  assert.ok(jpgs.length > 0);
  for (const f of jpgs) {
    const slug = f.replace(/\.jpg$/, "");
    const real = createHash("sha256").update(readFileSync(new URL(f, dir))).digest("hex").slice(0, 8);
    assert.equal(versiones[slug], real, `${slug}: cambió la imagen; pon "${real}" en og-versiones.json`);
    assert.equal(ogDeRecurso(slug), `/og/recursos/${slug}.jpg?v=${real}`);
  }
});
