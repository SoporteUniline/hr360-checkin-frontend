// Uso: NODE_PATH=$(npm root -g) node render.mjs [id...]
import { createRequire } from "node:module";
import fs from "node:fs";
import { pagina, LAYOUTS, CARR } from "./lib.mjs";
import { POSTS } from "./posts.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
fs.mkdirSync("out", { recursive: true });
const solo = process.argv.slice(2);
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1080, height: 1350 } });
for (const p of POSTS) {
  if (p.formato === "reel" || (solo.length && !solo.some((s) => p.id.includes(s)))) continue;
  const n = p.slides.length;
  for (const [i, s] of p.slides.entries()) {
    const html = s.layout ? LAYOUTS[s.layout](s) : CARR[s.tipo](s, i + 1, n);
    await page.setContent(pagina(html), { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready);
    const f = `out/${p.id}${n > 1 ? `-${i + 1}` : ""}.png`;
    await page.screenshot({ path: f, clip: { x: 0, y: 0, width: 1080, height: 1350 } });
    console.log("✓", f);
  }
}
await b.close();
