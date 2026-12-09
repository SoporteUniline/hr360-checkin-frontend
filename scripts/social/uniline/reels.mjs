// Reels Uniline 1080×1920 sin voz: escenas HTML animadas con CSS, capturadas cuadro por cuadro (deterministas) → MP4 H.264 + portada.
// Uso: NODE_PATH=$(npm root -g) node reels.mjs [slug1,slug2] [--preview]
import { createRequire } from "node:module"; import fs from "node:fs"; import { execFileSync } from "node:child_process";
const { chromium } = createRequire(import.meta.url)("playwright");
import { reels } from "./reels-data.mjs";
import { D, css, E, LOGO } from "./escenas.mjs";
const OUT = D + "cal/reels/"; fs.mkdirSync(OUT, { recursive: true });
const FPS = 30;
function docHTML(r) {
  let t = 0.15;
  const parts = r.escenas.map((e, i) => {
    const ini = t; t += e.dur;
    const last = i === r.escenas.length - 1;
    const anim = `animation:ap .35s ease ${ini.toFixed(2)}s both${last ? "" : `,sale .3s ease ${(t - 0.3).toFixed(2)}s forwards`}`;
    return `<div class="esc ${e.bg}" style="${anim};z-index:${i + 1}">${e.html(ini)}</div>`;
  });
  // encabezado fijo con logo (color de "uniline.mx" según el fondo de cada escena)
  const webs = r.escenas.map((e, i) => { let s = 0.15; for (let j = 0; j < i; j++) s += r.escenas[j].dur; return `<p class="web" style="color:${e.bg === "light" ? "#0f1b3d" : "#fff"};opacity:0;animation:ap .2s ${s.toFixed(2)}s both${i < r.escenas.length - 1 ? `,sale .2s ${(s + e.dur - .2).toFixed(2)}s forwards` : ""}">uniline.mx</p>`; }).join("");
  return { html: `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${parts.join("")}<div class="hdr"><img src="${LOGO}"></div>${webs}</body></html>`, dur: t + 0.35 };
}

const solo = process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2].split(",") : null;
const preview = process.argv.includes("--preview");
const nav = await chromium.launch();
const pg = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
for (const r of reels) {
  if (solo && !solo.includes(r.slug)) continue;
  const { html, dur } = docHTML(r);
  await pg.setContent(html); await pg.evaluate(() => document.fonts.ready);
  await pg.evaluate(() => document.getAnimations().forEach((a) => a.pause()));
  const seek = (s) => pg.evaluate((ms) => document.getAnimations().forEach((a) => { a.currentTime = ms; }), s * 1000);
  // portada: final de la primera escena; hoja de revisión: un cuadro por escena
  const tPort = 0.15 + r.escenas[0].dur - 0.45;
  await seek(tPort); await pg.screenshot({ path: `${OUT}${r.slug}-portada.png` });
  let s = 0.15; const marcas = [];
  for (const e of r.escenas) { marcas.push(s + e.dur - 0.45); s += e.dur; }
  for (const [i, m] of marcas.entries()) { await seek(m); await pg.screenshot({ path: `${OUT}_rev-${r.slug}-${i + 1}.png` }); }
  if (preview) { console.log(r.slug, "preview", dur.toFixed(1)); continue; }
  const tmp = fs.mkdtempSync(OUT + "fr-");
  const n = Math.ceil(dur * FPS);
  for (let f = 0; f < n; f++) { await seek(f / FPS); await pg.screenshot({ path: `${tmp}/${String(f).padStart(4, "0")}.jpg`, type: "jpeg", quality: 92 }); }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${tmp}/%04d.jpg`, "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo",
    "-shortest", "-vf", "format=yuv420p", "-c:v", "libx264", "-profile:v", "high", "-preset", "medium", "-crf", "20", "-r", String(FPS), "-c:a", "aac", "-b:a", "96k", "-movflags", "+faststart", `${OUT}${r.slug}.mp4`]);
  fs.rmSync(tmp, { recursive: true, force: true });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", `${OUT}${r.slug}-portada.png`, "-q:v", "3", `${OUT}${r.slug}-portada.jpg`]);
  console.log(r.slug, dur.toFixed(1) + "s", n, "cuadros");
}
await nav.close();
