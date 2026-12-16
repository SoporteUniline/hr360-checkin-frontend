// «Presentación ADAMIA» en PDF (15/12/2026, docs/propuesta-adamia.md): 11 páginas horizontales 16:9 (960 × 540 pt)
// armadas con jsPDF desde el modelo de modelo.mjs. El texto va como TEXTO (vectorial, nítido a cualquier zoom y
// seleccionable) con Outfit y Plus Jakarta Sans incrustadas (TTF estáticos de public/fonts); cajas y sombras son
// vectoriales y las fotos van como JPEG ya recortado y comprimido (imagenes.mjs). Las esquinas redondeadas de las
// ventanas y teléfonos se recortan con trazos de recorte del PDF. Corre igual en el navegador y en Node (pruebas).
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo } from "../cargaSegura.mjs";
export const K = 0.75; // 1 px de la lámina = 0.75 pt (1280 px → 960 pt)

export const FUENTES_PDF = Object.freeze([
  { archivo: "Outfit-Bold.ttf", familia: "Outfit", estilo: "bold" },
  { archivo: "PlusJakartaSans-Regular.ttf", familia: "Jakarta", estilo: "normal" },
  { archivo: "PlusJakartaSans-SemiBold.ttf", familia: "JakartaSemi", estilo: "normal" },
  { archivo: "PlusJakartaSans-Bold.ttf", familia: "Jakarta", estilo: "bold" },
]);

/** Letra del PDF para un renglón. Sin las fuentes (no cargaron): Helvetica. */
export function letraPdf(linea, conFuentes) {
  if (!conFuentes) return ["helvetica", linea.peso >= 600 || linea.fuente === "Outfit" ? "bold" : "normal"];
  if (linea.fuente === "Outfit") return ["Outfit", "bold"];
  if (linea.peso >= 650) return ["Jakarta", "bold"];
  if (linea.peso >= 550) return ["JakartaSemi", "normal"];
  return ["Jakarta", "normal"];
}

function opacidad(doc, a) {
  doc.setGState(new doc.GState({ opacity: a, "stroke-opacity": a }));
}

function trazo(doc, x, y, w, h, r) {
  if (r > 0.01) doc.roundedRect(x * K, y * K, w * K, h * K, r * K, r * K, null);
  else doc.rect(x * K, y * K, w * K, h * K, null);
}

/** Abre un estado gráfico con los recortes del elemento (se cierra con restoreGraphicsState). */
function recortar(doc, clips) {
  doc.saveGraphicsState();
  for (const c of clips || []) {
    trazo(doc, c.x, c.y, c.w, c.h, c.r);
    doc.clip();
    doc.discardPath();
  }
}

function relleno(doc, x, y, w, h, r, c, alfa) {
  opacidad(doc, alfa * c.a);
  doc.setFillColor(c.r, c.g, c.b);
  if (r > 0.01) doc.roundedRect(x * K, y * K, w * K, h * K, r * K, r * K, "F");
  else doc.rect(x * K, y * K, w * K, h * K, "F");
}

/** Sombra difusa: capas concéntricas casi transparentes (PDF no tiene desenfoque). */
export function capasSombra(s, pasos = 12) {
  if (!s.blur) return [{ e: s.spread, a: s.color.a }];
  const a = 1 - (1 - s.color.a) ** (1 / pasos);
  return Array.from({ length: pasos }, (_, i) => ({ e: s.spread + s.blur * (1 - (i + 0.5) / pasos), a }));
}
function sombra(doc, x, y, w, h, r, s, alfa) {
  for (const c of capasSombra(s)) {
    relleno(doc, x + s.x - c.e, y + s.y - c.e, w + 2 * c.e, h + 2 * c.e, r + c.e, { ...s.color, a: 1 }, alfa * c.a);
  }
}

function caja(doc, it) {
  recortar(doc, it.clips);
  for (const s of [...it.sombras].reverse()) sombra(doc, it.x, it.y, it.w, it.h, it.r, s, it.alfa);
  if (it.fondo && it.borde) {
    relleno(doc, it.x, it.y, it.w, it.h, it.r, it.borde.color, it.alfa);
    const b = it.borde.ancho;
    relleno(doc, it.x + b, it.y + b, it.w - 2 * b, it.h - 2 * b, Math.max(0, it.r - b), it.fondo, it.alfa);
  } else if (it.fondo) {
    relleno(doc, it.x, it.y, it.w, it.h, it.r, it.fondo, it.alfa);
  } else if (it.borde) {
    const b = it.borde.ancho;
    const c = it.borde.color;
    opacidad(doc, it.alfa * c.a);
    doc.setDrawColor(c.r, c.g, c.b);
    doc.setLineWidth(b * K);
    const x = it.x + b / 2;
    const y = it.y + b / 2;
    if (it.r > 0.01) doc.roundedRect(x * K, y * K, (it.w - b) * K, (it.h - b) * K, Math.max(0, it.r - b / 2) * K, Math.max(0, it.r - b / 2) * K, "S");
    else doc.rect(x * K, y * K, (it.w - b) * K, (it.h - b) * K, "S");
  }
  for (const l of it.lados) relleno(doc, l.x, l.y, l.w, l.h, 0, l.color, it.alfa);
  doc.restoreGraphicsState();
}

function imagen(doc, it, recursos) {
  const im = recursos.imagen(it);
  if (!im) return;
  recortar(doc, it.clips);
  opacidad(doc, it.alfa);
  doc.addImage(im.data, im.formato, it.x * K, it.y * K, it.w * K, it.h * K, im.clave, "NONE");
  doc.restoreGraphicsState();
}

function texto(doc, it, conFuentes) {
  for (const l of it.lineas) {
    const [familia, estilo] = letraPdf(l, conFuentes);
    doc.setFont(familia, estilo);
    doc.setFontSize(l.tam * K);
    doc.setTextColor(l.color.r, l.color.g, l.color.b);
    doc.saveGraphicsState();
    opacidad(doc, l.alfa);
    doc.text(l.texto, l.x * K, l.base * K, { charSpace: l.espacio ? l.espacio * K : 0, baseline: "alphabetic" });
    doc.restoreGraphicsState();
  }
}

function pintar(doc, items, recursos, conFuentes) {
  for (const it of items) {
    if (it.t === "caja") caja(doc, it);
    else if (it.t === "img") imagen(doc, it, recursos);
    else if (it.t === "texto") texto(doc, it, conFuentes);
    else if (it.t === "grupo") {
      for (const s of [...it.sombras].reverse()) {
        doc.saveGraphicsState();
        sombra(doc, it.x, it.y, it.w, it.h, it.r, s, 1);
        doc.restoreGraphicsState();
      }
      pintar(doc, it.items, recursos, conFuentes);
    }
  }
}

/**
 * modelo (extraerPresentacion) + recursos { imagen(it) → { data, formato, clave } | null, fuentes: { archivo: base64 } }
 * + info { titulo, autor, asunto } → jsPDF (llama a .output("blob") o .output("arraybuffer")).
 */
export async function armarPdfPresentacion(modelo, recursos, info = {}) {
  const { jsPDF } = await cargarCodigo(() => import("jspdf"), { que: "el PDF" });
  const doc = new jsPDF({ unit: "pt", format: [modelo.ancho * K, modelo.alto * K], orientation: "landscape", compress: true });
  let conFuentes = false;
  try {
    const f = recursos.fuentes || {};
    if (FUENTES_PDF.every((x) => f[x.archivo])) {
      for (const x of FUENTES_PDF) {
        doc.addFileToVFS(x.archivo, f[x.archivo]);
        doc.addFont(x.archivo, x.familia, x.estilo);
      }
      conFuentes = true;
    }
  } catch {
    conFuentes = false; // sin las fuentes se usa Helvetica: el PDF sale igual
  }
  doc.setProperties({ title: info.titulo || "Presentación ADAMIA", author: info.autor || "ADAMIA", subject: info.asunto || "", creator: "ADAMIA" });
  modelo.laminas.forEach((l, i) => {
    if (i > 0) doc.addPage([modelo.ancho * K, modelo.alto * K], "landscape");
    doc.saveGraphicsState();
    relleno(doc, 0, 0, modelo.ancho, modelo.alto, 0, l.fondo, 1);
    doc.restoreGraphicsState();
    pintar(doc, l.items, recursos, conFuentes);
  });
  return doc;
}
