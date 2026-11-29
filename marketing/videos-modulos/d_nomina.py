from dcommon import *

COLS = "grid-template-columns:1.9fr .6fr .7fr .8fr 1fr .9fr 1fr"
def r(ini,col,nom,pto,tr,fa,re,he,dp,per,desc,neto,t):
    return f'<div class="r" style="{COLS}" data-t="{t},99">{pp(ini,col,nom,pto)}<span style="color:{"#B91C1C" if fa!="0" else "#0F172A"}">{fa}</span><span>{re}</span><span>{he}</span><span class="tnum">{per}</span><span class="tnum">{desc}</span><b class="tnum">{neto}</b></div>'

LIST = f'''
<div class="scr" data-s="0,2.6">
  {header("Nómina","Calcula, revisa y autoriza el pago de tu equipo.",'<span class="btnp" id="nueva">+ Nueva nómina</span>')}
  <div style="display:flex;gap:18px;border-bottom:1px solid #E5E7EB;margin-top:14px;font-size:13px;font-weight:600;color:#64748B"><span style="padding:8px 0;color:#2563EB;border-bottom:2px solid #2563EB">Nóminas</span><span style="padding:8px 0">Bonos y descuentos</span><span style="padding:8px 0">Préstamos</span><span style="padding:8px 0">Configuración</span></div>
  <div class="kp6" style="grid-template-columns:repeat(4,1fr)"><div><small>Por autorizar</small><b>0</b></div><div><small>En borrador</small><b>0</b></div><div><small>Autorizadas</small><b>21</b></div><div><small>Última autorizada</small><b style="color:#2563EB;font-size:16px">01/11/2026 – 15/11/2026</b></div></div>
  <div class="tbl"><div class="h" style="grid-template-columns:2fr 1fr 1fr .8fr 1.2fr 1.2fr 1fr"><span>Periodo</span><span>Pago</span><span>Estado</span><span>Personas</span><span>Neto</span><span>Transferencias</span><span>Efectivo</span></div>
    <div class="r" style="grid-template-columns:2fr 1fr 1fr .8fr 1.2fr 1.2fr 1fr"><span>01/11/2026 – 15/11/2026</span><span>Quincenal</span><span><span class="ch2 c-em">Autorizada</span></span><span>12</span><b>$98,430.00</b><span>$85,200.00</span><span>$13,230.00</span></div>
    <div class="r" style="grid-template-columns:2fr 1fr 1fr .8fr 1.2fr 1.2fr 1fr"><span>16/10/2026 – 31/10/2026</span><span>Quincenal</span><span><span class="ch2 c-em">Autorizada</span></span><span>12</span><b>$97,915.50</b><span>$84,700.00</span><span>$13,215.50</span></div>
  </div>
  <div class="dmask" data-t="1.0,2.45" data-a="fade"></div>
  <div class="dbox" data-t="1.0,2.45" data-a="pop"><h3>Nueva nómina</h3>
    <div style="font-size:12px;font-weight:600;margin-top:12px">Periodicidad</div><div style="height:36px;border:1px solid #D1D5DB;border-radius:8px;display:flex;align-items:center;padding:0 10px;font-size:13px;margin-top:4px">Quincenal</div>
    <div style="display:flex;gap:10px;margin-top:10px;font-size:12px;font-weight:600"><div style="flex:1">Del<div style="height:36px;border:1px solid #D1D5DB;border-radius:8px;display:flex;align-items:center;padding:0 10px;font-weight:400;margin-top:4px">16/11/2026</div></div><div style="flex:1">Al<div style="height:36px;border:1px solid #D1D5DB;border-radius:8px;display:flex;align-items:center;padding:0 10px;font-weight:400;margin-top:4px">30/11/2026</div></div></div>
    <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><span class="btno">Cancelar</span><span class="btnp" id="crear"><span id="crearT">Crear y calcular</span></span></div></div>
</div>'''

DET = f'''
<div class="scr" data-s="2.6,99">
  <div style="font-size:12.5px;color:#64748B;font-weight:600">← Nóminas</div>
  {header("Nómina del 16/11/2026 al 30/11/2026","Quincenal · Creó Ana López",'<span class="ch2 c-sl" id="est" style="font-size:12px;padding:4px 10px">Borrador</span><span class="btno">Recalcular</span><span class="btnp" id="aut">Autorizar y enviar recibos</span>')}
  <div class="kp6" style="grid-template-columns:repeat(5,1fr)">
    <div><small>Personas</small><b data-count="12" data-ct="2.9,0.6">0</b><em>sin avisos</em></div>
    <div><small>Neto a pagar</small><b style="color:#2c56e8;font-size:19px" data-count="98430" data-ct="3.0,1.5" data-fmt="money">$0.00</b></div>
        <div><small>Faltas</small><b style="color:#B91C1C" data-count="2" data-ct="3.3,0.6">0</b></div>
    <div><small>Retardos</small><b data-count="3" data-ct="3.3,0.6">0</b><em>no descuentan sueldo</em></div>
    <div><small>Horas extra</small><b><span data-count="6" data-ct="3.4,0.8">0</span> h</b></div>
  </div>
  <div class="tbl"><div class="h" style="{COLS}"><span>Empleado</span><span>Faltas</span><span>Retardos</span><span>Horas extra</span><span>Percepciones</span><span>Descuentos</span><span>Neto</span></div>
    {r("MP","#2563eb","María Pérez","Cajera","15 d","0","1","2 h","15 / 15","$7,500.00","$657.50","$6,842.50",3.5)}
    {r("JR","#0ea5e9","Jorge Ramírez","Almacén","15 d","0","0","4 h","15 / 15","$8,800.00","$685.00","$8,115.00",3.6)}
    {r("LG","#7c3aed","Lucía Gómez","Ventas","14 d","1","2","—","14 / 15","$7,560.00","$540.00","$7,020.00",3.7)}
    {r("CR","#0d9488","Carlos Ruiz","Almacén","15 d","0","0","—","15 / 15","$8,250.00","$612.40","$7,637.60",3.8)}
    {r("AT","#e11d48","Ana Torres","Producción","15 d","0","0","—","15 / 15","$9,000.00","$720.00","$8,280.00",3.9)}
  </div>
  <div style="margin-top:14px;border:1px solid #E2E8F0;border-radius:14px;padding:14px;display:flex;align-items:center;gap:14px" data-t="4.1,99"><b style="font-size:15px;color:#0B1033">Nómina formal: lleva ISR e IMSS</b><span class="ch2 c-sl" style="font-weight:700">Pre-nómina, no timbrada</span><span style="margin-left:auto;font-size:12.5px;color:#475569">ISR retenido <b>$5,148.20</b> · IMSS de los trabajadores <b>$2,210.75</b></span></div>
  <div class="dmask" data-t="5.6,6.45" data-a="fade"></div>
  <div class="dbox" data-t="5.6,6.45" data-a="pop"><h3>Autorizar la nómina</h3><p>Se envía a cada persona su recibo en PDF por correo para firmarlo. Neto total: <b style="color:#0F172A">$98,430.00</b></p><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><span class="btno">Volver</span><span class="btnp" id="ok">Autorizar</span></div></div>
  {toast(6.55,"Nómina autorizada. Enviando recibos…")}
</div>'''

JS = """
window.hook=function(t){
  $('crearT').textContent=t>=2.25&&t<2.6?'Calculando…':'Crear y calcular';
  const e=$('est'); const a=t>=6.5; e.className='ch2 '+(a?'c-em':'c-sl'); e.textContent=a?'Autorizada':'Borrador';
};"""

SPEC = dict(
  name='nomina-desk', fmt='desk', dur=15, css=CSS, js=JS, url='/panel/nomina', side=("Nómina","Nóminas"),
  heads=[
    dict(eyebrow='Nómina', l1='Nómina en', l2='minutos.', ti=0.1, to=2.6),
    dict(eyebrow='Cálculo automático', l1='Con la', l2='asistencia real.', ti=2.8, to=5.4),
    dict(eyebrow='Autoriza y listo', ec='em', l1='Autoriza.', l2='Recibos enviados.', gc='emg', ti=5.6, to=7.1),
  ],
  screens=LIST+DET, taps=[[0.85,'#nueva'],[2.2,'#crear'],[5.45,'#aut'],[6.35,'#ok']], push=[],
  zoom=[[2.9,5.1,62,20,1.35]], confetti=[6.55],
  end=dict(eyebrow='Nómina Adamia', lines=['Tu nómina,','sin hojas','de cálculo.'], sub='Faltas, retardos y horas extra, ya incluidos.'),
  sfx=dict(clicks=[0.85,2.2,5.45,6.35], chimes=[6.55], whoosh=[2.6], ticks=[3.0,1.5]),
)
