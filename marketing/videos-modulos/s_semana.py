from icons import *

CSS = """
.hola{font-size:28px;font-weight:700;letter-spacing:-.025em}
.ms{border:1px solid var(--s200);border-radius:12px;padding:14px;margin-top:14px;background:#fff}
.tiles{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:12px}
.tiles div{background:var(--s50);border-radius:8px;padding:10px 8px}
.tiles small{display:block;font-size:11px;color:var(--s500)}
.tiles b{display:block;font-size:15px;font-weight:700;margin-top:3px;font-variant-numeric:tabular-nums}
.mbar{height:8px;border-radius:8px;background:var(--s100);overflow:hidden;margin-top:12px}
.mbar i{display:block;height:100%;background:#2563EB;border-radius:8px}
.rep{border:1px solid var(--am200);background:rgba(255,251,235,.6);border-radius:12px;padding:14px;margin-top:12px;display:flex;gap:12px}
.rep .ib{width:40px;height:40px;border-radius:10px;background:var(--am100);display:grid;place-items:center;flex:none}
.rr{display:flex;justify-content:space-between;font-size:12.5px;padding:6px 0;border-top:1px solid var(--am100)}
"""

SCR = f'''
<div class="scr pad" data-s="0,99">
  <div class="hola">Hola, Ana</div><div style="color:var(--s500);margin-top:3px;font-size:15px">Viernes, 27 de noviembre</div>
  <div class="ms" id="ms">
    <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:15px">Mi semana</b><span style="font-size:11.5px;color:var(--s500)">Límite legal 2026: 48 h</span></div>
    <div class="tiles"><div><small>Trabajadas</small><b id="tw">0 h</b></div><div><small>Programadas</small><b>48 h</b></div><div><small>Posibles extra</small><b id="tx">0 min</b></div></div>
    <div class="mbar"><i data-w="93" data-wt="0.6,2.4"></i></div>
    <div style="font-size:11.5px;color:var(--s500);margin-top:8px">Las horas extra solo cuentan cuando RH las autoriza.</div>
  </div>
  <div class="rep" data-t="3.2,99">
    <span class="ib">{ic(CLOCK,20,"#B45309")}</span>
    <div style="flex:1"><div style="font-size:14.5px;font-weight:700" id="debes">Debes 1 h 30 min</div>
      <div style="font-size:12px;color:var(--s600);margin-top:3px;line-height:1.4">Por permisos por horas que se reponen. Se descuenta cuando trabajas tiempo de más y tu jefe lo marca como reposición.</div>
      <div style="font-size:12.5px;font-weight:600;color:#1D4ED8;margin-top:8px" id="ver">Ver de dónde sale</div>
      <div id="rows" style="margin-top:6px;overflow:hidden;height:0">
        <div class="rr"><span>Permiso · salida temprano 20 nov</span><b style="color:#B45309">+1 h 30 min</b></div>
        <div class="rr"><span>Reposición · 25 nov</span><b style="color:#15803D">−30 min</b></div>
        <div class="rr"><span>Reposición · 26 nov</span><b style="color:#15803D">−30 min</b></div>
      </div></div>
  </div>
</div>'''

JS = """
const fh=m=>{const h=Math.floor(m/60),mm=Math.round(m%60);return h? (mm? `${h} h ${mm} min`:`${h} h`):`${mm} min`};
window.hook=function(t){
  const p=eInOut(seg(t,0.6,2.4)); $('tw').textContent=fh(44*60+30*p > 0? (44*60+30)*p:0);
  $('tx').textContent=fh(90*eInOut(seg(t,1.8,1.4)));
  $('rows').style.height=(96*eInOut(seg(t,4.6,0.5)))+'px';
  $('debes').textContent=t>=5.9?'Debes 30 min':'Debes 1 h 30 min';
};"""

SPEC = dict(
  name='semana', css=CSS, js=JS, shell='empleado', nav='Inicio',
  heads=[
    dict(eyebrow='Jornada laboral', l1='Tu semana,', l2='al minuto.', ti=0.1, to=3.0),
    dict(eyebrow='Tiempo por reponer', ec='am', l1='Horas extra y', l2='permisos, claros.', gc='amg', ti=3.2, to=5.6, size=96),
    dict(eyebrow='Ley 2027', l1='Listo para', l2='la Ley 2027.', ti=5.8, to=7.1),
  ],
  screens=SCR,
  taps=[[4.4,'#ver']],
  push=[4.7],
  end=dict(eyebrow='Ley 2027', lines=['Prepara','tu empresa','hoy.'], sub='Horas trabajadas, extra y por reponer, medidas solas.'),
  sfx=dict(clicks=[4.4], chimes=[3.2,5.9], whoosh=[], ticks=[0.6,2.4]),
)
