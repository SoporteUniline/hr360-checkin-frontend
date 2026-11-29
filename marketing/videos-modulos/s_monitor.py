from icons import *

CSS = """
.k4{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.k4 div{border:1px solid #E2E8F0;border-radius:14px;padding:10px 12px;background:#fff}
.k4 small{display:block;font-size:12px;font-weight:600}
.k4 b{display:block;font-size:26px;font-weight:700;color:#0F172A}
.k4 em{display:block;font-style:normal;font-size:11px;color:#475569}
.k4 .al{border-color:#FCA5A5;background:#FEF2F2}
.gb{margin-top:12px;font-size:12px;font-weight:600;color:#334155;display:flex;align-items:center;gap:6px}
.gb i{width:8px;height:8px;border-radius:50%}
.mr{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #F1F5F9}
.mr .a{width:36px;height:36px;border-radius:50%;color:#fff;display:grid;place-items:center;font-size:12px;font-weight:700;flex:none}
.mr b{display:block;font-size:13.5px;font-weight:600}
.ch2{display:inline-flex;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600;margin-top:3px}
.c-rd{background:#FEE2E2;color:#991B1B}.c-gr{background:#DCFCE7;color:#166534}.c-or{background:#FFEDD5;color:#9A3412}.c-vi{background:#EDE9FE;color:#5B21B6}.c-ye{background:#FEF9C3;color:#854D0E}
"""
def mr(i,c,n,chip,h,t,id_=""):
    return f'<div class="mr" data-t="{t},99"><span class="a" style="background:{c}">{i}</span><div style="flex:1"><b>{n}</b>{chip}</div><span style="font-size:12.5px;font-weight:600" {id_}>{h}</span></div>'

SCR = f'''
<div class="scr pad" data-s="0,99">
  <div style="font-size:26px;font-weight:700;letter-spacing:-.02em">Monitor</div>
  <div style="font-size:12.5px;color:var(--s500)">jueves 26 nov · <span id="hora">10:42</span> a.m. · se actualiza solo</div>
  <div class="k4">
    <div><small style="color:#1D4ED8">Trabajando</small><b data-count="18" data-ct="0.4,1.2">0</b><em>2 en hora extra</em></div>
    <div><small style="color:#854D0E">En comida</small><b data-count="3" data-ct="0.5,1.0">0</b><em>nadie se ha pasado</em></div>
    <div class="al" id="nhl"><small style="color:#B91C1C">No han llegado</small><b id="nh">1</b><em>ya pasó su hora</em></div>
    <div><small style="color:#9A3412">Llegaron tarde</small><b id="lt">2</b><em>0 con permiso</em></div>
  </div>
  <div class="gb"><i style="background:#DC2626"></i>Requiere atención · <span id="ra">1</span></div>
  {mr("LM","#e11d48","Laura Méndez",'<div><span class="ch2 c-rd" id="lch">No ha llegado · debía entrar hace 25 min</span></div>','<span id="lh">—</span>',0.9)}
  <div class="gb"><i style="background:#2563EB"></i>En jornada · 18</div>
  {mr("CR","#0ea5e9","Carlos Ruiz",'<div><span class="ch2 c-gr">A tiempo</span> <span class="ch2 c-or">Llegó tarde +18 min</span></div>',"7:18",1.1)}
  {mr("JP","#2563eb","Jorge Pérez",'<div><span class="ch2 c-gr">A tiempo</span></div>',"7:56",1.25)}
  {mr("AT","#7c3aed","Ana Torres",'<div><span class="ch2 c-vi">En hora extra desde 2:00 p.m.</span></div>',"5:55",1.4)}
  {mr("MV","#ca8a04","Mario Vega",'<div><span class="ch2 c-ye">En comida · 22 min de 60</span></div>',"6:58",1.55)}
  {toast("Laura Méndez checó entrada · 10:43", 4.45)}
</div>'''

JS = """
window.hook=function(t){
  const ok=t>=4.4;
  $('nh').textContent=ok?0:1; $('nhl').className=ok?'':'al'; $('ra').textContent=ok?0:1; $('lt').textContent=ok?3:2;
  $('lch').className='ch2 '+(ok?'c-or':'c-rd'); $('lch').textContent=ok?'Llegó tarde +43 min':'No ha llegado · debía entrar hace 25 min';
  $('lh').textContent=ok?'10:43':'—'; $('hora').textContent=ok?'10:43':'10:42';
};"""

SPEC = dict(
  name='monitor', css=CSS, js=JS,
  heads=[
    dict(eyebrow='Monitor en vivo', l1='Tu operación,', l2='en tu bolsillo.', ti=0.1, to=3.0),
    dict(eyebrow='Al momento', l1='Quién llegó,', l2='quién no.', ti=3.2, to=5.4),
    dict(eyebrow='Se actualiza solo', ec='em', l1='Sin llamar', l2='a nadie.', gc='emg', ti=5.6, to=7.1),
  ],
  screens=SCR, taps=[], push=[4.45],
  end=dict(eyebrow='Monitor en vivo', lines=['Tu equipo,','en una','pantalla.'], sub='Quién trabaja, quién falta y quién pide atención.'),
  sfx=dict(chimes=[4.45], ticks=[0.4,1.2]),
)
