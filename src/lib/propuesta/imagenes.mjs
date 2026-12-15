// Imágenes de la «Presentación ADAMIA» (15/12/2026, docs/propuesta-adamia.md), en el navegador con <canvas>:
//  · cada foto o captura se RECORTA a lo que se ve en la lámina y se guarda como JPEG (calidad 0.8, al doble de su
//    tamaño en la lámina sin pasar del original) → PDF y PowerPoint nítidos y ligeros; los logos PNG quedan en PNG.
//  · cada ventana de navegador o teléfono se COMPONE en una sola imagen para PowerPoint (marco, barra, captura y
//    esquinas redondeadas; lo de fuera de las esquinas toma el color del fondo de atrás).
// Las mismas imágenes sirven para el PDF y para el .pptx (se preparan una sola vez).
const cargadas = new Map();
function cargar(src) {
  if (!cargadas.has(src)) {
    cargadas.set(src, new Promise((resolver, rechazar) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolver(img);
      img.onerror = () => rechazar(new Error(`No se pudo cargar ${src}`));
      img.src = src;
    }));
  }
  return cargadas.get(src);
}

const redondo = (v) => Math.round(v * 10) / 10;
const claveDe = (it) => `${it.src}|${redondo(it.sx)}|${redondo(it.sy)}|${redondo(it.sw)}|${redondo(it.sh)}|${Math.round(it.w)}x${Math.round(it.h)}`;
const css = (c, a = 1) => `rgba(${c.r},${c.g},${c.b},${c.a * a})`;

function camino(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (r > 0.01 && typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
  else ctx.rect(x, y, w, h);
}

/** Pinta cajas e imágenes de un grupo en el canvas (sin sombras: van en la forma de PowerPoint). */
function pintarCanvas(ctx, items, imgs) {
  for (const it of items) {
    ctx.save();
    for (const c of it.clips || []) { camino(ctx, c.x, c.y, c.w, c.h, c.r); ctx.clip(); }
    if (it.t === "caja") {
      if (it.fondo && it.borde) {
        ctx.fillStyle = css(it.borde.color, it.alfa); camino(ctx, it.x, it.y, it.w, it.h, it.r); ctx.fill();
        const b = it.borde.ancho;
        ctx.fillStyle = css(it.fondo, it.alfa); camino(ctx, it.x + b, it.y + b, it.w - 2 * b, it.h - 2 * b, Math.max(0, it.r - b)); ctx.fill();
      } else if (it.fondo) {
        ctx.fillStyle = css(it.fondo, it.alfa); camino(ctx, it.x, it.y, it.w, it.h, it.r); ctx.fill();
      } else if (it.borde) {
        const b = it.borde.ancho;
        ctx.strokeStyle = css(it.borde.color, it.alfa); ctx.lineWidth = b;
        camino(ctx, it.x + b / 2, it.y + b / 2, it.w - b, it.h - b, Math.max(0, it.r - b / 2)); ctx.stroke();
      }
      for (const l of it.lados) { ctx.fillStyle = css(l.color, it.alfa); ctx.fillRect(l.x, l.y, l.w, l.h); }
    } else if (it.t === "img") {
      const img = imgs.get(it.src);
      if (img) { ctx.globalAlpha = it.alfa; ctx.drawImage(img, it.sx, it.sy, it.sw, it.sh, it.x, it.y, it.w, it.h); }
    } else if (it.t === "grupo") {
      pintarCanvas(ctx, it.items, imgs);
    }
    ctx.restore();
  }
}

function lienzo(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
}

/**
 * modelo → { imagen(it), grupo(g), bytes } para pdf.mjs y pptx.mjs.
 * escala: px de la imagen por px de la lámina (2 = nítido en pantallas de alta densidad); calidad: JPEG 0–1.
 */
export async function prepararImagenes(modelo, { escala = 2, calidad = 0.8, recorteLamina } = {}) {
  const todas = [];
  const grupos = [];
  const ver = (items) => {
    for (const it of items) {
      if (it.t === "img") todas.push(it);
      if (it.t === "grupo") { grupos.push(it); ver(it.items); }
    }
  };
  for (const l of modelo.laminas) ver(l.items);

  const imgs = new Map();
  await Promise.all([...new Set(todas.map((x) => x.src))].map(async (src) => imgs.set(src, await cargar(src))));

  const salida = new Map();
  let bytes = 0;
  for (const it of todas) {
    it.clave = claveDe(it);
    if (salida.has(it.clave)) continue;
    const img = imgs.get(it.src);
    const png = /\.png(\?|$)/i.test(it.src);
    // Al doble de lo que mide en la lámina, sin pasar del original (o al menos a su tamaño en la lámina).
    const tw = Math.min(it.w * escala, Math.max(it.sw, it.w));
    const c = lienzo(tw, (tw * it.h) / it.w);
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    if (!png) { ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height); }
    ctx.drawImage(img, it.sx, it.sy, it.sw, it.sh, 0, 0, c.width, c.height);
    const data = png ? c.toDataURL("image/png") : c.toDataURL("image/jpeg", calidad);
    bytes += Math.round((data.length - data.indexOf(",") - 1) * 0.75);
    salida.set(it.clave, { data, formato: png ? "PNG" : "JPEG", clave: it.clave });
  }

  const compuestos = new Map();
  grupos.forEach((g, i) => {
    const v = recorteLamina ? recorteLamina(g) : { x: g.x, y: g.y, w: g.w, h: g.h };
    if (!v) return;
    g.clave = `grupo-${i}`;
    const c = lienzo(v.w * escala, v.h * escala);
    const ctx = c.getContext("2d");
    ctx.imageSmoothingQuality = "high";
    ctx.fillStyle = css(g.fondoDetras);
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.scale(c.width / v.w, c.height / v.h);
    ctx.translate(-v.x, -v.y);
    pintarCanvas(ctx, g.items, imgs);
    const data = c.toDataURL("image/jpeg", calidad);
    bytes += Math.round((data.length - data.indexOf(",") - 1) * 0.75);
    compuestos.set(g.clave, { data, formato: "JPEG", clave: g.clave });
  });

  return {
    imagen: (it) => salida.get(it.clave) || null,
    grupo: (g) => compuestos.get(g.clave) || null,
    bytes,
  };
}
