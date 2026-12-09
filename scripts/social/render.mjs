// Imágenes para redes (Gestor de RS), estilo ADAMIA: blanco, logo completo, título grande con acento azul, botón azul.
// Varias composiciones para que el muro se vea variado sin salir del estilo:
//   layout "derecha" (texto izq. + visual der.), "azul" (igual, fondo azul), "centro" (todo centrado, visual al medio),
//   "dato" (ley: número gigante, fondo blanco) y "dato-navy" (ley: número gigante, fondo navy).
// Uso: NODE_PATH=$(npm root -g) node scripts/social/render.mjs <posts.json> <carpetaSalida> [id1,id2]
// Post: { id, layout, eyebrow, titulo (acento en <b>), sub?, boton, url,
//         visual: { tipo: "portada"|"hoja"|"doc"|"ia"|"ley", img?, etiqueta?, titulo?, items?[], grande?, k?, texto?, fuente? } }
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const b64 = (p) => fs.readFileSync(path.join(RAIZ, p)).toString("base64");
const src = (p) => `data:${p.endsWith(".webp") ? "image/webp" : "image/png"};base64,${b64(p)}`;
const FUENTE = b64("src/fonts/plus-jakarta-sans-latin-var.woff2");
const ISO = src("public/assets/adamia-isotipo.png");

const css = `
@font-face{font-family:PJS;src:url(data:font/woff2;base64,${FUENTE}) format("woff2");font-weight:200 800}
*{margin:0;padding:0;box-sizing:border-box}
:root{--azul:#1d5cf5;--navy:#0b1240;--gris:#1f2937}
html,body{width:1080px;height:1350px;font-family:PJS,sans-serif;-webkit-font-smoothing:antialiased;background:#fff}
.lienzo{position:relative;width:1080px;height:1350px;overflow:hidden;background:#fff;color:var(--navy)}
.marca{display:flex;align-items:center;gap:22px}
.marca img{width:116px;height:116px}
.marca b{display:block;font-weight:700;font-size:66px;letter-spacing:.11em;line-height:1}
.marca small{display:block;margin-top:12px;font-weight:700;font-size:15.5px;letter-spacing:.18em}
.eyebrow{font-weight:800;font-size:27px;letter-spacing:.16em;text-transform:uppercase}
h1{font-weight:800;font-size:88px;line-height:1.06;letter-spacing:-.04em}
h1 b{color:var(--azul)}
.sub{font-size:34px;line-height:1.35;font-weight:500;color:var(--gris)}
.btn{display:inline-block;background:var(--azul);color:#fff;padding:24px 56px;border-radius:26px;font-weight:800;font-size:38px;box-shadow:0 14px 30px -12px rgba(29,92,245,.55)}
.url{font-size:34px;font-weight:600}
.sombra{box-shadow:0 40px 80px -24px rgba(11,18,64,.42),0 0 0 1px rgba(11,18,64,.07)}

.card{background:#fff;border-radius:28px;padding:44px 42px;color:var(--navy);text-align:left}
.card .cab{display:flex;align-items:center;gap:16px;font-weight:800;font-size:22px;letter-spacing:.12em;text-transform:uppercase;color:#475569}
.card .ico{width:58px;height:58px;border-radius:14px;display:grid;place-items:center;color:#fff;font-weight:800;font-size:30px;letter-spacing:0}
.card .t{margin-top:28px;font-weight:800;font-size:40px;line-height:1.12;letter-spacing:-.02em}
.card ul{list-style:none;margin-top:26px}
.card li{display:flex;gap:14px;align-items:flex-start;font-size:23px;line-height:1.3;font-weight:600;color:#334155;padding:12px 0;border-top:1.5px solid #eef0f4}
.card li i{flex:none;width:28px;height:28px;margin-top:1px;border-radius:50%;background:#e8efff;color:var(--azul);font-style:normal;font-weight:800;font-size:17px;display:grid;place-items:center}
.ia .campo{margin-top:26px;border:2px solid #dbe3f3;border-radius:16px;padding:18px 20px;font-size:24px;font-weight:600;color:#334155}
.ia .campo span{display:block;font-size:16px;letter-spacing:.12em;color:#94a3b8;margin-bottom:6px;font-weight:800}
.ia .gen{margin-top:20px;background:linear-gradient(90deg,#22b8f8,#6d4ef5);color:#fff;border-radius:14px;padding:16px;text-align:center;font-weight:800;font-size:24px}
.ia .linea{height:14px;border-radius:7px;background:#eef1f7;margin-top:16px}
.ley .barra{height:8px;border-radius:8px;margin-bottom:30px;width:120px;background:linear-gradient(90deg,#22b8f8,#6d4ef5)}
.ley .k{font-weight:800;font-size:20px;letter-spacing:.18em;color:#64748b;text-transform:uppercase}
.ley .g{margin-top:16px;font-weight:800;font-size:140px;line-height:.95;letter-spacing:-.05em;background:linear-gradient(135deg,#22b8f8,#6d4ef5);-webkit-background-clip:text;color:transparent}
.ley .e{margin-top:18px;font-weight:700;font-size:27px;line-height:1.25}
.ley .f{margin-top:28px;padding-top:22px;border-top:2px solid #e5e7eb;font-weight:600;font-size:19px;line-height:1.35;color:#475569}

/* lateral (derecha / azul) */
.lat .marca{position:absolute;left:60px;top:84px;z-index:2}
.lat .col{position:absolute;left:56px;top:360px;width:600px;z-index:2}
.lat h1{margin-top:44px}.lat .sub{margin-top:40px}.lat .btn{margin-top:60px}
.lat .url{position:absolute;left:56px;bottom:70px;z-index:2}
.lat .vis{position:absolute;z-index:1}
.lat .portada{right:-40px;top:330px;width:470px;transform:rotate(6deg);border-radius:14px}
.lat .hoja{right:-440px;top:330px;width:820px;transform:rotate(-7deg);border-radius:18px}
.lat .card{right:-70px;top:360px;width:430px;transform:rotate(5deg);padding:40px 36px}
.lat .card .t{font-size:34px}.lat .card li{font-size:21px}
.lat .card.ley{top:390px;width:380px;right:-20px}

.azul{background:linear-gradient(160deg,#2a6cff 0%,#1d5cf5 45%,#3b3fd8 100%);color:#fff}
.azul .marca img{background:#fff;border-radius:28px;padding:12px}
.azul h1 b{color:#bfe3ff}
.azul .sub{color:#e0e8ff}
.azul .btn{background:#fff;color:var(--azul);box-shadow:0 14px 30px -12px rgba(0,0,0,.35)}
.azul::before{content:"";position:absolute;right:-200px;bottom:-260px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,rgba(34,184,248,.45),rgba(34,184,248,0) 70%)}

/* og: 1200×630 para la vista previa del enlace (Facebook, WhatsApp, LinkedIn). Misma composición lateral, más compacta. */
html.og,html.og body{width:1200px;height:630px}
.og{width:1200px;height:630px}
.og .marca{left:60px;top:48px;gap:14px}.og .marca img{width:70px;height:70px}.og .marca b{font-size:40px}.og .marca small{font-size:9.5px;margin-top:8px}
.og .col{left:60px;top:170px;width:560px}
.og .eyebrow{font-size:18px}
.og h1{margin-top:18px;font-size:60px}
.og .sub{margin-top:16px;font-size:24px}
.og .btn{margin-top:30px;font-size:26px;padding:16px 38px;border-radius:18px}
.og .url{display:none}
.og .portada{right:70px;top:70px;width:340px}
.og .hoja{right:-290px;top:110px;width:700px}
.og .card{right:-10px;top:70px;width:420px;transform:rotate(5deg) scale(.86);transform-origin:top right}
.azul.og::before{width:560px;height:560px;right:-160px;bottom:-240px}

/* producto: captura real dentro de un celular, y pantalla de escritorio detrás (como el post de «Mi firma»). */
.tel{background:#0f1115;padding:14px;border-radius:62px;box-shadow:0 50px 90px -30px rgba(11,18,64,.55),0 0 0 2px #c9ced8,inset 0 0 0 2px #2a2d33;position:relative}
.tel img{display:block;width:100%;border-radius:48px}
.tel::after{content:"";position:absolute;top:26px;left:50%;transform:translateX(-50%);width:118px;height:32px;border-radius:20px;background:#0f1115}
.pantalla{background:#fff;border-radius:18px;overflow:hidden}
.pantalla .barra{height:40px;background:#f1f3f7;display:flex;align-items:center;gap:9px;padding:0 18px;border-bottom:1px solid #e3e6ec}
.pantalla .barra i{width:12px;height:12px;border-radius:50%;background:#d5d9e1}
.pantalla .barra span{margin-left:14px;flex:1;max-width:320px;height:24px;border-radius:12px;background:#fff;font-size:13px;color:#64748b;display:flex;align-items:center;padding-left:14px;font-weight:600}
.pantalla img{display:block;width:100%}
.lat .vis.celular{right:34px;top:300px;width:356px;transform:rotate(4deg);z-index:1}
.lat .vis.atras{right:-300px;top:150px;width:760px;transform:rotate(-8deg);z-index:0;opacity:.98}
.lat .vis.pantalla.sola{right:-560px;top:330px;width:960px;transform:rotate(-6deg)}
.lat.producto .col{width:560px}.lat.producto h1{font-size:80px}.lat.producto .sub{font-size:32px}

/* carrusel: láminas 1080×1350 (portada, pasos numerados y cierre). */
.lam{display:flex;flex-direction:column;padding:84px 80px 76px}
.lam .marca img{width:78px;height:78px}.lam .marca b{font-size:46px}.lam .marca small{font-size:11px;margin-top:9px}
.lam .num{margin-top:110px;font-weight:800;font-size:200px;line-height:.85;letter-spacing:-.06em;background:linear-gradient(135deg,#22b8f8,#6d4ef5);-webkit-background-clip:text;color:transparent}
.lam h1{margin-top:40px;font-size:84px}
.lam .sub{margin-top:34px;font-size:38px;max-width:900px}
.lam .pie{margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:20px}
.lam .fuente{display:inline-block;padding:12px 24px;border-radius:999px;background:#eef2ff;color:var(--azul);font-weight:700;font-size:24px}
.lam .pag{font-weight:800;font-size:26px;color:#94a3b8;white-space:nowrap}
.lam .desliza{font-weight:800;font-size:32px;color:var(--azul)}
.lam.portada-car{background:var(--navy);color:#fff}
.lam.portada-car .marca img{background:#fff;border-radius:20px;padding:8px}
.lam.portada-car h1{margin-top:150px;font-size:110px}
.lam.portada-car h1 b{color:#7cc4ff}
.lam.portada-car .sub{color:#cbd5e1}
.lam.portada-car .desliza{color:#7cc4ff}
.lam.portada-car::before{content:"";position:absolute;right:-260px;top:-260px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,rgba(124,58,237,.45),rgba(124,58,237,0) 70%)}
.lam>*{position:relative}
.lam.cierre{background:linear-gradient(160deg,#2a6cff 0%,#1d5cf5 45%,#3b3fd8 100%);color:#fff}
.lam.cierre .marca img{background:#fff;border-radius:20px;padding:8px}
.lam.cierre h1{margin-top:150px;font-size:96px}.lam.cierre h1 b{color:#bfe3ff}
.lam.cierre .sub{color:#e0e8ff}
.lam.cierre .btn{align-self:flex-start;margin-top:60px;background:#fff;color:var(--azul)}
.lam.cierre .url{color:#fff}
.lam .tel-lam{position:absolute;right:70px;bottom:-140px;width:380px;transform:rotate(4deg)}
.lam.con-tel h1,.lam.con-tel .sub{max-width:560px}
.lam.paso:not(.con-tel) .num{margin-top:auto;font-size:260px}
.lam.paso:not(.con-tel) h1{font-size:104px}
.lam.paso:not(.con-tel) .sub{font-size:44px}
.lam.paso:not(.con-tel) .pie{margin-top:auto}
.lam.con-tel .tel-lam{width:420px;right:70px;bottom:-170px}
.lam.paso.con-tel .num{margin-top:70px}.lam.paso.con-tel h1{font-size:96px;max-width:900px}.lam.paso.con-tel .sub{max-width:480px;font-size:38px}
.lam.con-tel .pag{position:absolute;left:80px;bottom:76px}
.lam.portada-car h1{font-size:120px}.lam.portada-car .sub{font-size:44px}

/* historia: 1080×1920 (Facebook Stories). Cuenta regresiva con número gigante. */
html.historia,html.historia body{width:1080px;height:1920px}
.hist{width:1080px;height:1920px;background:var(--navy);color:#fff;display:flex;flex-direction:column;align-items:center;text-align:center;padding:150px 80px 170px}
.hist::before{content:"";position:absolute;right:-300px;top:-200px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(124,58,237,.5),rgba(124,58,237,0) 70%)}
.hist::after{content:"";position:absolute;left:-300px;bottom:-200px;width:800px;height:800px;border-radius:50%;background:radial-gradient(circle,rgba(14,165,233,.35),rgba(14,165,233,0) 70%)}
.hist>*{position:relative;z-index:1}
.hist .marca img{background:#fff;border-radius:22px;padding:10px;width:96px;height:96px}.hist .marca b{font-size:56px}.hist .marca small{font-size:13px}.hist .marca div{text-align:left}
.hist .eyebrow{margin-top:auto;font-size:34px;color:#7cc4ff}
.hist .faltan{margin-top:30px;font-size:60px;font-weight:800}
.hist .grande{font-weight:800;font-size:520px;line-height:.85;letter-spacing:-.06em;background:linear-gradient(135deg,#38bdf8,#a78bfa);-webkit-background-clip:text;color:transparent;padding:0 20px}
.hist .dias{font-size:64px;font-weight:800;margin-top:10px}
.hist .tip{margin-top:70px;font-size:44px;line-height:1.3;font-weight:600;color:#e2e8f0;max-width:900px}
.hist .fuente{margin-top:34px;display:inline-block;padding:14px 28px;border-radius:999px;background:rgba(255,255,255,.12);font-weight:700;font-size:28px}
.hist .url{margin-top:auto;font-size:40px;font-weight:700}

/* vertical (centro / dato / dato-navy) */
.ver{display:flex;flex-direction:column;align-items:center;text-align:center;padding:70px 64px 64px}
.ver .marca{gap:16px}.ver .marca img{width:78px;height:78px}.ver .marca b{font-size:46px}.ver .marca small{font-size:11px;margin-top:9px}
.ver .marca div{text-align:left}
.ver .eyebrow{margin-top:64px}
.ver h1{margin-top:24px;font-size:80px;max-width:940px}
.ver .sub{margin-top:20px;font-size:31px;max-width:860px}
.ver .vis-zona{flex:1;min-height:0;width:100%;display:flex;align-items:center;justify-content:center;margin:30px 0}
.ver .portada{height:100%;max-height:470px;transform:rotate(-4deg);border-radius:12px}
.ver .hoja{width:860px;max-height:100%;object-fit:cover;object-position:left top;transform:rotate(-3deg);border-radius:16px}
.ver .card{width:600px;transform:rotate(-3deg);padding:30px 40px}
.ver .card .t{margin-top:14px;font-size:32px}.ver .card ul{margin-top:10px}.ver .card li{padding:8px 0;font-size:20px}
.ver .url{margin-top:28px;font-size:30px}
.ver .grande{font-weight:800;font-size:280px;line-height:.85;letter-spacing:-.06em;background:linear-gradient(135deg,#22b8f8,#6d4ef5);-webkit-background-clip:text;color:transparent;padding:0 10px}
.ver .grande-txt{margin-top:18px;font-size:34px;font-weight:700;max-width:820px}
.ver .fuente{margin-top:26px;display:inline-block;padding:12px 24px;border-radius:999px;background:#eef2ff;color:var(--azul);font-weight:700;font-size:22px}
.dato-navy{background:var(--navy);color:#fff}
.dato-navy .marca img{background:#fff;border-radius:20px;padding:8px}
.dato-navy h1 b{color:#7cc4ff}
.dato-navy .grande-txt{color:#cbd5e1}
.dato-navy .fuente{background:rgba(255,255,255,.1);color:#fff}
.dato-navy .grande{background:linear-gradient(135deg,#38bdf8,#a78bfa);-webkit-background-clip:text}
.dato-navy::before{content:"";position:absolute;right:-260px;top:-260px;width:760px;height:760px;border-radius:50%;background:radial-gradient(circle,rgba(124,58,237,.45),rgba(124,58,237,0) 70%)}
.dato-navy>*{position:relative}
`;

const marca = `<div class="marca"><img src="${ISO}"><div><b>ADAMIA</b><small>SISTEMA INTEGRAL DE RECURSOS HUMANOS</small></div></div>`;
// Números largos («1/ene», «Por escrito») bajan de tamaño para no salirse; URLs largas, en una sola línea.
const tam = (t, base) => { const n = [...String(t)].length; return n <= 2 ? base : n <= 3 ? Math.round(base * .78) : n <= 5 ? Math.round(base * .56) : Math.round(base * .36); };
const urlCss = (u) => `white-space:nowrap;${u.length > 40 ? `font-size:${u.length > 50 ? 24 : 28}px` : ""}`;
const lista = (items = []) => `<ul>${items.map((x) => `<li><i>✓</i>${x}</li>`).join("")}</ul>`;

function visual(v) {
  if (!v) return "";
  if (v.tipo === "portada") return `<img class="vis portada sombra" src="${src(v.img)}">`;
  if (v.tipo === "celular") {
    const atras = v.atras ? `<div class="vis pantalla atras sombra"><div class="barra"><i></i><i></i><i></i><span>adamia.com.mx</span></div><img src="${src(v.atras)}"></div>` : "";
    return `${atras}<div class="vis celular"><div class="tel"><img src="${src(v.img)}"></div></div>`;
  }
  if (v.tipo === "pantalla") return `<div class="vis pantalla sola sombra"><div class="barra"><i></i><i></i><i></i><span>adamia.com.mx</span></div><img src="${src(v.img)}"></div>`;
  if (v.tipo === "hoja") return `<img class="vis hoja sombra" src="${src(v.img)}">`;
  if (v.tipo === "doc") return `<div class="vis card doc sombra"><div class="cab"><div class="ico" style="background:${v.color ?? "#1d5cf5"}">${v.letra ?? "W"}</div>${v.etiqueta}</div><div class="t">${v.titulo}</div>${lista(v.items)}</div>`;
  if (v.tipo === "ia") return `<div class="vis card ia sombra"><div class="cab"><div class="ico" style="background:linear-gradient(135deg,#22b8f8,#6d4ef5)">✦</div>Hazlo con IA</div><div class="t">${v.titulo}</div><div class="campo"><span>${v.campo}</span>${v.valor}</div><div class="gen">Generar borrador</div><div class="linea"></div><div class="linea" style="width:80%"></div><div class="linea" style="width:60%"></div></div>`;
  if (v.tipo === "ley") return `<div class="vis card ley sombra"><div class="barra"></div><div class="k">${v.k}</div><div class="g" style="font-size:${tam(v.grande,140)}px">${v.grande}</div><div class="e">${v.texto}</div><div class="f">${v.fuente}</div></div>`;
  return "";
}

function html(p) {
  const L = p.layout ?? "derecha";
  let cuerpo;
  if (L === "historia") {
    return `<!doctype html><html class="historia"><head><meta charset="utf-8"><style>${css}</style></head><body><div class="lienzo hist">${marca}
<div class="eyebrow">${p.eyebrow}</div><div class="faltan">${p.faltan ?? "Faltan"}</div><div class="grande">${p.grande}</div><div class="dias">${p.dias}</div>
<p class="tip">${p.tip}</p><div class="fuente">${p.fuente}</div><div class="url">${p.url}</div></div></body></html>`;
  }
  if (L === "lamina") {
    // Lámina de carrusel: p.clase = "portada-car" | "paso" | "cierre"; p.num, p.fuente, p.pag, p.tel (captura de celular).
    const tel = p.tel ? `<div class="tel-lam"><div class="tel"><img src="${src(p.tel)}"></div></div>` : "";
    const pie = p.clase === "cierre" ? `<div class="pie"><div class="url">adamia.com.mx</div><div class="pag">${p.pag}</div></div>`
      : `<div class="pie">${p.fuente ? `<div class="fuente">Fuente: ${p.fuente}</div>` : p.clase === "portada-car" ? `<div class="desliza">Desliza →</div>` : "<div></div>"}<div class="pag">${p.pag}</div></div>`;
    return `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div class="lienzo lam ${p.clase}${p.tel ? " con-tel" : ""}">${marca}
${p.num ? `<div class="num">${p.num}</div>` : ""}<h1>${p.titulo}</h1>${p.sub ? `<p class="sub">${p.sub}</p>` : ""}${p.clase === "cierre" ? `<div class="btn">${p.boton}</div>` : ""}${tel}${pie}</div></body></html>`;
  }
  if (L === "derecha" || L === "azul") {
    cuerpo = `<div class="lienzo lat ${L}${p.og ? " og" : ""}${["celular", "pantalla"].includes(p.visual?.tipo) ? " producto" : ""}">${visual(p.visual)}${marca}
<div class="col"><div class="eyebrow">${p.eyebrow}</div><h1>${p.titulo}</h1>${p.sub ? `<p class="sub">${p.sub}</p>` : ""}<div class="btn">${p.boton}</div></div>
<div class="url" style="${urlCss(p.url)}">${p.url}</div></div>`;
  } else {
    const v = p.visual;
    const dato = L.startsWith("dato");
    const zona = dato ? `<div><div class="grande" style="font-size:${tam(v.grande,280)}px">${v.grande}</div><div class="grande-txt">${v.texto}</div><div class="fuente">Fuente: ${v.fuente}</div></div>` : visual(v);
    cuerpo = `<div class="lienzo ver ${L}">${marca}<div class="eyebrow">${p.eyebrow}</div><h1>${p.titulo}</h1>${p.sub && !dato ? `<p class="sub">${p.sub}</p>` : ""}
<div class="vis-zona">${zona}</div><div class="btn">${p.boton}</div><div class="url" style="${urlCss(p.url)}">${p.url}</div></div>`;
  }
  return `<!doctype html><html${p.og ? ' class="og"' : ""}><head><meta charset="utf-8"><style>${css}</style></head><body>${cuerpo}</body></html>`;
}

const [, , entrada, salida, solo] = process.argv;
let posts = JSON.parse(fs.readFileSync(entrada, "utf8"));
if (solo) posts = posts.filter((p) => solo.split(",").includes(p.id));
fs.mkdirSync(salida, { recursive: true });
const nav = await chromium.launch();
const pag = await nav.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
for (const p of posts) {
  await pag.setViewportSize(p.og ? { width: 1200, height: 630 } : p.layout === "historia" ? { width: 1080, height: 1920 } : { width: 1080, height: 1350 });
  await pag.setContent(html(p), { waitUntil: "load" });
  await pag.evaluate(() => document.fonts.ready);
  // og: JPG (vista previa del enlace, ~70 KB); posts: PNG.
  await pag.screenshot(p.og ? { path: path.join(salida, `${p.id}.jpg`), type: "jpeg", quality: 88 } : { path: path.join(salida, `${p.id}.png`) });
  console.log(p.id);
}
await nav.close();
