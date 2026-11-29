// (29/11/2026) Texto de cada página de un PDF (pdfjs-dist, ya es dependencia del proyecto), para comparar lo que exporta
// una pantalla contra lo que exportaba antes sin depender de los bytes (fecha de creación e id del archivo).
import { createRequire } from "node:module";

export async function textoPdf(bytes, repo = process.cwd()) {
  const require = createRequire(repo + "/package.json");
  const pdfjs = await import(require.resolve("pdfjs-dist/legacy/build/pdf.mjs"));
  const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes), useSystemFonts: false, isEvalSupported: false, verbosity: 0 }).promise;
  const paginas = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const contenido = await (await doc.getPage(i)).getTextContent();
    paginas.push(contenido.items.map((t) => t.str).join(" ").replace(/\s+/g, " ").trim());
  }
  await doc.destroy();
  return paginas;
}
