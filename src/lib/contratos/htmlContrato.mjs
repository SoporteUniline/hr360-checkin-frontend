// HTML del contrato en el navegador (27/11/2026). El texto lo arma y lo congela el servidor (que ya quita scripts y
// manejadores); aquí se vuelve a limpiar antes de pintarlo (defensa en profundidad, misma regla que el backend
// limpiarHtml) y se resaltan las variables en el editor de plantillas. Puro; lo prueba scripts/test-contratos.mjs.
import { ETIQUETA_VARIABLE } from "./variablesContrato.mjs";

// (05/12/2026, auditoría de entradas) Más casos: manejadores pegados a «/» o a una comilla (<img/onerror=…>), svg/math
// (llevan sus propios manejadores), base/meta/link/form, y javascript:/vbscript:/data: escritos con entidades o espacios
// (jav&#x61;script:). Sigue sin tocar estilos, tablas ni el formato del documento.
const ESQUEMA_PELIGROSO = /^(javascript|vbscript|data):/;
function urlPeligrosa(valor) {
  const decodificado = String(valor ?? "")
    .replace(/&#x([0-9a-f]+);?/gi, (_, h) => String.fromCodePoint(Number.parseInt(h, 16) || 32))
    .replace(/&#(\d+);?/g, (_, d) => String.fromCodePoint(Number(d) || 32))
    .replace(/&colon;/gi, ":").replace(/&tab;|&newline;/gi, "")
    // eslint-disable-next-line no-control-regex -- quitar espacios y caracteres de control es el propósito
    .replace(/[\s\u0000-\u001f]+/g, "")
    .toLowerCase();
  return ESQUEMA_PELIGROSO.test(decodificado) && !decodificado.startsWith("data:image/");
}

export function limpiarHtmlContrato(html) {
  return String(html ?? "")
    .replace(/<\s*(script|style|iframe|object|embed|svg|math|template|noscript)\b[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/<\s*\/?\s*(script|iframe|object|embed|svg|math|template|noscript|base|meta|link|form|frame|frameset)\b[^>]*>/gi, "")
    .replace(/([\s/"'])on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "$1")
    .replace(/((?:xlink:)?href|src|action|formaction|background|poster)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/gi,
      (todo, atributo, _v, doble, simple, suelto) => (urlPeligrosa(doble ?? simple ?? suelto) ? `${atributo}="#"` : todo));
}

const escapar = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Vista previa del editor: cada {{variable}} como una pastilla azul con su nombre en palabras. */
export function resaltarVariables(html) {
  return limpiarHtmlContrato(html).replace(/\{\{\s*([a-z_]+\.[a-z_]+)\s*\}\}/gi, (_, clave) => {
    const etiqueta = ETIQUETA_VARIABLE.get(clave.toLowerCase());
    return `<span data-variable="${escapar(clave)}" style="background:#EEF2FF;color:#1E40C4;border-radius:6px;padding:0 4px;font-family:'Plus Jakarta Sans',system-ui,sans-serif;font-size:0.9em;">${escapar(etiqueta ?? clave)}</span>`;
  });
}

/** Variables {{…}} que usa un texto (en orden, sin repetir). */
export function variablesUsadas(html) {
  return [...new Set([...String(html ?? "").matchAll(/\{\{\s*([a-z_]+\.[a-z_]+)\s*\}\}/gi)].map((m) => m[1].toLowerCase()))];
}
