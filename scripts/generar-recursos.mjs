// Genera los archivos descargables de /blog/recursos (05/12/2026, docs/marketing-rh.md):
//   public/descargas/recursos/<slug>.docx  (src/lib/recursos/plantillas.mjs + docx.mjs)
//   public/descargas/recursos/<slug>.xlsx  (src/lib/recursos/excel.mjs, exceljs)
// Opcional, en una máquina con LibreOffice y Playwright:
//   --revisar   recalcula cada Excel con LibreOffice (sin pantalla) y falla si alguna fórmula da error (#¡REF!, #¡DIV/0!…)
//   --vistas    además guarda la vista previa de cada Excel en public/recursos/vistas/<slug>.png (lo que ve la tarjeta)
// Uso: node scripts/generar-recursos.mjs [--revisar] [--vistas]
// Los archivos se versionan en el repositorio (son estáticos); vuelve a correrlo cuando cambie una plantilla.
import { mkdirSync, writeFileSync, readFileSync, mkdtempSync, rmSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { documentoDocx } from "../src/lib/recursos/docx.mjs";
import { PLANTILLAS_WORD } from "../src/lib/recursos/plantillas.mjs";
import { LIBROS, libroXlsx } from "../src/lib/recursos/excel.mjs";
import { recursoPorSlug } from "../src/lib/recursos/catalogo.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SALIDA = path.join(REPO, "public/descargas/recursos");
const VISTAS = path.join(REPO, "public/recursos/vistas");
const args = new Set(process.argv.slice(2));

mkdirSync(SALIDA, { recursive: true });
for (const [slug, doc] of Object.entries(PLANTILLAS_WORD)) {
  writeFileSync(path.join(SALIDA, `${slug}.docx`), await documentoDocx(doc));
  console.log(`✓ ${slug}.docx`);
}
for (const slug of Object.keys(LIBROS)) {
  writeFileSync(path.join(SALIDA, `${slug}.xlsx`), await libroXlsx(slug));
  console.log(`✓ ${slug}.xlsx`);
}

if (args.has("--revisar") || args.has("--vistas")) {
  const { default: ExcelJS } = await import("exceljs");
  const tmp = mkdtempSync(path.join(os.tmpdir(), "recursos-"));
  const errores = [];
  const recalculados = {};
  for (const slug of Object.keys(LIBROS)) {
    // LibreOffice abre el .xlsx, recalcula todo y lo vuelve a guardar con los valores.
    execFileSync("soffice", ["--headless", "--calc", "--convert-to", "xlsx:Calc MS Excel 2007 XML", "--outdir", tmp, path.join(SALIDA, `${slug}.xlsx`)], { stdio: "ignore", timeout: 120000 });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(readFileSync(path.join(tmp, `${slug}.xlsx`)));
    recalculados[slug] = wb;
    let formulas = 0;
    wb.eachSheet((h) => h.eachRow((fila) => fila.eachCell((c) => {
      if (c.formula || c.sharedFormula) formulas++;
      const v = c.result ?? c.value;
      const err = v && typeof v === "object" && v.error ? v.error : typeof v === "string" && /^#(REF|DIV\/0|NAME|VALUE|N\/A|NUM|NULL)[!?]?/.test(v) ? v : null;
      if (err) errores.push(`${slug} › ${h.name}!${c.address}: ${err}`);
    })));
    console.log(`  ${slug}: ${formulas} fórmulas recalculadas con LibreOffice`);
  }
  if (errores.length) {
    console.error(`✗ Fórmulas con error:\n${errores.slice(0, 40).join("\n")}`);
    process.exitCode = 1;
  } else console.log("✓ Ninguna fórmula da error.");

  if (args.has("--vistas")) {
    const { renderizarVista } = await import("./lib/vista-excel.mjs");
    mkdirSync(VISTAS, { recursive: true });
    const { createRequire } = await import("node:module");
    const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
    const navegador = await chromium.launch();
    const pagina = await navegador.newPage({ viewport: { width: 1200, height: 675 }, deviceScaleFactor: 1 });
    for (const [slug, wb] of Object.entries(recalculados)) {
      await pagina.setContent(renderizarVista(wb, recursoPorSlug(slug)?.titulo ?? slug));
      await pagina.screenshot({ path: path.join(VISTAS, `${slug}.png`), clip: { x: 0, y: 0, width: 1200, height: 675 } });
      console.log(`✓ vista ${slug}.png`);
    }
    await navegador.close();
  }
  if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
}
