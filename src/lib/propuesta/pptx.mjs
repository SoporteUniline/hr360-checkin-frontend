// «Presentación ADAMIA» en PowerPoint (15/12/2026, docs/propuesta-adamia.md): las mismas 11 láminas (16:9, 13.33 × 7.5
// pulgadas) con pptxgenjs (MIT; se carga solo al generar, import dinámico). Títulos y textos son cuadros de texto
// EDITABLES (Outfit y Plus Jakarta Sans; si la computadora no las tiene, PowerPoint usa su letra de respaldo); cajas y
// sombras son formas; las fotos van como imagen. Cada ventana de navegador o teléfono va como UNA imagen ya compuesta
// (marco + captura con esquinas redondeadas, imagenes.mjs) sobre una forma con su sombra.
// (16/12/2026, INC descargas cortadas) Código pesado con reintentos y mensaje claro si no llega (lib/cargaSegura.mjs).
import { cargarCodigo } from "../cargaSegura.mjs";

export const PX = 96; // px por pulgada (1280 px = 13.333 in, LAYOUT_WIDE)
const PT = 0.75;

const hex = (c) => [c.r, c.g, c.b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
const pulg = (v) => Math.round((v / PX) * 10000) / 10000;
const transparencia = (a) => Math.max(0, Math.min(100, Math.round((1 - a) * 100)));

export const FUENTES_PPTX = Object.freeze({ Outfit: "Outfit", Jakarta: "Plus Jakarta Sans" });

function sombraPptx(s) {
  if (!s?.color) return undefined;
  const dist = Math.hypot(s.x, s.y);
  return {
    type: "outer", color: hex(s.color), opacity: Math.min(1, s.color.a * 1.6),
    blur: Math.min(100, Math.round(s.blur * PT)), offset: Math.round(dist * PT), angle: dist ? Math.round((Math.atan2(s.y, s.x) * 180) / Math.PI + 360) % 360 : 90,
  };
}

function forma(slide, pptx, it, extra = {}) {
  const r = it.r || 0;
  const borde = it.borde && it.borde.color ? it.borde : null;
  const b = borde ? borde.ancho : 0;
  const opciones = {
    x: pulg(it.x + b / 2), y: pulg(it.y + b / 2), w: pulg(Math.max(1, it.w - b)), h: pulg(Math.max(1, it.h - b)),
    fill: it.fondo ? { color: hex(it.fondo), transparency: transparencia(it.fondo.a * it.alfa) } : { type: "none" },
    line: borde ? { color: hex(borde.color), width: b * PT, transparency: transparencia(borde.color.a * it.alfa) } : { type: "none" },
    ...extra,
  };
  if (r > 0.5) opciones.rectRadius = pulg(Math.max(0, r - b / 2));
  slide.addShape(r > 0.5 ? pptx.ShapeType.roundRect : pptx.ShapeType.rect, opciones);
}

function caja(slide, pptx, it) {
  // La sombra más visible (la primera de CSS) como sombra de la forma.
  const s = it.sombras.find((x) => x.blur > 0);
  if (it.fondo || it.borde || s) forma(slide, pptx, it, s ? { shadow: sombraPptx(s) } : {});
  for (const l of it.lados) {
    slide.addShape(pptx.ShapeType.rect, {
      x: pulg(l.x), y: pulg(l.y), w: pulg(l.w), h: pulg(l.h), fill: { color: hex(l.color), transparency: transparencia(l.color.a * it.alfa) }, line: { type: "none" },
    });
  }
}

function texto(slide, it) {
  const runs = it.runs.map((r) => ({
    text: r.texto,
    options: {
      fontFace: FUENTES_PPTX[r.fuente] || FUENTES_PPTX.Jakarta,
      fontSize: Math.round(r.tam * PT * 10) / 10,
      bold: r.fuente === "Outfit" || r.peso >= 600,
      color: hex(r.color),
      ...(r.alfa < 0.99 ? { transparency: transparencia(r.alfa) } : {}),
      ...(r.espacio ? { charSpacing: Math.round(r.espacio * PT * 100) / 100 } : {}),
      ...(r.salto ? { breakLine: true } : {}),
    },
  }));
  // Sin las letras de la marca, PowerPoint usa otra más ancha. Una etiqueta espaciada de una línea no se parte (su
  // segunda línea quedaba encima del título) y un título grande gana 12 % de ancho, hasta el margen, para no bajar una
  // línea más y encimarse con lo de abajo. Los párrafos normales conservan su ancho (no invaden la columna vecina).
  const etiqueta = (it.lineas?.length ?? 2) === 1 && it.runs.every((r) => r.espacio || r.salto);
  const titulo = it.runs.some((r) => r.tam >= 24);
  const holgura = titulo ? Math.max(it.w + 6, Math.min(it.w * 1.12, 1280 - 32 - it.x)) : it.w + 6;
  slide.addText(runs, {
    x: pulg(it.x), y: pulg(it.y), w: pulg(holgura), h: pulg(it.h),
    margin: 0, valign: "top", align: it.alinear, lineSpacing: Math.round(it.interlineado * PT * 10) / 10, fit: "none", wrap: !etiqueta,
  });
}

function pintar(slide, pptx, items, recursos) {
  for (const it of items) {
    if (it.t === "caja") caja(slide, pptx, it);
    else if (it.t === "img") {
      const im = recursos.imagen(it);
      if (im) slide.addImage({ data: im.data, x: pulg(it.x), y: pulg(it.y), w: pulg(it.w), h: pulg(it.h) });
    } else if (it.t === "texto") texto(slide, it);
    else if (it.t === "grupo") {
      const s = it.sombras.find((x) => x.blur > 0);
      const im = recursos.grupo?.(it);
      // Forma con la sombra (la cubre la imagen compuesta) y encima el dispositivo ya compuesto.
      const visible = recorteLamina(it);
      if (s && visible) forma(slide, pptx, { ...visible, r: it.r, fondo: { r: 255, g: 255, b: 255, a: 1 }, borde: null, alfa: 1 }, { shadow: sombraPptx(s) });
      if (im && visible) slide.addImage({ data: im.data, x: pulg(visible.x), y: pulg(visible.y), w: pulg(visible.w), h: pulg(visible.h) });
      else pintar(slide, pptx, it.items, recursos);
    }
  }
}

/** La parte del dispositivo que cae dentro de la lámina (en PowerPoint lo de fuera se vería al editar). */
export function recorteLamina(it, ancho = 1280, alto = 720) {
  const x = Math.max(0, it.x);
  const y = Math.max(0, it.y);
  const w = Math.min(ancho, it.x + it.w) - x;
  const h = Math.min(alto, it.y + it.h) - y;
  return w > 0 && h > 0 ? { x, y, w, h } : null;
}

/**
 * modelo + recursos { imagen(it) → { data }, grupo(g) → { data } } + info { titulo, autor, empresa }
 * → pptxgenjs listo (.write({ outputType: "blob" | "nodebuffer" })).
 */
export async function armarPptxPresentacion(modelo, recursos, info = {}) {
  const mod = await cargarCodigo(() => import("pptxgenjs"), { que: "la presentación" });
  const PptxGenJS = mod.default || mod;
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE";
  pptx.title = info.titulo || "Presentación ADAMIA";
  pptx.author = info.autor || "ADAMIA";
  pptx.company = "ADAMIA";
  pptx.subject = info.asunto || "";
  for (const l of modelo.laminas) {
    const slide = pptx.addSlide();
    slide.background = { color: hex(l.fondo) };
    pintar(slide, pptx, l.items, recursos);
  }
  return pptx;
}
