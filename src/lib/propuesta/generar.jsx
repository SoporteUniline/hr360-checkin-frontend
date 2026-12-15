// Genera los tres adjuntos automáticos de la «Propuesta ADAMIA» en el NAVEGADOR (15/12/2026, docs/propuesta-adamia.md):
//  · Cotización (PDF carta): la de Cotizaciones (src/lib/cotizaciones/pdf.mjs) con los renglones del cálculo.
//  · Presentación (PDF 16:9, 11 páginas) y la misma en PowerPoint (.pptx): se pintan las láminas (Diapositivas.jsx)
//    fuera de la vista, se miden (modelo.mjs), se preparan las imágenes (imagenes.mjs) y se arman pdf.mjs y pptx.mjs.
// jsPDF y pptxgenjs se cargan solo aquí (import dinámico): no pesan en la pantalla.
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import Diapositivas from "./Diapositivas";
import { extraerPresentacion } from "./modelo.mjs";
import { prepararImagenes } from "./imagenes.mjs";
import { armarPdfPresentacion, FUENTES_PDF } from "./pdf.mjs";
import { armarPptxPresentacion, recorteLamina } from "./pptx.mjs";
import { generarPdfCotizacion } from "../cotizaciones/pdf.mjs";

export const TIPO_PPTX = "application/vnd.openxmlformats-officedocument.presentationml.presentation";

function base64(buffer) {
  const bytes = new Uint8Array(buffer);
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

let fuentesPromesa = null;
/** Los TTF estáticos de public/fonts (Outfit Bold y Plus Jakarta Sans 400/600/700, OFL) en base64. */
export function cargarFuentes() {
  if (!fuentesPromesa) {
    fuentesPromesa = Promise.all(FUENTES_PDF.map(async (f) => {
      const r = await fetch(`/fonts/${f.archivo}`);
      if (!r.ok) throw new Error(`fuente ${f.archivo}: ${r.status}`);
      return [f.archivo, base64(await r.arrayBuffer())];
    })).then(Object.fromEntries).catch((e) => {
      fuentesPromesa = null;
      console.error("[propuesta] fuentes del PDF:", e?.message ?? e);
      return {};
    });
  }
  return fuentesPromesa;
}

/** Espera las letras (todas las combinaciones de peso usadas) y que cada imagen esté decodificada. */
async function listo(raiz) {
  const combinaciones = new Set();
  for (const el of raiz.querySelectorAll("*")) {
    if (!el.childNodes.length) continue;
    const cs = getComputedStyle(el);
    combinaciones.add(`${cs.fontWeight} 20px ${cs.fontFamily}`);
  }
  await Promise.all([...combinaciones].map((c) => document.fonts.load(c).catch(() => null)));
  await document.fonts.ready;
  await Promise.all([...raiz.querySelectorAll("img")].map((img) => (img.complete && img.naturalWidth ? null : img.decode().catch(() => null))));
}

/**
 * datos = datosPresentacion() + info { titulo, autor, asunto } → { pdf: Blob, pptx: Blob, paginas, bytesImagenes }.
 */
export async function generarPresentacion(datos, info = {}) {
  const host = document.createElement("div");
  host.setAttribute("aria-hidden", "true");
  host.dataset.presentacionOculta = "";
  Object.assign(host.style, { position: "fixed", left: "-20000px", top: "0", width: "1280px", pointerEvents: "none", zIndex: "-1" });
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => root.render(<Diapositivas d={datos} />));
    const raiz = host.querySelector("[data-presentacion]");
    await listo(raiz);
    const modelo = extraerPresentacion(raiz);
    const [recursos, fuentes] = await Promise.all([prepararImagenes(modelo, { recorteLamina }), cargarFuentes()]);
    const doc = await armarPdfPresentacion(modelo, { ...recursos, fuentes }, info);
    const pdf = doc.output("blob");
    const pptx = await (await armarPptxPresentacion(modelo, recursos, info)).write({ outputType: "blob" });
    return { pdf, pptx: pptx.type ? pptx : new Blob([pptx], { type: TIPO_PPTX }), paginas: modelo.laminas.length, bytesImagenes: recursos.bytes };
  } finally {
    root.unmount();
    host.remove();
  }
}

/** La cotización en PDF (la misma de Cotizaciones) como Blob. */
export async function generarCotizacion({ emisor, cotizacion }) {
  const uri = await generarPdfCotizacion({ emisor: emisor || {}, cotizacion });
  return (await fetch(uri)).blob();
}
