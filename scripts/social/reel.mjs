// Reels 1080×1920 (~12 s): escenas HTML animadas con CSS → video con Playwright (recordVideo) → MP4 H.264 con ffmpeg.
// Uso: NODE_PATH=$(npm root -g) node scripts/social/reel.mjs <reels.json> <carpetaSalida>
// Reel: { id, escenas: [{ tipo: "texto"|"tel"|"cierre", dur, eyebrow?, titulo, sub?, fuente?, img? }] }
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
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
html,body{width:1080px;height:1920px;overflow:hidden;font-family:PJS,sans-serif;-webkit-font-smoothing:antialiased;background:#0b1240}
.esc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;text-align:center;padding:200px 80px;opacity:0;color:#fff}
.esc.texto,.esc.cierre{justify-content:center;background:#0b1240}
.esc.tel{background:#f4f7ff;color:#0b1240;padding-top:170px}
.esc.cierre{background:linear-gradient(160deg,#2a6cff,#1d5cf5 45%,#3b3fd8)}
.esc::before{content:"";position:absolute;right:-300px;top:-250px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle,rgba(124,58,237,.45),rgba(124,58,237,0) 70%)}
.esc.tel::before{background:radial-gradient(circle,rgba(29,92,245,.18),rgba(29,92,245,0) 70%)}
.esc>*{position:relative}
.eyebrow{font-weight:800;font-size:38px;letter-spacing:.14em;text-transform:uppercase;color:#7cc4ff}
.esc.tel .eyebrow{color:#1d5cf5}
h1{margin-top:30px;font-weight:800;font-size:118px;line-height:1.02;letter-spacing:-.04em}
h1 b{color:#7cc4ff}.esc.tel h1{font-size:96px}.esc.tel h1 b{color:#1d5cf5}
.sub{margin-top:34px;font-size:48px;line-height:1.3;font-weight:600;color:#dbe4ff;max-width:900px}
.esc.tel .sub{color:#334155}
.fuente{margin-top:40px;padding:14px 30px;border-radius:999px;background:rgba(255,255,255,.12);font-weight:700;font-size:32px}
.tel-w{margin-top:60px;width:560px;background:#0f1115;padding:18px;border-radius:84px;box-shadow:0 60px 120px -40px rgba(11,18,64,.6),0 0 0 3px #c9ced8;position:relative}
.tel-w img{display:block;width:100%;border-radius:66px}
.tel-w::after{content:"";position:absolute;top:34px;left:50%;transform:translateX(-50%);width:160px;height:44px;border-radius:24px;background:#0f1115}
.marca{display:flex;align-items:center;gap:26px}
.marca img{width:150px;height:150px;background:#fff;border-radius:36px;padding:16px}
.marca b{font-weight:700;font-size:92px;letter-spacing:.11em}
.btn{margin-top:80px;background:#fff;color:#1d5cf5;padding:34px 70px;border-radius:36px;font-weight:800;font-size:56px}
.url{margin-top:44px;font-size:52px;font-weight:700}
@keyframes entra{0%{opacity:0;transform:translateY(60px) scale(.98)}100%{opacity:1;transform:none}}
@keyframes sube{0%{transform:translateY(500px)}100%{transform:none}}
@keyframes sale{to{opacity:0}}
`;

function html(reel) {
  let t = 0.3;
  const escenas = reel.escenas.map((e, i) => {
    const ini = t; t += e.dur;
    const fin = i === reel.escenas.length - 1 ? "" : `,sale .35s ease ${(t - 0.35).toFixed(2)}s forwards`;
    const anim = `style="animation:entra .55s cubic-bezier(.2,.8,.2,1) ${ini.toFixed(2)}s forwards${fin}"`;
    if (e.tipo === "cierre") return `<div class="esc cierre" ${anim}><div class="marca"><img src="${ISO}"><b>ADAMIA</b></div><h1 style="margin-top:90px">${e.titulo}</h1>${e.sub ? `<p class="sub">${e.sub}</p>` : ""}<div class="btn">Pide una demostración</div><div class="url">adamia.com.mx</div></div>`;
    if (e.tipo === "tel") return `<div class="esc tel" ${anim}>${e.eyebrow ? `<div class="eyebrow">${e.eyebrow}</div>` : ""}<h1>${e.titulo}</h1><div class="tel-w" style="animation:sube .8s cubic-bezier(.2,.8,.2,1) ${ini.toFixed(2)}s both"><img src="${src(e.img)}"></div></div>`;
    return `<div class="esc texto" ${anim}>${e.eyebrow ? `<div class="eyebrow">${e.eyebrow}</div>` : ""}<h1>${e.titulo}</h1>${e.sub ? `<p class="sub">${e.sub}</p>` : ""}${e.fuente ? `<div class="fuente">${e.fuente}</div>` : ""}</div>`;
  });
  return { doc: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${escenas.join("")}</body></html>`, dur: t + 0.4 };
}

const [, , entrada, salida] = process.argv;
const reels = JSON.parse(fs.readFileSync(entrada, "utf8"));
fs.mkdirSync(salida, { recursive: true });
const nav = await chromium.launch();
for (const r of reels) {
  const { doc, dur } = html(r);
  const tmp = fs.mkdtempSync(path.join(salida, "grab-"));
  const ctx = await nav.newContext({ viewport: { width: 1080, height: 1920 }, recordVideo: { dir: tmp, size: { width: 1080, height: 1920 } } });
  const pag = await ctx.newPage();
  // Cargar con las animaciones en pausa, esperar la fuente y arrancar todo a la vez.
  await pag.setContent(doc.replace("<style>", "<style>*{animation-play-state:paused!important}"), { waitUntil: "load" });
  await pag.evaluate(() => document.fonts.ready);
  const inicio = Date.now();
  await pag.evaluate(() => { document.querySelector("style").textContent = document.querySelector("style").textContent.replace("*{animation-play-state:paused!important}", ""); });
  await pag.waitForTimeout(dur * 1000);
  const video = pag.video();
  await ctx.close();
  const webm = await video.path();
  const corte = Math.max(0, (Date.now() - inicio) / 1000 - dur); // nada: el recorte se hace al inicio
  const salidaMp4 = path.join(salida, `${r.id}.mp4`);
  // Recorta lo que se grabó antes de arrancar las animaciones (aprox. el tiempo de carga).
  const total = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", webm]).toString());
  const ss = Math.max(0, total - dur);
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", ss.toFixed(2), "-i", webm, "-t", dur.toFixed(2), "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-movflags", "+faststart", "-an", salidaMp4]);
  // Portada del reel (cuadro a la mitad) para revisarlo.
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-ss", (dur * 0.45).toFixed(2), "-i", salidaMp4, "-frames:v", "1", path.join(salida, `${r.id}-cuadro.png`)]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(r.id, dur.toFixed(1) + "s", corte >= 0 ? "" : "");
}
await nav.close();
