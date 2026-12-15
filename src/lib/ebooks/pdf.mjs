// Páginas y peso REALES de un ebook (solo servidor/compilación y pruebas): lee el PDF de public/. El número de páginas
// es el /Count más grande de los nodos /Type /Pages (el árbol raíz). Si no se puede leer, regresa los del catálogo.
import { readFileSync, statSync } from "node:fs";
import path from "node:path";

export function contarPaginasPdf(buffer) {
  const texto = buffer.toString("latin1");
  let max = 0;
  for (const m of texto.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)|\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)) max = Math.max(max, Number(m[1] ?? m[2]));
  if (max) return max;
  return (texto.match(/\/Type\s*\/Page\b(?!s)/g) ?? []).length;
}

export function infoEbook(e, { publico = path.join(process.cwd(), "public") } = {}) {
  try {
    const ruta = path.join(publico, e.archivos.pdf);
    return { paginas: contarPaginasPdf(readFileSync(ruta)) || e.paginas, peso_bytes: statSync(ruta).size };
  } catch {
    return { paginas: e.paginas, peso_bytes: e.peso_bytes };
  }
}
