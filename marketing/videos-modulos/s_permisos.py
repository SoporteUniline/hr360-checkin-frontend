from icons import *
from solicitud import CSS, dialog

FIELDS = '''
<div class="lb" id="hint" style="font-weight:500;color:var(--s500);font-size:11.5px">&nbsp;</div>
<div class="lb">Qué pasó</div><div class="sel">Salida temprano<span>⌄</span></div>
<div class="lb">Motivo</div><div class="sel">Cita médica<span>⌄</span></div>
<div style="display:flex;gap:10px"><div style="flex:1"><div class="lb">Fecha</div><div class="sel tnum">27/11/2026</div></div><div style="flex:1"><div class="lb">Desde</div><div class="sel tnum">3:00 p.m.</div></div></div>
<div class="lb">Observaciones</div><div class="sel" style="height:58px;align-items:flex-start;padding-top:10px;color:var(--s700)" id="obs"></div>'''

SOL = f'''
<div class="scr pad" data-s="0,99">
  <div class="hola">Mis solicitudes</div>
  <div class="nsol" id="nueva">{ic(PLUS,18,"#fff")}Nueva solicitud</div>
  <div class="stabs"><span class="on">Todas<i>3</i></span><span>Pendientes<i>1</i></span><span>Aprobadas<i>2</i></span><span>Rechazadas<i>0</i></span></div>
  <div class="sc" data-t="4.75,99">
    <div class="bd"><span class="ci" style="background:var(--am50)">{ic(FILE,20,"#D97706")}</span><div style="flex:1"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">Salida temprano</b><span class="bdg bp" id="st">Pendiente</span></div>
      <div style="font-size:12.5px;color:var(--s600);margin-top:3px">Vie 27 nov 2026 · <b style="color:var(--ink)">Sale antes · desde 3:00 p.m.</b></div></div></div>
    <div class="ft">Ver detalle <span style="margin-left:14px">Editar</span></div></div>
  <div class="sc"><div class="bd"><span class="ci" style="background:var(--am50)">{ic(FILE,20,"#D97706")}</span><div style="flex:1"><div style="display:flex;justify-content:space-between"><b style="font-size:14px">Entrada tarde</b><span class="bdg ba">Aprobada</span></div><div style="font-size:12.5px;color:var(--s600);margin-top:3px">Lun 16 nov 2026 · <b style="color:var(--ink)">Llega a las 11:00 a.m.</b></div></div></div><div class="ft">Ver detalle</div></div>
  {dialog(0.9,4.55,'<div class="tg"><div id="tgd" class="on">Días completos</div><div id="tgh">Unas horas</div></div>',FIELDS)}
</div>'''

OBS = "Consulta en el IMSS a las 4:00 p.m."
JS = f"""
const OBS={OBS!r};
window.hook=function(t){{
  const h=t>=1.75; $('tgd').className=h?'':'on'; $('tgh').className=h?'on':'';
  $('hint').innerHTML=h?'Para llegar tarde, salir antes o salir y regresar el mismo día.':'&nbsp;';
  $('obs').textContent=OBS.slice(0,Math.floor(OBS.length*clamp((t-2.6)/1.2)));
  const ap=t>=5.9; const s=$('st'); s.textContent=ap?'Aprobada':'Pendiente'; s.className='bdg '+(ap?'ba':'bp');
}};"""

SPEC = dict(
  name='permisos', css=CSS, js=JS, shell='empleado', nav='Solicitudes',
  heads=[
    dict(eyebrow='Permisos', l1='¿Sales antes?', l2='Pide permiso.', ti=0.1, to=2.9),
    dict(eyebrow='Por horas o por días', l1='Sin papelitos', l2='ni WhatsApp.', ti=3.1, to=5.6),
    dict(eyebrow='Aprobado', ec='em', l1='Tu jefe', l2='lo aprueba.', gc='emg', ti=5.8, to=7.1),
  ],
  screens=SOL,
  taps=[[0.7,'#nueva'],[1.65,'#tgh'],[4.4,'#send']],
  push=[5.9],
  end=dict(eyebrow='Permisos', lines=['Permisos','registrados,','sin pleitos.'], sub='Todo queda en el historial para RH.'),
  sfx=dict(clicks=[0.7,1.65,4.4], chimes=[4.8,5.9], whoosh=[], ticks=[2.6,1.2]),
)
