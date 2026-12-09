// Reels «virales» 1080×1920: voz de ElevenLabs (eleven_v4 con etiquetas) con tiempos por palabra → subtítulos palabra
// por palabra, cortes con zoom y flash, stickers/emoji que brincan, barra de avance y efectos (whoosh/pop) sintetizados.
// Cuadro por cuadro con Playwright (determinista) → MP4 H.264 + AAC.
// Uso: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt NODE_PATH=$(npm root -g) \
//      node scripts/social/viral.mjs <reel.json> <carpeta>
// reel.json: { id, voz, marca: {nombre, logo, a, b, fondo, texto, fuente?}, reemplazos: [[dicho, mostrado]],
//   escenas: [{ tipo: "gancho"|"tel"|"dato"|"lista"|"cta", voz, titulo?, emoji?, img?, chip?, grande?, items?, boton?, url? }] }
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), "../..");
const [, , entrada, carpeta] = process.argv;
const R = JSON.parse(fs.readFileSync(entrada, "utf8"));
fs.mkdirSync(carpeta, { recursive: true });
const b64 = (p) => fs.readFileSync(path.isAbsolute(p) ? p : path.join(RAIZ, p)).toString("base64");
const uri = (p) => `data:${p.endsWith(".webp") ? "image/webp" : p.endsWith(".jpg") ? "image/jpeg" : "image/png"};base64,${b64(p)}`;
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
const FPS = 30;

// 1) Voz con tiempos por carácter → palabras con inicio/fin (sin las etiquetas [..]).
async function voz(texto, archivo) {
  const cache = archivo.replace(/\.mp3$/, ".json");
  let d;
  if (fs.existsSync(cache)) d = JSON.parse(fs.readFileSync(cache, "utf8"));
  else {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${R.voz}/with-timestamps?output_format=mp3_44100_128`, {
      method: "POST", headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ text: texto, model_id: "eleven_v4" }) });
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${await r.text()}`);
    d = await r.json(); fs.writeFileSync(cache, JSON.stringify({ alignment: d.alignment }));
    fs.writeFileSync(archivo, Buffer.from(d.audio_base64, "base64"));
  }
  const { characters: c, character_start_times_seconds: s, character_end_times_seconds: e } = d.alignment;
  const palabras = []; let tag = false, w = null;
  c.forEach((ch, i) => {
    if (ch === "[") { tag = true; return; } if (ch === "]") { tag = false; return; } if (tag) return;
    if (/\s/.test(ch)) { if (w) { palabras.push(w); w = null; } return; }
    if (!w) w = { t: "", ini: s[i], fin: e[i] }; w.t += ch; w.fin = e[i];
  });
  if (w) palabras.push(w);
  return palabras.filter((p) => p.t.replace(/[^\p{L}\p{N}]/gu, "").length);
}
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");
function reemplazar(ps) { // «adamia punto com punto mx» → «adamia.com.mx» con el tiempo de todas
  for (const [dicho, mostrado] of R.reemplazos ?? []) {
    const d = dicho.split(" ").map(norm);
    for (let i = 0; i + d.length <= ps.length; i++) {
      if (d.every((x, k) => norm(ps[i + k].t) === x)) ps.splice(i, d.length, { t: mostrado, ini: ps[i].ini, fin: ps[i + d.length - 1].fin });
    }
  }
  return ps;
}

// 2) Escenas con su voz y su tiempo.
let T = 0;
const PAD = 0.35;
for (const [i, e] of R.escenas.entries()) {
  const mp3 = path.join(carpeta, `${R.id}-${i}.mp3`);
  e.palabras = reemplazar(await voz(e.voz, mp3));
  e.mp3 = mp3; e.ini = T; e.dur = +(dur(mp3) + PAD).toFixed(2); T += e.dur;
}
T = +(T + 0.4).toFixed(2);

// 3) HTML animado (setT determinista).
const M = R.marca;
const fuente = M.fuente ? `@font-face{font-family:F;src:url(data:font/woff2;base64,${b64(M.fuente)}) format("woff2");font-weight:200 900}` : "";
const LOGO = uri(M.logo);
const escena = (e, i) => {
  const st = `id="e${i}" class="esc esc-${e.tipo}"`;
  if (e.tipo === "gancho") return `<div ${st}><div class="emoji" id="em${i}">${e.emoji ?? "👀"}</div><h1 id="h${i}">${e.titulo}</h1></div>`;
  if (e.tipo === "tel") return `<div ${st}><h2 id="h${i}">${e.titulo}</h2><div class="tel" id="t${i}"><img src="${uri(e.img)}"></div>${e.chip ? `<div class="chip" id="c${i}">${e.chip}</div>` : ""}${e.emoji ? `<div class="emoji chica" id="em${i}">${e.emoji}</div>` : ""}</div>`;
  if (e.tipo === "dato") return `<div ${st}><div class="grande" id="g${i}">${e.grande}</div><h2 id="h${i}">${e.titulo}</h2>${e.chip ? `<div class="chip abajo" id="c${i}">${e.chip}</div>` : ""}</div>`;
  if (e.tipo === "lista") return `<div ${st}><h2 id="h${i}">${e.titulo}</h2><div class="items">${e.items.map((x, k) => `<div class="item" id="i${i}_${k}"><b>${k + 1}</b>${x}</div>`).join("")}</div></div>`;
  return `<div ${st}><img class="logo-cta" src="${LOGO}"><h1 id="h${i}">${e.titulo}</h1><div class="boton" id="b${i}">${e.boton ?? "Pide tu demo"}</div><div class="url">${e.url ?? ""}</div></div>`;
};
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${fuente}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;font-family:${M.fuente ? "F," : ""}sans-serif;-webkit-font-smoothing:antialiased}
#lienzo{position:relative;width:1080px;height:1920px;overflow:hidden;background:${M.fondo};color:${M.texto}}
.blob{position:absolute;border-radius:50%;filter:blur(10px);opacity:.55}
#b1{width:900px;height:900px;background:radial-gradient(circle,${M.a},transparent 68%)}
#b2{width:800px;height:800px;background:radial-gradient(circle,${M.b},transparent 68%)}
#barra{position:absolute;left:0;top:0;height:14px;background:linear-gradient(90deg,${M.a},${M.b});z-index:20}
#marca{position:absolute;left:60px;top:70px;z-index:20;background:#fff;border-radius:26px;padding:12px 20px;box-shadow:0 10px 30px rgba(0,0,0,.18)}
#marca img{height:70px;display:block}
#escenario{position:absolute;inset:0}
.esc{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;padding:250px 70px 0;text-align:center;opacity:0}
h1{font-weight:900;font-size:128px;line-height:.98;letter-spacing:-.04em;margin-top:40px}
h2{font-weight:900;font-size:92px;line-height:1;letter-spacing:-.035em}
h1 b,h2 b{color:${M.a}}
.emoji{font-size:240px;line-height:1;margin-top:40px;filter:drop-shadow(0 20px 30px rgba(0,0,0,.25))}
.emoji.chica{position:absolute;right:90px;top:880px;font-size:170px}
.tel{margin-top:44px;width:470px;background:#0f1115;padding:16px;border-radius:78px;box-shadow:0 60px 120px -40px rgba(0,0,0,.6),0 0 0 3px #c9ced8;transform-origin:center top}
.tel img{display:block;width:100%;border-radius:62px}
.chip{position:absolute;left:70px;top:1050px;background:${M.a};color:#fff;font-weight:900;font-size:46px;padding:22px 34px;border-radius:999px;box-shadow:0 20px 40px -10px rgba(0,0,0,.4)}
.chip.abajo{position:static;margin-top:60px}
.grande{font-weight:900;font-size:360px;line-height:.85;letter-spacing:-.06em;margin-top:60px;background:linear-gradient(135deg,${M.a},${M.b});-webkit-background-clip:text;color:transparent;padding:0 20px}
.items{margin-top:60px;display:flex;flex-direction:column;gap:30px;width:100%}
.item{display:flex;align-items:center;gap:30px;background:#fff;color:#0b1240;font-weight:800;font-size:52px;padding:30px 36px;border-radius:34px;text-align:left;box-shadow:0 20px 40px -18px rgba(0,0,0,.35)}
.item b{flex:none;width:90px;height:90px;border-radius:50%;background:${M.a};color:#fff;display:grid;place-items:center;font-size:52px}
.logo-cta{height:170px;background:#fff;border-radius:40px;padding:22px 34px;margin-top:60px}
.boton{margin-top:80px;background:${M.a};color:#fff;font-weight:900;font-size:64px;padding:36px 70px;border-radius:999px;box-shadow:0 24px 50px -16px rgba(0,0,0,.45)}
.url{margin-top:40px;font-weight:800;font-size:56px}
#subs{position:absolute;left:50px;right:50px;top:1500px;z-index:15;text-align:center;font-weight:900;font-size:92px;line-height:1.05;letter-spacing:-.02em;text-transform:uppercase;color:#fff;
 -webkit-text-stroke:14px #000;paint-order:stroke fill;text-shadow:0 10px 0 rgba(0,0,0,.35)}
#subs span{display:inline-block;margin:0 12px;transform-origin:center bottom}
#subs span.on{color:${M.resalte ?? "#ffe600"}}
#flash{position:absolute;inset:0;background:#fff;opacity:0;z-index:30;pointer-events:none}
</style></head><body><div id="lienzo"><div class="blob" id="b1"></div><div class="blob" id="b2"></div>
<div id="barra"></div><div id="marca"><img src="${LOGO}"></div>
<div id="escenario">${R.escenas.map(escena).join("")}</div><div id="subs"></div><div id="flash"></div></div>
<script>
const E=${JSON.stringify(R.escenas.map((e) => ({ tipo: e.tipo, ini: e.ini, dur: e.dur, n: e.items?.length ?? 0, palabras: e.palabras })))};const T=${T};
const ease=x=>x<=0?0:x>=1?1:1-Math.pow(1-x,3), back=x=>{x=Math.min(Math.max(x,0),1);const c=2.2;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const $=id=>document.getElementById(id);
window.setT=t=>{
  $('barra').style.width=(100*t/T)+'%';
  $('b1').style.transform='translate('+(-200+Math.sin(t*.7)*120)+'px,'+(-150+Math.cos(t*.5)*100)+'px)';
  $('b2').style.transform='translate('+(450+Math.cos(t*.6)*120)+'px,'+(1250+Math.sin(t*.8)*120)+'px)';
  let fl=0;
  E.forEach((e,i)=>{
    const a=t-e.ini, on=a>=0&&a<e.dur+(i===E.length-1?1:0);
    const el=$('e'+i); el.style.opacity=on?1:0; if(!on) return;
    const z=1+0.12*(1-ease(a/0.25)); el.style.transform='scale('+z+')';           // zoom-whip de entrada
    if(i>0) fl=Math.max(fl,0.55*(1-Math.min(a/0.18,1)));                          // flash del corte
    const h=$('h'+i); if(h){const p=back(a/0.45);h.style.transform='scale('+(0.6+0.4*p)+') rotate('+(e.tipo==='gancho'?Math.sin(a*30)*Math.max(0,1-a/0.5)*3:0)+'deg)';h.style.opacity=Math.min(1,a/0.15);}
    const em=$('em'+i); if(em){const p=back((a-0.25)/0.45);em.style.transform='scale('+p+') rotate('+(-12+12*p+Math.sin(a*3)*6)+'deg)';}
    const tl=$('t'+i); if(tl){const p=ease(a/0.6);tl.style.transform='translateY('+((1-p)*700)+'px) scale('+(1+0.06*Math.max(0,a-0.6)/Math.max(1,e.dur))+')';}
    const c=$('c'+i); if(c){const p=back((a-0.5)/0.4);c.style.transform='scale('+p+') rotate(-4deg)';}
    const g=$('g'+i); if(g){const p=back(a/0.5);g.style.transform='scale('+(0.3+0.7*p)+')';}
    for(let k=0;k<e.n;k++){const it=$('i'+i+'_'+k);const p=back((a-0.35-k*((e.dur-1)/Math.max(e.n,1)))/0.4);it.style.transform='translateX('+((1-Math.min(p,1))*-1200)+'px)';}
    const b=$('b'+i); if(b){b.style.transform='scale('+(1+0.05*Math.sin(a*6))+')';}
    // subtítulos: bloques de 3 palabras, la actual resaltada con «pop»
    const ws=e.palabras; let idx=ws.findIndex(w=>a<w.fin+0.05); if(idx<0) idx=ws.length-1;
    if(a<(ws[0]?.ini??0)-0.05){ $('subs').innerHTML=''; return; }
    const g0=Math.floor(idx/3)*3, grupo=ws.slice(g0,g0+3);
    $('subs').innerHTML=grupo.map((w,k)=>{const j=g0+k;const act=j===idx;const p=act?back((a-w.ini)/0.18):1;return '<span class="'+(act?'on':'')+'" style="transform:scale('+(act?0.8+0.25*p:1)+')">'+w.t.replace(/</g,'&lt;')+'</span>'}).join('');
  });
  $('flash').style.opacity=fl;
};
window.setT(0);
</script></body></html>`;
fs.writeFileSync(path.join(carpeta, `${R.id}.html`), html);

// 4) Cuadros.
const cuadros = path.join(carpeta, `cuadros-${R.id}`);
fs.rmSync(cuadros, { recursive: true, force: true }); fs.mkdirSync(cuadros);
const nav = await chromium.launch();
const pg = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
await pg.setContent(html, { waitUntil: "load" });
await pg.evaluate(() => document.fonts.ready);
const N = Math.round(T * FPS);
for (let i = 0; i < N; i++) {
  await pg.evaluate((t) => window.setT(t), i / FPS);
  await pg.screenshot({ path: path.join(cuadros, `f${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 });
}
await pg.evaluate((t) => window.setT(t), Math.min(1.2, T / 3));
await pg.screenshot({ path: path.join(carpeta, `${R.id}-portada.png`) });
await nav.close();

// 5) Efectos sintetizados (sin derechos de autor): whoosh en cada corte y pop en cada sticker.
const whoosh = path.join(carpeta, "sfx-whoosh.wav"), pop = path.join(carpeta, "sfx-pop.wav");
if (!fs.existsSync(whoosh)) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anoisesrc=d=0.45:c=pink:a=0.6", "-af",
  "highpass=f=300,lowpass=f=5000,afade=t=in:d=0.22,afade=t=out:st=0.22:d=0.23,volume=0.55", whoosh]);
if (!fs.existsSync(pop)) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "sine=f=900:d=0.12", "-af",
  "afade=t=out:st=0.02:d=0.1,volume=0.5", pop]);
const ins = [], flt = []; let n = 0;
const pon = (f, s, vol = 1) => { ins.push("-i", f); n++; const ms = Math.max(0, Math.round(s * 1000)); flt.push(`[${n}:a]adelay=${ms}|${ms},volume=${vol}[x${n}]`); };
R.escenas.forEach((e, i) => {
  pon(e.mp3, e.ini + 0.15);
  if (i > 0) pon(whoosh, e.ini - 0.12, 0.8);
  if (e.emoji || e.chip || e.tipo === "dato") pon(pop, e.ini + (e.tipo === "dato" ? 0.05 : e.chip ? 0.5 : 0.25), 0.9);
  for (let k = 0; k < (e.items?.length ?? 0); k++) pon(pop, e.ini + 0.35 + k * ((e.dur - 1) / e.items.length), 0.7);
});
const mezcla = flt.join(";") + ";" + Array.from({ length: n }, (_, k) => `[x${k + 1}]`).join("") + `amix=inputs=${n}:normalize=0,apad[a]`;
const salida = path.join(carpeta, `${R.id}.mp4`);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(cuadros, "f%04d.jpg"), ...ins,
  "-filter_complex", mezcla, "-map", "0:v", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium",
  "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", salida]);
fs.rmSync(cuadros, { recursive: true, force: true });
console.log(salida, T.toFixed(1) + "s", N, "cuadros");
