from icons import *

CSS = """
.hc{border:1px solid #E2E8F0;border-radius:12px;padding:14px;display:flex;gap:12px;align-items:center}
.tabsm{display:flex;gap:14px;border-bottom:1px solid #E2E8F0;margin-top:12px;font-size:12.5px;font-weight:600;color:#64748B;white-space:nowrap;overflow:hidden}
.tabsm span{padding:8px 0}.tabsm .on{color:#2563EB;border-bottom:2px solid #2563EB}
.mk{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
.mk div{border:1px solid #E2E8F0;border-radius:10px;padding:10px}
.mk small{display:block;font-size:10px;font-weight:600;color:#64748B;text-transform:uppercase}
.mk b{display:block;font-size:18px;font-weight:800}
.inf{border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;margin-top:10px}
.inf .rw{display:flex;justify-content:space-between;font-size:12px;padding:5px 0;border-bottom:1px solid #F1F5F9}
.inf .rw span{color:#475569}
.dc{display:flex;align-items:center;gap:10px;padding:10px 0;border-bottom:1px solid #F1F5F9;font-size:13px}
.dc i{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;font-style:normal;flex:none}
.ch2{display:inline-flex;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600}
.c-em{background:#D1FAE5;color:#065F46}.c-am{background:#FEF3C7;color:#92400E}
"""
def rw(a,b): return f'<div class="rw"><span>{a}:</span><b>{b}</b></div>'
DOCS = ''.join(f'<div class="dc"><i style="background:{bg}">{e}</i><b style="flex:1;font-weight:600">{n}</b><span class="ch2 {k}">{s}</span></div>' for bg,e,n,k,s in [
  ("#EFF6FF","📄","Contrato individual","c-em","Firmado"),("#EFF6FF","🪪","INE","c-em","Vigente"),("#EFF6FF","🏠","Comprobante de domicilio","c-em","Vigente"),
  ("#FFFBEB","🧾","Constancia fiscal","c-am","Por vencer"),("#ECFDF5","💵","Recibo 01/11 – 15/11","c-em","Firmado")])

SCR = f'''
<div class="scr pad" data-s="0,99">
  <div style="font-size:24px;font-weight:700;letter-spacing:-.02em">Panel de empleado</div><div style="font-size:12.5px;color:var(--s500)">Expediente 360° por persona</div>
  <div class="hc" style="margin-top:10px"><span style="width:52px;height:52px;border-radius:50%;background:#2563EB;color:#fff;display:grid;place-items:center;font-weight:800;font-size:17px">JP</span><div style="flex:1"><b style="font-size:16px">Juan Pérez López</b><div style="font-size:12px;color:#475569">Supervisor de Almacén</div><div style="margin-top:4px"><span class="ch2 c-em">Activo</span> <span style="font-size:11.5px;color:#64748B">EMP-014 · desde 2021</span></div></div></div>
  <div class="tabsm"><span id="tg" class="on">General</span><span>Permisos</span><span>Asistencias</span><span id="td">Documentos</span><span>Contratos</span></div>
  <div id="pg"><div class="mk"><div><small>Asistencia</small><b><span data-count="96" data-ct="0.6,1.0">0</span>%</b></div><div><small>Días disponibles</small><b>12</b></div><div><small>Solicitudes</small><b>3</b></div><div><small>Contratos activos</small><b>1</b></div></div>
    <div class="inf"><b style="font-size:12.5px">💼 Información laboral</b>{rw("Departamento","Almacén")}{rw("Fecha de ingreso","15 mar 2021")}{rw("Antigüedad","5 años 8 meses")}</div>
    <div class="inf"><b style="font-size:12.5px">👤 Información personal</b>{rw("CURP","PELJ900312HJCRPN04")}{rw("NSS","0412 90 1234 5")}</div></div>
  <div id="pd" style="display:none;margin-top:6px">{DOCS}</div>
</div>'''

JS = """
window.hook=function(t){
  const d=t>=3.3; $('pg').style.display=d?'none':'block'; $('pd').style.display=d?'block':'none'; $('tg').className=d?'':'on'; $('td').className=d?'on':'';
  document.querySelectorAll('#pd .dc').forEach((e,i)=>{const p=seg(t,3.4+i*0.12,0.4); e.style.opacity=p; e.style.transform=`translateY(${(1-eOut(p))*10}px)`;});
};"""

SPEC = dict(
  name='expediente', css=CSS, js=JS,
  heads=[
    dict(eyebrow='Expediente 360°', l1='Todo de cada', l2='persona.', ti=0.1, to=3.1),
    dict(eyebrow='Documentos', l1='Documentos', l2='a la mano.', ti=3.3, to=5.4),
    dict(eyebrow='Listo para inspección', ec='em', l1='Sin carpetas', l2='ni archiveros.', gc='emg', ti=5.6, to=7.1),
  ],
  screens=SCR, taps=[[3.2,'#td']], push=[5.6],
  end=dict(eyebrow='Expediente 360°', lines=['Tu gente,','en un solo','lugar.'], sub='Datos, documentos, contratos e historial.'),
  sfx=dict(clicks=[3.2], chimes=[5.6], ticks=[0.6,1.0]),
)
