from dcommon import *

CSS2 = """
.kio{position:absolute;inset:0;background:#F1F5F9;display:flex;gap:16px;padding:16px}
.kcam{flex:1;border-radius:24px;background:radial-gradient(ellipse at 50% 42%,#3A4566 0%,#1E2640 60%,#121830 100%);position:relative;overflow:hidden}
.ktime{position:absolute;top:16px;left:16px;background:rgba(255,255,255,.9);border-radius:16px;padding:12px 16px}
.ktime b{display:block;font-size:40px;font-weight:800;letter-spacing:-.03em;color:#0F172A;line-height:1;margin-top:6px}
.koval{position:absolute;left:50%;top:110px;width:250px;height:330px;margin-left:-125px;border-radius:50%;border:5px solid #3B82F6;box-shadow:0 0 0 2000px rgba(0,0,0,.25)}
.kscan{position:absolute;left:38%;right:38%;height:3px;background:linear-gradient(90deg,transparent,#60A5FA,transparent);box-shadow:0 0 18px 4px rgba(96,165,250,.6)}
.kpanel{width:340px;display:flex;flex-direction:column;gap:12px}
.ksel{display:flex;background:rgba(226,232,240,.8);border-radius:16px;padding:4px}
.ksel span{flex:1;text-align:center;padding:9px 0;border-radius:12px;font-size:13px;font-weight:600;color:#64748B}
.ksel .on{background:#fff;color:#0F172A;box-shadow:0 1px 3px rgba(0,0,0,.1)}
.kcard{background:#fff;border-radius:20px;padding:18px}
.kres{position:absolute;left:50%;bottom:22px;width:460px;margin-left:-230px;background:#fff;border-radius:18px;padding:14px;display:flex;gap:12px;align-items:center;box-shadow:0 25px 50px rgba(0,0,0,.3)}
.lr{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid #F1F5F9;font-size:12.5px}
.lr span.i{width:30px;height:30px;border-radius:50%;color:#fff;display:grid;place-items:center;font-size:11px;font-weight:700}
"""
FACE = '<svg style="position:absolute;inset:0" width="100%" height="100%" viewBox="0 0 700 690" preserveAspectRatio="xMidYMid slice"><ellipse cx="350" cy="270" rx="100" ry="128" fill="#7A88B3"/><path d="M150 720 C170 520 260 420 350 420 C440 420 530 520 550 720Z" fill="#7A88B3"/></svg>'

SCR = f'''
<div class="scr" data-s="0,99"><div class="kio">
  <div class="kcam">{FACE}<div class="koval" id="ov"></div><div class="kscan" id="sc"></div>
    <div class="ktime"><div style="display:flex;align-items:center;gap:8px"><img src="logo-panel.png" style="height:18px"><span class="ch2 c-gr">En línea</span></div><b><span id="hh">8:57</span> <span style="font-size:18px;color:#2563EB">a.m.</span></b><div style="font-size:12px;color:#475569;margin-top:4px">jueves 26 de noviembre · Mercado Aurora</div></div>
    <div class="kres" data-t="2.4,4.6" data-a="toast"><span style="width:52px;height:52px;border-radius:50%;background:#2563EB;color:#fff;display:grid;place-items:center;font-weight:700">AM</span><div><b style="font-size:16px">Ana Martínez</b><div style="margin-top:4px"><span class="ch2 c-gr">✓ Entrada registrada</span> <span class="ch2 c-sl">Rostro verificado</span></div></div><b style="margin-left:auto;font-size:20px">8:57</b></div>
    <div class="kres" data-t="5.0,99" data-a="toast"><span style="width:52px;height:52px;border-radius:50%;background:#0ea5e9;color:#fff;display:grid;place-items:center;font-weight:700">CR</span><div><b style="font-size:16px">Carlos Ruiz</b><div style="margin-top:4px"><span class="ch2 c-gr">✓ Entrada registrada</span> <span class="ch2 c-sl">Rostro verificado</span></div></div><b style="margin-left:auto;font-size:20px">8:58</b></div>
  </div>
  <div class="kpanel">
    <div class="ksel"><span class="on">Rostro</span><span>Código</span><span>QR</span></div>
    <div class="kcard"><b style="font-size:17px">Acércate y mira a la cámara</b><div style="font-size:13px;color:#475569;margin-top:6px;line-height:1.5">Pon tu cara dentro del óvalo, a un brazo de distancia. Te reconoce en un segundo.</div><div style="font-size:12.5px;color:#2563EB;font-weight:600;margin-top:10px">¿No te reconoce? Usa tu código</div></div>
    <div class="kcard" style="border:1px solid #FDE68A;background:#FFFBEB;padding:14px"><b style="font-size:14px">Voy a comer</b><div style="font-size:12px;color:#92400E">Tócalo antes de checar tu salida a comer</div></div>
    <div class="kcard" style="flex:1;padding:14px"><b style="font-size:14px">Últimos registros</b>
      <div class="lr" data-t="5.1,99"><span class="i" style="background:#0ea5e9">CR</span><span style="flex:1">Carlos Ruiz · Entrada</span><b>8:58</b></div>
      <div class="lr" data-t="2.5,99"><span class="i" style="background:#2563EB">AM</span><span style="flex:1">Ana Martínez · Entrada</span><b>8:57</b></div>
      <div class="lr"><span class="i" style="background:#7c3aed">LG</span><span style="flex:1">Lucía Gómez · Entrada</span><b>8:49</b></div>
      <div class="lr"><span class="i" style="background:#0d9488">JP</span><span style="flex:1">Jorge Pérez · Entrada</span><b>8:46</b></div>
    </div>
  </div>
</div></div>'''

JS = """
window.hook=function(t){
  const sA=t>0.6&&t<2.3, sB=t>4.4&&t<4.95, ok=(t>=2.3&&t<4.4)||t>=4.95;
  $('sc').style.opacity=(sA||sB)?1:0; $('sc').style.top=(120+(((t-0.6)%0.8)/0.8)*320)+'px';
  $('ov').style.borderColor=ok?'#22C55E':'#3B82F6'; $('hh').textContent=t<4.4?'8:57':'8:58';
};"""

SPEC = dict(
  name='reloj-desk', fmt='desk', dur=15, css=CSS+CSS2, js=JS, url='/reloj-checador', side='none',
  heads=[
    dict(eyebrow='Reloj checador', l1='Una tablet,', l2='tu reloj checador.', ti=0.1, to=3.0),
    dict(eyebrow='Reconocimiento facial', l1='Te reconoce', l2='en un segundo.', ti=3.2, to=5.4),
    dict(eyebrow='Uno tras otro', ec='em', l1='Sin filas', l2='ni huellas.', gc='emg', ti=5.6, to=7.1),
  ],
  screens=SCR, taps=[], push=[2.4,5.0], zoom=[], confetti=[],
  end=dict(eyebrow='Reloj checador facial', lines=['Asistencia','real, sin','checadores.'], sub='Rostro, código o QR en una tablet o celular.'),
  sfx=dict(beeps=[2.3,4.95], chimes=[2.4,5.0]),
)
