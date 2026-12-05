// Ebooks para anuncios (05/12/2026, docs/marketing-rh.md): catálogo ↔ archivos, páginas y peso REALES del PDF, UTM del
// anuncio (lectura, sesión), cuerpo del formulario (origen ebook, noticias aparte) y la misma lista que el backend.
// node --test scripts/test-ebooks.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { EBOOKS, ebookPorSlug, rutaEbook, pesoTexto, utmDe, utmFinal, cuerpoEbook, EMPLEADOS } from "../src/lib/ebooks/catalogo.mjs";
import { contarPaginasPdf, infoEbook } from "../src/lib/ebooks/pdf.mjs";
import { NOTICIAS } from "../src/lib/prospectos/reglas.mjs";

const PUBLICO = fileURLToPath(new URL("../public", import.meta.url));
// Misma lista que el backend (modules/recursos/ebooks.js).
const BACKEND = ["ley-2027", "vacaciones-dignas", "aguinaldo-ptu", "nom-035", "horas-extra-2027", "calendario-2027", "ley-silla", "contratar-sin-errores", "despidos-y-bajas", "expediente-laboral", "primer-ano-en-rh"];

test("catálogo: slugs únicos, misma lista que el backend, archivos que existen y textos completos", () => {
  assert.deepEqual(EBOOKS.map((e) => e.slug).sort(), [...BACKEND].sort());
  assert.equal(new Set(EBOOKS.map((e) => e.slug)).size, EBOOKS.length);
  for (const e of EBOOKS) {
    assert.match(e.slug, /^[a-z0-9-]{3,60}$/);
    assert.equal(rutaEbook(e), `/recursos/${e.slug}`);
    assert.ok(e.titulo && e.titulo_seo.length <= 75 && e.descripcion.length >= 80 && e.descripcion.length <= 220, e.slug);
    assert.ok(e.bullets.length >= 3 && e.bullets.length <= 5, `${e.slug}: 3 a 5 viñetas`);
    for (const [k, ruta] of Object.entries(e.archivos)) assert.ok(existsSync(`${PUBLICO}${ruta}`), `${e.slug}: falta ${k} (${ruta})`);
    assert.equal(e.archivos.pdf, `/descargas/ebooks/${e.slug}/adamia-${e.slug}.pdf`);
    assert.ok(ebookPorSlug(e.slug));
    if (e.excel) assert.equal(e.archivos.xlsx, `/descargas/ebooks/${e.slug}/${e.excel.archivo}`);
  }
  assert.equal(ebookPorSlug("no-existe"), null);
});

test("cada carpeta de public/descargas/ebooks tiene su entrada en el catálogo (o está en la lista de pendientes)", async () => {
  const { readdirSync } = await import("node:fs");
  const carpetas = readdirSync(`${PUBLICO}/descargas/ebooks`, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  for (const c of carpetas) assert.ok(ebookPorSlug(c), `falta en el catálogo: ${c}`);
});

test("páginas y peso del catálogo = los reales del PDF", () => {
  for (const e of EBOOKS) {
    const buf = readFileSync(`${PUBLICO}${e.archivos.pdf}`);
    assert.equal(buf.subarray(0, 5).toString(), "%PDF-", `${e.slug}: es un PDF`);
    const real = infoEbook(e, { publico: PUBLICO });
    assert.deepEqual(real, { paginas: e.paginas, peso_bytes: e.peso_bytes }, `${e.slug}: actualiza paginas/peso_bytes en el catálogo`);
    assert.equal(contarPaginasPdf(buf), e.paginas);
  }
  assert.equal(contarPaginasPdf(Buffer.from("<< /Type /Pages /Kids [] /Count 3 >> << /Type /Pages /Count 12 >>")), 12);
  assert.equal(pesoTexto(1040918), "1.0 MB");
  assert.equal(pesoTexto(350000), "342 KB");
});

test("UTM: se leen de la URL (solo valores válidos) y, si no vienen, se usan las de la sesión", () => {
  assert.deepEqual(utmDe("?utm_source=meta&utm_medium=paid&utm_campaign=ley2027"), { utm_source: "meta", utm_medium: "paid", utm_campaign: "ley2027" });
  for (const fuente of ["google", "linkedin", "whatsapp"]) assert.equal(utmDe(`?utm_source=${fuente}`).utm_source, fuente);
  assert.deepEqual(utmDe("?utm_source=<script>&utm_content=anuncio_1&otro=x"), { utm_content: "anuncio_1" });
  assert.deepEqual(utmDe(""), {});
  assert.deepEqual(utmFinal({}, { utm_source: "meta", malo: "x" }), { utm_source: "meta" });
  assert.deepEqual(utmFinal({ utm_source: "google" }, { utm_source: "meta" }), { utm_source: "google" });
});

test("formulario: origen ebook con UTM, WhatsApp y empleados opcionales, noticias aparte (la descarga no depende de ella)", () => {
  const sin = cuerpoEbook({ nombre: " Ana ", correo: "ANA@B.mx", noticias: false, slug: "ley-2027", utm: { utm_source: "meta" }, avisoVersion: "2026-12-03", noticiasVersion: NOTICIAS.version });
  assert.deepEqual(sin, { nombre: "Ana", celular: null, correo: "ana@b.mx", origen: { tipo: "ebook", slug: "ley-2027", utm_source: "meta" }, aviso_version: "2026-12-03", acepta_noticias: false });
  const con = cuerpoEbook({ nombre: "Ana", correo: "a@b.mx", celular: "+523312345678", empleados: "11-50", noticias: true, slug: "ley-2027", avisoVersion: "2026-12-03", noticiasVersion: NOTICIAS.version });
  assert.deepEqual([con.celular, con.empleados, con.acepta_noticias, con.noticias_version], ["+523312345678", "11-50", true, NOTICIAS.version]);
  assert.equal(cuerpoEbook({ nombre: "A", correo: "a@b.mx", empleados: "mil", slug: "x" }).empleados, undefined);
  assert.deepEqual(EMPLEADOS, ["1-10", "11-50", "51-200", "201+"]);
});
