from dcommon import *

C = "grid-template-columns:1.7fr .9fr .8fr .8fr .8fr 1.2fr 1.6fr"
def r(ini,col,nom,area,tr,pr,dif,dob,tri,pa,com,al,t,red=False):
    return (f'<div class="r" style="{C}" data-t="{t},99">{pp(ini,col,nom,area)}<span>{tr}</span><span>{dif}</span><span>{dob}</span>'
            f'<span style="color:{"#B91C1C;font-weight:700" if red else "#0F172A"}">{tri}</span><span>{pa}</span><span>{al}</span></div>')

SCR = f'''
<div class="scr" data-s="0,99">
  {header("Reporte de horas trabajadas","Semana 23 nov – 29 nov · todas las áreas",'<span class="btno">Exportar a Excel</span>')}
  <div class="kp6" style="grid-template-columns:repeat(6,1fr)">
    <div><small>Horas trabajadas</small><b><span data-count="1876" data-ct="0.4,1.6">0</span> h</b><em>de 1,920 h programadas</em></div>
    <div><small>Extra al doble</small><b><span data-count="38" data-ct="0.5,1.4">0</span> h</b><em>autorizadas</em></div>
    <div style="border-color:#FCA5A5;background:#FEF2F2"><small style="color:#B91C1C">Extra al triple</small><b style="color:#B91C1C"><span data-count="3" data-ct="0.6,1.0">0</span> h</b><em>pasaron de 12 h en la semana</em></div>
    <div style="border-color:#FCD34D;background:#FFFBEB" id="pa"><small style="color:#92400E">Por autorizar</small><b id="paN">5 h</b><em style="color:#2563EB;font-weight:600">Ir a autorizar →</em></div>
    <div><small>Comida de más</small><b>40 min</b><em>en 3 días</em></div>
    <div><small>Personas con alertas de ley</small><b>2</b><em>de 42</em></div>
  </div>
  <div class="tbl"><div class="h" style="{C}"><span>Persona</span><span>Trabajadas</span><span>Diferencia</span><span>Extra doble</span><span>Extra triple</span><span>Por autorizar</span><span>Alertas de ley</span></div>
    {r("CR","#0ea5e9","Carlos Ruiz","Almacén","52 h","48 h","+4 h","4 h","—","0","0",'<span class="ch2 c-gr">Sin alertas</span>',1.0)}
    {r("AT","#e11d48","Ana Torres","Producción","63 h","48 h","+15 h","12 h","3 h","0","20 min",'<span class="ch2 c-rd">más de 4 h en un día</span>',1.15,True)}
    <div id="rowJ">{r("JP","#2563eb","Jorge Pérez","Ruta Norte","53 h","48 h","+5 h","—","—",'<span id="jpa" class="ch2 c-or">5 h · Pendiente</span>',"0",'<span class="ch2 c-gr">Sin alertas</span>',1.3)}</div>
    {r("MP","#7c3aed","María Pérez","Ventas","47 h","48 h","−1 h","—","—","0","20 min",'<span class="ch2 c-gr">Sin alertas</span>',1.45)}
    {r("SG","#0d9488","Sofía Gómez","Oficina","48 h","48 h","0 h","—","—","0","0",'<span class="ch2 c-gr">Sin alertas</span>',1.6)}
  </div>
  <div style="margin-top:14px;border:1px solid #E2E8F0;border-radius:14px;padding:14px;font-size:12.5px;color:#334155;line-height:1.55" data-t="2.0,99"><b style="color:#0B1033">Cómo se calculan (Ley Federal del Trabajo, reforma DOF 1/may/2026)</b><br>Horas extra: máx. 4 h al día en 4 días por semana; las primeras horas de la semana hasta el tope del año van al doble y el excedente al triple; jornada total máx. 12 h al día. Solo cuentan las autorizadas en Asistencias. Horas, no pesos.</div>
  <div class="dmask" data-t="4.0,5.6" data-a="fade"></div>
  <div class="dbox" data-t="4.0,5.6" data-a="pop" style="margin-top:-150px"><h3>Reloj del día · Jorge Pérez</h3><p>Jueves 26 nov · salió 7:00 p.m. · <b>2 h fuera de su horario</b></p>
    <div style="font-size:12px;font-weight:700;color:#5B21B6;margin-top:14px">¿Quién autoriza?</div>
    <div style="height:36px;border:1px solid #D1D5DB;border-radius:8px;display:flex;align-items:center;padding:0 10px;font-size:13px;margin-top:4px" id="quien">Elige quién autoriza…</div>
    <div style="font-size:11.5px;color:#64748B;margin-top:6px">Dobles o triples: lo decide la ley por semana.</div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><span class="btno">Cancelar</span><span class="btnp" id="guardar">Guardar</span></div></div>
  {toast(5.7,"Horas extra autorizadas · Jorge Pérez","Se pagan al doble según la ley")}
</div>'''

JS = """
window.hook=function(t){
  const a=t>=5.6; $('jpa').className='ch2 '+(a?'c-gr':'c-or'); $('jpa').textContent=a?'Autorizadas':'5 h · Pendiente';
  $('paN').textContent=a?'0 h':'5 h'; $('quien').textContent=t>=4.7?'Ana López (RH)':'Elige quién autoriza…';
};"""

SPEC = dict(
  name='horas-desk', fmt='desk', dur=15, css=CSS, js=JS, url='/panel/reporte-horas', side=("Control de tiempo","Reporte de horas"),
  heads=[
    dict(eyebrow='Horas extra', l1='Horas extra', l2='según la LFT.', ti=0.1, to=3.6),
    dict(eyebrow='Dobles y triples', ec='am', l1='Autoriza', l2='con un clic.', gc='amg', ti=3.8, to=5.6),
    dict(eyebrow='Sin multas', ec='em', l1='Cuentas claras', l2='cada semana.', gc='emg', ti=5.8, to=7.1),
  ],
  screens=SCR, taps=[[3.85,'#rowJ'],[4.55,'#quien'],[5.35,'#guardar']], push=[],
  zoom=[[0.9,3.4,62,14,1.3]], confetti=[],
  end=dict(eyebrow='Horas extra y Ley 2027', lines=['Prepárate','para la','Ley 2027.'], sub='Horas trabajadas, dobles y triples, medidas solas.'),
  sfx=dict(clicks=[3.85,4.55,5.35], chimes=[5.7], ticks=[0.4,1.6]),
)
