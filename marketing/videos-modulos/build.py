"""Genera los HTML de los videos Adamia (10 s, 1080x1920) a partir de specs."""
import json, sys, importlib
STAR = "M9.82531 0.843845C10.0553 0.215178 10.9446 0.215178 11.1746 0.843845L11.8618 2.72026C12.4006 4.19229 12.3916 6.39157 13.5 7.5C14.6084 8.60843 16.8077 8.59935 18.2797 9.13822L20.1561 9.82534C20.7858 10.0553 20.7858 10.9447 20.1561 11.1747L18.2797 11.8618C16.8077 12.4007 14.6084 12.3916 13.5 13.5C12.3916 14.6084 12.4006 16.8077 11.8618 18.2798L11.1746 20.1562C10.9446 20.7858 10.0553 20.7858 9.82531 20.1562L9.13819 18.2798C8.59932 16.8077 8.60843 14.6084 7.5 13.5C6.39157 12.3916 4.19225 12.4007 2.72023 11.8618L0.843814 11.1747C0.215148 10.9447 0.215148 10.0553 0.843814 9.82534L2.72023 9.13822C4.19225 8.59935 6.39157 8.60843 7.5 7.5C8.60843 6.39157 8.59932 4.19229 9.13819 2.72026L9.82531 0.843845Z"

BASE_CSS = r"""
@font-face{font-family:I;font-weight:400;src:url(node_modules/@fontsource/inter/files/inter-latin-400-normal.woff2)}
@font-face{font-family:I;font-weight:500;src:url(node_modules/@fontsource/inter/files/inter-latin-500-normal.woff2)}
@font-face{font-family:I;font-weight:600;src:url(node_modules/@fontsource/inter/files/inter-latin-600-normal.woff2)}
@font-face{font-family:I;font-weight:700;src:url(node_modules/@fontsource/inter/files/inter-latin-700-normal.woff2)}
@font-face{font-family:I;font-weight:800;src:url(node_modules/@fontsource/inter/files/inter-latin-800-normal.woff2)}
@font-face{font-family:I;font-weight:900;src:url(node_modules/@fontsource/inter/files/inter-latin-900-normal.woff2)}
@font-face{font-family:M;font-weight:500;src:url(node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2)}
:root{--grad:linear-gradient(95deg,#2BBAFF 0%,#4F7BFF 45%,#7C5CFF 100%);--brand:#2563EB;--purple:#7C3AED;--ink:#111827;--s50:#F8FAFC;--s100:#F1F5F9;--s200:#E2E8F0;--s300:#CBD5E1;--s400:#94A3B8;--s500:#64748B;--s600:#475569;--s700:#334155;--s900:#0F172A;--am50:#FFFBEB;--am100:#FEF3C7;--am200:#FDE68A;--am500:#F59E0B;--am600:#D97706;--em50:#ECFDF5;--em100:#D1FAE5;--em500:#10B981;--em600:#059669;--em700:#047857;--rd50:#FEF2F2;--rd600:#DC2626}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1080px;height:1920px;overflow:hidden;background:#fff;font-family:I,sans-serif;color:var(--ink)}
#stage{position:relative;width:1080px;height:1920px;overflow:hidden;background:#fff}
#brand{position:absolute;left:90px;top:150px;display:flex;align-items:center;gap:18px;z-index:5}
#brand img{height:56px}
#brand span{font-weight:600;letter-spacing:.2em;font-size:30px;color:#4B5563}
.g{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent}
.amg{background:linear-gradient(95deg,#F59E0B,#F97316);-webkit-background-clip:text;background-clip:text;color:transparent}
.emg{background:linear-gradient(95deg,#10B981,#0EA5E9);-webkit-background-clip:text;background-clip:text;color:transparent}
.pug{background:linear-gradient(95deg,#7C3AED,#2563EB);-webkit-background-clip:text;background-clip:text;color:transparent}
.head{position:absolute;left:90px;right:90px;top:280px}
.eyebrow{font-family:M;font-weight:500;font-size:26px;letter-spacing:.14em;color:#4F6BFF;text-transform:uppercase;margin-bottom:22px;display:flex;align-items:center;gap:14px}
.eyebrow:before{content:"";width:12px;height:12px;border-radius:50%;background:#2BBAFF}
.eyebrow.am{color:#D97706}.eyebrow.am:before{background:#F59E0B}
.eyebrow.em{color:#059669}.eyebrow.em:before{background:#10B981}
.eyebrow.pu{color:#7C3AED}.eyebrow.pu:before{background:#7C3AED}
h1{font-weight:900;font-size:104px;line-height:1.02;letter-spacing:-.045em}
.l{display:block;overflow:hidden;padding-bottom:12px;margin-bottom:-12px}
.l>span{display:inline-block}
#phone{position:absolute;left:50%;top:640px;width:558px;height:1066px;margin-left:-279px;border-radius:78px;background:#0F172A;padding:14px;box-shadow:0 50px 100px rgba(15,23,42,.20),0 10px 30px rgba(15,23,42,.10)}
#screen{position:relative;width:530px;height:1038px;border-radius:64px;overflow:hidden;background:#fff}
.island{position:absolute;top:10px;left:50%;width:110px;height:30px;margin-left:-55px;border-radius:20px;background:#000;z-index:50}
.app{position:absolute;left:0;top:0;width:390px;height:764px;transform-origin:0 0;background:#fff;overflow:hidden}
.sb{position:absolute;top:0;left:0;right:0;height:46px;display:flex;align-items:center;justify-content:space-between;padding:8px 30px 0;font-size:14px;font-weight:600;color:var(--s900);z-index:5;background:#fff}
.sb i{display:inline-block;width:24px;height:11px;border-radius:3px;border:1.5px solid var(--s900);position:relative}
.sb i:after{content:"";position:absolute;inset:1.5px;width:14px;background:var(--s900);border-radius:1px}
.hdr{position:absolute;top:46px;left:0;right:0;height:46px;display:flex;align-items:center;justify-content:space-between;padding:0 16px;background:#fff;border-bottom:1px solid var(--s200);z-index:5}
.hdr .lf{display:flex;align-items:center;gap:8px}
.hdr img{height:26px}
.hdr .hr{color:var(--brand);font-size:18px;font-weight:700;font-variant-numeric:tabular-nums}
.hdr .av{width:30px;height:30px;border-radius:50%;background:var(--brand);color:#fff;display:grid;place-items:center;font-size:11px;font-weight:700}
.scr{position:absolute;top:92px;left:0;right:0;bottom:0;background:#fff;overflow:hidden}
.pad{padding:18px 16px}
.toast{position:absolute;left:12px;right:12px;bottom:16px;background:#fff;border-radius:16px;padding:12px;display:flex;align-items:center;gap:12px;box-shadow:0 25px 50px rgba(0,0,0,.25);z-index:30;border:1px solid var(--s100)}
.tap{position:absolute;width:52px;height:52px;margin:-26px;border-radius:50%;background:rgba(37,99,235,.22);border:3px solid rgba(37,99,235,.55);z-index:60;opacity:0}
.end{position:absolute;inset:0;display:flex;flex-direction:column;justify-content:center;padding:0 90px 140px}
.end h1{font-size:112px}
.end .sub{font-size:44px;font-weight:600;color:#5B6785;margin-top:36px;letter-spacing:-.02em}
.endbar{display:flex;align-items:center;gap:26px;margin-top:90px}
.endbar img{height:120px}
.endbar .wm{font-weight:600;font-size:56px;letter-spacing:.22em;color:#4B5563}
.btn{display:inline-block;margin-top:56px;padding:30px 60px;border-radius:999px;background:var(--grad);color:#fff;font-size:46px;font-weight:800;box-shadow:0 16px 44px rgba(79,123,255,.35);align-self:flex-start}
/* utilidades comunes de la app */
.h1a{font-size:28px;font-weight:700;letter-spacing:-.025em}
.muted{color:var(--s500)}
.card{border:1px solid var(--s200);border-radius:12px;background:#fff;padding:14px}
.badge{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:999px;font-size:11px;font-weight:600}
.b-am{background:var(--am50);color:#B45309}.b-em{background:var(--em50);color:var(--em700)}.b-bl{background:#EFF6FF;color:#1D4ED8}.b-sl{background:var(--s100);color:var(--s600)}.b-rd{background:var(--rd50);color:#B91C1C}.b-pu{background:#F5F3FF;color:#6D28D9}
.pbtn{height:44px;border-radius:8px;background:var(--brand);color:#fff;font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px}
.obtn{height:44px;border-radius:8px;border:1px solid var(--brand);color:var(--brand);font-size:14px;font-weight:600;display:flex;align-items:center;justify-content:center;gap:8px}
.tnum{font-variant-numeric:tabular-nums}
"""

MAGIC_CSS = r"""
/* ===== Magic UI (portado, MIT) ===== */
.g{background-image:linear-gradient(135deg,#2BBAFF,#4F7BFF,#7C5CFF,#2BBAFF);background-size:200% auto}
#beam,#beamG{position:absolute;left:50%;top:640px;width:570px;height:1078px;margin:-6px 0 0 -285px;border-radius:84px;padding:4px;pointer-events:none;z-index:3;
 -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;mask-composite:exclude}
#beamG{filter:blur(14px);opacity:.7;padding:8px}
#phone{z-index:2}
.rip{position:absolute;left:540px;top:1173px;border-radius:50%;border:2px solid rgba(79,123,255,.5);background:rgba(79,123,255,.04);transform:translate(-50%,-50%);pointer-events:none;z-index:1;opacity:0}
#fx{position:absolute;inset:0;z-index:40;pointer-events:none}
.btn{position:relative;overflow:hidden}
.btn .shim{position:absolute;inset:0;background:linear-gradient(110deg,transparent 35%,rgba(255,255,255,.65) 50%,transparent 65%);background-size:250% 100%;pointer-events:none}
.spk{position:absolute;width:42px;height:42px;pointer-events:none;z-index:6;opacity:0}
"""

ENGINE_JS = r"""
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const eOut=x=>1-Math.pow(1-x,3), eIn=x=>x*x*x;
const eBack=x=>{const c=1.70158,c3=c+1;return 1+c3*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const eInOut=x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;
const $=id=>document.getElementById(id);
const seg=(t,a,d)=>clamp((t-a)/d);
const p2=n=>String(n).padStart(2,'0');
const S=window.SCALE||1.359; $('app').style.transform=`scale(${S})`;
const els=[...document.querySelectorAll('[data-t]')];
const scrs=[...document.querySelectorAll('[data-s]')];
const cnts=[...document.querySelectorAll('[data-count]')];
const bars=[...document.querySelectorAll('[data-w]')];
const fmt=(v,f)=>f==='money'?'$'+v.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2}):f==='pct'?Math.round(v)+'%':f==='dec1'?v.toFixed(1):Math.round(v).toLocaleString('en-US');
const appRect=()=>$('app').getBoundingClientRect();
function render(t){
  for(const el of els){
    const [ti,to]=el.dataset.t.split(',').map(Number), a=el.dataset.a;
    const pi=seg(t,ti,+(el.dataset.d||0.55)), po=seg(t,to,0.3);
    if(a==='mask'){el.style.transform=`translateY(${(1-eOut(pi))*110-eIn(po)*110}%)`;el.style.opacity=t<ti?0:1}
    else if(a==='pop'){el.style.transform=`scale(${.6+.4*eBack(pi)})`;el.style.opacity=clamp(pi*1.6)*(1-po)}
    else if(a==='toast'){el.style.transform=`translateY(${(1-eOut(pi))*40}px)`;el.style.opacity=clamp(pi*2)*(1-po)}
    else if(a==='sheet'){el.style.transform=`translateY(${(1-eOut(pi))*110+eIn(po)*110}%)`;el.style.opacity=t<ti||po>=1?0:1}
    else if(a==='fade'){el.style.opacity=clamp(pi*1.6)*(1-po)}
    else {el.style.transform=`translateY(${(1-eOut(pi))*(el.closest('#app')?16:50)-po*20}px)`;el.style.opacity=clamp(pi*1.6)*(1-po)}
  }
  for(const el of scrs){
    const [si,so]=el.dataset.s.split(',').map(Number);
    const pi=si<=0.01?1:eInOut(seg(t,si,0.35)), po=eInOut(seg(t,so,0.35));
    el.style.display=(t>=si-0.01&&t<so+0.36)?'block':'none';
    el.style.transform=`translateX(${(1-pi)*(window.APPW||390)-po*(window.APPW||390)}px)`;
  }
  for(const el of cnts){
    const [ci,cd]=el.dataset.ct.split(',').map(Number); const from=+(el.dataset.from||0), to=+el.dataset.count;
    el.textContent=fmt(from+(to-from)*eInOut(seg(t,ci,cd)),el.dataset.fmt);
  }
  for(const el of bars){
    const [bi,bd]=el.dataset.wt.split(',').map(Number); el.style.width=(+el.dataset.w*eOut(seg(t,bi,bd)))+'%';
  }
  $('brand').style.opacity=clamp(t/0.3)*(1-seg(t,7.1,0.3));
  const pin=eOut(seg(t,0.0,0.5)), pout=eInOut(seg(t,7.05,0.5));
  let push=1; for(const k of (window.PUSH||[])) push+=0.025*Math.sin(Math.PI*seg(t,k,0.8));
  window.PY=(1-pin)*500+pout*900; $('phone').style.transform=`translateY(${window.PY}px) scale(${push})`;
  $('phone').style.opacity=clamp(pin*2)*(1-pout);
  // taps
  const tap=$('tap'); tap.style.opacity=0;
  for(const [tt,sel] of (window.TAPS||[])){
    if(t>=tt-0.15&&t<tt+0.4){
      const el=document.querySelector(sel); const r=el.getBoundingClientRect(), a=appRect();
      tap.style.left=((r.left+r.width/2-a.left)/S)+'px'; tap.style.top=((r.top+r.height/2-a.top)/S)+'px';
      const tp=seg(t,tt,0.35); tap.style.opacity=t<tt?(t-tt+0.15)/0.15:1-tp*0.8; tap.style.transform=`scale(${1+tp*0.8})`;
      el.style.transform=(t>=tt&&t<tt+0.15)?'scale(0.96)':'';
    }
  }
  for(const el of els){ if(el.closest('#app')&&!el.dataset.a){const pi=seg(t,+el.dataset.t.split(',')[0],0.55); el.style.filter=pi<1?`blur(${(1-pi)*6}px)`:'';} }
  let z=1,ox=50,oy=50; for(const [a,b,x,y,k] of (window.ZOOM||[])){const p=eInOut(seg(t,a,0.7))*(1-eInOut(seg(t,b,0.7))); if(p>0){z=1+(k-1)*p;ox=x;oy=y; if(window.APPW&&k>1) ox=Math.max(x,Math.min(100,26400/((k-1)*1280)));}}
  $('app').style.transformOrigin='0 0'; $('app').style.transform=`scale(${S*z})`; if(z>1){const a=$('app');a.style.transformOrigin='0 0';const W=a.offsetWidth,H=a.offsetHeight;a.style.transform=`translate(${-(z-1)*S*W*ox/100}px,${-(z-1)*S*H*oy/100}px) scale(${S*z})`;}
  if(window.hook) window.hook(t);
  magic(t);
}
// ===== Magic UI (portado a tiempo de cuadro) =====
function rng(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const FX=$('fx'), ctx=FX.getContext('2d');
const CONF=(window.CONFETTI||[]).map((tc,k)=>{const r=rng(99+k);return Array.from({length:120},()=>{const a=(-90+(r()-0.5)*110)*Math.PI/180, v=900+r()*1300;
  return {vx:Math.cos(a)*v,vy:Math.sin(a)*v,rot:r()*6.28,vr:(r()-0.5)*14,w:10+r()*10,h:6+r()*8,c:['#2BBAFF','#4F7BFF','#7C5CFF','#F59E0B','#10B981','#F472B6'][Math.floor(r()*6)],wob:r()*6.28,tc}})});
const SPK=[...document.querySelectorAll('.spk')]; const spr=rng(7); const spkData=SPK.map((e,i)=>({x:spr(),y:spr(),ph:spr()*0.8,c:i%2?'#7C5CFF':'#2BBAFF',sc:0.6+spr()*0.7}));
function magic(t){
  // Aurora Text
  document.querySelectorAll('.g').forEach(e=>e.style.backgroundPosition=`${(t*22)%200}% 50%`);
  // Border Beam (conic recorriendo el borde del celular)
  const ph=$('phone'), ang=(t*95)%360;
  for(const id of ['beam','beamG']){const b=$(id); b.style.transform=ph.style.transform; b.style.opacity=(+ph.style.opacity)*(id==='beam'?1:.7);
    b.style.background=`conic-gradient(from ${ang}deg,transparent 0deg,transparent 250deg,#2BBAFF 300deg,#7C5CFF 345deg,transparent 360deg)`;}
  // Ripple en momentos de éxito
  const rips=[...document.querySelectorAll('.rip')]; rips.forEach(r=>r.style.opacity=0);
  let ri=0; for(const tr of (window.RIPPLE||[])){ for(let i=0;i<3;i++){const r=rips[ri++]; if(!r)break; const p=seg(t,tr+i*0.12,1.3); if(p<=0||p>=1)continue;
      const sz=600+900*eOut(p); r.style.width=r.style.height=sz+'px'; r.style.opacity=(1-p)*0.9; r.style.transform=`translate(-50%,-50%) translateY(${window.PY||0}px)`;}}
  // Confetti (física determinista)
  ctx.clearRect(0,0,FX.width,FX.height);
  for(const parts of CONF){for(const q of parts){const dt=t-q.tc; if(dt<0||dt>2.6)continue;
    const drag=Math.exp(-1.6*dt), vx=q.vx*(1-drag)/1.6, x=(window.CX||540)+vx+Math.sin(q.wob+dt*6)*14, y=(window.CY||1100)+q.vy*(1-drag)/1.6+600*dt*dt;
    ctx.save(); ctx.globalAlpha=clamp(1-(dt-1.8)/0.8); ctx.translate(x,y); ctx.rotate(q.rot+q.vr*dt); ctx.scale(1,Math.cos(dt*8+q.wob));
    ctx.fillStyle=q.c; ctx.fillRect(-q.w/2,-q.h/2,q.w,q.h); ctx.restore();}}
  // Shimmer Button
  document.querySelectorAll('.btn .shim').forEach(e=>e.style.backgroundPosition=`${200-((t*70)%250)}% 0`);
  // Sparkles Text sobre la última línea del cierre
  const last=document.querySelector('.end h1 .l:last-child > span'); if(last&&t>7.9){const R=last.getBoundingClientRect(), st=$('stage').getBoundingClientRect();
    SPK.forEach((e,i)=>{const d=spkData[i], cyc=(t-7.9+d.ph)%1.1/1.1; e.style.left=(R.left-st.left+d.x*R.width-21)+'px'; e.style.top=(R.top-st.top+d.y*R.height-21)+'px';
      e.style.opacity=Math.sin(Math.PI*cyc); e.style.transform=`scale(${d.sc*Math.sin(Math.PI*cyc)}) rotate(${75+75*cyc}deg)`; e.querySelector('path').setAttribute('fill',d.c);});}
}

window.render=render;
window.TMAP=window.TMAP||(T=>T);
"""

def head(h):
    ey = f'<div class="eyebrow {h.get("ec","")}" data-t="{h["ti"]},{h["to"]}">{h["eyebrow"]}</div>'
    l1 = f'<span class="l"><span data-t="{h["ti"]+0.05},{h["to"]}" data-a="mask">{h["l1"]}</span></span>'
    l2 = f'<span class="l"><span class="{h.get("gc","g")}" data-t="{h["ti"]+0.25},{h["to"]}" data-a="mask">{h["l2"]}</span></span>'
    size = f' style="font-size:{h["size"]}px"' if h.get("size") else ""
    return f'<div class="head">{ey}<h1{size}>{l1}{l2}</h1></div>'

def end(e):
    lines = e["lines"]
    spans = ''.join(f'<span class="l"><span class="{"g" if i==len(lines)-1 else ""}" data-t="{7.5+0.15*i:.2f},99" data-a="mask">{x}</span></span>' for i,x in enumerate(lines))
    size = f' style="font-size:{e["size"]}px"' if e.get("size") else ""
    return f'''<div class="end">
    <div class="eyebrow" data-t="7.45,99">{e["eyebrow"]}</div>
    <h1{size}>{spans}</h1>
    <div class="sub" data-t="8.2,99">{e["sub"]}</div>
    <div class="endbar" data-t="8.5,99" data-a="up"><img src="mark.png"><span class="wm">ADAMIA</span></div>
    <div class="btn" data-t="8.8,99" data-a="pop">adamia.com.mx<span class="shim"></span></div>
  </div>'''

NAV = [("Inicio",'<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>'),
       ("Muro",'<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2M18 14h-8M15 18h-5M10 6h8v4h-8z"/>'),
       ("Asistencia",'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>'),
       ("Tareas",'<path d="m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"/>'),
       ("Solicitudes",'<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>'),
       ("Mi espacio",'<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>')]
EMP_CSS = """
.ehdr{position:absolute;top:46px;left:0;right:0;height:62px;display:flex;align-items:center;justify-content:space-between;padding:0 18px;background:#fff;z-index:5}
.ehdr img{height:30px}
.ehdr .r{display:flex;align-items:center;gap:12px;color:var(--s600)}
.ehdr .av{width:40px;height:40px;border-radius:50%;background:#EFF6FF;color:#1D4ED8;display:grid;place-items:center;font-size:14px;font-weight:600}
.enav{position:absolute;left:0;right:0;bottom:0;height:62px;background:#fff;border-top:1px solid var(--s200);display:flex;z-index:20}
.enav div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font-size:10px;font-weight:500;color:var(--s500)}
.enav .on{color:#1D4ED8}
.emp .scr{top:108px;bottom:62px;color:#080d36}
.emp .pad{padding:10px 18px}
"""
def emp_header():
    return ('<div class="ehdr"><img src="logo-emp.png"><span class="r">'
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/></svg>'
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>'
      '<span class="av">AM</span></span></div>')
def emp_nav(active):
    out=[]
    for name,path in NAV:
        on = name==active
        st = 'fill="#2563EB" stroke="#fff"' if on and name!="Tareas" else ('fill="none" stroke="#1D4ED8"' if on else 'fill="none" stroke="currentColor"')
        out.append(f'<div class="{"on" if on else ""}"><svg width="20" height="20" viewBox="0 0 24 24" {st} stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{path}</svg>{name}</div>')
    return '<div class="enav">'+''.join(out)+'</div>'

def build(spec):
    hdr_right = spec.get("hdr_right", '<span class="av">AM</span>')
    emp = spec.get("shell")=="empleado"
    if emp: spec["css"]=EMP_CSS+spec.get("css","")
    desk = spec.get("fmt")=="desk"
    if desk:
        spec["css"]=DESK_CSS+spec.get("css","")
        spec["pre_js"]="window.SCALE=%s;window.APPW=%d;window.CX=1290;window.CY=430;"%(DESK_S,DESK_W-DESK_SIDE)+spec.get("pre_js","")
    html = f'''<!doctype html><html lang="es"><head><meta charset="utf-8"><title>Adamia {spec["name"]}</title>
<style>{BASE_CSS}{MAGIC_CSS}{spec.get("css","")}</style></head><body>
<div id="stage">
  <div id="brand"><img src="mark.png"><span>ADAMIA</span></div>
  {''.join(head(h) for h in spec["heads"])}
  {''.join('<div class="rip"></div>' for _ in range(9))}
  <div id="beamG"></div><div id="beam"></div>
  {desk_open(spec) if desk else '<div id="phone"><div id="screen"><div class="island"></div>'}
    <div class="app{' emp' if emp else ''}{' desk' if desk else ''}" id="app">
      {desk_shell(spec) if desk else ''}<div class="sb"{' style="display:none"' if desk else ''}><span id="sbt">{spec.get("clock","10:24")}</span><span style="display:flex;gap:6px;align-items:center"><svg width="16" height="11" viewBox="0 0 16 11"><rect x="0" y="7" width="3" height="4" rx="1"/><rect x="4.3" y="5" width="3" height="6" rx="1"/><rect x="8.6" y="2.5" width="3" height="8.5" rx="1"/><rect x="12.9" y="0" width="3" height="11" rx="1"/></svg><i></i></span></div>
      {'' if desk else (emp_header() if emp else '<div class="hdr"><span class="lf"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg><img src="logo-reloj.png"></span>'+hdr_right+'</div>')}
      {spec["screens"]}
      {emp_nav(spec.get("nav","Inicio")) if emp else ""}
      <div class="tap" id="tap"></div>
    </div>
  </div></div>
  {end(spec["end"])}
  {''.join('<svg class="spk" viewBox="0 0 21 21"><path d="'+STAR+'"/></svg>' for _ in range(7))}
  <canvas id="fx" width="{1920 if desk else 1080}" height="{1080 if desk else 1920}"></canvas>
</div>
<script>{"window.TMAP=T=>T<11.3?T/1.6:7.0625+(T-11.3);" if spec.get("dur")==15 else ""}{spec.get("pre_js","")}window.CONFETTI={json.dumps(spec.get("confetti",[]))};window.RIPPLE={json.dumps(spec.get("sfx",{}).get("chimes",[]))};window.TAPS={json.dumps(spec.get("taps",[]))};window.PUSH={json.dumps(spec.get("push",[]))};window.ZOOM={json.dumps(spec.get("zoom",[]))};
{ENGINE_JS}
{spec.get("js","")}
render(0);</script></body></html>'''
    open(f'v_{spec["name"]}.html','w').write(html)
    json.dump(dict(spec.get("sfx",{}),dur=spec.get("dur",10)), open(f'v_{spec["name"]}.sfx.json','w'))

from desk import DESK_CSS, DESK_S, DESK_W, DESK_SIDE, desk_open, desk_shell
CONF={'reloj':[3.05],'nomina':[6.6],'recibos':[6.2],'desempeno':[5.6],'reclutamiento':[5.45],'vacaciones':[5.75],'permisos':[5.9],'clima':[5.4],'contratos':[6.2],'ia':[5.35],'semana':[5.9]}
if __name__=='__main__':
    for mod in sys.argv[1:]:
        sp=importlib.import_module(mod).SPEC
        sp.setdefault('confetti', CONF.get(sp['name'],[]))
        import os
        if os.environ.get('LANDING'): sp['dur']=15
        build(sp)
