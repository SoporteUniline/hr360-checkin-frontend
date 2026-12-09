// Reel estilo «interfaz animada» con colores Uniline (navy + naranja): Uniline como proveedor del servicio.
// «¿Recibes mensajes y no sabes qué hacer? Así lo hacemos: conectamos tu WhatsApp a HADES, lo entrenamos, lo evalúas y trabaja».
// Voz ElevenLabs eleven_v4 con tiempos por palabra; cuadros con Playwright; efectos suaves sintetizados.
// Uso: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt NODE_PATH=$(npm root -g) node scripts/social/reel-ui.mjs <carpeta> [voice_id]
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(import.meta.url)("playwright");

const [, , carpeta, VOZ = "pNInz6obpgDQGcFmaJgB"] = process.argv;
const A = "/tmp/claude-0/s/826247413018/scratchpad/uniline/";
fs.mkdirSync(carpeta, { recursive: true });
const b64 = (f) => fs.readFileSync(f).toString("base64");
const font = (fam, f, w, st = "normal") => `@font-face{font-family:${fam};src:url(data:font/woff2;base64,${b64(A + f)}) format("woff2");font-weight:${w};font-style:${st}}`;
const ZORRO = `data:image/png;base64,${b64(A + "zorro.png")}`;
const dur = (f) => parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString());
const FPS = 30;

const ESC = [
  { voz: "[serious] ¿Te llegan mensajes por WhatsApp... [short pause] y no sabes qué hacer con ellos?" },
  { voz: "[confident] En Uniline lo resolvemos. Paso uno: conectamos tu WhatsApp a HADES, nuestra inteligencia artificial." },
  { voz: "[confident] Paso dos: lo entrenamos con tu negocio: tus productos, tus precios y tus preguntas frecuentes." },
  { voz: "[warm] Paso tres: tú lo pruebas y lo evalúas antes de que hable con tus clientes." },
  { voz: "[excited] Paso cuatro: trabaja veinticuatro siete. Si preguntan precio, cotiza. Si piden cita, agenda. Y si quieren comprar, toma el pedido." },
  { voz: "[confident and inspiring] Agenda tu diagnóstico gratis en uniline punto mx. Nosotros lo hacemos por ti." },
];
const REEMP = [["uniline punto mx", "uniline.mx"], ["paso uno", "Paso 1"], ["paso dos", "Paso 2"], ["paso tres", "Paso 3"], ["paso cuatro", "Paso 4"], ["veinticuatro siete", "24/7"]];
const norm = (t) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ]/g, "");

async function voz(texto, mp3) {
  const cache = mp3.replace(/\.mp3$/, ".json"); let d;
  if (fs.existsSync(cache)) d = JSON.parse(fs.readFileSync(cache, "utf8"));
  else {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOZ}/with-timestamps?output_format=mp3_44100_128`, { method: "POST",
      headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" }, body: JSON.stringify({ text: texto, model_id: "eleven_v4" }) });
    if (!r.ok) throw new Error(`ElevenLabs ${r.status}`);
    d = await r.json(); fs.writeFileSync(cache, JSON.stringify({ alignment: d.alignment })); fs.writeFileSync(mp3, Buffer.from(d.audio_base64, "base64"));
  }
  const { characters: c, character_start_times_seconds: s, character_end_times_seconds: e } = d.alignment;
  const ps = []; let tag = false, w = null;
  c.forEach((ch, i) => { if (ch === "[") { tag = true; return; } if (ch === "]") { tag = false; return; } if (tag) return;
    if (/\s/.test(ch)) { if (w) { ps.push(w); w = null; } return; } if (!w) w = { t: "", ini: s[i], fin: e[i] }; w.t += ch; w.fin = e[i]; });
  if (w) ps.push(w);
  const out = ps.filter((p) => p.t.replace(/[^\p{L}\p{N}]/gu, "").length);
  for (const [dicho, mostrado] of REEMP) { const dd = dicho.split(" ").map(norm);
    for (let i = 0; i + dd.length <= out.length; i++) if (dd.every((x, k) => norm(out[i + k].t) === x)) out.splice(i, dd.length, { t: mostrado + (out[i + dd.length - 1].t.match(/[:.,]$/)?.[0] ?? ""), ini: out[i].ini, fin: out[i + dd.length - 1].fin }); }
  return out;
}
let T = 0;
for (const [i, e] of ESC.entries()) { e.mp3 = path.join(carpeta, `hades-${i}.mp3`); e.ps = await voz(e.voz, e.mp3); e.ini = T; e.dur = +(dur(e.mp3) + 0.45).toFixed(2); T += e.dur; }
T = +(T + 0.5).toFixed(2);
const cuando = (i, palabra) => { const w = ESC[i].ps.find((p) => norm(p.t).startsWith(palabra)); return w ? w.ini : 0; };
const M2 = { precio: cuando(4, "precio"), cita: cuando(4, "cita"), pedido: cuando(4, "comprar") };

const css = `${font("I", "Inter-500-normal.woff2", 500)}${font("I", "Inter-700-normal.woff2", 700)}${font("I", "Inter-800-normal.woff2", 800)}${font("S", "InstrumentSerif-400-italic.woff2", 400, "italic")}${font("M", "JetBrainsMono-700-normal.woff2", 700)}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;overflow:hidden;font-family:I,sans-serif;-webkit-font-smoothing:antialiased}
#L{position:relative;width:1080px;height:1920px;overflow:hidden;background:radial-gradient(circle at 80% 8%,#22336d 0%,#0f1b3d 45%,#0a1229 100%);color:#1b1b1b}
#L::before{content:"";position:absolute;inset:0;background-image:radial-gradient(rgba(255,255,255,.09) 2.2px,transparent 2.4px);background-size:44px 44px}
.p{position:absolute;border-radius:50%;background:radial-gradient(circle,rgba(255,106,19,.55),rgba(255,122,48,0) 70%);filter:blur(6px)}
.g{position:absolute;font-family:M;font-size:64px;color:rgba(255,255,255,.12)}
#vel{position:absolute;left:0;right:0;bottom:0;height:520px;background:linear-gradient(180deg,rgba(10,18,41,0),#0a1229 70%)}
.esc{position:absolute;left:0;right:0;top:0;height:1920px;opacity:0}
.pill{position:absolute;left:50%;top:520px;transform:translateX(-50%);background:#fff;border-radius:26px;padding:22px 34px;box-shadow:0 14px 40px -18px rgba(80,50,20,.35);display:flex;align-items:center;gap:22px;font-family:M;font-size:34px;letter-spacing:.18em;color:#0f1b3d;white-space:nowrap}
.pill b{font-family:I;font-weight:800;font-size:54px;letter-spacing:0;color:#111}
.pill i{display:block;width:48px;height:10px;border-radius:6px;background:#ff6a13}
.card{position:absolute;left:120px;width:840px;top:660px;background:#fff;border-radius:46px;padding:46px 40px 40px;box-shadow:0 50px 100px -40px rgba(0,0,0,.6)}
.tit{display:flex;align-items:center;gap:20px;font-weight:800;font-size:54px;letter-spacing:-.02em;color:#0f1b3d}
.tit em{font-family:S;font-style:italic;font-weight:400;font-size:60px;white-space:nowrap;color:#ff6a13;letter-spacing:0}
.ico{width:84px;height:84px;border-radius:24px;background:#fff1e8;display:grid;place-items:center;font-size:48px;color:#ff6a13;box-shadow:inset 0 0 0 2px #ffe0cc}
.sub{margin:18px 0 0 6px;font-family:M;font-size:28px;letter-spacing:.2em;color:#8b7565}
.row{margin-top:26px;height:118px;border-radius:30px;background:#fff;box-shadow:0 0 0 2px #f1e7de;display:flex;align-items:center;gap:26px;padding:0 24px;font-size:40px;font-weight:700}
.tag{background:#1d1a17;color:#fff;font-family:M;font-size:42px;padding:16px 24px;border-radius:18px;white-space:nowrap}.tag span{color:#ff8a4c}
.ok{margin-left:auto;width:62px;height:62px;border-radius:50%;background:#16a34a;color:#fff;display:grid;place-items:center;font-size:36px}
.res{color:#3b2f27;font-weight:700;font-size:38px;white-space:nowrap;overflow:hidden}
.lupa{position:absolute;width:150px;height:150px;border-radius:50%;border:16px solid #1d1a17;background:rgba(255,255,255,.25);backdrop-filter:blur(1px)}
.lupa::after{content:"";position:absolute;width:26px;height:110px;background:#ff6a13;border-radius:14px;right:-62px;bottom:-84px;transform:rotate(-45deg)}
.bur{max-width:600px;padding:26px 32px;border-radius:34px;font-size:40px;font-weight:600;line-height:1.3;margin-top:26px}
.bur.yo{margin-left:auto;background:#dcf8c6;border-bottom-right-radius:10px}.bur.ia{background:#f3eee9;border-bottom-left-radius:10px}
.hora{display:block;font-size:26px;color:#7a6a5c;margin-top:6px;font-weight:500}
.etq{display:inline-block;margin-top:22px;font-family:M;font-size:28px;letter-spacing:.12em;background:#fff1e8;color:#b5532b;padding:12px 20px;border-radius:14px}
.act{margin-top:22px;display:flex;align-items:center;gap:22px;background:#fff;border-radius:26px;padding:24px 26px;box-shadow:0 0 0 2px #f1e7de;font-size:38px;font-weight:700}
.act i{width:22px;height:22px;border-radius:50%;background:#16a34a;flex:none}.act small{display:block;font-size:28px;font-weight:500;color:#7a6a5c}
.act .m{margin-left:auto;color:#16a34a;font-weight:800}
.boton{margin-top:34px;background:#ff6a13;color:#fff;font-weight:800;font-size:48px;padding:30px;border-radius:999px;text-align:center}
.zorro{position:absolute;width:190px}
.nodo{width:230px;height:200px;border-radius:36px;background:#f4f6fb;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;font-size:70px;box-shadow:0 0 0 2px #e6eaf3}
.nodo b{font-size:30px;color:#0f1b3d}.nodo.hades{background:#0f1b3d;color:#ff6a13}.nodo.hades b{color:#fff}
.linea{flex:1;height:8px;margin:0 20px;background:repeating-linear-gradient(90deg,#d5dbe8 0 18px,transparent 18px 30px);position:relative;overflow:hidden;border-radius:4px}
.linea span{position:absolute;left:0;top:0;bottom:0;background:#ff6a13;border-radius:4px}
.sw{margin-left:auto;width:110px;height:62px;border-radius:999px;background:#d5dbe8;position:relative}.sw span{position:absolute;top:7px;left:7px;width:48px;height:48px;border-radius:50%;background:#fff;box-shadow:0 4px 10px rgba(0,0,0,.2)}
.barra{margin-top:16px;height:22px;border-radius:999px;background:#eef1f7;overflow:hidden}.barra span{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff6a13,#ff9a5a);border-radius:999px}
.ok2{background:#dcfce7!important;color:#15803d!important}
#subs{position:absolute;left:80px;right:80px;top:1500px;text-align:center;font-weight:800;font-size:76px;letter-spacing:-.02em;line-height:1.1;color:#fff}
#subs span{display:inline-block;margin:0 10px}
#marca{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;bottom:110px;font-family:M;font-size:30px;letter-spacing:.2em;color:rgba(255,255,255,.55)}
`;
const pill = (k, n) => `<div class="pill">${k}${n ? ` <b>${n}</b>` : ""}<i></i><i style="width:30px;opacity:.6"></i></div>`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div id="L">
${Array.from({ length: 9 }, (_, i) => `<div class="p" id="p${i}"></div>`).join("")}
<div class="g" id="g0">#</div><div class="g" id="g1">{ }</div><div class="g" id="g2">//</div><div class="g" id="g3">#</div>
<div class="esc" id="e0">${pill("¿TE SUENA?")}<div class="card" id="c0"><div class="tit"><div class="ico">💬</div>Mensajes <em>sin responder</em></div>
  ${[["Cliente nuevo", "¿Tienen disponibilidad?", 4], ["Ana · tienda", "¿Precio del plan Pro?", 2], ["Carlos", "¿Me agendan una cita?", 3]].map(([n, m, c], k) => `<div class="act" id="m0_${k}"><i style="background:#ff6a13"></i><div>${n}<small>${m}</small></div><div class="m" style="background:#ff6a13;color:#fff;border-radius:999px;padding:6px 18px;font-size:30px">${c}</div></div>`).join("")}
  <div class="etq" id="m0x">27 SIN LEER · 23:47</div></div><img class="zorro" id="z0" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e1">${pill("PASO", 1)}<div class="card" id="c1"><div class="tit"><div class="ico">🔌</div>Conectamos <em>tu WhatsApp</em></div>
  <div style="display:flex;align-items:center;justify-content:space-between;margin:50px 10px 20px"><div class="nodo" id="n1a">💬<b>Tu WhatsApp</b></div><div class="linea"><span id="l1"></span></div><div class="nodo hades" id="n1b">✳<b>HADES AI</b></div></div>
  <div class="row" id="k1"><b style="font-weight:700">Conectado</b><div class="sw" id="sw1"><span></span></div></div></div><img class="zorro" id="z1" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e2">${pill("PASO", 2)}<div class="card" id="c2"><div class="tit"><div class="ico">🧠</div>Lo <em>entrenamos</em></div>
  ${["🏷️ Tus productos y precios", "❓ Tus preguntas frecuentes", "📅 Tu agenda"].map((x, k) => `<div class="row" id="r2_${k}">${x}<div class="ok" id="k2_${k}">✓</div></div>`).join("")}
  <div class="sub" style="margin-top:30px">ENTRENAMIENTO <span id="pc2">0</span>%</div><div class="barra"><span id="bar2"></span></div></div><img class="zorro" id="z2" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e3">${pill("PASO", 3)}<div class="card" id="c3"><div class="tit"><div class="ico">🧪</div>Tú lo <em>evalúas</em></div>
  <div class="bur yo" id="b3a">¿Cuánto cuesta el plan Pro?<span class="hora">Prueba</span></div>
  <div class="bur ia" id="b3b">¡Hola! Te paso los precios y te armo tu cotización 🙌<span class="hora">HADES AI</span></div><div class="etq ok2" id="b3c">✓ APROBADO POR TI</div></div><img class="zorro" id="z3" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e4">${pill("PASO", 4)}<div class="card" id="c4"><div class="tit"><div class="ico">⚡</div>Trabaja <em>24/7</em></div><div class="sub">SI DETECTA</div>
  ${[["PRECIO", "Cotiza"], ["CITA", "Agenda y confirma"], ["PEDIDO", "Toma el pedido"]].map(([t, r], k) => `<div class="row"><div class="tag"><span>#</span> ${t}</div><div class="res" id="r4_${k}" data-t="${r}"></div></div>`).join("")}
  <div class="lupa" id="lupa"></div></div><img class="zorro" id="z4" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e5">${pill("DIAGNÓSTICO GRATIS")}<div class="card" id="c5" style="text-align:center"><img src="${ZORRO}" style="width:210px;display:block;margin:0 auto -10px"><div class="tit" style="justify-content:center">Lo hacemos <em>por ti</em></div>
  <div class="sub" style="margin-top:22px">WHATSAPP · +52 1 317 103 5768</div><div class="boton" id="bt5">uniline.mx/diagnostico</div></div></div>
<div id="vel"></div><div id="subs"></div><div id="marca">UNILINE · AUTOMATIZAMOS TU EMPRESA</div></div>
<script>
const E=${JSON.stringify(ESC.map((e) => ({ ini: e.ini, dur: e.dur, ps: e.ps })))},T=${T},M2=${JSON.stringify(M2)};
const ease=x=>x<=0?0:x>=1?1:1-Math.pow(1-x,3),back=x=>{x=Math.min(Math.max(x,0),1);const c=1.7;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)},$=i=>document.getElementById(i);
const P=[[120,300,90],[900,260,60],[200,1250,70],[950,1150,110],[520,180,50],[80,820,40],[1000,760,45],[420,1620,80],[760,1700,60]];
window.setT=t=>{
  P.forEach(([x,y,r],i)=>{const e=$('p'+i);e.style.left=(x+Math.sin(t*.6+i)*30)+'px';e.style.top=(y+Math.cos(t*.5+i*2)*40)+'px';e.style.width=e.style.height=r+'px'});
  [[180,420],[860,1300],[140,1080],[900,420]].forEach(([x,y],i)=>{const g=$('g'+i);g.style.left=x+'px';g.style.top=(y+Math.sin(t*.4+i)*20)+'px'});
  E.forEach((e,i)=>{const a=t-e.ini,el=$('e'+i),on=a>=0&&a<e.dur+(i===E.length-1?2:0);
    const fin=i<E.length-1?Math.max(0,a-(e.dur-0.25))/0.25:0;
    el.style.opacity=on?Math.min(1,a/0.25)*(1-fin):0; if(!on) return;
    const cd=$('c'+i); if(cd){const p=back(a/0.6);cd.style.transform='translateY('+((1-p)*140+Math.sin(t*1.2)*6)+'px) scale('+(0.94+0.06*p)+')'}
    const z=$('z'+i); if(z){const p=back((a-0.5)/0.6);z.style.transform='translateY('+((1-p)*60+Math.sin(t*2.4)*8)+'px) rotate('+(Math.sin(t*1.5)*4)+'deg)';z.style.opacity=Math.min(1,Math.max(0,(a-0.4)/0.3))}
    if(i===0){for(let k=0;k<3;k++){const s=0.3+k*0.35;const p=back((a-s)/0.45);$('m0_'+k).style.transform='translateX('+((1-Math.min(p,1))*900)+'px)'}const px=back((a-1.9)/0.4);$('m0x').style.transform='scale('+Math.max(0.001,px)+') rotate(-3deg)'}
    if(i===1){const p=ease((a-1.6)/1.0);$('l1').style.width=(p*100)+'%';const q=back((a-0.4)/0.5);$('n1a').style.transform='scale('+Math.max(0.001,q)+')';const q2=back((a-0.9)/0.5);$('n1b').style.transform='scale('+Math.max(0.001,q2)+')';const on=a>2.7;$('sw1').style.background=on?'#16a34a':'#d5dbe8';$('sw1').firstElementChild.style.left=(7+ease((a-2.7)/0.25)*48)+'px'}
    if(i===2){for(let k=0;k<3;k++){const s=0.8+k*((e.dur-2)/3);const p=back((a-s)/0.45);$('r2_'+k).style.transform='translateX('+((1-Math.min(p,1))*-900)+'px)';$('k2_'+k).style.transform='scale('+Math.max(0.001,back((a-s-0.35)/0.35))+')'}const pr=Math.min(1,Math.max(0,(a-0.8)/(e.dur-1.2)));$('bar2').style.width=(pr*100)+'%';$('pc2').textContent=Math.round(pr*100)}
    if(i===3){[['b3a',0.5],['b3b',1.7],['b3c',e.dur-1.6]].forEach(([id,s])=>{const p=back((a-s)/0.45);$(id).style.transform='scale('+Math.max(0.001,p)+')';$(id).style.opacity=Math.min(1,Math.max(0,(a-s)/0.2))})}
    if(i===4){const ks=[M2.precio,M2.cita,M2.pedido];ks.forEach((s,k)=>{const txt=$('r4_'+k).dataset.t;const n=Math.max(0,Math.min(txt.length,Math.floor((a-s-0.15)*38)));$('r4_'+k).textContent=txt.slice(0,n)+(n>0&&n<txt.length?'|':'')});
      let k=ks.findIndex((s,j)=>a<(ks[j+1]??99)-0.25);if(k<0)k=2;const from=k===0?0:k-1;const pk=ease((a-(ks[k]-0.35))/0.35);const y0=192+from*144,y1=192+k*144;$('lupa').style.left=(70+Math.sin(t*3)*10)+'px';$('lupa').style.top=(y0+(y1-y0)*pk)+'px'}
    if(i===5){$('bt5').style.transform='scale('+(1+0.03*Math.sin(a*5))+')'}
    const ws=e.ps;let idx=ws.findIndex(w=>a<w.fin+0.05);if(idx<0)idx=ws.length-1;
    if(a<(ws[0]?.ini??0)-0.05){$('subs').innerHTML='';return}
    const g0=Math.floor(idx/4)*4;$('subs').innerHTML=ws.slice(g0,g0+4).map((w,k)=>'<span style="opacity:'+(g0+k<=idx?1:0.22)+';color:'+(g0+k===idx?'#ff8a4c':'#fff')+'">'+w.t+'</span>').join('');
  });
};window.setT(0);</script></body></html>`;
fs.writeFileSync(path.join(carpeta, "reel-hades.html"), html);
const cuadros = path.join(carpeta, "cuadros-ui"); fs.rmSync(cuadros, { recursive: true, force: true }); fs.mkdirSync(cuadros);
const nav = await chromium.launch(); const pg = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
await pg.setContent(html, { waitUntil: "load" }); await pg.evaluate(() => document.fonts.ready);
const N = Math.round(T * FPS);
for (let i = 0; i < N; i++) { await pg.evaluate((t) => window.setT(t), i / FPS); await pg.screenshot({ path: path.join(cuadros, `f${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 }); }
await pg.evaluate((t) => window.setT(t), ESC[1].ini + 3.2); await pg.screenshot({ path: path.join(carpeta, "reel-hades-portada.png") });
await nav.close();
// Efectos suaves: «tick» en cada aparición, «swoosh» suave en cada paso.
const tick = path.join(carpeta, "tick.wav"), sw = path.join(carpeta, "swoosh.wav");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "sine=f=1400:d=0.06", "-af", "afade=t=out:st=0.01:d=0.05,volume=0.25", tick]);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anoisesrc=d=0.35:c=pink:a=0.4", "-af", "highpass=f=800,lowpass=f=4000,afade=t=in:d=0.15,afade=t=out:st=0.15:d=0.2,volume=0.35", sw]);
const ins = [], fl = []; let n = 0; const pon = (f, s, v = 1) => { ins.push("-i", f); n++; const ms = Math.max(0, Math.round(s * 1000)); fl.push(`[${n}:a]adelay=${ms}|${ms},volume=${v}[x${n}]`); };
ESC.forEach((e, i) => { pon(e.mp3, e.ini + 0.2); if (i) pon(sw, e.ini - 0.1); });
for (let k = 0; k < 3; k++) pon(tick, ESC[0].ini + 0.3 + k * 0.35); pon(tick, ESC[1].ini + 2.7); for (let k = 0; k < 3; k++) pon(tick, ESC[2].ini + 0.8 + k * ((ESC[2].dur - 2) / 3) + 0.35);
for (const k of ["precio", "cita", "pedido"]) pon(tick, ESC[4].ini + M2[k] + 0.15); pon(tick, ESC[3].ini + ESC[3].dur - 1.6);
const mix = fl.join(";") + ";" + Array.from({ length: n }, (_, k) => `[x${k + 1}]`).join("") + `amix=inputs=${n}:normalize=0,apad[a]`;
const out = path.join(carpeta, "reel-hades-uniline.mp4");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(cuadros, "f%04d.jpg"), ...ins, "-filter_complex", mix, "-map", "0:v", "-map", "[a]",
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out]);
fs.rmSync(cuadros, { recursive: true, force: true });
console.log(out, T.toFixed(1) + "s");
