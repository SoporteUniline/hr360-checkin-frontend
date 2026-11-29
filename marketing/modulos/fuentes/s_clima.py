from icons import *

CSS = """
.hola{font-size:28px;font-weight:700;letter-spacing:-.025em}
.pul{border:1px solid #BFDBFE;background:rgba(239,246,255,.6);border-radius:12px;padding:14px;margin-top:14px}
.emo{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:12px}
.emo div{min-height:64px;border:2px solid var(--s200);border-radius:12px;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:24px;gap:2px}
.emo small{font-size:9.5px;color:var(--s500);font-weight:600}
.emo .on{border-color:#2563EB;background:#EFF6FF}
.thx{border:1px solid #BBF7D0;background:#F0FDF4;color:#14532D;border-radius:12px;padding:14px;margin-top:14px;font-size:13.5px;font-weight:600;line-height:1.45}
.ave{border:1px solid #BFDBFE;background:rgba(239,246,255,.7);border-radius:12px;padding:14px;margin-top:12px;display:flex;gap:12px}
.ave .ib{width:40px;height:40px;border-radius:10px;background:#DBEAFE;display:grid;place-items:center;flex:none}
.opt{min-height:52px;border:2px solid var(--s200);border-radius:16px;display:flex;align-items:center;padding:0 16px;font-size:14.5px;margin-top:8px;color:var(--ink)}
.opt.on{border-color:#2563EB;background:#EFF6FF;color:#1E3A8A;font-weight:600}
"""

INICIO = f'''
<div class="scr pad" data-s="0,3.1">
  <div class="hola">Hola, Ana</div><div style="color:var(--s500);margin-top:3px;font-size:15px">Jueves, 26 de noviembre</div>
  <div class="pul" id="pul">
    <div style="font-size:17px;font-weight:700">¿Cómo te fue hoy?</div>
    <div style="display:flex;justify-content:space-between;font-size:12.5px;color:var(--s500);margin-top:3px">Opcional y anónima · un toque y listo.<span style="font-weight:600">Saltar</span></div>
    <div class="emo"><div>😣<small>Muy mal</small></div><div>🙁<small>Mal</small></div><div>😐<small>Regular</small></div><div>🙂<small>Bien</small></div><div id="e5">😄<small>Muy bien</small></div></div>
  </div>
  <div class="thx" id="thx" style="display:none">¡Gracias! Tu respuesta es anónima: se suma a la de tu equipo sin tu nombre.</div>
  <div class="ave"><span class="ib">{ic(CLIP,20,"#1D4ED8")}</span><div><div style="font-size:14px;font-weight:600">Tienes 1 encuesta por contestar</div><div style="font-size:12.5px;color:var(--s600);margin-top:3px;line-height:1.4">Es anónima: nadie de tu empresa ve tu nombre junto a tus respuestas.</div><div class="pbtn" id="cont" style="margin-top:10px;width:120px;height:38px">Contestar</div></div></div>
</div>'''

ENC = '''
<div class="scr pad" data-s="3.1,99">
  <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--s600);font-weight:600"><span>Pregunta <span id="pq">3</span> de 12</span><span class="badge" style="background:#DCFCE7;color:#166534">Anónima</span></div>
  <div style="height:6px;background:var(--s200);border-radius:6px;margin-top:8px;overflow:hidden"><i id="pbar" style="display:block;height:100%;width:25%;background:#2563EB"></i></div>
  <div id="qq">
    <div style="font-size:12px;text-transform:uppercase;color:var(--s500);font-weight:600;letter-spacing:.04em;margin-top:18px">Liderazgo</div>
    <div style="font-size:22px;font-weight:800;letter-spacing:-.02em;line-height:1.2;margin-top:6px">Mi jefe reconoce cuando hago un buen trabajo.</div>
    <div style="font-size:13px;color:var(--s500);margin-top:6px">Qué tan de acuerdo estás</div>
    <div class="opt">Totalmente en desacuerdo</div><div class="opt">En desacuerdo</div><div class="opt">Ni de acuerdo ni en desacuerdo</div><div class="opt" id="o4">De acuerdo</div><div class="opt">Totalmente de acuerdo</div>
    <div style="display:flex;gap:10px;margin-top:14px"><div class="obtn" style="flex:1;border-color:var(--s300);color:var(--s700)">Anterior</div><div class="pbtn" id="sig" style="flex:1">Siguiente</div></div>
  </div>
  <div id="fin" style="display:none;text-align:center;padding-top:90px"><div style="font-size:64px">🙌</div><div style="font-size:24px;font-weight:800;margin-top:12px">¡Gracias por contestar!</div><div style="font-size:13.5px;color:var(--s500);margin-top:8px">Tus respuestas son anónimas.</div></div>
</div>'''

JS = """
window.hook=function(t){
  const a=t>=1.35; $('e5').className=a?'on':''; $('pul').style.display=t>=1.7?'none':'block'; $('thx').style.display=t>=1.7?'block':'none';
  $('o4').className='opt'+(t>=4.25?' on':'');
  const done=t>=5.35; $('qq').style.display=done?'none':'block'; $('fin').style.display=done?'block':'none';
  $('pq').textContent=done?12:3; $('pbar').style.width=(done?100:25)+'%';
  $('fin').style.transform=`scale(${.7+.3*eBack(seg(t,5.35,0.5))})`;
};"""

SPEC = dict(
  name='clima', css=CSS, js=JS, shell='empleado', nav='Inicio',
  heads=[
    dict(eyebrow='Clima laboral', l1='¿Cómo está', l2='tu equipo?', ti=0.1, to=2.95),
    dict(eyebrow='Encuestas', l1='100%', l2='anónimas.', ti=3.15, to=5.3),
    dict(eyebrow='Pulso diario', ec='em', l1='Escucha.', l2='Y actúa.', gc='emg', ti=5.5, to=7.1),
  ],
  screens=INICIO+ENC,
  taps=[[1.25,'#e5'],[2.85,'#cont'],[4.15,'#o4'],[5.0,'#sig']],
  push=[5.4],
  end=dict(eyebrow='Clima laboral', lines=['Mide el clima','de tu equipo','cada día.'], sub='Pulso diario y encuestas anónimas.'),
  sfx=dict(clicks=[1.25,2.85,4.15,5.0], chimes=[1.7,5.4], whoosh=[3.1]),
)
