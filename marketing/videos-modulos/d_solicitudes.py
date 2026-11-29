"""Vacaciones y permisos en escritorio: Solicitudes de mi equipo."""
from dcommon import *

C = "grid-template-columns:1.6fr 1.1fr 1.6fr .8fr 1fr 1.5fr"

def fila(id_, ini, col, nom, pto, tipo, fechas, dias, estado, t, acciones=True):
    acc = (f'<span style="display:flex;gap:6px"><span class="btno" style="height:30px;padding:0 10px">Rechazar</span><span class="btnp" style="height:30px;padding:0 10px" id="ap{id_}">Aprobar</span></span>' if acciones else '<span></span>')
    return (f'<div class="r" style="{C}" data-t="{t},99">{pp(ini,col,nom,pto)}<span>{tipo}</span><span>{fechas}</span><span>{dias}</span>'
            f'<span><span class="ch2 c-am" id="st{id_}">{estado}</span></span><span id="ac{id_}">{acc}</span></div>')

def make(kind):
    if kind == "vac":
        rows = (fila("1","AM","#2563eb","Ana Martínez","Ventas · 3 años",'<span style="display:flex;gap:6px;align-items:center">🌴 Vacaciones</span>',"Lun 14 – Vie 18 dic 2026","5 días","Pendiente",0.8)
              + fila("2","CR","#0ea5e9","Carlos Ruiz","Almacén · 5 años",'🌴 Vacaciones',"Lun 21 – Jue 24 dic 2026","4 días","Pendiente",0.95)
              + fila("3","LG","#7c3aed","Lucía Gómez","Oficina · 1 año",'🌴 Vacaciones',"Lun 4 – Mié 6 ene 2027","3 días","Pendiente",1.1))
        title, desc = "Solicitudes de mi equipo", "Vacaciones y permisos de tu gente · aprueba aquí o desde WhatsApp"
        extra = '''<div style="margin-top:14px;display:grid;grid-template-columns:repeat(3,1fr);gap:10px" data-t="1.4,99">
          <div style="border:1px solid #E2E8F0;border-radius:12px;padding:12px"><small style="font-size:11px;color:#64748B;font-weight:600;text-transform:uppercase">Ana Martínez · días por ley</small><div style="font-size:22px;font-weight:800;margin-top:2px"><span id="dd">16</span> días</div><div style="font-size:11.5px;color:#64748B">3 años de antigüedad · tabla LFT</div></div>
          <div style="border:1px solid #E2E8F0;border-radius:12px;padding:12px"><small style="font-size:11px;color:#64748B;font-weight:600;text-transform:uppercase">Prima vacacional</small><div style="font-size:22px;font-weight:800;margin-top:2px">25%</div><div style="font-size:11.5px;color:#64748B">mínimo de ley</div></div>
          <div style="border:1px solid #E2E8F0;border-radius:12px;padding:12px"><small style="font-size:11px;color:#64748B;font-weight:600;text-transform:uppercase">Diciembre</small><div style="font-size:22px;font-weight:800;margin-top:2px">2 personas fuera</div><div style="font-size:11.5px;color:#64748B">sin choques en Ventas</div></div></div>'''
    else:
        rows = (fila("1","JP","#2563eb","Jorge Pérez","Ruta Norte",'Salida temprano',"Vie 27 nov · desde 3:00 p.m.","3 h","Pendiente",0.8)
              + fila("2","MP","#7c3aed","María Pérez","Cajera",'Entrada tarde',"Lun 30 nov · llega 11:00 a.m.","2 h","Pendiente",0.95)
              + fila("3","SG","#0d9488","Sofía Gómez","Oficina",'Inasistencia',"Mar 1 dic","1 día","Pendiente",1.1))
        title, desc = "Permisos", "Por día o por horas · con o sin goce · se reponen solos"
        extra = '''<div style="margin-top:14px;border:1px solid #FDE68A;background:rgba(255,251,235,.6);border-radius:12px;padding:12px 14px;display:flex;gap:12px;align-items:center" data-t="1.4,99"><b style="font-size:14px">Jorge Pérez debe 1 h 30 min</b><span style="font-size:12.5px;color:#475569">Por permisos por horas que se reponen · se descuenta cuando trabaja tiempo de más y su jefe lo marca como reposición.</span></div>'''
    return f'''
<div class="scr" data-s="0,99">
  {header(title, desc, '<span class="btno">Calendario</span><span class="btnp">+ Nueva solicitud</span>')}
  <div style="display:flex;gap:18px;border-bottom:1px solid #E5E7EB;margin-top:14px;font-size:13px;font-weight:600;color:#64748B"><span style="padding:8px 0;color:#2563EB;border-bottom:2px solid #2563EB">Pendientes <span id="np">3</span></span><span style="padding:8px 0">Aprobadas</span><span style="padding:8px 0">Rechazadas</span><span style="padding:8px 0">Todas</span></div>
  <div class="tbl"><div class="h" style="{C}"><span>Persona</span><span>Tipo</span><span>Fechas</span><span>Días</span><span>Estado</span><span>Acciones</span></div>{rows}</div>
  {extra}
  <div data-t="4.6,99" data-a="pop" style="position:absolute;right:24px;bottom:24px;width:300px;background:#fff;border:1px solid #E2E8F0;border-radius:16px;padding:14px;box-shadow:0 20px 50px rgba(15,23,42,.18)">
    <div style="font-size:11px;font-weight:700;color:#64748B;letter-spacing:.06em">APROBACIÓN POR WHATSAPP</div>
    <div style="margin-top:8px;background:#EFEAE2;border-radius:12px;padding:10px">
      <div style="background:#fff;border-radius:2px 10px 10px 10px;padding:8px 10px;font-size:12px;line-height:1.4">ADAMIA · {"Carlos Ruiz pide vacaciones del 21 al 24 dic (4 días)." if kind=="vac" else "María Pérez pide llegar a las 11:00 a.m. el lun 30 nov."}<div style="display:flex;gap:5px;margin-top:6px"><span style="flex:1;text-align:center;border:1px solid #D1D7DB;border-radius:7px;padding:4px 0;font-weight:700;color:#027EB5" id="wa">Aprobar</span><span style="flex:1;text-align:center;border:1px solid #D1D7DB;border-radius:7px;padding:4px 0;font-weight:700;color:#027EB5">Rechazar</span></div></div>
      <div style="margin:6px 0 0 auto;width:max-content;background:#D9FDD3;border-radius:10px 2px 10px 10px;padding:6px 10px;font-size:12px" data-t="5.55,99">Aprobar ✓✓</div>
    </div>
  </div>
  {toast(3.0, "Solicitud aprobada · " + ("Ana Martínez" if kind=="vac" else "Jorge Pérez"), "Le avisamos por correo y en su app")}
</div>'''

def js(kind):
    return """
window.hook=function(t){
  const a1=t>=2.9, a2=t>=5.55;
  for(const [i,a] of [['1',a1],['2',a2]]){const s=$('st'+i); s.className='ch2 '+(a?'c-em':'c-am'); s.textContent=a?'Aprobada':'Pendiente'; $('ac'+i).style.opacity=a?0:1;}
  $('np').textContent=3-(a1?1:0)-(a2?1:0); if($('dd')) $('dd').textContent=a1?11:16;
};"""
