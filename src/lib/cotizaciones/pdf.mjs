// (12/12/2026) PDF de la cotización (estilo corporativo tipo Conversa) en el NAVEGADOR con jsPDF. Devuelve el dataURI
// base64 que se manda al backend para adjuntarlo al correo. Reusa el tema de marca de ADAMIA (fuente, logo, colores).
import { applyAdamiaFont, loadAdamiaLogo, ADAMIA, dibujarLogoAdamia } from "@/lib/pdfAdamiaTheme";
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo } from "../cargaSegura.mjs";

const money = (n, moneda = "MXN") => `$${Number(n || 0).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fechaLarga = (d) => new Date(d).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });

const GRIS = [100, 116, 139];
const GRIS2 = [148, 163, 184];
const TINTA = [15, 23, 42];
const LINEA = [226, 232, 240];
const VERDE = [22, 163, 74];

/**
 * @param {object} p
 * @param {object} p.emisor  { nombre, telefono, correo, sitio, rfc, direccion, color, banco, politicas }
 * @param {object} p.cotizacion  { folio, fecha, vence, pago_titulo, cliente{nombre,empresa,correo,telefono}, asesor,
 *                                 conceptos[{concepto,descripcion,cantidad,precio,descuento,importe}], subtotal, descuento, iva, total, moneda }
 * @returns {Promise<string>} dataURI (data:application/pdf;base64,...)
 */
export async function generarPdfCotizacion({ emisor, cotizacion }) {
  const { jsPDF } = await cargarCodigo(() => import("jspdf"), { que: "el PDF" });
  const doc = new jsPDF({ unit: "mm", format: "letter" });
  const font = (await applyAdamiaFont(doc)) ? "Poppins" : "helvetica";
  const logo = await loadAdamiaLogo().catch(() => null);

  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();
  const M = 18;
  const acc = hexToRgb(emisor?.color) || ADAMIA.blue;
  const c = cotizacion;
  const moneda = c.moneda || emisor?.banco?.moneda || "MXN";

  // Barra superior de acento
  doc.setFillColor(...acc); doc.rect(0, 0, W, 2.6, "F");

  let y = 16;
  // Logo + datos del emisor (izquierda)
  dibujarLogoAdamia(doc, logo, M, y - 2, 9, font);
  doc.setFont(font, "bold"); doc.setFontSize(13); doc.setTextColor(...TINTA);
  doc.text(emisor?.nombre || "ADAMIA", M, y + 12);
  doc.setFont(font, "normal"); doc.setFontSize(8); doc.setTextColor(...GRIS);
  const meta = [
    [emisor?.telefono, emisor?.correo].filter(Boolean).join("  ·  "),
    emisor?.direccion,
    emisor?.rfc ? `RFC: ${emisor.rfc}` : "",
    emisor?.sitio,
  ].filter(Boolean);
  meta.forEach((t, i) => doc.text(String(t), M, y + 17 + i * 4));

  // Encabezado derecho
  const R = W - M;
  doc.setFont(font, "normal"); doc.setFontSize(7.5); doc.setTextColor(...GRIS2);
  doc.text("NUEVA COTIZACIÓN", R, y, { align: "right" });
  doc.setFont(font, "bold"); doc.setFontSize(20); doc.setTextColor(...TINTA);
  doc.text("Cotización", R, y + 8, { align: "right" });
  doc.setFont(font, "normal"); doc.setFontSize(8.5); doc.setTextColor(...GRIS);
  doc.text(fechaLarga(c.fecha || new Date()), R, y + 14, { align: "right" });
  if (c.vence) doc.text(`Vence: ${fechaLarga(c.vence)}`, R, y + 18.5, { align: "right" });
  if (c.folio) doc.text(String(c.folio), R, y + 23, { align: "right" });

  y += 17 + meta.length * 4 + 4;
  hair(doc, M, R, y); y += 8;

  // Cliente / Asesor
  doc.setFont(font, "normal"); doc.setFontSize(7.5); doc.setTextColor(...GRIS2);
  doc.text("CLIENTE", M, y); doc.text("ASESOR", R, y, { align: "right" });
  doc.setFont(font, "bold"); doc.setFontSize(11); doc.setTextColor(...TINTA);
  doc.text(c.cliente?.empresa || c.cliente?.nombre || "—", M, y + 6);
  doc.text(c.asesor || emisor?.nombre || "—", R, y + 6, { align: "right" });
  if (c.cliente?.empresa && c.cliente?.nombre) {
    doc.setFont(font, "normal"); doc.setFontSize(8.5); doc.setTextColor(...GRIS);
    doc.text([c.cliente.nombre, c.cliente.correo].filter(Boolean).join(" · "), M, y + 11);
  }
  y += 16; hair(doc, M, R, y); y += 8;

  // Etiqueta pago + nº conceptos
  doc.setFont(font, "bold"); doc.setFontSize(10); doc.setTextColor(...acc);
  doc.text(c.pago_titulo || "Cotización", M, y);
  doc.setFont(font, "normal"); doc.setFontSize(8.5); doc.setTextColor(...GRIS);
  doc.text(`${(c.conceptos || []).length} ${(c.conceptos || []).length === 1 ? "concepto" : "conceptos"}`, R, y, { align: "right" });
  y += 6;

  // Columnas de la tabla
  const colCant = R - 78, colPrecio = R - 54, colDesc = R - 28, colTot = R;
  doc.setFont(font, "bold"); doc.setFontSize(7.5); doc.setTextColor(...GRIS2);
  doc.text("DESCRIPCIÓN", M, y);
  doc.text("CANT.", colCant, y, { align: "right" });
  doc.text("PRECIO", colPrecio, y, { align: "right" });
  doc.text("DESC.", colDesc, y, { align: "right" });
  doc.text("TOTAL", colTot, y, { align: "right" });
  y += 2.5; doc.setDrawColor(...LINEA); doc.setLineWidth(0.2); doc.line(M, y, R, y); y += 5;

  for (const it of (c.conceptos || [])) {
    const nombreLines = doc.splitTextToSize(String(it.concepto || ""), colCant - M - 4);
    const descLines = it.descripcion ? doc.splitTextToSize(String(it.descripcion), colCant - M - 4) : [];
    const rowH = 4.6 + nombreLines.length * 4.4 + descLines.length * 3.6;
    if (y + rowH > H - 50) { doc.addPage(); doc.setFillColor(...acc); doc.rect(0, 0, W, 2.6, "F"); y = 20; }
    doc.setFont(font, "bold"); doc.setFontSize(9.5); doc.setTextColor(...TINTA);
    doc.text(nombreLines, M, y);
    let yy = y + nombreLines.length * 4.4;
    if (descLines.length) { doc.setFont(font, "normal"); doc.setFontSize(8); doc.setTextColor(...GRIS); doc.text(descLines, M, yy); yy += descLines.length * 3.6; }
    const yMid = y - 0.5;
    doc.setFont(font, "normal"); doc.setFontSize(9.5); doc.setTextColor(...TINTA);
    doc.text(String(it.cantidad ?? ""), colCant, yMid, { align: "right" });
    doc.text(money(it.precio, moneda), colPrecio, yMid, { align: "right" });
    if (Number(it.descuento) > 0) { doc.setTextColor(...VERDE); doc.text(`-${money(it.descuento, moneda)}`, colDesc, yMid, { align: "right" }); doc.setTextColor(...TINTA); }
    else doc.text("–", colDesc, yMid, { align: "right" });
    doc.setFont(font, "bold"); doc.text(money(it.importe, moneda), colTot, yMid, { align: "right" });
    y = Math.max(yy, yMid + 5) + 3;
    doc.setDrawColor(...[241, 245, 249]); doc.line(M, y - 2.5, R, y - 2.5);
  }

  // Totales (derecha)
  y += 4;
  const tx = R - 70;
  const linea = (lbl, val, { color = GRIS, bold = false } = {}) => {
    doc.setFont(font, bold ? "bold" : "normal"); doc.setFontSize(bold ? 12 : 9.5);
    doc.setTextColor(...GRIS); doc.text(lbl, tx, y);
    doc.setTextColor(...color); doc.text(val, R, y, { align: "right" }); y += bold ? 0 : 5.5;
  };
  linea("Subtotal", money(c.subtotal, moneda));
  if (Number(c.descuento) > 0) linea("Descuento", `-${money(c.descuento, moneda)}`, { color: VERDE });
  if (Number(c.iva) > 0) linea("IVA (16%)", money(c.iva, moneda));
  y += 2; doc.setDrawColor(...acc); doc.setLineWidth(0.5); doc.line(tx, y, R, y); y += 7;
  doc.setFont(font, "bold"); doc.setFontSize(13); doc.setTextColor(...TINTA);
  doc.text("Total", tx, y); doc.text(money(c.total, moneda), R, y, { align: "right" }); y += 12;

  // Datos bancarios
  const bk = emisor?.banco || {};
  if (bk.banco || bk.clabe || bk.cuenta) {
    if (y > H - 55) { doc.addPage(); doc.setFillColor(...acc); doc.rect(0, 0, W, 2.6, "F"); y = 20; }
    doc.setFont(font, "normal"); doc.setFontSize(7.5); doc.setTextColor(...GRIS2); doc.text("DATOS BANCARIOS", M, y); y += 3;
    doc.setDrawColor(...LINEA); doc.setLineWidth(0.3); doc.roundedRect(M, y, R - M, 24, 2.5, 2.5, "S");
    doc.setFont(font, "bold"); doc.setFontSize(10.5); doc.setTextColor(...TINTA); doc.text(bk.banco || "—", M + 5, y + 7);
    doc.setFont(font, "normal"); doc.setFontSize(7.5); doc.setTextColor(...GRIS); doc.text(bk.moneda || "MXN", R - 5, y + 6, { align: "right" });
    doc.setFontSize(8.5); doc.setTextColor(...GRIS);
    const bl = [bk.titular ? `Titular: ${bk.titular}` : "", bk.clabe ? `CLABE: ${bk.clabe}` : "", bk.cuenta ? `No. Cuenta: ${bk.cuenta}` : ""].filter(Boolean);
    bl.forEach((t, i) => doc.text(t, M + 5, y + 12.5 + i * 4));
    y += 30;
  }

  // Página de términos y políticas
  const pol = (emisor?.politicas || []).filter((p) => p && (p.titulo || (p.puntos || []).length));
  if (pol.length) {
    doc.addPage(); doc.setFillColor(...acc); doc.rect(0, 0, W, 2.6, "F");
    let py = 20;
    doc.setFont(font, "bold"); doc.setFontSize(9); doc.setTextColor(...acc);
    doc.text("TÉRMINOS Y CONDICIONES", M, py); py += 3;
    doc.setDrawColor(...acc); doc.setLineWidth(0.8); doc.line(M, py, M, py + 2); py += 6;
    for (const sec of pol) {
      if (py > H - 30) { doc.addPage(); doc.setFillColor(...acc); doc.rect(0, 0, W, 2.6, "F"); py = 20; }
      doc.setFont(font, "bold"); doc.setFontSize(10); doc.setTextColor(...TINTA); doc.text(sec.titulo || "", M + 3, py); py += 5;
      doc.setFont(font, "normal"); doc.setFontSize(8.5); doc.setTextColor(...GRIS);
      for (const punto of (sec.puntos || [])) {
        const lines = doc.splitTextToSize(`–  ${punto}`, R - M - 6);
        if (py + lines.length * 4 > H - 20) { doc.addPage(); doc.setFillColor(...acc); doc.rect(0, 0, W, 2.6, "F"); py = 20; }
        doc.text(lines, M + 6, py); py += lines.length * 4 + 1.5;
      }
      py += 3;
    }
  }

  return doc.output("datauristring");
}

function hair(doc, x1, x2, y) { doc.setDrawColor(...LINEA); doc.setLineWidth(0.3); doc.line(x1, y, x2, y); }
function hexToRgb(hex) {
  const m = /^#([0-9a-f]{6})$/i.exec(String(hex || ""));
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
