// Piezas comunes: CSS de marca Mamux, íconos, celular, pantallas maqueta y layouts 1080×1350.
import fs from "node:fs";
import path from "node:path";
const DIR = path.dirname(new URL(import.meta.url).pathname);
const b64 = (p) => fs.readFileSync(path.join(DIR, p)).toString("base64");
export const img = (p) => `data:image/png;base64,${b64(p)}`;
const FUENTE = b64("assets/manrope-latin.woff2");
export const LOGO = img("assets/logo.png");

const I = {
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  truck: '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
  wifioff: '<path d="M12 20h.01"/><path d="M8.5 16.429a5 5 0 0 1 7 0"/><path d="M5 12.859a10 10 0 0 1 5.17-2.69"/><path d="M19 12.859a10 10 0 0 0-2.007-1.523"/><path d="M2 8.82a15 15 0 0 1 4.177-2.643"/><path d="M22 8.82a15 15 0 0 0-11.288-3.764"/><path d="m2 2 20 20"/>',
  file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
  sparkles: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>',
  box: '<path d="m7.5 4.27 9 5.15"/><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  tag: '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1.2" fill="currentColor"/>',
  cart: '<circle cx="8" cy="21" r="1"/><circle cx="19" cy="21" r="1"/><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  msg: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  store: '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/>',
  printer: '<path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><path d="M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6"/><rect x="6" y="14" width="12" height="8" rx="1"/>',
  chart: '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2" ry="2"/><path d="M12 18h.01"/>',
  monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8"/><path d="M12 17v4"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  sync: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  nav: '<polygon points="3 11 22 2 13 21 11 13 3 11"/>',
  cal: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
  receipt: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8"/><path d="M12 17.5v-11"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 7v10"/><path d="M12 7v10"/><path d="M17 7v10"/>',
  menu: '<path d="M4 6h16"/><path d="M4 12h16"/><path d="M4 18h16"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>',
  play: '<circle cx="12" cy="12" r="10"/><polygon points="10 8 16 12 10 16 10 8"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  coins: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
  layers: '<path d="m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"/><path d="m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"/><path d="m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>',
};
export const ico = (n, s = 24, w = 2) =>
  `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${I[n]}</svg>`;

export const CSS = `
@font-face{font-family:Manrope;src:url(data:font/woff2;base64,${FUENTE}) format("woff2");font-weight:200 800}
*{margin:0;padding:0;box-sizing:border-box}
:root{--navy:#0B3155;--nar:#FF6B00;--gris:#64748B;--txt:#1F2937;--suave:#F5F7FA;--borde:#E2E8F0;--verde:#16a34a}
html,body{font-family:Manrope,sans-serif;-webkit-font-smoothing:antialiased;background:#fff}
.lienzo{position:relative;width:1080px;height:1350px;overflow:hidden;background:#fbfcfe;color:var(--navy)}
.lienzo>*{position:absolute}
.logo{height:118px}
.logo img{height:118px;display:block}
.logo.pill{background:#fff;border-radius:30px;padding:10px 22px}
.logo.pill img{height:98px}
h1{font-weight:800;font-size:92px;line-height:1.02;letter-spacing:-.04em;color:var(--navy)}
h1 b{color:var(--nar);font-weight:800}
.sub{font-size:36px;line-height:1.3;font-weight:500;color:var(--gris)}
.plat{display:flex;gap:16px;align-items:center;color:#475569;font-size:24px;font-weight:600}
.plat span{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:14px;background:#eef2f7}
.btn{display:inline-flex;align-items:center;gap:16px;background:var(--nar);color:#fff;padding:26px 46px;border-radius:28px;font-weight:800;font-size:40px;box-shadow:0 18px 34px -14px rgba(255,107,0,.7)}
.url{font-size:34px;font-weight:700;color:var(--navy)}
.vinetas{list-style:none}
.vinetas li{display:flex;gap:16px;align-items:flex-start;font-size:33px;line-height:1.25;font-weight:600;color:var(--txt);padding:9px 0}
.vinetas li i{flex:none;width:42px;height:42px;border-radius:50%;background:#fff1e6;color:var(--nar);display:grid;place-items:center;margin-top:-1px}
.eyebrow{display:inline-flex;align-items:center;gap:12px;font-weight:800;font-size:26px;letter-spacing:.14em;text-transform:uppercase;color:var(--nar)}
/* decoración tipo referencia: arcos durazno y azul claro */
.deco1{right:-260px;bottom:-300px;width:900px;height:900px;border-radius:50%;background:radial-gradient(circle at 40% 40%,#ffe2cc 0%,#ffd2b0 55%,rgba(255,210,176,0) 71%)}
.deco2{right:-120px;top:420px;width:760px;height:760px;border-radius:50%;border:70px solid #e6eef8}
/* celular */
.tel{width:418px;background:#101318;padding:14px;border-radius:64px;box-shadow:0 60px 100px -34px rgba(11,49,85,.55),0 0 0 2px #c9ced8,inset 0 0 0 2px #2a2d33;transform-origin:top left}
.tel .scr{position:relative;width:390px;height:844px;border-radius:50px;overflow:hidden;background:#fff}
.tel .scr>img{display:block;width:390px}
.tel::after{content:"";position:absolute;top:28px;left:50%;transform:translateX(-50%);width:120px;height:34px;border-radius:20px;background:#101318}
.badge-flot{background:#fff;border-radius:24px;padding:18px 24px;box-shadow:0 24px 50px -18px rgba(11,49,85,.45);display:flex;gap:14px;align-items:center;font-weight:800;font-size:26px;color:var(--navy)}
.badge-flot small{display:block;font-weight:600;font-size:20px;color:var(--gris);margin-top:2px}
.badge-flot .c{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;flex:none}
/* pantallas maqueta (390×844, estilo app Mamux) */
.m{font-family:Manrope;color:var(--txt);font-size:15px;height:100%;display:flex;flex-direction:column;background:#fff}
.m .st{height:46px;display:flex;justify-content:space-between;align-items:center;padding:0 30px;font-weight:700;font-size:15px;color:#0f172a}
.m .hd{display:flex;align-items:center;gap:12px;padding:8px 18px 12px;border-bottom:1px solid var(--borde)}
.m .hd b{font-size:19px;color:var(--navy);font-weight:800;flex:1}
.m .chip{white-space:nowrap;flex:none;display:inline-flex;align-items:center;gap:6px;padding:5px 12px;border-radius:999px;background:#eef2f7;color:var(--navy);font-weight:700;font-size:13px}
.m .chip.v{background:#dcfce7;color:#166534}.m .chip.o{background:#fff1e6;color:#c2410c}.m .chip.a{background:#e0ecff;color:#1e40af}
.m .bd{flex:1;padding:14px 16px;display:flex;flex-direction:column;gap:12px;overflow:hidden}
.m .card{border:1.5px solid var(--borde);border-radius:16px;padding:14px 16px;background:#fff}
.m .card.s{background:var(--suave);border-color:transparent}
.m .k{font-size:12px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--gris)}
.m .g{font-size:30px;font-weight:800;color:var(--navy);letter-spacing:-.02em}
.m .row{display:flex;justify-content:space-between;align-items:center;gap:10px}
.m .li{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1.5px solid var(--borde);border-radius:14px}
.m .li .n{width:30px;height:30px;border-radius:50%;background:#eef2f7;display:grid;place-items:center;font-weight:800;color:var(--navy);font-size:14px;flex:none}
.m .li b{display:block;font-size:16px;font-weight:700;color:#0f172a}
.m .li small{display:block;font-size:13px;color:var(--gris);margin-top:2px}
.m .bt{background:var(--navy);color:#fff;border-radius:14px;padding:15px;text-align:center;font-weight:800;font-size:17px}
.m .bt.o{background:var(--nar)}
.m .bt.l{background:#fff;color:var(--navy);border:1.5px solid var(--borde)}
.m .nv{display:flex;justify-content:space-around;border-top:1px solid var(--borde);padding:10px 0 22px;color:#94a3b8;font-size:12px;font-weight:700}
.m .nv div{display:flex;flex-direction:column;align-items:center;gap:4px}
.m .nv .on{color:var(--navy)}
.m .bar{height:10px;border-radius:6px;background:#eef2f7;overflow:hidden}.m .bar i{display:block;height:100%;background:var(--navy);border-radius:6px}
/* escritorio */
.pc{background:#fff;border-radius:22px;overflow:hidden;box-shadow:0 60px 110px -40px rgba(0,0,0,.55),0 0 0 2px rgba(255,255,255,.25)}
.pc .barra{height:44px;background:#eef1f6;display:flex;align-items:center;gap:10px;padding:0 20px}
.pc .barra i{width:13px;height:13px;border-radius:50%;background:#cfd5df}
.pc .barra span{margin-left:16px;height:26px;width:300px;border-radius:13px;background:#fff;font-size:15px;color:#64748b;display:flex;align-items:center;padding-left:14px;font-weight:700}
.pc img{display:block;width:100%}
`;

export const pagina = (cuerpo, w = 1080, h = 1350) =>
  `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}html,body{width:${w}px;height:${h}px}</style></head><body>${cuerpo}</body></html>`;

export const plataformas = (oscuro) =>
  `<div class="plat" ${oscuro ? 'style="color:#e2e8f0"' : ""}>${[["phone", "Android"], ["phone", "iPhone"], ["monitor", "Web"]]
    .map(([i, t]) => `<span ${oscuro ? 'style="background:rgba(255,255,255,.12)"' : ""}>${ico(i, 26)}${t}</span>`).join("")}</div>`;
export const boton = (txt = "Conoce más", estilo = "") => `<div class="btn" style="${estilo}">${txt} ${ico("arrow", 40, 2.6)}</div>`;
export const logo = (pill, estilo = "") => `<div class="logo ${pill ? "pill" : ""}" style="${estilo}"><img src="${LOGO}"></div>`;

/** Celular con contenido (img de captura real o HTML de maqueta). */
export const tel = (contenido, estilo = "") =>
  `<div class="tel" style="${estilo}"><div class="scr">${contenido.startsWith("data:") ? `<div style="height:46px;background:#fff"></div><img src="${contenido}" style="height:798px;width:auto;margin:0 auto">` : contenido}</div></div>`;

const st = `<div class="st"><span>9:41</span><span style="letter-spacing:2px">▂▄▆ ▮</span></div>`;
const nav = (on) => `<div class="nv">${[["users", "Clientes"], ["cart", "Vender"], ["wallet", "Cobros"], ["box", "Stock"], ["menu", "Más"]]
  .map(([i, t]) => `<div class="${t === on ? "on" : ""}">${ico(i, 22)}${t}</div>`).join("")}</div>`;
const hd = (titulo, der = "", atras = true) => `<div class="hd">${atras ? ico("back", 22) : ico("menu", 22)}<b>${titulo}</b>${der}</div>`;
const m = (...partes) => `<div class="m">${st}${partes.join("")}</div>`;

/** Pantallas maqueta. Datos de ejemplo, sin datos personales reales. */
export const PANT = {
  mapa: () => m(hd("Mapa en vivo", `<span class="chip v">● 4 en ruta</span>`, false), `
    <div style="position:relative;flex:1;background:#eef2ee;overflow:hidden">
      <svg width="390" height="640" viewBox="0 0 390 640" style="position:absolute;inset:0">
        <rect width="390" height="640" fill="#eef1f4"/>
        <g stroke="#fff" stroke-width="16" fill="none" stroke-linecap="round">
          <path d="M-20 120 L420 70"/><path d="M-20 300 L420 260"/><path d="M-20 470 L420 450"/><path d="M-20 600 L420 610"/>
          <path d="M70 -20 L110 660"/><path d="M220 -20 L240 660"/><path d="M340 -20 L330 660"/>
        </g>
        <g stroke="#fff" stroke-width="7" fill="none"><path d="M-20 200 L420 160"/><path d="M160 -20 L175 660"/><path d="M-20 380 L420 360"/></g>
        <rect x="250" y="300" width="70" height="60" rx="10" fill="#d7ead9"/><rect x="20" y="490" width="80" height="70" rx="10" fill="#d7ead9"/>
        <path d="M95 560 L105 470 L232 455 L226 268 L330 258 L322 120 L215 135" stroke="#0B3155" stroke-width="6" fill="none" stroke-dasharray="2 12" stroke-linecap="round"/>
        <path d="M95 560 L105 470 L232 455 L229 360" stroke="#FF6B00" stroke-width="7" fill="none" stroke-linecap="round"/>
      </svg>
      ${[[95, 560, "1", 1], [232, 455, "2", 1], [330, 258, "3", 0], [322, 120, "4", 0], [215, 135, "5", 0]]
        .map(([x, y, n, ok]) => `<div style="position:absolute;left:${x - 16}px;top:${y - 16}px;width:32px;height:32px;border-radius:50%;background:${ok ? "#16a34a" : "#0B3155"};color:#fff;font-weight:800;display:grid;place-items:center;border:3px solid #fff;font-size:14px">${n}</div>`).join("")}
      <div style="position:absolute;left:204px;top:330px;width:56px;height:56px;border-radius:50%;background:rgba(255,107,0,.22)"></div>
      <div style="position:absolute;left:214px;top:340px;width:36px;height:36px;border-radius:50%;background:#FF6B00;border:4px solid #fff;display:grid;place-items:center;color:#fff">${ico("truck", 18, 2.4)}</div>
      <div style="position:absolute;left:14px;right:14px;bottom:14px" class="card">
        <div class="row"><b style="font-size:17px;color:var(--navy)">Ruta Norte · Unidad 03</b><span class="chip v">En movimiento</span></div>
        <div style="margin-top:8px;color:var(--gris);font-size:14px;font-weight:600">${ico("pin", 14)} Av. Juárez 220, Centro</div>
        <div style="margin-top:4px;color:var(--gris);font-size:14px;font-weight:600">Última señal: hace 1 min · 2 de 5 paradas</div>
      </div>
    </div>`),
  cfdi: () => m(hd("Factura VTA-004821", `<span class="chip v">Timbrada</span>`), `<div class="bd">
      <div class="card s"><div class="k">Cliente</div><b style="font-size:19px;color:var(--navy);display:block;margin-top:4px">Abarrotes Doña Mary</b>
      <div style="color:var(--gris);font-weight:600;margin-top:4px">Uso CFDI G01 · Régimen 626</div></div>
      <div class="card"><div class="row"><span class="k">CFDI 4.0</span><span class="chip a">Ingreso</span></div>
        <div style="margin-top:10px;font-size:13px;color:var(--gris);font-weight:700">Folio fiscal (UUID)</div>
        <div style="font-family:monospace;font-size:13px;color:#0f172a;margin-top:2px">8F3A1C2E-…-41B7D9</div>
        <div style="border-top:1px solid var(--borde);margin:12px 0"></div>
        <div class="row" style="font-weight:600;color:var(--gris)"><span>Subtotal</span><span>$5,837.17</span></div>
        <div class="row" style="font-weight:600;color:var(--gris);margin-top:6px"><span>IVA 16%</span><span>$933.95</span></div>
        <div class="row" style="margin-top:10px"><b style="font-size:18px">Total</b><b class="g" style="font-size:26px">$6,771.12</b></div></div>
      <div class="row" style="gap:10px"><div class="bt l" style="flex:1">${ico("file", 16)} PDF</div><div class="bt l" style="flex:1">XML</div></div>
      <div class="li"><div class="n" style="background:#dcfce7;color:#166534">${ico("wallet", 15)}</div><div style="flex:1"><b>Cobrada en ruta</b><small>Efectivo · aplicada a la venta</small></div><span class="chip v">Pagada</span></div>
      <div class="card s row"><span style="font-weight:700;color:var(--gris)">Saldo de timbres</span><b style="color:var(--navy)">Disponible</b></div>
      <div class="bt" style="margin-top:auto">Enviar por correo</div></div>`),
  cuotas: () => m(hd("Venta a cuotas", `<span class="chip o">12 pagos</span>`), `<div class="bd">
      <div class="card s"><div class="k">Plan de pagos</div><div class="row" style="margin-top:8px"><span style="font-weight:700">Refrigerador 11 pies</span></div>
      <div class="row" style="margin-top:10px"><div><div style="font-size:12px;color:var(--gris);font-weight:700">Enganche</div><b style="font-size:20px;color:var(--navy)">$1,500.00</b></div>
      <div style="text-align:right"><div style="font-size:12px;color:var(--gris);font-weight:700">Cuota quincenal</div><b style="font-size:20px;color:var(--navy)">$742.50</b></div></div></div>
      <div class="li" style="background:#fff8f2;border-color:#ffd8bb"><div class="n" style="background:#FF6B00;color:#fff">${ico("users", 16)}</div><div style="flex:1"><b>Cobrador asignado</b><small>Ruta Sur · lo ve en su app</small></div></div>
      <div class="k" style="margin-top:4px">Calendario</div>
      ${[["1", "Pagada", "v", "15 dic"], ["2", "Pagada", "v", "30 dic"], ["3", "Hoy", "n", "15 ene"], ["4", "Pendiente", "", "30 ene"], ["5", "Pendiente", "", "15 feb"]]
        .map(([n, e, c, f]) => `<div class="li"><div class="n">${n}</div><div style="flex:1"><b>Cuota ${n} · $742.50</b><small>${f}</small></div><span class="chip ${c === "n" ? "o" : c}">${e}</span></div>`).join("")}
      <div class="bt" style="margin-top:auto">Registrar abono</div></div>`),
  ia: () => m(hd("Análisis semanal", `<span class="chip a">${ico("sparkles", 13)} IA</span>`), `<div class="bd">
      <div class="card s"><div class="k">Resumen ejecutivo</div><div style="margin-top:6px;font-weight:600;line-height:1.4;color:#334155">Las ventas de la semana se concentraron en 3 rutas. Hay clientes sin visita y producto por caducar.</div></div>
      <div class="k">Hallazgos por prioridad</div>
      ${[["Alta", "n", "12 clientes llevan 3 semanas sin visita", "Agéndalos en la ruta de esta semana"], ["Alta", "n", "Yogurt 1 L: 40 pzas por caducar", "Muévelo con una promoción"], ["Media", "a", "Cartera vencida creció en Ruta Sur", "Revisa abonos pendientes"], ["Media", "a", "Galletas María sin rotación", "Baja el máximo de carga"]]
        .map(([p, c, t, s]) => `<div class="card"><div class="row"><span class="chip ${c === "n" ? "o" : c}">Prioridad ${p.toLowerCase()}</span></div><b style="display:block;margin-top:8px;font-size:16px;color:#0f172a">${t}</b><small style="display:block;margin-top:3px;color:var(--gris);font-weight:600;font-size:13px">${s}</small></div>`).join("")}
      </div>`),
  inventario: () => m(hd("Stock · Refresco cola 600 ml"), `<div class="bd">
      <div class="row" style="gap:10px">${[["Físico", "70"], ["Apartado", "20"], ["Disponible", "50"]].map(([k, v], i) => `<div class="card ${i === 2 ? "" : "s"}" style="flex:1;text-align:center;${i === 2 ? "border-color:#16a34a;background:#f0fdf4" : ""}"><div class="k" style="font-size:10px">${k}</div><div class="g" style="${i === 2 ? "color:#15803d" : ""}">${v}</div></div>`).join("")}</div>
      <div style="font-size:12px;color:var(--gris);font-weight:700;text-align:center">cajas · Almacén General</div>
      <div class="k">Apartado por pedidos</div>
      ${[["PED-000318", "Minisúper La Esquina", "12"], ["PED-000321", "Cremería Los Altos", "8"]].map(([f, c, q]) => `<div class="li"><div class="n">${ico("file", 15)}</div><div style="flex:1"><b>${f}</b><small>${c}</small></div><b style="color:var(--navy)">${q} cj</b></div>`).join("")}
      <div class="k">Lotes</div>
      ${[["L-2411", "Vigente", "v", "cad. 20 feb"], ["L-2398", "Por caducar", "n", "cad. 02 ene"]].map(([l, e, c, f]) => `<div class="li"><div style="flex:1"><b>${l}</b><small>${f}</small></div><span class="chip ${c === "n" ? "o" : c}">${e}</span></div>`).join("")}
      <div class="card s row"><span style="font-weight:700;color:var(--gris)">Sale primero</span><b style="color:var(--navy)">L-2398 (FEFO)</b></div>
      <div class="k">Por almacén</div>
      ${[["Almacén General", "70 cj"], ["Camión · Ruta Norte", "18 cj"], ["Mermas", "2 cj"]].map(([a, q]) => `<div class="row" style="padding:4px 4px;font-weight:600"><span style="color:var(--gris)">${a}</span><b style="color:var(--navy)">${q}</b></div>`).join("")}
      </div>`),
  precios: () => m(hd("Lista «Mayoreo»", `<span class="chip a">Depende de General</span>`), `<div class="bd">
      <div class="card s"><div class="k">Regla</div><b style="display:block;margin-top:6px;font-size:18px;color:var(--navy)">Lista General − 8 %</b><small style="display:block;margin-top:4px;color:var(--gris);font-weight:600">Si sube General, Mayoreo se actualiza sola</small></div>
      <div class="k">Precios resultantes</div>
      ${[["Aceite vegetal 900 ml", "$42.00", "$38.64"], ["Arroz súper extra 1 kg", "$31.00", "$28.52"], ["Frijol negro 900 g", "$38.00", "$34.96"], ["Atún en agua 140 g", "$24.00", "$22.08"]]
        .map(([p, g, may]) => `<div class="li"><div style="flex:1"><b>${p}</b><small>General ${g}</small></div><b style="color:var(--navy);font-size:17px">${may}</b></div>`).join("")}
      <div class="card" style="border-color:#ffd8bb;background:#fff8f2"><div class="row"><span class="chip o">${ico("tag", 13)} Promoción</span><span style="font-size:12px;font-weight:700;color:var(--gris)">Lun · Mié · Vie</span></div><b style="display:block;margin-top:8px;font-size:17px">Por cada 10 llévate 1</b><small style="display:block;margin-top:3px;color:var(--gris);font-weight:600">Se aplica sola al vender</small></div>
      </div>`),
  promos: () => m(hd("Promociones", `<span class="chip v">3 activas</span>`, false), `<div class="bd">
      ${[["Por cada 10 llévate 1", "Regalo · Refresco cola 600 ml", "Lun · Mié · Vie", "Activa"], ["10 % en abarrotes", "Descuento · categoría Abarrotes", "Lun · Mié · Vie", "Activa"], ["Lleva 2 cajas de agua, −5 %", "Descuento · Agua natural 1 L", "Todos los días", "Activa"]]
        .map(([t, d, dias, e]) => `<div class="card" style="border-color:#ffd8bb;background:#fff8f2"><div class="row"><span class="chip o">${ico("tag", 13)} ${e}</span><span style="font-size:12px;font-weight:700;color:var(--gris)">${dias}</span></div><b style="display:block;margin-top:8px;font-size:17px">${t}</b><small style="display:block;margin-top:3px;color:var(--gris);font-weight:600">${d}</small></div>`).join("")}
      <div class="k">En la venta</div>
      <div class="li"><div class="n">10</div><div style="flex:1"><b>Refresco cola 600 ml</b><small>Precio de su lista</small></div><b style="color:var(--navy)">$170.00</b></div>
      <div class="li" style="border-color:#bbf7d0;background:#f0fdf4"><div class="n" style="background:#dcfce7;color:#166534">1</div><div style="flex:1"><b>Refresco cola 600 ml</b><small style="color:#15803d">Regalo · hay existencia</small></div><b style="color:#15803d">$0.00</b></div>
      </div>`),
  cxp: () => m(hd("Cuentas por pagar", `<span class="chip a">Proveedores</span>`), `<div class="bd">
      <div class="card s"><div class="k">Distribuidora del Bajío</div><div class="row" style="margin-top:8px"><span style="font-weight:700;color:var(--gris)">Saldo</span><b class="g" style="font-size:24px">$48,320.00</b></div>
      <div class="row" style="margin-top:4px"><span style="font-weight:700;color:var(--gris)">Saldo a favor</span><b style="color:#15803d">$1,250.00</b></div></div>
      <div class="k">Facturas pendientes</div>
      ${[["OC-000214", "Vence 15 dic", "$12,400.00", "n", "Vence pronto"], ["OC-000221", "Vence 28 dic", "$18,960.00", "", "Pendiente"], ["OC-000230", "Vence 10 ene", "$16,960.00", "", "Pendiente"]]
        .map(([f, v, m, c, e]) => `<div class="li"><div style="flex:1"><b>${f} · ${m}</b><small>${v}</small></div><span class="chip ${c === "n" ? "o" : c}">${e}</span></div>`).join("")}
      <div class="card"><div class="k">Nuevo pago</div><div class="row" style="margin-top:8px"><b>$20,000.00</b><span class="chip v">A lo más antiguo</span></div><small style="display:block;margin-top:6px;color:var(--gris);font-weight:600">Liquida OC-000214 y abona OC-000221</small></div>
      <div class="bt" style="margin-top:auto">Registrar pago</div></div>`),
  compras: () => m(hd("Compra sugerida", `<span class="chip a">Por proveedor</span>`), `<div class="bd">
      <div class="card s"><div class="k">Proveedor</div><b style="display:block;margin-top:4px;font-size:18px;color:var(--navy)">Distribuidora del Bajío</b><small style="display:block;margin-top:2px;color:var(--gris);font-weight:600">Crédito 30 días</small></div>
      ${[["Aceite vegetal 900 ml", "Vende 4 cj/día · mín 20 · máx 60", "20 cj"], ["Arroz súper extra 1 kg", "Vende 3 cj/día · múltiplo 10", "30 cj"], ["Frijol negro 900 g", "Vende 2 cj/día · mín 15", "10 cj"], ["Detergente 1 kg", "Arriba del máximo", "0"]]
        .map(([p, s, q]) => `<div class="li"><div style="flex:1"><b>${p}</b><small>${s}</small></div><b style="color:${q === "0" ? "#94a3b8" : "var(--nar)"};font-size:18px">${q}</b></div>`).join("")}
      <div class="card"><div class="row"><b>Recepción parcial</b><span class="chip v">Con lotes</span></div><small style="display:block;margin-top:4px;color:var(--gris);font-weight:600">Actualiza el costo según el método del producto</small></div>
      <div class="bt o" style="margin-top:auto">Crear orden de compra</div></div>`),
  offline: (estado = "sin") => m(hd("Venta · Tienda El Güero", estado === "sin" ? `<span class="chip o">${ico("wifioff", 13)} Sin señal</span>` : `<span class="chip v">${ico("cloud", 13)} En línea</span>`), `<div class="bd">
      ${[["Aceite vegetal 900 ml", "6", "$252.00"], ["Agua natural 1 L", "12", "$144.00"], ["Arroz súper extra 1 kg", "4", "$124.00"], ["Atún en agua 140 g", "24", "$576.00"]]
        .map(([p, q, t]) => `<div class="li"><div class="n">${q}</div><div style="flex:1"><b>${p}</b></div><b style="color:var(--navy)">${t}</b></div>`).join("")}
      <div class="card s row"><b>Total</b><b class="g" style="font-size:26px">$1,096.00</b></div>
      ${estado === "sin"
        ? `<div class="card" style="border-color:#ffd8bb;background:#fff8f2"><b style="color:#c2410c">Guardada en el teléfono</b><small style="display:block;margin-top:3px;color:var(--gris);font-weight:600">3 movimientos por subir · se sincroniza solo</small></div>`
        : `<div class="card" style="border-color:#bbf7d0;background:#f0fdf4"><b style="color:#15803d">${ico("check", 15, 3)} Sincronizado</b><small style="display:block;margin-top:3px;color:var(--gris);font-weight:600">Todo arriba, sin duplicados</small></div>`}
      <div class="bt" style="margin-top:auto">${ico("printer", 16)} Imprimir ticket</div></div>`, nav("Vender")),
  seguridad: () => m(hd("Cancelar venta VTA-004816"), `<div class="bd" style="background:#f8fafc">
      <div class="card"><div class="k">Motivo</div><b style="display:block;margin-top:6px;font-size:16px">Cliente devolvió la mercancía</b></div>
      <div class="card" style="text-align:center;padding:22px 16px"><div style="width:56px;height:56px;margin:0 auto;border-radius:16px;background:#e0ecff;color:var(--navy);display:grid;place-items:center">${ico("lock", 28)}</div>
        <b style="display:block;margin-top:12px;font-size:19px;color:var(--navy)">PIN del supervisor</b><small style="display:block;margin-top:4px;color:var(--gris);font-weight:600">Esta acción requiere autorización</small>
        <div style="display:flex;gap:12px;justify-content:center;margin-top:16px">${[1, 1, 1, 0].map((x) => `<div style="width:46px;height:54px;border-radius:12px;border:2px solid ${x ? "var(--navy)" : "var(--borde)"};display:grid;place-items:center;font-size:26px;color:var(--navy)">${x ? "•" : ""}</div>`).join("")}</div></div>
      <div class="k">Permisos del rol «Vendedor»</div>
      ${[["Ver solo sus ventas", 1], ["Ver costos", 0], ["Cancelar sin PIN", 0], ["Registrar cobros", 1]].map(([t, on]) => `<div class="li" style="background:#fff"><div style="flex:1"><b style="font-size:15px">${t}</b></div><div style="width:44px;height:26px;border-radius:13px;background:${on ? "#16a34a" : "#cbd5e1"};position:relative"><i style="position:absolute;top:3px;${on ? "right" : "left"}:3px;width:20px;height:20px;border-radius:50%;background:#fff"></i></div></div>`).join("")}
      </div>`),
  whatsapp: () => m(hd("Conversaciones", `<span class="chip v">${ico("msg", 13)} WhatsApp</span>`, false), `<div class="bd">
      ${[["Minisúper La Esquina", "¿Me pueden traer 10 cajas de agua?", "2"], ["Cremería Los Altos", "Gracias, ya recibí el pedido", ""], ["Tienda Lupita", "Recordatorio de pago enviado", ""], ["Abarrotes San Judas", "¿Qué promociones tienen?", "1"]]
        .map(([c, t, n]) => `<div class="li"><div class="n" style="background:#dcfce7;color:#166534">${c[0]}</div><div style="flex:1;min-width:0"><b>${c}</b><small style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${t}</small></div>${n ? `<span class="chip v">${n}</span>` : ""}</div>`).join("")}
      <div class="card s"><div class="k">Ficha del cliente</div><div class="row" style="margin-top:6px"><b>Minisúper La Esquina</b><span class="chip">C-0102</span></div><small style="display:block;margin-top:4px;color:var(--gris);font-weight:600">Conversación ligada automáticamente</small></div>
      <div style="align-self:flex-start;max-width:80%;background:#f1f5f9;border-radius:16px 16px 16px 4px;padding:10px 14px;font-weight:600">¿Me pueden traer 10 cajas de agua?</div>
      <div style="align-self:flex-end;max-width:80%;background:#dcfce7;border-radius:16px 16px 4px 16px;padding:10px 14px;font-weight:600">¡Claro! Va en la ruta de mañana ✅</div>
      </div>`),
  tienda: () => m(hd("Tienda en línea", `<span class="chip a">${ico("globe", 13)} B2B</span>`, false), `<div class="bd">
      <div class="card s"><div class="k">Hola, Tienda Lupita</div><small style="display:block;margin-top:4px;color:var(--gris);font-weight:600">Tus precios · lista Mayoreo</small></div>
      ${[["Aceite vegetal 900 ml", "$38.64", "62 disp."], ["Arroz súper extra 1 kg", "$28.52", "81 disp."], ["Frijol negro 900 g", "$34.96", "135 disp."], ["Café soluble 200 g", "$81.88", "99 disp."]]
        .map(([p, pr, d]) => `<div class="li"><div class="n" style="border-radius:10px">${ico("box", 15)}</div><div style="flex:1"><b>${p}</b><small style="color:#16a34a">${d}</small></div><b style="color:var(--navy)">${pr}</b></div>`).join("")}
      <div class="bt" style="margin-top:auto">${ico("cart", 16)} Enviar pedido · 4 productos</div>
      <div style="text-align:center;font-size:13px;color:var(--gris);font-weight:700">Llega a Mamux como un pedido más</div></div>`),
  pos: () => m(hd("Punto de venta", `<span class="chip v">Caja abierta</span>`, false), `<div class="bd">
      <div class="row" style="gap:10px"><div class="li" style="flex:1;color:var(--gris)">${ico("search", 16)} Buscar o escanear</div><div class="li" style="color:var(--navy)">${ico("scan", 20)}</div></div>
      ${[["Queso panela (báscula)", "0.750 kg", "$97.50"], ["Leche entera 1 L", "3 pzas", "$81.00"], ["Galletas María 170 g", "2 pzas", "$32.00"]]
        .map(([p, q, t]) => `<div class="li"><div style="flex:1"><b>${p}</b><small>${q}</small></div><b style="color:var(--navy)">${t}</b></div>`).join("")}
      <div class="card s"><div class="row"><b>Total</b><b class="g" style="font-size:26px">$210.50</b></div>
      <div class="row" style="margin-top:8px;font-weight:600;color:var(--gris)"><span>Efectivo</span><span>$110.50</span></div><div class="row" style="margin-top:4px;font-weight:600;color:var(--gris)"><span>Tarjeta</span><span>$100.00</span></div></div>
      <div class="li"><div class="n">${ico("cal", 15)}</div><div style="flex:1"><b>Turno de caja</b><small>Fondo inicial · corte en PDF</small></div><span class="chip v">Abierto</span></div>
      <div class="li"><div class="n">2</div><div style="flex:1"><b>Ventas en espera</b><small>Retómalas cuando quieras</small></div></div>
      <div class="row" style="gap:10px;margin-top:auto"><div class="bt l" style="flex:1">En espera</div><div class="bt o" style="flex:1.4">Cobrar</div></div></div>`),
  liquidacion: () => m(hd("Liquidación de efectivo"), `<div class="bd">
      <div class="card s"><div class="k">Jornada de hoy</div><div class="row" style="margin-top:8px"><span style="font-weight:700;color:var(--gris)">Ventas de contado</span><b>$18,420.00</b></div>
      <div class="row" style="margin-top:6px"><span style="font-weight:700;color:var(--gris)">Cobranza</span><b>$4,150.00</b></div><div class="row" style="margin-top:6px"><span style="font-weight:700;color:var(--gris)">Gastos con comprobante</span><b>−$350.00</b></div></div>
      <div class="card"><div class="k">Efectivo que traigo</div><div class="g" style="margin-top:6px">$22,220.00</div></div>
      <div class="li"><div class="n" style="background:#dcfce7;color:#166534">${ico("check", 16, 3)}</div><div style="flex:1"><b>Enviada a administración</b><small>La revisan y la confirman o rechazan con nota</small></div></div>
      <div class="bt" style="margin-top:auto">Cerrar jornada</div></div>`),
  jornada: () => m(hd("Mi jornada", `<span class="chip v">En ruta</span>`, false), `<div class="bd">
      <div class="card" style="border-color:#bbf7d0;background:#f0fdf4"><b style="color:#15803d">${ico("play", 16)} Jornada iniciada a las 08:05 a.m.</b></div>
      <div class="row" style="gap:10px">${[["Km inicial", "45,210"], ["Paradas", "9"], ["Visitadas", "3"]].map(([k, v]) => `<div class="card s" style="flex:1;text-align:center"><div class="k" style="font-size:10px">${k}</div><div class="g" style="font-size:22px">${v}</div></div>`).join("")}</div>
      <div class="k">Mi ruta</div>
      ${[["1", "Abarrotes Doña Mary", "Con venta", "v"], ["2", "Tienda El Güero", "Sin compra", ""], ["3", "Minisúper La Esquina", "Con venta", "v"], ["4", "Cremería Los Altos", "Siguiente", "n"]]
        .map(([n, c, e, k]) => `<div class="li"><div class="n">${n}</div><div style="flex:1"><b>${c}</b></div><span class="chip ${k === "n" ? "o" : k}">${e}</span></div>`).join("")}
      <div class="bt o" style="margin-top:auto">${ico("nav", 16)} Navegar a la siguiente</div></div>`, nav("Clientes")),
  visita: () => m(hd("Cremería Los Altos"), `<div class="bd">
      <div style="height:200px;border-radius:16px;background:#eef1f4;position:relative;overflow:hidden">
        <svg width="358" height="200" style="position:absolute;inset:0"><g stroke="#fff" stroke-width="12"><path d="M-10 70 L370 50"/><path d="M-10 160 L370 150"/><path d="M90 -10 L100 210"/><path d="M260 -10 L250 210"/></g></svg>
        <div style="position:absolute;left:160px;top:72px;color:#FF6B00">${ico("pin", 44, 2.4)}</div></div>
      <div class="card s"><div class="row"><b>Ubicación registrada</b><span class="chip v">GPS</span></div><small style="display:block;margin-top:4px;color:var(--gris);font-weight:600">Calle Allende 151 · 10:42 a.m.</small></div>
      <div class="k">Resultado de la visita</div>
      ${[["Con venta", 1], ["Sin compra", 0], ["Cliente ausente", 0], ["Reprogramada", 0]].map(([t, on]) => `<div class="li" style="${on ? "border-color:var(--navy);background:#f1f5fb" : ""}"><div style="width:20px;height:20px;border-radius:50%;border:2px solid ${on ? "var(--navy)" : "#cbd5e1"};display:grid;place-items:center">${on ? '<i style="width:10px;height:10px;border-radius:50%;background:var(--navy)"></i>' : ""}</div><b style="font-size:15px">${t}</b></div>`).join("")}
      <div class="bt o" style="margin-top:auto">¡Llegué!</div></div>`),
  ticket: () => m(hd("Ticket", `<span class="chip a">${ico("printer", 13)} Bluetooth</span>`), `<div class="bd" style="background:#f1f5f9;align-items:center">
      <div style="width:250px;background:#fff;padding:18px 16px;font-family:monospace;font-size:12px;color:#111;box-shadow:0 10px 30px -12px rgba(0,0,0,.3)">
        <div style="text-align:center;font-weight:700;font-size:14px">DISTRIBUIDORA EJEMPLO</div><div style="text-align:center">Ticket VTA-004821</div><div style="border-top:1px dashed #999;margin:8px 0"></div>
        ${[["6 Aceite 900ml", "252.00"], ["12 Agua 1L", "144.00"], ["4 Arroz 1kg", "124.00"], ["24 Atún 140g", "576.00"]].map(([a, b]) => `<div style="display:flex;justify-content:space-between"><span>${a}</span><span>${b}</span></div>`).join("")}
        <div style="border-top:1px dashed #999;margin:8px 0"></div><div style="display:flex;justify-content:space-between;font-weight:700;font-size:14px"><span>TOTAL</span><span>$1,096.00</span></div>
        <div style="margin-top:8px">Pago: Efectivo</div><div style="text-align:center;margin-top:10px">¡Gracias por su compra!</div></div>
      <div class="row" style="gap:10px;width:100%;margin-top:8px">${["50 mm", "58 mm", "80 mm"].map((t, i) => `<div class="li" style="flex:1;justify-content:center;background:#fff;${i === 1 ? "border-color:var(--navy)" : ""}"><b style="font-size:14px">${t}</b></div>`).join("")}</div>
      <div class="row" style="gap:10px;width:100%;margin-top:auto"><div class="bt l" style="flex:1">PDF por WhatsApp</div><div class="bt" style="flex:1">Imprimir</div></div></div>`),
  carga: () => m(hd("Armar carga rápida", `<span class="chip a">Hoy</span>`), `<div class="bd">
      <div class="k">Pedidos del día</div>
      ${[["PED-000318", "Minisúper La Esquina", 1], ["PED-000321", "Cremería Los Altos", 1], ["PED-000325", "Tienda Lupita", 1], ["PED-000327", "Mini Market Chapalita", 0]]
        .map(([f, c, on]) => `<div class="li"><div style="width:22px;height:22px;border-radius:6px;background:${on ? "var(--navy)" : "#fff"};border:2px solid ${on ? "var(--navy)" : "#cbd5e1"};color:#fff;display:grid;place-items:center">${on ? ico("check", 14, 3) : ""}</div><div style="flex:1"><b>${f}</b><small>${c}</small></div></div>`).join("")}
      <div class="card s"><div class="row"><span style="font-weight:700;color:var(--gris)">Camión</span><b>Unidad 03</b></div><div class="row" style="margin-top:6px"><span style="font-weight:700;color:var(--gris)">Repartidor</span><b>Ruta Norte</b></div></div>
      <div class="card row"><b>Surtido</b><span class="chip v">Listo</span></div>
      <div class="bt o" style="margin-top:auto">${ico("truck", 16)} Asignar y salir a ruta</div></div>`),
  entrega: () => m(hd("Entrega PED-000318", `<span class="chip v">En sitio</span>`), `<div class="bd">
      <div class="card s"><b style="font-size:18px;color:var(--navy)">Minisúper La Esquina</b><small style="display:block;margin-top:4px;color:var(--gris);font-weight:600">Calle Juárez 134</small></div>
      ${[["Refresco cola 600 ml", "12 cj", 1], ["Agua natural 1 L", "8 cj", 1], ["Galletas María 170 g", "5 cj", 1]].map(([p, q]) => `<div class="li"><div class="n" style="background:#dcfce7;color:#166534">${ico("check", 15, 3)}</div><div style="flex:1"><b>${p}</b></div><b style="color:var(--navy)">${q}</b></div>`).join("")}
      <div class="card"><div class="row"><b>Cobro al entregar</b><b class="g" style="font-size:24px">$3,254.28</b></div><div class="row" style="gap:8px;margin-top:10px"><span class="chip">Efectivo</span><span class="chip">Transferencia</span><span class="chip">Crédito</span></div></div>
      <div class="bt o" style="margin-top:auto">Confirmar entrega</div></div>`),
};

/* ---------- Layouts de imagen individual (1080×1350) ---------- */
const colTexto = (p, oscuro) => `
  ${p.eyebrow ? `<div class="eyebrow" ${oscuro ? 'style="color:#ffb27a"' : ""}>${p.eyebrow}</div>` : ""}
  <h1 style="${p.eyebrow ? "margin-top:22px;" : ""}${p.h1Size ? `font-size:${p.h1Size}px;` : ""}${oscuro ? "color:#fff" : ""}">${p.titulo}</h1>
  ${p.sub ? `<div class="sub" style="margin-top:34px;${oscuro ? "color:#cbd5e1" : ""}">${p.sub}</div>` : ""}
  ${p.vinetas ? `<ul class="vinetas" style="margin-top:30px">${p.vinetas.map((v) => `<li ${oscuro ? 'style="color:#fff"' : ""}><i>${ico("check", 24, 3)}</i>${v}</li>`).join("")}</ul>` : ""}`;

export const LAYOUTS = {
  // Texto izq. + celular der. (como la referencia).
  lateral: (p) => `<div class="lienzo">
    <div class="deco1"></div><div class="deco2"></div>
    ${logo(false, "left:56px;top:64px")}
    <div style="left:64px;top:${p.top ?? 290}px;width:${p.ancho ?? 530}px">${colTexto(p)}
      <div style="margin-top:44px">${plataformas()}</div>
      <div style="margin-top:46px">${boton()}</div>
      <div class="url" style="margin-top:22px;margin-left:46px">mamu.mx</div></div>
    ${tel(p.pantalla, `left:${p.telX ?? 640}px;top:${p.telY ?? 260}px;transform:rotate(4deg) scale(${p.telS ?? 1.06})`)}
    ${p.badge ?? ""}
  </div>`,
  navy: (p) => `<div class="lienzo" style="background:radial-gradient(circle at 85% 90%,#174a7c 0%,#0B3155 55%,#082642 100%)">
    <div style="right:-200px;bottom:-260px;width:820px;height:820px;border-radius:50%;background:radial-gradient(circle,rgba(255,107,0,.35),rgba(255,107,0,0) 68%)"></div>
    ${logo(true, "left:56px;top:60px")}
    <div style="left:64px;top:${p.top ?? 300}px;width:${p.ancho ?? 530}px">${colTexto(p, true)}
      <div style="margin-top:44px">${plataformas(true)}</div>
      <div style="margin-top:46px">${boton()}</div>
      <div class="url" style="margin-top:22px;margin-left:46px;color:#fff">mamu.mx</div></div>
    ${tel(p.pantalla, `left:${p.telX ?? 640}px;top:${p.telY ?? 260}px;transform:rotate(-4deg) scale(${p.telS ?? 1.06});transform-origin:top right;box-shadow:0 60px 120px -30px rgba(0,0,0,.7),0 0 0 2px #3b5b7d`)}
    ${p.badge ?? ""}
  </div>`,
  naranja: (p) => `<div class="lienzo" style="background:linear-gradient(160deg,#ff8a33 0%,#FF6B00 55%,#f05a00 100%)">
    <div style="left:-260px;bottom:-320px;width:900px;height:900px;border-radius:50%;border:90px solid rgba(255,255,255,.12)"></div>
    ${logo(true, "left:56px;top:60px")}
    <div style="left:64px;top:${p.top ?? 300}px;width:${p.ancho ?? 520}px">
      ${colTexto({ ...p, titulo: p.titulo.replace(/<b>/g, '<b style="color:var(--navy)">') }, true).replace(/color:#cbd5e1/g, "color:#fff4ea").replace(/color:#ffb27a/g, "color:var(--navy)")}
      <div style="margin-top:44px">${plataformas(true).replace(/rgba\(255,255,255,\.12\)/g, "rgba(255,255,255,.2)")}</div>
      <div style="margin-top:46px">${boton("Conoce más", "background:var(--navy);box-shadow:0 18px 34px -14px rgba(11,49,85,.7)")}</div>
      <div class="url" style="margin-top:22px;margin-left:46px;color:#fff">mamu.mx</div></div>
    ${tel(p.pantalla, `left:${p.telX ?? 640}px;top:${p.telY ?? 260}px;transform:rotate(4deg) scale(${p.telS ?? 1.06});box-shadow:0 60px 120px -30px rgba(80,25,0,.6),0 0 0 2px #ffb98a`)}
    ${p.badge ?? ""}
  </div>`,
  // Todo centrado; el celular asoma desde abajo.
  centro: (p) => `<div class="lienzo" style="background:linear-gradient(180deg,#fff 0%,#f3f6fb 100%)">
    <div style="left:-200px;top:820px;width:1480px;height:1480px;border-radius:50%;background:radial-gradient(circle,#ffe2cc 0%,#ffe2cc 40%,rgba(255,226,204,0) 62%)"></div>
    ${logo(false, "left:50%;top:56px;transform:translateX(-50%)")}
    <div style="left:70px;right:70px;top:230px;text-align:center">
      ${p.eyebrow ? `<div class="eyebrow">${p.eyebrow}</div>` : ""}
      <h1 style="margin-top:18px;font-size:${p.h1Size ?? 86}px">${p.titulo}</h1>
      ${p.sub ? `<div class="sub" style="margin-top:26px">${p.sub}</div>` : ""}</div>
    ${tel(p.pantalla, `left:${p.telX ?? 331}px;top:${p.telY ?? 700}px;transform:scale(1)`)}
    <div style="left:64px;top:${p.btnY ?? 840}px">${boton()}<div class="url" style="margin-top:20px;margin-left:46px">mamu.mx</div></div>
    ${p.badge ?? ""}
  </div>`,
  // Dato grande: números protagonistas.
  dato: (p) => `<div class="lienzo" style="background:#fbfcfe">
    <div class="deco1" style="right:-380px;bottom:-420px"></div>
    ${logo(false, "left:56px;top:64px")}
    <div style="left:64px;right:64px;top:250px">
      ${p.eyebrow ? `<div class="eyebrow">${p.eyebrow}</div>` : ""}
      <h1 style="margin-top:18px;font-size:${p.h1Size ?? 84}px">${p.titulo}</h1></div>
    <div style="left:64px;right:64px;top:${p.datoY ?? 640}px;display:flex;gap:24px">
      ${p.datos.map(([k, v, s, dest]) => `<div style="flex:1;border-radius:32px;padding:34px 30px;background:${dest ? "var(--navy)" : "#fff"};color:${dest ? "#fff" : "var(--navy)"};box-shadow:0 30px 60px -30px rgba(11,49,85,.35);border:2px solid ${dest ? "var(--navy)" : "#e8edf4"}">
        <div style="font-weight:800;font-size:24px;letter-spacing:.12em;text-transform:uppercase;color:${dest ? "#ffb27a" : "var(--gris)"}">${k}</div>
        <div style="font-weight:800;font-size:150px;line-height:1;letter-spacing:-.05em;margin-top:12px;color:${dest ? "#fff" : "var(--navy)"}">${v}</div>
        <div style="font-weight:600;font-size:26px;line-height:1.3;margin-top:12px;color:${dest ? "#cbd5e1" : "var(--gris)"}">${s}</div></div>`).join("")}</div>
    <div class="sub" style="left:64px;right:64px;top:${p.subY ?? 1000}px">${p.sub}</div>
    <div style="left:64px;bottom:70px;display:flex;align-items:center;gap:36px">${boton()}<div class="url">mamu.mx</div></div>
  </div>`,
  // Escritorio: captura del panel web, fondo navy.
  escritorio: (p) => `<div class="lienzo" style="background:radial-gradient(circle at 20% 0%,#174a7c 0%,#0B3155 50%,#082642 100%)">
    ${logo(true, "left:56px;top:60px")}
    <div style="left:64px;right:64px;top:250px">
      ${p.eyebrow ? `<div class="eyebrow" style="color:#ffb27a">${p.eyebrow}</div>` : ""}
      <h1 style="margin-top:18px;color:#fff;font-size:${p.h1Size ?? 84}px">${p.titulo}</h1>
      ${p.sub ? `<div class="sub" style="margin-top:24px;color:#cbd5e1">${p.sub}</div>` : ""}</div>
    <div class="pc" style="left:64px;top:${p.pcY ?? 700}px;width:1240px"><div class="barra"><i></i><i></i><i></i><span>mamu.mx</span></div><img src="${p.captura}"></div>
    <div style="right:64px;top:${p.btnY ?? 560}px;text-align:right">${boton()}</div>
    ${p.badge ?? ""}
  </div>`,
};

/* ---------- Carrusel ---------- */
export const CARR = {
  portada: (p, n, total) => `<div class="lienzo" style="background:radial-gradient(circle at 90% 10%,#174a7c 0%,#0B3155 50%,#082642 100%)">
    <div style="right:-220px;bottom:-280px;width:860px;height:860px;border-radius:50%;background:radial-gradient(circle,rgba(255,107,0,.4),rgba(255,107,0,0) 68%)"></div>
    ${logo(true, "left:64px;top:64px")}
    <div style="right:64px;top:96px;font-weight:800;font-size:28px;color:#94a3b8">${n}/${total}</div>
    <div style="left:64px;top:${p.top ?? 370}px;width:${p.ancho ?? 560}px">
      ${p.eyebrow ? `<div class="eyebrow" style="color:#ffb27a">${p.eyebrow}</div>` : ""}
      <h1 style="margin-top:22px;color:#fff;font-size:${p.h1Size ?? 100}px">${p.titulo}</h1>
      ${p.sub ? `<div class="sub" style="margin-top:34px;color:#cbd5e1">${p.sub}</div>` : ""}
      <div style="margin-top:60px;font-weight:800;font-size:36px;color:#ffb27a;display:flex;align-items:center;gap:14px">Desliza ${ico("arrow", 36, 2.6)}</div></div>
    ${p.pantalla ? tel(p.pantalla, `left:${p.telX ?? 650}px;top:${p.telY ?? 330}px;transform:rotate(-5deg) scale(${p.telS ?? 0.95});box-shadow:0 60px 120px -30px rgba(0,0,0,.7),0 0 0 2px #3b5b7d`) : ""}
  </div>`,
  lamina: (p, n, total) => `<div class="lienzo">
    <div class="deco1" style="right:-420px;bottom:-460px"></div>
    ${logo(false, "left:56px;top:56px;transform:scale(.8);transform-origin:top left")}
    <div style="right:64px;top:92px;font-weight:800;font-size:28px;color:#94a3b8">${n}/${total}</div>
    <div style="left:64px;top:${p.top ?? 300}px;width:${p.ancho ?? 545}px">
      <div style="width:96px;height:96px;border-radius:28px;background:#fff1e6;color:var(--nar);display:grid;place-items:center">${ico(p.icono, 54, 2.2)}</div>
      <h1 style="margin-top:34px;font-size:${p.h1Size ?? 76}px">${p.titulo}</h1>
      <ul class="vinetas" style="margin-top:34px">${p.vinetas.map((v) => `<li style="font-size:34px;padding:12px 0"><i>${ico("check", 24, 3)}</i>${v}</li>`).join("")}</ul></div>
    ${tel(p.pantalla, `left:${p.telX ?? 650}px;top:${p.telY ?? 290}px;transform:rotate(4deg) scale(${p.telS ?? 1.02})`)}
    <div style="left:64px;bottom:64px;font-weight:800;font-size:30px;color:var(--nar);display:flex;align-items:center;gap:12px">${n < total ? `Sigue ${ico("arrow", 30, 2.6)}` : ""}</div>
  </div>`,
  cierre: (p, n, total) => `<div class="lienzo" style="background:linear-gradient(160deg,#ff8a33 0%,#FF6B00 55%,#f05a00 100%)">
    <div style="left:-260px;bottom:-320px;width:900px;height:900px;border-radius:50%;border:90px solid rgba(255,255,255,.12)"></div>
    <div style="right:-200px;top:-200px;width:600px;height:600px;border-radius:50%;border:70px solid rgba(255,255,255,.1)"></div>
    ${logo(true, "left:50%;top:170px;transform:translateX(-50%)")}
    <div style="right:64px;top:64px;font-weight:800;font-size:28px;color:#fff4ea">${n}/${total}</div>
    <div style="left:80px;right:80px;top:${p.top ?? 440}px;text-align:center;color:#fff">
      <h1 style="color:#fff;font-size:${p.h1Size ?? 96}px">${p.titulo.replace(/<b>/g, '<b style="color:var(--navy)">')}</h1>
      ${p.sub ? `<div class="sub" style="margin-top:34px;color:#fff4ea">${p.sub}</div>` : ""}
      <div style="margin-top:56px;display:flex;justify-content:center">${plataformas(true).replace(/rgba\(255,255,255,\.12\)/g, "rgba(255,255,255,.2)")}</div>
      <div style="margin-top:56px">${boton("Conoce más", "background:var(--navy);box-shadow:0 18px 34px -14px rgba(11,49,85,.7)")}</div>
      <div class="url" style="margin-top:26px;color:#fff;font-size:40px">mamu.mx</div></div>
  </div>`,
};

export const badge = (icono, color, fondo, t, s, estilo) =>
  `<div class="badge-flot" style="${estilo}"><div class="c" style="background:${fondo};color:${color}">${ico(icono, 30, 2.4)}</div><div>${t}<small>${s}</small></div></div>`;
