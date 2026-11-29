from icons import *
from solicitud import CSS, dialog

INICIO = f'''
<div class="scr pad" data-s="0,1.5">
  <div class="hola">Hola, Ana</div><div style="color:var(--s500);margin-top:3px;font-size:15px">Jueves, 26 de noviembre</div>
  <div class="vb" id="vbal"><span class="ib">{ic(CAL,26,"#2563EB")}</span><div style="flex:1"><div style="font-size:13px;color:var(--s600)">Vacaciones disponibles</div><div style="font-size:28px;font-weight:700"><span data-count="12" data-ct="0.4,0.8">0</span> días</div></div>{ic(CHEV,20,"#94A3B8")}</div>
  <div class="card" style="margin-top:12px;background:rgba(248,250,252,.6)"><div style="font-weight:600;font-size:15px">Tu jornada de hoy</div><div style="font-size:13px;color:var(--s500);margin-top:8px">Entrada 9:00 a.m. · Sucursal Centro</div><div class="pbtn" style="margin-top:12px">Checar entrada o salida</div></div>
</div>'''

FIELDS = '''
<div class="lb">Qué pasó</div><div class="sel">Vacaciones<span>⌄</span></div>
<div style="display:flex;gap:10px"><div style="flex:1"><div class="lb">Fecha inicial</div><div class="sel tnum">14/12/2026</div></div><div style="flex:1"><div class="lb">Fecha final</div><div class="sel tnum">18/12/2026</div></div></div>
<div class="lb">Observaciones</div><div class="sel" style="height:64px;align-items:flex-start;padding-top:10px;color:var(--s700)" id="obs"></div>'''

SOL = f'''
<div class="scr pad" data-s="1.5,99">
  <div class="hola">Mis solicitudes</div>
  <div class="nsol" id="nueva">{ic(PLUS,18,"#fff")}Nueva solicitud</div>
  <div style="display:flex;align-items:center;gap:6px;font-size:13px;color:var(--s500);margin-top:10px">{ic(CAL,16)}<span id="disp">12</span> días de vacaciones disponibles</div>
  <div class="stabs"><span class="on">Todas<i>3</i></span><span>Pendientes<i>1</i></span><span>Aprobadas<i>2</i></span><span>Rechazadas<i>0</i></span></div>
  <div class="sc" id="nuevaCard" data-t="4.55,99">
    <div class="bd"><span class="ci" style="background:var(--em50)">{ic(PALM,20,"#059669")}</span><div style="flex:1"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">Vacaciones</b><span class="bdg bp" id="st">Pendiente</span></div>
      <div style="font-size:12.5px;color:var(--s600);margin-top:3px">Lun 14 – Vie 18 dic 2026 · <b style="color:var(--ink)">5 días hábiles</b></div>
      <div style="font-size:12px;color:var(--s500);margin-top:2px" id="reg">&nbsp;</div></div></div>
    <div class="ft">Ver detalle</div></div>
  <div class="sc"><div class="bd"><span class="ci" style="background:var(--em50)">{ic(PALM,20,"#059669")}</span><div style="flex:1"><div style="display:flex;justify-content:space-between"><b style="font-size:14px">Vacaciones</b><span class="bdg ba">Aprobada</span></div><div style="font-size:12.5px;color:var(--s600);margin-top:3px">Lun 6 – Mié 8 jul 2026 · <b style="color:var(--ink)">3 días hábiles</b></div></div></div><div class="ft">Ver detalle</div></div>
  {dialog(2.0,4.35,'<div class="tg"><div class="on">Días completos</div><div>Unas horas</div></div>',FIELDS)}
</div>'''

OBS = "Viaje familiar de fin de año"
JS = f"""
const OBS={OBS!r};
window.hook=function(t){{
  $('obs').textContent=OBS.slice(0,Math.floor(OBS.length*clamp((t-2.7)/1.0)));
  const ap=t>=5.7; const s=$('st'); s.textContent=ap?'Aprobada':'Pendiente'; s.className='bdg '+(ap?'ba':'bp');
  $('reg').innerHTML=ap?'Regreso: Lun 21 dic':'&nbsp;'; $('disp').textContent=ap?7:12;
}};"""

SPEC = dict(
  name='vacaciones', css=CSS, js=JS, shell='empleado', nav='Solicitudes',
  heads=[
    dict(eyebrow='Vacaciones', l1='Pide tus', l2='vacaciones.', ti=0.1, to=2.9),
    dict(eyebrow='Desde el celular', l1='Fechas y', l2='listo.', ti=3.1, to=5.5),
    dict(eyebrow='Aprobada', ec='em', l1='Aprobada.', l2='Sin papeleo.', gc='emg', ti=5.7, to=7.1),
  ],
  screens=INICIO+SOL,
  taps=[[1.25,'#vbal'],[1.85,'#nueva'],[4.2,'#send']],
  push=[5.75],
  end=dict(eyebrow='Vacaciones', lines=['Vacaciones','por ley,','sin Excel.'], sub='Saldo, solicitud y aprobación en la app.'),
  sfx=dict(clicks=[1.25,1.85,4.2], chimes=[4.6,5.75], whoosh=[1.5], ticks=[2.7,1.0]),
)
