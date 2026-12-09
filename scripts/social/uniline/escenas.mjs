import fs from "node:fs";
export const D = "/tmp/claude-0/s/826247413018/scratchpad/uniline/";
const b = (f) => fs.readFileSync(D + f).toString("base64");
const font = (fam, f, w) => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${b(f)}) format("woff2");font-weight:${w}}`;
export const ZORRO = `data:image/png;base64,${b("zorro.png")}`, LOGO = `data:image/png;base64,${b("logo-uniline.png")}`;
const FPS = 30;
export const css = `${font("BC","BarlowCondensed-800.woff2",800)}${font("B","Barlow-500.woff2",500)}${font("B","Barlow-700.woff2",700)}${font("M","JetBrainsMono-500.woff2",500)}${font("M","JetBrainsMono-700.woff2",700)}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:B,sans-serif;-webkit-font-smoothing:antialiased;background:#0f1b3d}
.o{color:#ff6a13}.n{color:#0f1b3d}
.esc{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:330px 80px 440px;opacity:0;overflow:hidden}
.navy{background:radial-gradient(circle at 85% 10%,#1d2d63 0%,#0f1b3d 45%,#0a1229 100%);color:#fff}
.orange{background:linear-gradient(160deg,#ff7a26,#ff6a13 55%,#f25a05);color:#fff}
.light{background:#fbfbfd;color:#0f1b3d}
.esc>*{position:relative}
.kick{font-family:M;font-weight:700;font-size:40px;letter-spacing:.06em;text-transform:uppercase;color:#ff6a13}
.orange .kick{color:#0f1b3d}
h1{font-family:BC;font-weight:800;text-transform:uppercase;line-height:.93;font-size:150px;margin-top:26px}
.sub{margin-top:40px;font-size:52px;line-height:1.28;font-weight:500}
.navy .sub{color:#c7d2f2}.light .sub{color:#334155}
ul{list-style:none;margin-top:50px;display:flex;flex-direction:column;gap:30px}
li{display:flex;gap:26px;align-items:flex-start;font-size:54px;line-height:1.2;font-weight:700}
li i{flex:0 0 64px;height:64px;border-radius:50%;background:#ff6a13;display:flex;align-items:center;justify-content:center}
li i.x{background:#94a3b8}
.term{margin-top:50px;background:#0b1430;border:3px solid #24346b;border-radius:30px;overflow:hidden;font-family:M;font-size:40px;line-height:1.45;color:#e6ebff}
.term .bar{background:#16224a;padding:22px 28px;display:flex;gap:14px;align-items:center}.term .bar i{width:20px;height:20px;border-radius:50%}
.term .bar span{margin-left:16px;color:#8ea0d6;font-size:30px}
.term .cd{padding:34px 38px}
.btn{display:inline-block;align-self:flex-start;background:#ff6a13;color:#fff;font-weight:700;font-size:54px;padding:34px 60px;border-radius:999px;margin-top:56px}
.orange .btn{background:#0f1b3d}
.url{margin-top:34px;font-family:M;font-weight:700;font-size:40px}
.cm{color:#7f92cf}
.big{font-family:BC;font-weight:800;line-height:.9}
.card{background:#fff;border-radius:40px;padding:44px 50px;color:#0f1b3d;box-shadow:0 30px 60px -20px rgba(15,27,61,.45)}
.light .card{border:3px solid #e3e7f2}
.hdr{position:absolute;left:80px;top:120px;z-index:9;background:#fff;border-radius:26px;padding:14px 26px}.hdr img{width:150px;display:block}
.web{position:absolute;right:80px;top:150px;z-index:9;font-weight:700;font-size:38px}
@keyframes entra{0%{opacity:0;transform:translateY(70px)}100%{opacity:1;transform:none}}
@keyframes ap{0%{opacity:0}100%{opacity:1}}
@keyframes sale{to{opacity:0}}
@keyframes pop{0%{opacity:0;transform:scale(.6)}70%{transform:scale(1.06)}100%{opacity:1;transform:none}}
@keyframes sube{0%{transform:translateY(400px)}100%{transform:none}}
.a{opacity:0;animation:entra .6s cubic-bezier(.2,.8,.2,1) both}
.p{opacity:0;animation:pop .6s cubic-bezier(.2,.8,.2,1) both}
`;
const CHK = `<svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>`;
const XX = `<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>`;

// Cada escena: { bg, dur, html(t0) } — t0 = segundo en que arranca la escena (para los retrasos de sus elementos).
const d = (t) => `animation-delay:${t.toFixed(2)}s`;
export const E = {
  hook: ({ kick, t, sub, bg = "navy", dur = 3.2, fs = 150 }) => ({ bg, dur, html: (t0) =>
    `${kick ? `<p class="kick a" style="${d(t0 + .1)}">${kick}</p>` : ""}<h1 class="a" style="font-size:${fs}px;${d(t0 + .25)}">${t}</h1>${sub ? `<p class="sub a" style="${d(t0 + .7)}">${sub}</p>` : ""}` }),
  lista: ({ kick, t, items, bg = "light", dur = 4.5, x = false, fs = 112 }) => ({ bg, dur, html: (t0) =>
    `${kick ? `<p class="kick a" style="${d(t0 + .1)}">${kick}</p>` : ""}<h1 class="a" style="font-size:${fs}px;${d(t0 + .2)}">${t}</h1><ul>${items.map((it, i) => `<li class="a" style="${d(t0 + .7 + i * .45)};${bg === "light" ? "color:#0f1b3d" : ""}"><i class="${x ? "x" : ""}">${x ? XX : CHK}</i><span>${it}</span></li>`).join("")}</ul>` }),
  term: ({ kick, t, lines, file = "prompt.md", dur = 5, fs = 104 }) => ({ bg: "navy", dur, html: (t0) =>
    `${kick ? `<p class="kick a" style="${d(t0 + .1)}">${kick}</p>` : ""}<h1 class="a" style="font-size:${fs}px;${d(t0 + .2)}">${t}</h1><div class="term a" style="${d(t0 + .5)}"><div class="bar"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i><span>${file}</span></div><div class="cd">${lines.map((l, i) => `<div class="a" style="animation-name:ap;${d(t0 + 1 + i * .5)}">${l}</div>`).join("")}</div></div>` }),
  zorro: ({ t, a, b2, p, dur = 4, bg = "orange", fs = 128 }) => ({ bg, dur, html: (t0) =>
    `<h1 class="a" style="font-size:${fs}px;margin-top:0;${d(t0 + .1)}">${t}</h1>
     <div style="display:flex;align-items:flex-end;gap:10px;margin-top:60px">
      <div style="flex:0 0 330px;height:520px;overflow:hidden;position:relative"><img class="a" src="${ZORRO}" style="opacity:1;width:330px;position:absolute;top:0;left:0;animation-name:sube;${d(t0 + .2)}"></div>
      <div class="card p" style="flex:1;margin-bottom:60px;${d(t0 + .6)}">${a ? `<p class="big" style="font-size:72px;text-transform:uppercase">${a}</p>` : ""}${b2 ? `<p class="big o" style="font-size:72px;text-transform:uppercase">${b2}</p>` : ""}${p ? `<p style="margin-top:20px;font-size:40px;line-height:1.3;color:#334155;font-weight:500">${p}</p>` : ""}</div></div>` }),
  raw: ({ bg = "navy", dur = 4, html }) => ({ bg, dur, html }),
  cierre: ({ kick, t, btn, url, bg = "orange", dur = 4, fs = 120, sub }) => ({ bg, dur, html: (t0) =>
    `${kick ? `<p class="kick a" style="${d(t0 + .1)}">${kick}</p>` : ""}<h1 class="a" style="font-size:${fs}px;${d(t0 + .2)}">${t}</h1>${sub ? `<p class="sub a" style="${d(t0 + .5)};color:${bg === "orange" ? "#fff" : ""}">${sub}</p>` : ""}<div class="btn p" style="${d(t0 + .8)}">${btn}</div>${url ? `<p class="url a" style="${d(t0 + 1.1)}">${url}</p>` : ""}` }),
};

