// Reels 1080×1920: animación HTML con línea de tiempo determinista → cuadros PNG → mp4 (ffmpeg).
// Uso: NODE_PATH=$(npm root -g) node reel.mjs <reel> [--preview]
import { createRequire } from "node:module";
import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { CSS, PANT, img, ico, logo, boton, plataformas } from "./lib.mjs";
import { POSTS } from "./posts.mjs";
const { chromium } = createRequire(import.meta.url)("playwright");
const RUTA = img("assets/movil-ruta.png");
const VENTA = img("assets/movil-venta.png");
const realImg = (s) => `<div style="height:46px;background:#fff"></div><img src="${s}" style="display:block;height:798px;width:auto;margin:0 auto">`;

const REELS = {
  "sin-senal": {
    escenas: [
      { d: 2.6, k: "App de ruta", t: "Sin señal…<br><b>¿y la venta?</b>", s: realImg(RUTA), badge: ["wifioff", "#FF6B00", "Sin señal", "en la bodega del cliente"] },
      { d: 3.0, k: "Funciona sin internet", t: "Se guarda<br><b>en el teléfono.</b>", s: PANT.offline("sin"), badge: ["wifioff", "#FF6B00", "Sin señal", "3 movimientos por subir"] },
      { d: 3.0, k: "Sincronización", t: "Vuelve la señal<br><b>y se sube sola.</b>", s: PANT.offline("con"), badge: ["check", "#16a34a", "Sincronizado", "sin duplicados"] },
    ],
    cierre: "Tu ruta sigue,<br><b>aunque no haya señal.</b>",
  },
  "dia-en-ruta": {
    escenas: [
      { d: 2.4, k: "Un día en ruta", t: "Inicia tu<br><b>jornada.</b>", s: PANT.jornada(), badge: ["play", "#16a34a", "08:05 a.m.", "con kilometraje"] },
      { d: 2.4, k: "Visitas con GPS", t: "Llega y<br><b>registra la visita.</b>", s: PANT.visita(), badge: ["pin", "#FF6B00", "¡Llegué!", "ubicación y resultado"] },
      { d: 2.4, k: "Venta en campo", t: "Vende con<br><b>su precio.</b>", s: realImg(VENTA), badge: ["tag", "#0B3155", "Lista del cliente", "y promociones solas"] },
      { d: 2.4, k: "Tickets", t: "Imprime o<br><b>manda el PDF.</b>", s: PANT.ticket(), badge: ["printer", "#0B3155", "Bluetooth", "50, 58 u 80 mm"] },
      { d: 2.4, k: "Cierre del día", t: "Liquida<br><b>el efectivo.</b>", s: PANT.liquidacion(), badge: ["wallet", "#16a34a", "Enviada", "administración la revisa"] },
    ],
    cierre: "Todo tu día,<br><b>en un teléfono.</b>",
  },
  "pedido-entrega": {
    escenas: [
      { d: 2.6, k: "Pedidos", t: "El pedido<br><b>aparta inventario.</b>", s: PANT.inventario(), badge: ["box", "#0B3155", "20 apartadas", "sin descontar todavía"] },
      { d: 2.6, k: "Logística", t: "Arma la carga<br><b>del día.</b>", s: PANT.carga(), badge: ["truck", "#FF6B00", "Camión y repartidor", "asignados"] },
      { d: 2.6, k: "Mapa en vivo", t: "Síguelo<br><b>en el mapa.</b>", s: PANT.mapa(), badge: ["pin", "#FF6B00", "En movimiento", "última señal hace 1 min"] },
      { d: 2.6, k: "Entrega", t: "Entrega<br><b>y cobra.</b>", s: PANT.entrega(), badge: ["check", "#16a34a", "Entregado", "el inventario se descuenta"] },
    ],
    cierre: "Del pedido a la entrega,<br><b>sin perder nada.</b>",
  },
};

const nombre = process.argv[2];
const R = REELS[nombre];
const post = POSTS.find((p) => p.reel === nombre);
// REEL_DUR='[d1,…,dN,cierre]' (segundos): duración de cada escena según su voz (voz-mamux.py).
const DUR = process.env.REEL_DUR ? JSON.parse(process.env.REEL_DUR) : null;
if (DUR) R.escenas.forEach((e, i) => { e.d = DUR[i]; });
const CIERRE = DUR ? DUR.at(-1) : 3.6;
const total = R.escenas.reduce((a, e) => a + e.d, 0) + CIERRE;

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}
html,body{width:1080px;height:1920px;overflow:hidden}
.R{position:relative;width:1080px;height:1920px;overflow:hidden;background:linear-gradient(180deg,#fff 0%,#f3f6fb 100%)}
.R>*{position:absolute}
.cap{left:70px;right:70px;top:300px;text-align:center}
.cap h1{font-size:104px;margin-top:22px}
.cap .eyebrow{font-size:30px}
.telw{left:50%;top:760px;width:418px;margin-left:-209px;transform-origin:top center}
.scr .capa{position:absolute;inset:0}
.bdg{left:70px;top:1290px}
.fin{inset:0;background:radial-gradient(circle at 50% 100%,#174a7c 0%,#0B3155 55%,#082642 100%);display:flex;flex-direction:column;align-items:center;text-align:center;padding-top:330px}
.fin h1{color:#fff;font-size:108px;margin-top:70px}
.fin h1 b{color:#FF6B00}
</style></head><body><div class="R">
  <div style="left:-300px;top:1250px;width:1680px;height:1680px;border-radius:50%;background:radial-gradient(circle,#ffe2cc 0%,#ffe2cc 38%,rgba(255,226,204,0) 60%)"></div>
  ${logo(false, "left:50%;top:110px;transform:translateX(-50%)")}
  ${R.escenas.map((e, i) => `<div class="cap" id="c${i}"><div class="eyebrow">${e.k}</div><h1>${e.t}</h1></div>`).join("")}
  <div class="tel telw" id="tel"><div class="scr">${R.escenas.map((e, i) => `<div class="capa" id="s${i}" style="background:#fff">${e.s}</div>`).join("")}</div></div>
  ${R.escenas.map((e, i) => `<div class="badge-flot bdg" id="b${i}" style="font-size:32px;padding:22px 30px"><div class="c" style="background:${e.badge[1]};color:#fff;width:66px;height:66px">${ico(e.badge[0], 36, 2.4)}</div><div>${e.badge[2]}<small style="font-size:24px">${e.badge[3]}</small></div></div>`).join("")}
  <div class="fin" id="fin">${logo(true, "position:static")}
    <h1>${R.cierre}</h1>
    <div style="margin-top:60px">${plataformas(true)}</div>
    <div style="margin-top:70px">${boton()}</div>
    <div class="url" style="margin-top:30px;color:#fff;font-size:46px">mamu.mx</div></div>
</div>
<script>
const D=${JSON.stringify(R.escenas.map((e) => e.d))};const TOTAL=${total};const CIERRE=${CIERRE};
const ease=(x)=>x<0?0:x>1?1:1-Math.pow(1-x,3);
window.setT=(t)=>{
  let ini=0;
  D.forEach((d,i)=>{
    const a=t-ini, fin=d;               // tiempo local
    const entra=i===0?1:ease((a-0.05)/0.4), sale=i===D.length-1?1:1-ease((a-fin+0.3)/0.3);
    const vis=Math.max(0,Math.min(entra,sale)) * (a<0?0:1) * (a>fin?0:1);
    const c=document.getElementById('c'+i);c.style.opacity=vis;c.style.transform='translateY('+((1-entra)*50-(1-sale)*50)+'px)';
    const s=document.getElementById('s'+i);s.style.opacity=i===0?(a<fin+0.5?1:0):Math.max(0,Math.min(1,ease(a/0.5)))*(a>fin+0.6&&i<D.length-1?0:1);s.style.zIndex=i;
    s.style.transform='translateY('+((1-(i===0?1:ease(a/0.5)))*60)+'px)';
    const b=document.getElementById('b'+i);const eb=ease((a-0.35)/0.4);b.style.opacity=Math.min(eb,sale)*(a>fin+0.5?0:1);b.style.transform='translateX('+((1-eb)*-80)+'px)';
    ini+=d;
  });
  const telIn=ease(t/0.8);
  document.getElementById('tel').style.transform='translateY('+((1-telIn)*500)+'px) scale(1.42)';
  const f=ease((t-(TOTAL-CIERRE))/0.5);const fin=document.getElementById('fin');
  fin.style.opacity=f;fin.style.transform='scale('+(0.96+0.04*f)+')';
};
window.setT(0);
</script></body></html>`;

fs.mkdirSync(`frames-${nombre}`, { recursive: true });
fs.writeFileSync(`reel-${nombre}.html`, html);
const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 1080, height: 1920 } });
await page.setContent(html, { waitUntil: "load" });
await page.evaluate(() => document.fonts.ready);
if (process.argv.includes("--preview")) {
  let ini = 0;
  const ts = R.escenas.map((e) => { const x = ini + e.d * 0.6; ini += e.d; return x; }).concat([total - 1]);
  for (const [i, t] of ts.entries()) {
    await page.evaluate((t) => window.setT(t), t);
    await page.screenshot({ path: `out/prev-${nombre}-${i}.png` });
  }
  console.log("preview", ts);
} else {
  const FPS = 30, N = Math.round(total * FPS);
  for (let i = 0; i < N; i++) {
    await page.evaluate((t) => window.setT(t), i / FPS);
    await page.screenshot({ path: `frames-${nombre}/f${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 92 });
  }
  // portada del reel: primera escena con todo visible
  await page.evaluate(() => window.setT(1.6));
  await page.screenshot({ path: `out/${post.id}-portada.png` });
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `frames-${nombre}/f%04d.jpg`,
    "-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=44100", "-shortest",
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-profile:v", "high", "-crf", "20", "-movflags", "+faststart",
    "-c:a", "aac", "-b:a", "128k", `out/${post.id}.mp4`]);
  console.log("mp4", `out/${post.id}.mp4`, total.toFixed(1) + "s", N, "cuadros");
}
await b.close();
