from icons import *

CSS = """
.rk{font-size:10.5px;font-weight:700;letter-spacing:.1em;color:#7e8ea7}
.rst{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.rst div{border:1px solid #e7edf6;border-radius:12px;padding:11px;background:#fff}
.rst small{display:block;font-size:11px;color:#6d7b8e;font-weight:600}
.rst b{display:block;font-size:26px;font-weight:800;color:#1a2438;margin-top:2px}
.rst em{font-style:normal;font-size:10px;color:#7e8ea7}
.board{position:absolute;top:84px;left:12px;display:flex;gap:10px}
.col{width:170px;flex:none;background:#f5f7fc;border:1px solid #e7edf6;border-radius:12px;padding:8px;min-height:470px}
.ch{display:flex;justify-content:space-between;align-items:center;margin-bottom:8px}
.pl{display:inline-flex;align-items:center;gap:5px;border-radius:999px;padding:3px 8px;font-size:11px;font-weight:600}
.pl:before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.pb{background:#edf3ff;color:#416bd0}.pv{background:#f2edff;color:#8060bf}.pa{background:#fff5e3;color:#a6741d}.pg{background:#eaf7f1;color:#258467}
.cn{font-size:11px;font-weight:700;color:#6d7b8e}
.kc{background:#fff;border:1px solid #e1e8f3;border-radius:10px;padding:9px;margin-bottom:7px;font-size:12px}
.kc b{display:block;font-size:12.5px;color:#1a2438}
.kc span{display:block;font-size:11px;color:#7e8ea7;margin-top:2px}
.kc small{display:block;font-size:9.5px;color:#9aa7bb;margin-top:4px}
#mv{position:absolute;width:154px;z-index:10;box-shadow:0 18px 30px rgba(26,36,56,.22)}
"""

DASH = '''
<div class="scr pad" data-s="0,2.8" style="background:#fbfcff">
  <div class="rk">TU EQUIPO, EN MOVIMIENTO</div>
  <div style="font-size:24px;font-weight:800;letter-spacing:-.03em;line-height:1.15;margin-top:6px;color:#1a2438">Encuentra talento.<br>Hazlo avanzar.</div>
  <div class="rst">
    <div><small>Vacantes publicadas</small><b data-count="4" data-ct="0.5,0.8">0</b><em>Recibiendo postulaciones ahora</em></div>
    <div><small>Postulaciones recibidas</small><b data-count="38" data-ct="0.6,1.4">0</b><em>Últimos 30 días</em></div>
    <div><small>Candidatos por revisar</small><b data-count="12" data-ct="0.7,1.2">0</b></div>
    <div><small>Contrataciones</small><b data-count="3" data-ct="0.8,1.0">0</b></div>
  </div>
  <div style="margin-top:12px;border:1px solid #e7edf6;border-radius:12px;padding:12px;background:#fff">
    <div style="font-size:13px;font-weight:700;color:#1a2438">¿Qué sigue hoy?</div>
    <div style="font-size:12px;color:#6d7b8e;margin-top:6px">12 candidatos esperan revisión · 2 entrevistas hoy</div>
  </div>
</div>'''

def card(n, v, d, extra=""):
    return f'<div class="kc"{extra}><div style="display:flex;justify-content:space-between"><b>{n}</b><span style="margin:0;color:#c2ccdb">{ic(GRIP,14)}</span></div><span>{v}</span><small>{d}</small></div>'

BOARD = f'''
<div class="scr" data-s="2.8,99" style="background:#fbfcff">
  <div style="padding:14px 16px 0"><div style="font-size:20px;font-weight:800;color:#1a2438;letter-spacing:-.02em">Proceso de selección</div>
  <div style="margin-top:8px;height:34px;border:1px solid #e1e8f3;border-radius:9px;display:flex;align-items:center;padding:0 10px;font-size:12px;color:#9aa7bb;background:#fff">Buscar candidato o vacante…</div></div>
  <div class="board" id="board">
    <div class="col"><div class="ch"><span class="pl pb">Nuevos</span><span class="cn" id="c1">5</span></div><div id="slot1" style="height:62px;margin-bottom:7px"></div>{card("Luis Torres","Ejecutivo de ventas","13 nov")}{card("Ana Silva","Auxiliar contable","12 nov")}{card("Pedro Díaz","Almacenista","11 nov")}</div>
    <div class="col"><div class="ch"><span class="pl pv">En revisión</span><span class="cn" id="c2">3</span></div>{card("Sofía Méndez","Ejecutiva de ventas","10 nov")}{card("Raúl Ortiz","Almacenista","9 nov")}</div>
    <div class="col"><div class="ch"><span class="pl pa">Entrevista</span><span class="cn" id="c3">2</span></div><div id="slot3" style="height:0"></div>{card("Carlos Ruiz","Auxiliar contable","8 nov")}</div>
    <div class="col"><div class="ch"><span class="pl pb">Oferta</span><span class="cn">1</span></div>{card("Elena Vega","Cajera","5 nov")}</div>
    <div class="col"><div class="ch"><span class="pl pg">Contratados</span><span class="cn">3</span></div>{card("Mario Gil","Chofer","1 nov")}</div>
  </div>
  <div id="mv" class="kc"><div style="display:flex;justify-content:space-between"><b>María López</b><span style="margin:0;color:#c2ccdb">{ic(GRIP,14)}</span></div><span>Ejecutiva de ventas</span><small>12 nov</small></div>
</div>'''

JS = """
window.hook=function(t){
  // card drags from col1 (x=20) to col3 (x=380) while board scrolls left
  const p=eInOut(seg(t,3.6,1.8)); const scroll=-170*eInOut(seg(t,3.9,1.5));
  $('board').style.transform=`translateX(${scroll}px)`;
  const startX=20, endX=20+2*180+scroll; const x=startX+(endX-startX)*p + (p>0&&p<1?0:0);
  const lift=(p>0&&p<1)?-10:0;
  $('mv').style.left=(p<1? startX+(20+2*180-170-startX)*p : endX)+'px';
  $('mv').style.left=(startX+((20+2*180)-startX)*p+scroll)+'px';
  $('mv').style.top=(84+8+30+ (p>=1?0:0)+lift)+'px';
  $('mv').style.transform=(p>0&&p<1)?'rotate(-3deg) scale(1.04)':'';
  $('slot3').style.height=(p>=1?62:62*eInOut(seg(t,4.9,0.5)))+'px';
  $('slot1').style.height=(62*(1-eInOut(seg(t,3.7,0.4))))+'px';
  $('c1').textContent=t>=3.8?4:5; $('c3').textContent=t>=5.4?3:2;
};"""

SPEC = dict(
  name='reclutamiento', css=CSS, js=JS,
  heads=[
    dict(eyebrow='Reclutamiento', l1='Vacantes que', l2='se llenan.', ti=0.1, to=2.75),
    dict(eyebrow='Proceso de selección', l1='Arrastra.', l2='Avanza.', ti=2.95, to=5.5),
    dict(eyebrow='Etapa: entrevista', ec='em', l1='Del CV a', l2='la entrevista.', gc='emg', ti=5.7, to=7.1),
  ],
  screens=DASH+BOARD,
  taps=[[3.5,'#mv']],
  push=[5.5],
  end=dict(eyebrow='Reclutamiento Adamia', lines=['Encuentra','talento.','Hazlo avanzar.'], sub='Vacantes, candidatos y entrevistas en un solo tablero.'),
  sfx=dict(clicks=[3.5,5.4], chimes=[5.5], whoosh=[2.8], ticks=[0.6,1.4]),
)
