// Plantillas basadas en las 3 propuestas aprobadas (estilos.mjs): A Banner claro, B Terminal navy, C Zorro guía naranja.
import fs from "node:fs";
export const D = "/tmp/claude-0/s/826247413018/scratchpad/uniline/";
const b = (f) => fs.readFileSync(D + f).toString("base64");
const font = (fam, f, w) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${b(f)}) format("woff2");font-weight:${w}}`;
const ZORRO = `data:image/png;base64,${b("zorro.png")}`, LOGO = `data:image/png;base64,${b("logo-uniline.png")}`;
export const css = `${font("BC","BarlowCondensed-800.woff2",800)}${font("B","Barlow-500.woff2",500)}${font("B","Barlow-700.woff2",700)}${font("M","JetBrainsMono-500.woff2",500)}${font("M","JetBrainsMono-700.woff2",700)}
*{margin:0;padding:0;box-sizing:border-box}:root{--n:#0f1b3d;--o:#ff6a13}
body{width:1080px;height:1350px;font-family:B,sans-serif;-webkit-font-smoothing:antialiased}
.L{position:relative;width:1080px;height:1350px;overflow:hidden}
.L>*{position:absolute}
h1,.bc{font-family:BC;font-weight:800;text-transform:uppercase;line-height:.94;letter-spacing:-.005em}
.o{color:var(--o)}.n{color:var(--n)}
.btn{display:inline-block;align-self:flex-start;background:var(--o);color:#fff;font-family:B;font-weight:700;font-size:36px;padding:24px 44px;border-radius:999px}
.btn.nv{background:var(--n)}
.col{display:flex;flex-direction:column;gap:30px}
.kick{font-family:M;font-weight:700;font-size:28px;letter-spacing:.06em;color:var(--o);text-transform:uppercase}
.p{font-size:36px;line-height:1.32;font-weight:500}
.pag{font-family:M;font-weight:700;font-size:26px;padding:10px 20px;border-radius:999px}
.lst{display:flex;flex-direction:column;gap:20px;list-style:none}
.lst li{display:flex;gap:20px;align-items:flex-start;font-size:36px;line-height:1.25;font-weight:700}
.lst li i{flex:0 0 46px;height:46px;border-radius:50%;background:var(--o);display:flex;align-items:center;justify-content:center;margin-top:-2px}
.card{background:#fff;border:2px solid #e3e7f2;border-radius:26px;padding:30px 34px;display:flex;flex-direction:column;gap:10px;box-shadow:0 18px 40px -26px rgba(15,27,61,.35)}
.card b{font-family:BC;font-weight:800;font-size:48px;text-transform:uppercase;color:var(--n);line-height:1}
.card em{font-style:normal;font-family:M;font-weight:700;font-size:22px;color:var(--o);letter-spacing:.06em}
.card span{font-size:31px;line-height:1.32;color:#334155;font-weight:500}
.term{background:#0b1430;border:2px solid #24346b;border-radius:24px;overflow:hidden;font-family:M;font-size:31px;line-height:1.5;color:#e6ebff}
.term .bar{background:#16224a;padding:16px 22px;display:flex;gap:10px;align-items:center}
.term .bar i{width:14px;height:14px;border-radius:50%}
.term .bar span{margin-left:14px;color:#8ea0d6;font-size:22px}
.term .cd{padding:28px 32px}
.cm{color:#7f92cf}
.sm{display:flex;flex-direction:column;gap:16px}.sm .card{padding:20px 30px;gap:6px}.sm .card b{font-size:40px}.sm .card span{font-size:29px}.sm .card em{font-size:20px}
.tip{background:rgba(255,106,19,.12);border-left:6px solid var(--o);border-radius:14px;padding:24px 30px;font-size:34px;line-height:1.35;color:#e6ebff;font-weight:500}
.tip b{color:var(--o)}
`;
const CHK = `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const X = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;
export const lista = (items, { color = "var(--n)", x = false, fs } = {}) => `<ul class="lst">${items.map((t) => `<li style="color:${color}${fs ? `;font-size:${fs}px` : ""}"><i${x ? ' style="background:#94a3b8"' : ""}>${x ? X : CHK}</i><span>${t}</span></li>`).join("")}</ul>`;
export const card = (t, d, em = "") => `<div class="card">${em ? `<em>${em}</em>` : ""}<b>${t}</b><span>${d}</span></div>`;
export const term = (archivo, html) => `<div class="term"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>${archivo}</span></div><div class="cd">${html}</div></div>`;
const pill = (top = 60) => `<div style="left:70px;top:${top}px;background:#fff;border-radius:22px;padding:12px 22px"><img src="${LOGO}" style="width:130px;display:block"></div>`;

// A · Banner claro (empresas)
export function A(o) {
  return `<div class="L" style="background:#fbfbfd">
  <svg style="left:0;top:0" width="1080" height="1350"><path d="M40 40 C -20 300, 20 700, 40 1000" stroke="#ff6a13" stroke-width="3" fill="none" opacity=".55"/><circle cx="44" cy="70" r="9" fill="none" stroke="#ff6a13" stroke-width="3"/></svg>
  <img src="${LOGO}" style="left:60px;top:46px;width:170px">
  ${o.pag ? `<div class="pag" style="right:60px;top:70px;background:var(--n);color:#fff">${o.pag}</div>` : ""}
  ${o.zorro ? `<img src="${ZORRO}" style="right:${o.zx ?? 20}px;top:${o.zy ?? 660}px;width:${o.zw ?? 300}px">` : ""}
  <svg style="left:0;top:0" width="1080" height="1350"><path d="M-40 1150 C 300 1060, 700 1200, 1120 1030 L1120 1400 L-40 1400Z" fill="#ff6a13"/><path d="M-40 1205 C 320 1120, 720 1250, 1120 1090 L1120 1400 L-40 1400Z" fill="#0f1b3d"/></svg>
  <div class="col" style="left:70px;top:${o.top ?? 250}px;width:${o.w ?? 940}px;gap:${o.gap ?? 30}px">
   ${o.kick ? `<p class="kick">${o.kick}</p>` : ""}
   <h1 style="font-size:${o.fs ?? 110}px;color:var(--n)">${o.t}</h1>
   ${o.body ?? ""}
   ${o.btn ? `<div class="btn">${o.btn}</div>` : ""}
  </div>
  <p style="left:72px;top:1268px;font-size:34px;font-weight:700;color:#fff">uniline.mx</p>
  ${o.next ? `<p style="right:70px;top:1268px;font-size:34px;font-weight:700;color:var(--o)">${o.next}</p>` : ""}</div>`;
}
// B · Terminal navy (programadores)
export function B(o) {
  return `<div class="L" style="background:radial-gradient(circle at 85% 10%,#1d2d63 0%,#0f1b3d 45%,#0a1229 100%);color:#fff">
  ${pill()}
  ${o.pag ? `<div class="pag" style="right:60px;top:78px;background:#16224a;color:#8ea0d6;border:2px solid #24346b">${o.pag}</div>` : ""}
  ${o.zorro ? `<img src="${ZORRO}" style="right:-10px;top:${o.zy ?? 1085}px;width:${o.zw ?? 185}px;transform:rotate(-6deg)">` : ""}
  <div class="col" style="left:70px;top:${o.top ?? 230}px;width:940px;gap:${o.gap ?? 34}px">
   ${o.kick ? `<p class="kick">${o.kick}</p>` : ""}
   <h1 style="font-size:${o.fs ?? 100}px">${o.t}</h1>
   ${o.body ?? ""}
   ${o.btn ? `<div class="btn">${o.btn}</div>` : ""}
  </div>
  <p style="left:72px;top:1272px;font-size:30px;font-weight:700;color:#8ea0d6">uniline.mx</p>
  ${o.next ? `<p style="right:70px;top:1272px;font-size:30px;font-weight:700;color:var(--o)">${o.next}</p>` : ""}</div>`;
}
// C · Zorro guía naranja (carruseles y campañas)
export function C(o) {
  return `<div class="L" style="background:linear-gradient(160deg,#ff7a26,#ff6a13 55%,#f25a05)">
  <svg style="left:0;top:0" width="1080" height="1350"><circle cx="980" cy="120" r="260" fill="#ff8f4a" opacity=".5"/></svg>
  ${pill()}
  ${o.pag ? `<div class="pag" style="right:60px;top:78px;background:#fff;color:var(--n)">${o.pag}</div>` : ""}
  <h1 style="left:70px;top:${o.top ?? 240}px;font-size:${o.fs ?? 116}px;color:#fff;width:940px">${o.t}</h1>
  <img src="${ZORRO}" style="left:${o.zx ?? 10}px;top:${o.zy ?? 620}px;width:${o.zw ?? 360}px">
  <svg style="left:0;top:0" width="1080" height="1350"><path d="M-40 1220 C 300 1150, 700 1280, 1120 1150 L1120 1400 L-40 1400Z" fill="#0f1b3d"/></svg>
  <div class="col" style="left:${o.bx ?? 420}px;top:${o.by ?? 640}px;width:${o.bw ?? 600}px;gap:40px">
   <div style="position:relative;background:#fff;border-radius:40px;padding:40px 44px;box-shadow:0 30px 60px -20px rgba(15,27,61,.45)">
    ${o.bubble}
    <div style="position:absolute;left:-28px;bottom:70px;width:0;height:0;border-top:26px solid transparent;border-bottom:26px solid transparent;border-right:30px solid #fff"></div></div>
   ${o.btn ? `<div class="btn nv">${o.btn}</div>` : ""}
  </div>
  <p style="right:70px;top:1272px;font-size:34px;font-weight:700;color:#fff">uniline.mx</p>
  ${o.next ? `<p style="left:72px;top:1272px;font-size:34px;font-weight:700;color:var(--o)">${o.next}</p>` : ""}</div>`;
}
export const bub = (a, b2, p) => `<p class="bc" style="font-size:56px;color:var(--n);line-height:1">${a}</p>${b2 ? `<p class="bc" style="font-size:56px;color:var(--o);line-height:1">${b2}</p>` : ""}${p ? `<p style="margin-top:20px;font-size:31px;line-height:1.35;color:#334155;font-weight:500">${p}</p>` : ""}`;
