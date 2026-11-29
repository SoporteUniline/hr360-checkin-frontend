from dcommon import *

CSS2 = """
.tpl{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:14px}
.tpl div{border:1px solid #E2E8F0;border-radius:12px;padding:12px;font-size:13px;font-weight:600;display:flex;gap:10px;align-items:center}
.tpl div.on{border-color:#2563EB;background:#EFF6FF;color:#1D4ED8}
.tpl i{width:34px;height:34px;border-radius:9px;background:#EFF6FF;display:grid;place-items:center;font-style:normal}
.docp{border:1px solid #E2E8F0;border-radius:12px;background:#fff;padding:18px 22px;font-size:11px;line-height:1.65;color:#475569;height:330px;overflow:hidden;position:relative}
.docp h4{text-align:center;color:#0F172A;font-size:13px;margin-bottom:8px}
.hl{background:#DBEAFE;color:#1E40AF;font-weight:700;border-radius:3px;padding:0 3px}
.ln{height:7px;background:#EEF1F7;border-radius:4px;margin:7px 0}
"""
LINES = ''.join('<div class="ln" style="width:%d%%"></div>' % w for w in [100,96,99,88,100,93,97,70,100,95,90,99,84])

SCR1 = f'''
<div class="scr" data-s="0,3.2">
  {header("Generar documentos","Llena plantillas con los datos del empleado en segundos")}
  <div class="tpl"><div class="on" id="tp"><i>📄</i>Contrato individual de trabajo</div><div><i>📝</i>Acta administrativa</div><div><i>📋</i>Constancia laboral</div></div>
  <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:14px;margin-top:14px">
    <div><div style="font-size:12px;font-weight:600">Empleado</div><div style="height:38px;border:1px solid #D1D5DB;border-radius:8px;display:flex;align-items:center;padding:0 10px;font-size:13px;margin-top:4px" id="emp">Juan Pérez · Almacén</div>
      <div style="font-size:12px;font-weight:600;margin-top:12px">Datos que se llenan solos</div>
      <div style="margin-top:6px;display:flex;flex-direction:column;gap:6px;font-size:12px"><span class="ch2 c-bl">Nombre completo</span><span class="ch2 c-bl">CURP · RFC · NSS</span><span class="ch2 c-bl">Puesto y salario</span><span class="ch2 c-bl">Fecha de ingreso</span></div>
      <div style="margin-top:14px;display:flex;gap:8px"><span class="btno">Vista previa</span><span class="btnp" id="gen">Generar</span></div></div>
    <div class="docp"><h4>CONTRATO INDIVIDUAL DE TRABAJO</h4>Que celebran por una parte <b>Mercado Aurora SA de CV</b> y por la otra <span class="hl" data-t="1.0,99" data-a="fade">JUAN PÉREZ LÓPEZ</span>, con CURP <span class="hl" data-t="1.15,99" data-a="fade">PELJ900312HJCRPN04</span>, quien se desempeñará como <span class="hl" data-t="1.3,99" data-a="fade">Auxiliar de almacén</span> a partir del <span class="hl" data-t="1.45,99" data-a="fade">1 de diciembre de 2026</span>…{LINES}</div>
  </div>
</div>'''

SCR2 = f'''
<div class="scr" data-s="3.2,99">
  {header("Firmas","Documentos enviados a firmar · con trazo y foto como evidencia",'<span class="btnp">Enviar a firmar</span>')}
  <div class="tbl"><div class="h" style="grid-template-columns:2fr 1.6fr 1.2fr 1fr 1fr"><span>Documento</span><span>Persona</span><span>Enviado</span><span>Estado</span><span>Evidencia</span></div>
    <div class="r" style="grid-template-columns:2fr 1.6fr 1.2fr 1fr 1fr;height:58px"><b>Contrato individual de trabajo</b>{pp("JP","#2563eb","Juan Pérez","Almacén")}<span>Hoy 10:15 a.m.</span><span><span class="ch2 c-am" id="fst">Por firmar</span></span><span id="evi" style="display:flex;gap:6px;align-items:center;opacity:0"><span style="width:34px;height:34px;border-radius:8px;background:linear-gradient(160deg,#C7D2FE,#93A4D8)"></span><svg width="70" height="26" viewBox="0 0 290 100"><path d="M10 70 C30 20 50 14 56 40 C62 68 40 88 34 74 C28 58 70 30 84 54 C94 70 100 46 114 44 C128 42 118 78 136 68 C154 58 158 30 172 40 C186 50 174 76 192 70 C214 62 220 36 238 46" fill="none" stroke="#0f1f45" stroke-width="5"/></svg></span></div>
    <div class="r" style="grid-template-columns:2fr 1.6fr 1.2fr 1fr 1fr;height:58px"><b>Recibo de pago 01/11 – 15/11</b>{pp("MP","#7c3aed","María Pérez","Cajera")}<span>Ayer</span><span><span class="ch2 c-em">Firmado</span></span><span style="font-size:12px;color:#64748B">Trazo y foto</span></div>
    <div class="r" style="grid-template-columns:2fr 1.6fr 1.2fr 1fr 1fr;height:58px"><b>Acta administrativa</b>{pp("CR","#0ea5e9","Carlos Ruiz","Almacén")}<span>20 nov</span><span><span class="ch2 c-em">Firmado</span></span><span style="font-size:12px;color:#64748B">Trazo y foto</span></div>
  </div>
  <div data-t="3.6,5.9" data-a="pop" style="position:absolute;right:30px;top:150px;width:250px;background:#11152e;border-radius:34px;padding:10px;box-shadow:0 30px 60px rgba(15,23,42,.35)">
    <div style="background:#f5f7fb;border-radius:26px;height:420px;padding:16px 14px;color:#19243b">
      <div style="font-size:10px;font-weight:700;letter-spacing:.1em;color:#5b6b85">PASO 3 DE 3</div>
      <div style="font-size:16px;font-weight:800;margin-top:4px">Tu firma, el último paso</div>
      <div style="height:150px;border:1.5px solid #c8d6ec;border-radius:12px;background:#fff;margin-top:12px;position:relative"><svg width="100%" height="100%" viewBox="0 0 290 150" style="position:absolute;inset:0"><path id="sig" d="M30 100 C50 50 70 44 76 70 C82 98 60 118 54 104 C48 88 90 60 104 84 C114 100 120 76 134 74 C148 72 138 108 156 98 C174 88 178 60 192 70 C206 80 194 106 212 100 C234 92 240 66 258 76" fill="none" stroke="#0f1f45" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="800" stroke-dashoffset="800"/></svg></div>
      <div style="font-size:10.5px;color:#3c4a63;margin-top:10px;line-height:1.4">☑ Revisé el documento, la firma es mía y autorizo una foto como evidencia.</div>
      <div style="margin-top:12px;height:40px;border-radius:9px;background:#2563eb;color:#fff;font-size:13px;font-weight:600;display:grid;place-items:center" id="fbtn">Firmar documento</div>
    </div></div>
  {toast(6.0,"Juan Pérez firmó el contrato","Trazo y foto guardados como evidencia")}
</div>'''

JS = """
window.hook=function(t){
  $('sig').setAttribute('stroke-dashoffset',800*(1-eInOut(seg(t,4.0,1.1))));
  const f=t>=5.95; $('fst').className='ch2 '+(f?'c-em':'c-am'); $('fst').textContent=f?'Firmado':'Por firmar'; $('evi').style.opacity=f?1:0;
};"""

SPEC = dict(
  name='firma-desk', fmt='desk', dur=15, css=CSS+CSS2, js=JS, url='/panel/gestion-documental', side=("Gestión documental","Firmas"),
  heads=[
    dict(eyebrow='Documentos', l1='Contratos', l2='en segundos.', ti=0.1, to=3.1),
    dict(eyebrow='Firma en línea', l1='Firma con', l2='el dedo.', ti=3.3, to=5.8),
    dict(eyebrow='Con evidencia', ec='em', l1='Trazo y foto,', l2='sin imprimir.', gc='emg', ti=6.0, to=7.1),
  ],
  screens=SCR1+SCR2, taps=[[2.7,'#gen'],[5.6,'#fbtn']], push=[], zoom=[[0.7,2.6,70,40,1.25]], confetti=[6.0],
  end=dict(eyebrow='Firma en línea', lines=['Contratos','firmados','sin imprimir.'], sub='Genera, envía y firma con foto como evidencia.'),
  sfx=dict(clicks=[2.7,5.6], chimes=[6.0], whoosh=[3.2]),
)
