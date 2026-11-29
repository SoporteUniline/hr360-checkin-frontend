from icons import *
from reloj_parts import CSS as RCSS, CAM

CSS = RCSS + """
.gps{position:absolute;top:14px;left:12px;display:flex;align-items:center;gap:6px;height:36px;padding:0 12px;border-radius:12px;background:#fff;color:#0F172A;font-size:12.5px;font-weight:700;box-shadow:0 8px 18px rgba(0,0,0,.25)}
"""
TOAST = f'''<div class="toast" data-t="3.0,99" data-a="toast">
  <div class="ini">AM</div>
  <div style="min-width:0"><div class="nm">Ana Martínez</div>
    <div class="st">{ic(CHECKC,14,"currentColor",2.6)}<span>Entrada registrada</span></div>
    <div class="ch"><span>Rostro verificado</span><span>Dentro de la geocerca</span></div></div>
  <div class="hh">8:57</div></div>'''
SCR = f'<div class="scr" data-s="0,99">{CAM}{TOAST}</div>'

JS = """
window.hook=function(t){
  const scan=t>0.6&&t<2.3, ok=t>=2.3;
  $('scan').style.opacity=scan?1:0; $('scan').style.top=(130+((t-0.6)%0.85)/0.85*260)+'px';
  $('oval').style.borderColor=ok?'#22C55E':'#3B82F6';
  $('pst').textContent=t<1.6?'Buscando rostro...':(t<2.3?'Validando ubicación...':'Rostro verificado'); $('pst').style.background=ok?'#16A34A':'#2563EB';
  $('chipam').style.opacity=clamp((t-1.6)/0.3); $('chipam').style.transform=`scale(${.8+.2*eBack(seg(t,1.6,0.35))})`;
  const m=Math.round(100-62*eOut(seg(t,1.6,0.6))); $('gpsT').textContent=`Dentro de la geocerca · ${m} m`;
  $('hdrT').textContent=t<4.5?'8:57':'8:58';
};"""

SPEC = dict(
  name='reloj', css=CSS, js=JS, dur=15,
  hdr_right='<span class="hr" id="hdrT" style="color:#2563EB;font-size:18px;font-weight:700">8:57</span>',
  heads=[
    dict(eyebrow='Reloj checador', l1='Checa con', l2='tu rostro.', ti=0.1, to=2.85),
    dict(eyebrow='Validación GPS', l1='Solo dentro', l2='de la geocerca.', ti=3.05, to=5.3),
    dict(eyebrow='Sin fraudes', ec='em', l1='Nadie checa', l2='por nadie.', gc='emg', ti=5.5, to=7.1),
  ],
  screens=SCR, taps=[], push=[3.0],
  end=dict(eyebrow='Reloj checador facial', lines=['Asistencia','real, sin','checadores.'], sub='Rostro y GPS desde cualquier celular.'),
  sfx=dict(clicks=[], beeps=[2.3], chimes=[3.0], whoosh=[]),
)
