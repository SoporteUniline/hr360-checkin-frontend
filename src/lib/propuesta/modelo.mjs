// Lee las láminas ya pintadas por el navegador (src/lib/propuesta/Diapositivas.jsx) y las convierte en un MODELO
// independiente del DOM (15/12/2026, docs/propuesta-adamia.md). El navegador hace el acomodo (flex, grid, cortes de
// renglón) y aquí solo se toman medidas: cajas (fondo, borde, esquinas, sombra), imágenes (con su recorte de
// object-fit y el de sus contenedores) y texto (cada renglón tal como quedó, con su letra, tamaño, color y línea base).
// Con ese modelo se arman el PDF (pdf.mjs, texto vectorial) y el PowerPoint (pptx.mjs, texto editable).
// Unidades: px de la lámina (1280 × 720). Solo navegador.

// Línea base dentro del área de la letra: ascendente / (ascendente + descendente) de cada fuente (hhea de los TTF de
// public/fonts: Outfit 1000/−260, Plus Jakarta Sans 1038/−222). Chrome mide el área de la letra con esas mismas cifras.
export const METRICAS = Object.freeze({
  Outfit: { asc: 1000 / 1260, alto: 1.26 },
  Jakarta: { asc: 1038 / 1260, alto: 1.26 },
});
export const ANCHO = 1280;
export const ALTO = 720;

/** "rgba(11, 16, 51, 0.22)" → { r, g, b, a } | null (transparente). */
export function color(texto) {
  const m = /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/i.exec(String(texto || ""));
  if (!m) return null;
  let a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
  if (!Number.isFinite(a)) a = 1;
  if (a <= 0) return null;
  return { r: Math.round(+m[1]), g: Math.round(+m[2]), b: Math.round(+m[3]), a };
}

/** box-shadow calculado → [{ x, y, blur, spread, color }] (sin «inset»). */
export function sombras(texto) {
  if (!texto || texto === "none") return [];
  const partes = [];
  let nivel = 0;
  let actual = "";
  for (const ch of texto) {
    if (ch === "(") nivel++;
    if (ch === ")") nivel--;
    if (ch === "," && nivel === 0) { partes.push(actual); actual = ""; } else actual += ch;
  }
  partes.push(actual);
  return partes.map((p) => p.trim()).filter((p) => p && !/inset/.test(p)).map((p) => {
    const c = color(/rgba?\([^)]*\)/.exec(p)?.[0]);
    const nums = p.replace(/rgba?\([^)]*\)/, "").trim().split(/\s+/).map(parseFloat).filter(Number.isFinite);
    return { x: nums[0] || 0, y: nums[1] || 0, blur: nums[2] || 0, spread: nums[3] || 0, color: c };
  }).filter((s) => s.color);
}

const fuenteDe = (cs) => (/outfit/i.test(cs.fontFamily) ? "Outfit" : "Jakarta");
const pesoDe = (cs) => Number.parseInt(cs.fontWeight, 10) || 400;
const px = (v) => Number.parseFloat(v) || 0;
const inter = (a, b) => {
  const x = Math.max(a.x, b.x);
  const y = Math.max(a.y, b.y);
  const r = Math.min(a.x + a.w, b.x + b.w);
  const d = Math.min(a.y + a.h, b.y + b.h);
  return { x, y, w: Math.max(0, r - x), h: Math.max(0, d - y) };
};
const esLinea = (cs) => cs.display === "inline" || cs.display === "contents";

/** Recorta según object-fit y object-position: qué parte de la imagen original se ve en `caja` (antes de recortes). */
function recorteImagen(img, cs, caja) {
  const nw = img.naturalWidth || 1;
  const nh = img.naturalHeight || 1;
  let dw = caja.w;
  let dh = caja.h;
  let ox = 0;
  let oy = 0;
  if (cs.objectFit === "cover" || cs.objectFit === "contain") {
    const s = cs.objectFit === "cover" ? Math.max(caja.w / nw, caja.h / nh) : Math.min(caja.w / nw, caja.h / nh);
    dw = nw * s;
    dh = nh * s;
    const [pxs = "50%", pys = "50%"] = String(cs.objectPosition || "50% 50%").split(/\s+/);
    const pos = (v, libre) => (v.endsWith("%") ? libre * (parseFloat(v) / 100) : parseFloat(v) || 0);
    ox = pos(pxs, caja.w - dw);
    oy = pos(pys, caja.h - dh);
  }
  return { nw, nh, dx: caja.x + ox, dy: caja.y + oy, dw, dh };
}

/**
 * Una lámina (<section data-lamina>) → { fondo, items }. items en orden de pintado:
 *   { t: "caja", x, y, w, h, r, fondo, borde: { ancho, color } | null, lados: [{ x, y, w, h, color }], sombras, alfa, clips }
 *   { t: "img", src, x, y, w, h, sx, sy, sw, sh, nw, nh, alfa, clips }
 *   { t: "texto", x, y, w, h, alinear, interlineado, runs: [{ texto, fuente, peso, tam, color, alfa, espacio, salto }],
 *     lineas: [{ x, base, texto, fuente, peso, tam, color, alfa, espacio }] }
 *   { t: "grupo", tipo: "nav" | "tel", x, y, w, h, r, sombras, fondoDetras, items }
 * clips: contenedores con overflow oculto, del más externo al más interno: [{ x, y, w, h, r }].
 */
export function extraerLamina(seccion) {
  const base = seccion.getBoundingClientRect();
  const rel = (r) => ({ x: r.left - base.left, y: r.top - base.top, w: r.width, h: r.height });
  const LAMINA = { x: 0, y: 0, w: ANCHO, h: ALTO };
  const items = [];
  const arriba = [];
  const csLamina = getComputedStyle(seccion);
  const fondo = color(csLamina.backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };

  const fondoDetras = (el) => {
    for (let x = el.parentElement; x; x = x.parentElement) {
      const c = color(getComputedStyle(x).backgroundColor);
      if (c && c.a >= 0.99) return c;
      if (x === seccion) break;
    }
    return fondo;
  };

  function caja(el, cs, r, alfa, clips, raiz, destino) {
    const relleno = color(cs.backgroundColor);
    const bw = ["Top", "Right", "Bottom", "Left"].map((l) => (cs[`border${l}Style`] === "none" ? 0 : px(cs[`border${l}Width`])));
    const bc = ["Top", "Right", "Bottom", "Left"].map((l) => color(cs[`border${l}Color`]));
    const sh = raiz ? [] : sombras(cs.boxShadow);
    const hayBorde = bw.some((w, i) => w > 0 && bc[i]);
    if (!relleno && !hayBorde && !sh.length) return;
    const radio = Math.min(px(cs.borderTopLeftRadius), r.w / 2, r.h / 2);
    const uniforme = bw.every((w) => w === bw[0]) && bc.every((c) => c && bc[0] && c.r === bc[0].r && c.g === bc[0].g && c.b === bc[0].b && c.a === bc[0].a);
    const lados = [];
    if (hayBorde && !uniforme) {
      const [t, d, b, i] = bw;
      if (t && bc[0]) lados.push({ x: r.x, y: r.y, w: r.w, h: t, color: bc[0] });
      if (d && bc[1]) lados.push({ x: r.x + r.w - d, y: r.y, w: d, h: r.h, color: bc[1] });
      if (b && bc[2]) lados.push({ x: r.x, y: r.y + r.h - b, w: r.w, h: b, color: bc[2] });
      if (i && bc[3]) lados.push({ x: r.x, y: r.y, w: i, h: r.h, color: bc[3] });
    }
    destino.push({
      t: "caja", ...r, r: radio, fondo: relleno, borde: hayBorde && uniforme ? { ancho: bw[0], color: bc[0] } : null, lados, sombras: sh, alfa, clips,
    });
  }

  function imagen(el, cs, r, alfa, clips, destino) {
    if (!el.complete || !el.naturalWidth) return;
    const bw = px(cs.borderLeftWidth);
    const contenido = { x: r.x + bw, y: r.y + bw, w: r.w - 2 * bw, h: r.h - 2 * bw };
    const k = recorteImagen(el, cs, contenido);
    let visible = inter(contenido, LAMINA);
    for (const c of clips) visible = inter(visible, c);
    if (visible.w < 0.5 || visible.h < 0.5) return;
    const ex = k.dw / k.nw;
    const ey = k.dh / k.nh;
    destino.push({
      t: "img", src: el.currentSrc || el.src, ...visible,
      sx: (visible.x - k.dx) / ex, sy: (visible.y - k.dy) / ey, sw: visible.w / ex, sh: visible.h / ey, nw: k.nw, nh: k.nh, alfa, clips,
    });
  }

  /** Los nodos de texto de un bloque (con sus elementos en línea: <b>, <span>, <br>). */
  function piezasTexto(el, salida) {
    for (const n of el.childNodes) {
      if (n.nodeType === Node.TEXT_NODE) {
        if (n.textContent) salida.push({ nodo: n, cs: getComputedStyle(n.parentElement) });
      } else if (n.nodeType === Node.ELEMENT_NODE) {
        if (n.tagName === "BR") salida.push({ salto: true });
        else if (esLinea(getComputedStyle(n))) piezasTexto(n, salida);
      }
    }
    return salida;
  }
  const tieneTexto = (el) => piezasTexto(el, []).some((p) => p.nodo && p.nodo.textContent.trim());

  function texto(el, cs, r, alfa, destino) {
    const piezas = piezasTexto(el, []);
    const runs = [];
    const lineas = [];
    const palabras = [];
    for (const p of piezas) {
      if (p.salto) { if (runs.length) runs[runs.length - 1].salto = true; continue; }
      const st = p.cs;
      const estilo = {
        fuente: fuenteDe(st), peso: pesoDe(st), tam: px(st.fontSize), color: color(st.color) || { r: 0, g: 0, b: 0, a: 1 },
        espacio: st.letterSpacing === "normal" ? 0 : px(st.letterSpacing),
      };
      estilo.alfa = alfa * estilo.color.a;
      const contenido = p.nodo.textContent;
      runs.push({ ...estilo, texto: contenido.replace(/\s+/g, " ") });
      // Renglones: cada palabra con su caja; las que comparten «top» van en el mismo renglón.
      const rango = document.createRange();
      let renglon = null;
      for (const m of contenido.matchAll(/\S+/g)) {
        rango.setStart(p.nodo, m.index);
        rango.setEnd(p.nodo, m.index + m[0].length);
        const b = rango.getBoundingClientRect();
        if (!b.width) continue;
        const caja2 = rel(b);
        palabras.push({ ...caja2, interlineado: st.lineHeight === "normal" ? estilo.tam * METRICAS[estilo.fuente].alto : px(st.lineHeight) });
        if (renglon && Math.abs(renglon.top - caja2.y) < 1.5) {
          renglon.fin = m.index + m[0].length;
        } else {
          if (renglon) lineas.push(cerrar(renglon));
          renglon = { top: caja2.y, alto: caja2.h, x: caja2.x, inicio: m.index, fin: m.index + m[0].length, contenido, estilo };
        }
      }
      if (renglon) lineas.push(cerrar(renglon));
    }
    if (!lineas.length) return;
    // Limpia espacios al inicio y al final del bloque (como el navegador).
    runs[0].texto = runs[0].texto.replace(/^\s+/, "");
    runs[runs.length - 1].texto = runs[runs.length - 1].texto.replace(/\s+$/, "");
    const L = palabras[0].interlineado;
    const arriba0 = Math.min(...palabras.map((p) => p.y - (L - p.h) / 2));
    const abajo = Math.max(...palabras.map((p) => p.y + p.h + (L - p.h) / 2));
    const izq = Math.min(...palabras.map((p) => p.x));
    const derecha = r.x + r.w - px(cs.paddingRight) - px(cs.borderRightWidth);
    destino.push({
      t: "texto", x: izq, y: arriba0, w: Math.max(derecha, ...palabras.map((p) => p.x + p.w)) - izq, h: abajo - arriba0,
      alinear: cs.textAlign === "center" ? "center" : cs.textAlign === "right" || cs.textAlign === "end" ? "right" : "left",
      interlineado: L, runs: runs.filter((x) => x.texto || x.salto), lineas,
    });
  }
  function cerrar(r) {
    const e = r.estilo;
    return { x: r.x, base: r.top + r.alto * METRICAS[e.fuente].asc, texto: r.contenido.slice(r.inicio, r.fin).replace(/\s+/g, " "), ...e };
  }

  function recorrer(el, { alfa, clips, destino }, raiz = false) {
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden") return;
    const a = alfa * (Number.parseFloat(cs.opacity) || (cs.opacity === "0" ? 0 : 1));
    if (a <= 0) return;
    const r = rel(el.getBoundingClientRect());
    let dest = destino;
    if (!raiz && cs.position !== "static" && Number.parseInt(cs.zIndex, 10) > 0) dest = arriba;
    if (el.dataset?.dispositivo) {
      const grupo = { t: "grupo", tipo: el.dataset.dispositivo, ...r, r: Math.min(px(cs.borderTopLeftRadius), r.w / 2, r.h / 2), sombras: sombras(cs.boxShadow), fondoDetras: fondoDetras(el), items: [] };
      dest.push(grupo);
      dest = grupo.items;
      // La sombra va en el grupo; la caja del dispositivo se pinta sin ella.
      caja(el, cs, r, a, clips, true, dest);
    } else if (el.tagName === "IMG") {
      imagen(el, cs, r, a, clips, dest);
      return;
    } else {
      caja(el, cs, r, a, clips, raiz, dest);
    }
    if (el.tagName === "STYLE") return;
    if (tieneTexto(el)) texto(el, cs, r, a, dest);
    let hijosClips = clips;
    if (!raiz && cs.overflowX !== "visible") {
      const b = px(cs.borderLeftWidth);
      hijosClips = [...clips, { x: r.x + b, y: r.y + b, w: r.w - 2 * b, h: r.h - 2 * b, r: Math.max(0, Math.min(px(cs.borderTopLeftRadius), r.w / 2, r.h / 2) - b) }];
    }
    for (const h of el.children) {
      if (esLinea(getComputedStyle(h)) && h.tagName !== "IMG") continue; // ya va en el texto de este bloque
      recorrer(h, { alfa: a, clips: hijosClips, destino: dest });
    }
  }

  recorrer(seccion, { alfa: 1, clips: [], destino: items }, true);
  // El fondo de la lámina lo pone quien dibuja (color de página): se quita la primera caja si es ese fondo.
  if (items[0]?.t === "caja" && items[0].x === 0 && items[0].y === 0 && items[0].w === ANCHO && !items[0].sombras.length && !items[0].borde) items.shift();
  return { fondo, items: [...items, ...arriba] };
}

/** Todas las láminas de un contenedor (<div data-presentacion>). */
export function extraerPresentacion(raiz) {
  return { ancho: ANCHO, alto: ALTO, laminas: [...raiz.querySelectorAll("[data-lamina]")].map(extraerLamina) };
}

/** Las imágenes distintas que usa el modelo (para prepararlas una sola vez). */
export function imagenesDelModelo(modelo) {
  const lista = [];
  const ver = (items) => {
    for (const it of items) {
      if (it.t === "img") lista.push(it);
      if (it.t === "grupo") ver(it.items);
    }
  };
  for (const l of modelo.laminas) ver(l.items);
  return lista;
}
