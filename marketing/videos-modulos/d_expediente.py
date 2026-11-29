from dcommon import *

CSS2 = """
.app.desk .scr.exp{padding:0;background:#F8FAFC}
.dir{position:absolute;left:0;top:0;bottom:0;width:230px;background:#fff;border-right:1px solid #E2E8F0;padding:12px}
.dir .p{display:flex;align-items:center;gap:8px;padding:7px 8px;border-radius:8px;position:relative}
.dir .p span{width:28px;height:28px;border-radius:50%;color:#fff;display:grid;place-items:center;font-size:10.5px;font-weight:700}
.dir .p b{display:block;font-size:12.5px;font-weight:600}.dir .p small{font-size:10.5px;color:#94A3B8}
.dir .p.on{background:#f0f5ff}.dir .p.on:before{content:"";position:absolute;left:0;top:6px;bottom:6px;width:3px;border-radius:3px;background:#2563EB}
.cont{position:absolute;left:230px;top:0;right:0;bottom:0;padding:16px 20px}
.hc{border:1px solid #E2E8F0;border-radius:10px;background:#fff;padding:14px 16px;display:flex;align-items:center;gap:14px}
.qf{display:flex;gap:22px;margin-left:auto;font-size:13px;font-weight:600}
.qf small{display:block;font-size:10px;font-weight:700;color:#64748B;text-transform:uppercase;letter-spacing:.05em}
.tabs{display:flex;gap:16px;border-bottom:1px solid #E2E8F0;margin-top:12px;font-size:12.5px;font-weight:600;color:#64748B;white-space:nowrap}
.tabs span{padding:8px 0}.tabs .on{color:#2563EB;border-bottom:2px solid #2563EB}
.mk{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}
.mk div{border:1px solid #E2E8F0;border-radius:10px;background:#fff;padding:10px 12px}
.mk small{display:block;font-size:10.5px;font-weight:600;color:#64748B;text-transform:uppercase}
.mk b{display:block;font-size:18px;font-weight:800;margin-top:2px}
.ic{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
.ic>div{border:1px solid #E2E8F0;border-radius:10px;background:#fff;padding:12px 14px}
.ic h5{font-size:12.5px;font-weight:700;color:#0F172A;display:flex;gap:6px;align-items:center;margin-bottom:6px}
.ic .rw{display:flex;justify-content:space-between;font-size:12px;padding:5px 0;border-bottom:1px solid #F1F5F9}
.ic .rw span{color:#475569}.ic .rw b{font-weight:600}
.tl{border:1px solid #E2E8F0;border-radius:10px;background:#fff;padding:12px 14px;margin-top:12px}
.tl .e{display:flex;gap:12px;padding:8px 0;border-bottom:1px solid #F1F5F9;font-size:12.5px;align-items:center}
.tl .e i{width:10px;height:10px;border-radius:50%;flex:none}
"""
DIR = ''.join(f'<div class="p{" on" if n=="Juan Pérez" else ""}"><span style="background:{c}">{i}</span><div><b>{n}</b><small>{p}</small></div></div>' for i,c,n,p in [
  ("AM","#2563eb","Ana Martínez","Ventas"),("CR","#0ea5e9","Carlos Ruiz","Almacén"),("JP","#2563EB","Juan Pérez","Supervisor de Almacén"),("LG","#7c3aed","Lucía Gómez","Oficina"),
  ("MP","#e11d48","María Pérez","Cajera"),("SG","#0d9488","Sofía Gómez","Oficina"),("JR","#ca8a04","Jorge Ramírez","Almacén"),("AT","#9333ea","Ana Torres","Producción")])

def rw(a,b): return f'<div class="rw"><span>{a}:</span><b>{b}</b></div>'
GEN = f'''<div class="mk"><div><small>Asistencia</small><b><span data-count="96" data-ct="0.6,1.0">0</span>%</b></div><div><small>Solicitudes de permiso</small><b>3</b></div><div><small>Días disponibles</small><b>12</b></div><div><small>Contratos activos</small><b>1</b></div></div>
<div class="ic"><div><h5>👤 Información personal</h5>{rw("Nombre Completo","Juan Pérez López")}{rw("Fecha de Nacimiento","12/03/1990")}{rw("CURP","PELJ900312HJCRPN04")}{rw("NSS","0412 90 1234 5")}</div>
<div><h5>💼 Información laboral</h5>{rw("Puesto","Supervisor de Almacén")}{rw("Departamento","Almacén")}{rw("Fecha de Ingreso","15 mar 2021")}{rw("Antigüedad","5 años 8 meses")}</div></div>'''
DOCS = '''<div class="tl">''' + ''.join(f'<div class="e"><i style="background:{c}"></i><b style="flex:1">{a}</b><span class="ch2 {k}">{s}</span><span style="color:#64748B;width:90px;text-align:right">{d}</span></div>' for c,a,k,s,d in [
  ("#16a34a","Contrato individual de trabajo","c-em","Firmado","15 mar 2021"),("#2563eb","INE","c-em","Vigente","—"),("#2563eb","Comprobante de domicilio","c-em","Vigente","—"),
  ("#d97706","Constancia de situación fiscal","c-am","Por vencer","dic 2026"),("#16a34a","Recibo de pago 01/11 – 15/11","c-em","Firmado","16 nov 2026"),("#dc2626","Acta administrativa","c-sl","Archivada","20 ago 2025")]) + '</div>'

SCR = f'''
<div class="scr exp" data-s="0,99">
  <div class="dir"><div style="display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:#64748B">DIRECTORIO<span>42</span></div>
    <div style="height:32px;border:1px solid #E5E7EB;border-radius:8px;display:flex;align-items:center;padding:0 10px;font-size:12px;color:#9CA3AF;margin:8px 0">Buscar empleado...</div>{DIR}</div>
  <div class="cont">
    <div style="font-family:O;font-weight:700;font-size:24px;color:#080d36">Panel de empleado</div><div style="font-size:12.5px;color:#4b5270">Expediente 360° por persona</div>
    <div class="hc" style="margin-top:10px"><span style="width:56px;height:56px;border-radius:50%;background:#2563EB;color:#fff;display:grid;place-items:center;font-weight:800;font-size:18px">JP</span>
      <div><div style="font-size:18px;font-weight:800">Juan Pérez López</div><div style="font-size:12.5px;color:#475569">Supervisor de Almacén · Mercado Aurora SA de CV</div></div>
      <div class="qf"><div><small>Núm</small>EMP-014</div><div><small>Ingreso</small>15 mar 2021</div><div><small>Estado</small><span class="ch2 c-em">Activo</span></div></div></div>
    <div class="tabs"><span id="tg" class="on">General</span><span>Permisos</span><span>Asistencias</span><span>Entradas/Salidas</span><span>Contratos</span><span>Vacaciones</span><span id="td">Documentos</span><span>Finiquitos</span><span>Actas</span></div>
    <div id="pg">{GEN}</div><div id="pd" style="display:none">{DOCS}</div>
  </div>
</div>'''

JS = """
window.hook=function(t){
  const d=t>=3.4; $('pg').style.display=d?'none':'block'; $('pd').style.display=d?'block':'none';
  $('tg').className=d?'':'on'; $('td').className=d?'on':'';
  document.querySelectorAll('#pd .e').forEach((e,i)=>{const p=seg(t,3.5+i*0.12,0.4); e.style.opacity=p; e.style.transform=`translateY(${(1-eOut(p))*10}px)`;});
};"""

SPEC = dict(
  name='expediente-desk', fmt='desk', dur=15, css=CSS+CSS2, js=JS, url='/panel/panel-empleado', side=("Gestión de personal","Panel empleado"),
  heads=[
    dict(eyebrow='Expediente 360°', l1='Todo de cada', l2='persona.', ti=0.1, to=3.2),
    dict(eyebrow='Documentos', l1='Documentos', l2='siempre a mano.', ti=3.4, to=5.4),
    dict(eyebrow='Listo para inspección', ec='em', l1='Sin carpetas', l2='ni archiveros.', gc='emg', ti=5.6, to=7.1),
  ],
  screens=SCR, taps=[[3.3,'#td']], push=[], zoom=[[0.8,3.1,60,40,1.25],[3.6,6.6,60,55,1.25]], confetti=[],
  end=dict(eyebrow='Expediente 360°', lines=['Tu gente,','en un solo','lugar.'], sub='Datos, documentos, contratos e historial.'),
  sfx=dict(clicks=[3.3], chimes=[5.6], ticks=[0.6,1.0]),
)
