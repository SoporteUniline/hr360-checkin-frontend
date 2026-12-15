// Vista previa (HTML) de una plantilla de Excel YA recalculada (scripts/generar-recursos.mjs --vistas): la hoja principal
// (la primera después de «Instrucciones»), con letras de columna, números de fila, colores de las celdas, celdas
// combinadas y las pestañas abajo. Se captura con Playwright a 1200×675 para la tarjeta de /blog/recursos.
const esc = (t) => String(t ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const letra = (n) => { let s = ""; for (let x = n; x > 0; x = Math.floor((x - 1) / 26)) s = String.fromCharCode(65 + ((x - 1) % 26)) + s; return s; };
const argb = (c) => (c?.argb ? `#${c.argb.slice(2)}` : null);

function valorTexto(celda) {
  let v = celda.result !== undefined ? celda.result : celda.value;
  if (v && typeof v === "object") {
    if (v instanceof Date) return `${String(v.getUTCDate()).padStart(2, "0")}/${String(v.getUTCMonth() + 1).padStart(2, "0")}/${v.getUTCFullYear()}`;
    if ("result" in v) v = v.result;
    else if (v.richText) return v.richText.map((r) => r.text).join("");
    else if (v.text) return v.text;
    else if (v.formula) return "";
  }
  if (v === null || v === undefined) return "";
  if (typeof v === "number") {
    const f = String(celda.numFmt ?? "");
    if (f.includes("%")) return `${(v * 100).toFixed(f.includes(".0") ? 1 : 0)}%`;
    if (f.includes("$")) return `$${v.toLocaleString("es-MX", { minimumFractionDigits: f.includes(".00") ? 2 : 0, maximumFractionDigits: f.includes(".00") ? 2 : 0 })}`;
    return Number.isInteger(v) ? String(v) : v.toFixed(1);
  }
  return String(v);
}

export function renderizarVista(wb, titulo, { filas = 22, columnas = 12 } = {}) {
  const hojas = wb.worksheets.filter((h) => h.state !== "hidden" && h.state !== "veryHidden");
  const h = hojas.find((x) => x.name !== "Instrucciones") ?? hojas[0];
  const tapadas = new Set();
  const spans = new Map();
  for (const rango of Object.keys(h._merges ?? {})) {
    const m = h._merges[rango].model ?? h._merges[rango];
    const { top, left, bottom, right } = m;
    if (!top) continue;
    spans.set(`${top}:${left}`, { rs: Math.min(bottom, filas) - top + 1, cs: Math.min(right, columnas) - left + 1 });
    for (let r = top; r <= bottom; r++) for (let c = left; c <= right; c++) if (r !== top || c !== left) tapadas.add(`${r}:${c}`);
  }
  const anchos = Array.from({ length: columnas }, (_, i) => Math.round(Math.max(4, Math.min(h.getColumn(i + 1).width ?? 9, 30)) * 7.2));
  let html = `<tr><th class="esq"></th>${anchos.map((w, i) => `<th style="width:${w}px">${letra(i + 1)}</th>`).join("")}</tr>`;
  for (let r = 1; r <= filas; r++) {
    const fila = h.getRow(r);
    html += `<tr style="height:${Math.max(20, Math.min((fila.height ?? 18) * 1.15, 40))}px"><th>${r}</th>`;
    for (let c = 1; c <= columnas; c++) {
      if (tapadas.has(`${r}:${c}`)) continue;
      const celda = fila.getCell(c);
      const s = spans.get(`${r}:${c}`);
      const fondo = celda.fill?.fgColor ? argb(celda.fill.fgColor) : null;
      const color = argb(celda.font?.color);
      const estilo = [fondo ? `background:${fondo}` : "", color ? `color:${color}` : "", celda.font?.bold ? "font-weight:700" : "", celda.font?.italic ? "font-style:italic" : "", celda.font?.size ? `font-size:${Math.min(celda.font.size, 16)}px` : "", celda.alignment?.horizontal === "center" ? "text-align:center" : "", celda.border?.top ? "border:1px solid #d5dbe7" : ""].filter(Boolean).join(";");
      html += `<td${s ? ` rowspan="${s.rs}" colspan="${s.cs}"` : ""} style="${estilo}">${esc(valorTexto(celda))}</td>`;
    }
    html += "</tr>";
  }
  const pestanas = hojas.map((x) => `<span class="${x === h ? "on" : ""}">${esc(x.name)}</span>`).join("");
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><style>
    *{box-sizing:border-box} body{margin:0;width:1200px;height:675px;overflow:hidden;background:#fff;font:12px/1.25 Calibri,"Segoe UI",Arial,sans-serif;color:#0b1033}
    .barra{height:34px;background:#1d6f42;color:#fff;display:flex;align-items:center;gap:10px;padding:0 14px;font:600 13px "Segoe UI",Arial,sans-serif}
    .barra b{background:#fff;color:#1d6f42;border-radius:4px;padding:2px 6px;font-size:11px}
    .barra .a{margin-left:auto;background:#2c56e8;border-radius:999px;padding:3px 10px;font-size:11px}
    .hoja{height:603px;overflow:hidden} table{border-collapse:collapse;table-layout:fixed}
    th{background:#f3f4f6;color:#6b7280;font-weight:400;border:1px solid #e5e7eb;font-size:11px;padding:0 4px;text-align:center;min-width:34px}
    td{border:1px solid #eef0f4;padding:2px 5px;white-space:pre-line;overflow:hidden;vertical-align:middle}
    .pest{height:38px;border-top:1px solid #d1d5db;background:#f9fafb;display:flex;gap:2px;padding:0 10px;align-items:stretch;font:12px "Segoe UI",Arial,sans-serif}
    .pest span{padding:10px 14px;color:#4b5563} .pest .on{background:#fff;color:#1d6f42;font-weight:700;border-bottom:3px solid #1d6f42}
  </style></head><body><div class="barra"><b>X</b>${esc(titulo)} · Excel<span class="a">ADAMIA · Recursos RH</span></div><div class="hoja"><table>${html}</table></div><div class="pest">${pestanas}</div></body></html>`;
}
