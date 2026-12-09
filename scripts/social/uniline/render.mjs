import { createRequire } from "node:module"; import fs from "node:fs";
const { chromium } = createRequire(import.meta.url)("playwright");
import { css } from "./plantillas.mjs"; import { posts } from "./posts.mjs";
const OUT = "/tmp/claude-0/s/826247413018/scratchpad/uniline/cal/img/"; fs.mkdirSync(OUT, { recursive: true });
const solo = process.argv[2]?.split(",");
const nav = await chromium.launch(); const pg = await nav.newPage({ viewport: { width: 1080, height: 1350 } });
const hoja = [];
for (const p of posts) {
  p.slides.forEach((_, i) => hoja.push({ f: `${p.fecha}-${p.slug}-${i + 1}.png`, l: `${p.fecha.slice(5)} ${p.hora} · ${p.slug} ${p.slides.length > 1 ? i + 1 : ""}` }));
  if (solo && !solo.includes(p.slug)) continue;
  for (const [i, h] of p.slides.entries()) {
    await pg.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${h}</body></html>`);
    await pg.evaluate(() => document.fonts.ready);
    const r = await pg.evaluate(() => { const c = document.querySelector(".col") || document.querySelector("h1"); const b = c.getBoundingClientRect(); const bub = [...document.querySelectorAll(".col")].map((e) => Math.round(e.getBoundingClientRect().bottom)); return { bottom: Math.round(b.bottom), right: Math.round(b.right), cols: bub }; });
    const f = `${p.fecha}-${p.slug}-${i + 1}.png`;
    await pg.screenshot({ path: OUT + f });
    console.log(f, JSON.stringify(r));
  }
}
// hoja de contacto
const cel = hoja.map((h) => `<div><img src="data:image/png;base64,${fs.existsSync(OUT + h.f) ? fs.readFileSync(OUT + h.f).toString("base64") : ""}"><p>${h.l}</p></div>`).join("");
const pg2 = await nav.newPage({ viewport: { width: 2000, height: 1000 } });
await pg2.setContent(`<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:20px;background:#e8ebf3;font:16px sans-serif;width:1960px}.g{display:grid;grid-template-columns:repeat(8,1fr);gap:14px}img{width:100%;display:block;border-radius:6px}p{margin:4px 0 0;font-size:14px;color:#0f1b3d}</style><div class="g">${cel}</div>`);
await pg2.screenshot({ path: OUT + "_hoja-contacto.png", fullPage: true });
await nav.close();
