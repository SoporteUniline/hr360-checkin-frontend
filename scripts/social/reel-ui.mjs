// Reel estilo «interfaz animada» (fondo crema con puntos, tarjetas que flotan, PASO N, lupa que revisa etiquetas,
// mascota asomándose, subtítulos limpios). Prototipo para Uniline: «Agente de IA en WhatsApp en 3 pasos».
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
  { voz: "[intrigued] ¿Y si tu WhatsApp vendiera solo... [short pause] mientras duermes?" },
  { voz: "[confident] Paso uno: conectas tu agente de IA a tu WhatsApp, a tus precios y a tu agenda." },
  { voz: "[confident] Paso dos: le dices qué hacer. Si detecta precio, cotiza. Si detecta cita, agenda. Y si detecta pedido, lo toma." },
  { voz: "[excited] Paso tres: todo cae en tu panel, en tiempo real." },
  { voz: "[confident and inspiring] Haz tu diagnóstico gratis en uniline punto mx." },
];
const REEMP = [["uniline punto mx", "uniline.mx"], ["paso uno", "Paso 1"], ["paso dos", "Paso 2"], ["paso tres", "Paso 3"]];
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
for (const [i, e] of ESC.entries()) { e.mp3 = path.join(carpeta, `ui-${i}.mp3`); e.ps = await voz(e.voz, e.mp3); e.ini = T; e.dur = +(dur(e.mp3) + 0.45).toFixed(2); T += e.dur; }
T = +(T + 0.5).toFixed(2);
const cuando = (i, palabra) => { const w = ESC[i].ps.find((p) => norm(p.t).startsWith(palabra)); return w ? w.ini : 0; };
const M2 = { precio: cuando(2, "precio"), cita: cuando(2, "cita"), pedido: cuando(2, "pedido") };

const css = `${font("I", "Inter-500-normal.woff2", 500)}${font("I", "Inter-700-normal.woff2", 700)}${font("I", "Inter-800-normal.woff2", 800)}${font("S", "InstrumentSerif-400-italic.woff2", 400, "italic")}${font("M", "JetBrainsMono-700-normal.woff2", 700)}
*{margin:0;padding:0;box-sizing:border-box}html,body{width:1080px;height:1920px;overflow:hidden;font-family:I,sans-serif;-webkit-font-smoothing:antialiased}
#L{position:relative;width:1080px;height:1920px;overflow:hidden;background:#f4ede5;background-image:radial-gradient(#d9cfc4 2.2px,transparent 2.4px);background-size:44px 44px;color:#1b1b1b}
.p{position:absolute;border-radius:50%;background:radial-gradient(circle,rgba(255,122,48,.55),rgba(255,122,48,0) 70%);filter:blur(6px)}
.g{position:absolute;font-family:M;font-size:64px;color:rgba(160,140,120,.25)}
#vel{position:absolute;left:0;right:0;bottom:0;height:520px;background:linear-gradient(180deg,rgba(244,237,229,0),#efe6dc 70%)}
.esc{position:absolute;left:0;right:0;top:0;height:1920px;opacity:0}
.pill{position:absolute;left:50%;top:520px;transform:translateX(-50%);background:#fffaf5;border-radius:26px;padding:22px 34px;box-shadow:0 14px 40px -18px rgba(80,50,20,.35);display:flex;align-items:center;gap:22px;font-family:M;font-size:34px;letter-spacing:.18em;color:#6b4a35;white-space:nowrap}
.pill b{font-family:I;font-weight:800;font-size:54px;letter-spacing:0;color:#111}
.pill i{display:block;width:48px;height:10px;border-radius:6px;background:#ff6a13}
.card{position:absolute;left:120px;width:840px;top:660px;background:#fffdfb;border-radius:46px;padding:46px 40px 40px;box-shadow:0 40px 90px -40px rgba(80,50,20,.45),0 0 0 1px rgba(120,90,60,.06)}
.tit{display:flex;align-items:center;gap:24px;font-weight:800;font-size:62px;letter-spacing:-.02em}
.tit em{font-family:S;font-style:italic;font-weight:400;font-size:70px;white-space:nowrap;color:#b5532b;letter-spacing:0}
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
#subs{position:absolute;left:80px;right:80px;top:1500px;text-align:center;font-weight:800;font-size:76px;letter-spacing:-.02em;line-height:1.1;color:#141414}
#subs span{display:inline-block;margin:0 10px}
#marca{position:absolute;left:0;right:0;text-align:center;white-space:nowrap;bottom:110px;font-family:M;font-size:30px;letter-spacing:.2em;color:#8b7565}
`;
const pill = (k, n) => `<div class="pill">${k}${n ? ` <b>${n}</b>` : ""}<i></i><i style="width:30px;opacity:.6"></i></div>`;
const html = `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body><div id="L">
${Array.from({ length: 9 }, (_, i) => `<div class="p" id="p${i}"></div>`).join("")}
<div class="g" id="g0">#</div><div class="g" id="g1">{ }</div><div class="g" id="g2">//</div><div class="g" id="g3">#</div>
<div class="esc" id="e0">${pill("AGENTE DE IA")}<div class="card" id="c0"><div class="tit"><div class="ico">✳</div>Vende <em>mientras duermes</em></div>
  <div class="bur yo" id="b0a">¿Tienen disponibilidad? 👀<span class="hora">23:47</span></div>
  <div class="bur ia" id="b0b">¡Hola! Sí 🙌 Cuéntame qué necesitas y lo vemos.<span class="hora">23:47</span></div><div class="etq" id="b0c">RESPONDIÓ EN 3 S</div></div>
  <img class="zorro" id="z0" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e1">${pill("PASO", 1)}<div class="card" id="c1"><div class="tit"><div class="ico">✳</div>Conecta <em>tu negocio</em></div>
  ${["💬 WhatsApp Business", "🏷️ Tus precios", "📅 Tu agenda"].map((x, k) => `<div class="row" id="r1_${k}">${x}<div class="ok" id="k1_${k}">✓</div></div>`).join("")}</div>
  <img class="zorro" id="z1" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e2">${pill("PASO", 2)}<div class="card" id="c2"><div class="tit"><div class="ico">✳</div>Dile <em>qué hacer</em></div><div class="sub">SI DETECTA</div>
  ${[["PRECIO", "Cotiza con tus precios"], ["CITA", "Agenda y confirma"], ["PEDIDO", "Toma el pedido"]].map(([t, r], k) => `<div class="row"><div class="tag"><span>#</span> ${t}</div><div class="res" id="r2_${k}" data-t="${r}"></div></div>`).join("")}
  <div class="lupa" id="lupa"></div></div><img class="zorro" id="z2" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e3">${pill("PASO", 3)}<div class="card" id="c3"><div class="tit"><div class="ico">✳</div>Todo cae <em>en tu panel</em></div>
  ${[["Lead calificado", "WhatsApp · score 87", ""], ["Agendado", "Mié 10:00 en tu calendario", ""], ["Pago recibido", "Link de pago enviado", "+$1,890"]].map(([a, b, m], k) => `<div class="act" id="a3_${k}"><i></i><div>${a}<small>${b}</small></div>${m ? `<div class="m">${m}</div>` : ""}</div>`).join("")}</div>
  <img class="zorro" id="z3" src="${ZORRO}" style="left:850px;top:500px;width:118px"></div>
<div class="esc" id="e4">${pill("GRATIS · 4 MIN")}<div class="card" id="c4" style="text-align:center"><img src="${ZORRO}" style="width:220px;display:block;margin:0 auto -10px"><div class="tit" style="justify-content:center">Tu <em>diagnóstico</em></div>
  <div class="sub" style="margin-top:22px">SISTEMATIZACIÓN · AUTOMATIZACIÓN · IA</div><div class="boton" id="bt4">uniline.mx/diagnostico</div></div></div>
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
    if(i===0){[['b0a',0.6],['b0b',2.2],['b0c',2.8]].forEach(([id,s])=>{const p=back((a-s)/0.45);$(id).style.transform='scale('+Math.max(0.001,p)+')';$(id).style.opacity=Math.min(1,Math.max(0,(a-s)/0.2))})}
    if(i===1){for(let k=0;k<3;k++){const s=0.8+k*((e.dur-1.6)/3);const p=back((a-s)/0.45);$('r1_'+k).style.transform='translateX('+((1-Math.min(p,1))*-900)+'px)';$('k1_'+k).style.transform='scale('+Math.max(0.001,back((a-s-0.35)/0.35))+')'}}
    if(i===2){const ks=[M2.precio,M2.cita,M2.pedido];let lx=0,ly=0;ks.forEach((s,k)=>{const txt=$('r2_'+k).dataset.t;const n=Math.max(0,Math.min(txt.length,Math.floor((a-s-0.15)*38)));$('r2_'+k).textContent=txt.slice(0,n)+(n>0&&n<txt.length?'|':'')});
      let k=ks.findIndex((s,j)=>a<(ks[j+1]??99)-0.25);if(k<0)k=2;const from=k===0?-1:k-1;const pk=ease((a-(ks[k]-0.35))/0.35);const y0=from<0?-140:192+from*144,y1=192+k*144;$('lupa').style.left=(70+Math.sin(t*3)*10)+'px';$('lupa').style.top=(y0+(y1-y0)*pk)+'px'}
    if(i===3){for(let k=0;k<3;k++){const s=0.9+k*0.55;const p=back((a-s)/0.45);$('a3_'+k).style.transform='translateY('+((1-Math.min(p,1))*80)+'px)';$('a3_'+k).style.opacity=Math.min(1,Math.max(0,(a-s)/0.25))}}
    if(i===4){$('bt4').style.transform='scale('+(1+0.03*Math.sin(a*5))+')'}
    const ws=e.ps;let idx=ws.findIndex(w=>a<w.fin+0.05);if(idx<0)idx=ws.length-1;
    if(a<(ws[0]?.ini??0)-0.05){$('subs').innerHTML='';return}
    const g0=Math.floor(idx/4)*4;$('subs').innerHTML=ws.slice(g0,g0+4).map((w,k)=>'<span style="opacity:'+(g0+k<=idx?1:0.18)+'">'+w.t+'</span>').join('');
  });
};window.setT(0);</script></body></html>`;
fs.writeFileSync(path.join(carpeta, "reel-ui.html"), html);
const cuadros = path.join(carpeta, "cuadros-ui"); fs.rmSync(cuadros, { recursive: true, force: true }); fs.mkdirSync(cuadros);
const nav = await chromium.launch(); const pg = await nav.newPage({ viewport: { width: 1080, height: 1920 } });
await pg.setContent(html, { waitUntil: "load" }); await pg.evaluate(() => document.fonts.ready);
const N = Math.round(T * FPS);
for (let i = 0; i < N; i++) { await pg.evaluate((t) => window.setT(t), i / FPS); await pg.screenshot({ path: path.join(cuadros, `f${String(i).padStart(4, "0")}.jpg`), type: "jpeg", quality: 90 }); }
await pg.evaluate((t) => window.setT(t), ESC[2].ini + 3.5); await pg.screenshot({ path: path.join(carpeta, "reel-ui-portada.png") });
await nav.close();
// Efectos suaves: «tick» en cada aparición, «swoosh» suave en cada paso.
const tick = path.join(carpeta, "tick.wav"), sw = path.join(carpeta, "swoosh.wav");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "sine=f=1400:d=0.06", "-af", "afade=t=out:st=0.01:d=0.05,volume=0.25", tick]);
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", "anoisesrc=d=0.35:c=pink:a=0.4", "-af", "highpass=f=800,lowpass=f=4000,afade=t=in:d=0.15,afade=t=out:st=0.15:d=0.2,volume=0.35", sw]);
const ins = [], fl = []; let n = 0; const pon = (f, s, v = 1) => { ins.push("-i", f); n++; const ms = Math.max(0, Math.round(s * 1000)); fl.push(`[${n}:a]adelay=${ms}|${ms},volume=${v}[x${n}]`); };
ESC.forEach((e, i) => { pon(e.mp3, e.ini + 0.2); if (i) pon(sw, e.ini - 0.1); });
[0.6, 2.2].forEach((s) => pon(tick, ESC[0].ini + s)); for (let k = 0; k < 3; k++) pon(tick, ESC[1].ini + 0.8 + k * ((ESC[1].dur - 1.6) / 3) + 0.35);
for (const k of ["precio", "cita", "pedido"]) pon(tick, ESC[2].ini + M2[k] + 0.15); for (let k = 0; k < 3; k++) pon(tick, ESC[3].ini + 0.9 + k * 0.55);
const mix = fl.join(";") + ";" + Array.from({ length: n }, (_, k) => `[x${k + 1}]`).join("") + `amix=inputs=${n}:normalize=0,apad[a]`;
const out = path.join(carpeta, "reel-ui-uniline.mp4");
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(cuadros, "f%04d.jpg"), ...ins, "-filter_complex", mix, "-map", "0:v", "-map", "[a]",
  "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out]);
fs.rmSync(cuadros, { recursive: true, force: true });
console.log(out, T.toFixed(1) + "s");
