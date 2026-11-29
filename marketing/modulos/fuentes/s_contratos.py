from icons import *

CSS = """
.fs{background:#f5f7fb;color:#19243b}
.fh2{height:46px;background:#fff;border-bottom:1px solid #e3e8f2;display:flex;align-items:center;gap:8px;padding:0 16px;font-size:14px;font-weight:600}
.ey2{font-size:10.5px;font-weight:700;letter-spacing:.12em;color:#5b6b85}
.steps{display:flex;gap:6px;margin-top:12px}
.stp{flex:1;border-radius:10px;padding:8px;font-size:10.5px;font-weight:600;color:#5b6b85;background:#fff;border:1px solid #e3e8f2}
.stp b{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;background:#e3e8f2;color:#5b6b85;font-size:10px;margin-right:4px}
.stp.on{background:#eaf0ff;color:#1f4fac;border-color:#c8d6ec}.stp.on b{background:#2563eb;color:#fff}
.stp.ok{color:#278566}.stp.ok b{background:#e3eee9;color:#278566}
.panel{background:#fff;border:1px solid #e3e8f2;border-radius:14px;padding:14px;margin-top:12px}
.selfie{height:250px;border-radius:12px;background:radial-gradient(ellipse at 50% 42%,#3A4566,#121830);position:relative;overflow:hidden}
.doc{height:280px;border-radius:10px;border:1px solid #e3e8f2;background:#fff;overflow:hidden;position:relative}
.doc .in{padding:16px 18px;font-size:8.5px;line-height:1.6;color:#475569}
.doc h4{font-size:11px;color:#19243b;text-align:center;margin-bottom:8px}
.ln{height:6px;background:#eef1f7;border-radius:4px;margin:6px 0}
.sigbox{height:150px;border:1.5px solid #c8d6ec;border-radius:14px;background:#fff;position:relative}
.fbtn{margin-top:12px;height:46px;border-radius:9px;background:#2563eb;color:#fff;font-size:14.5px;font-weight:600;display:flex;align-items:center;justify-content:center}
"""

def steps(a):
    st=[("01","Cámara"),("02","Documento"),("03","Firma")]
    return '<div class="steps">'+''.join(f'<div class="stp {"on" if i==a else ("ok" if i<a else "")}"><b>{"✓" if i<a else n}</b>{l}</div>' for i,(n,l) in enumerate(st))+'</div>'

def page(a, title, body, s):
    return f'''<div class="scr fs" data-s="{s}" style="top:46px;bottom:0;z-index:25"><div class="fh2">{ic(LOCK,18,"#19243b")}Firma de documentos</div>
  <div style="padding:14px 16px 0"><div class="ey2">PASO {a+1} DE 3</div><div style="font-size:22px;font-weight:800;letter-spacing:-.03em;margin-top:4px">{title}</div>{steps(a)}{body}</div></div>'''

CAM = page(0,"Comencemos con tu cámara",f'''<div class="panel"><div class="selfie"><svg width="322" height="250" viewBox="0 0 322 250" style="position:absolute;inset:0"><ellipse cx="161" cy="110" rx="54" ry="70" fill="#7A88B3"/><path d="M50 260 C60 200 110 182 161 182 C212 182 262 200 272 260Z" fill="#7A88B3"/></svg>
  <div id="ov" style="position:absolute;left:50%;top:28px;width:140px;height:180px;margin-left:-70px;border-radius:50%;border:4px solid #3B82F6"></div>
  <span style="position:absolute;top:10px;left:10px;background:#16a34a;color:#fff;font-size:10.5px;font-weight:700;padding:4px 8px;border-radius:999px">Cámara activa</span></div>
  <div style="font-size:12px;color:#5b6b85;margin-top:10px">{ic(SHIELD,14,"#278566")} Este enlace es personal. No lo compartas con otras personas.</div><div class="fbtn" id="b1">Continuar</div></div>''',"0,2.2")

DOC = page(1,"Revisa tu documento",'''<div class="panel"><div class="ey2" style="font-size:9.5px">VAS A FIRMAR</div><div style="font-size:14px;font-weight:700;margin:3px 0 10px">Contrato individual de trabajo</div>
  <div class="doc"><div class="in" id="docin"><h4>CONTRATO INDIVIDUAL DE TRABAJO</h4><p>Que celebran por una parte la empresa y por la otra <b>Juan Pérez</b>, a quien en lo sucesivo se le denominará “el trabajador”…</p>'''+''.join('<div class="ln" style="width:%d%%"></div>'%w for w in [100,94,98,88,100,92,96,70,100,95,90,99,85,100,93,60]*2)+'''</div></div>
  <div class="fbtn" id="b2">Continuar a firma</div></div>''',"2.2,4.2")

FIRMA = page(2,"Tu firma, el último paso",'''<div class="panel"><div style="display:flex;justify-content:space-between;font-size:13px;font-weight:700">Tu firma<span style="color:#5b6b85;font-weight:600">Borrar</span></div>
  <div class="sigbox" style="margin-top:8px"><svg width="290" height="150" viewBox="0 0 290 150" style="position:absolute;inset:0"><path id="sig" d="M30 100 C50 50 70 44 76 70 C82 98 60 118 54 104 C48 88 90 60 104 84 C114 100 120 76 134 74 C148 72 138 108 156 98 C174 88 178 60 192 70 C206 80 194 106 212 100 C234 92 240 66 258 76" fill="none" stroke="#0f1f45" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="800" stroke-dashoffset="800"/></svg></div>
  <div class="fbtn" id="b3">Firmar documento</div></div>''',"4.2,6.0")

DONE = f'''<div class="scr fs" data-s="6.0,99" style="top:46px;bottom:0;z-index:26"><div class="fh2">{ic(LOCK,18,"#19243b")}Firma de documentos</div>
  <div style="padding:110px 26px 0;text-align:center"><div data-t="6.2,99" data-a="pop" style="width:84px;height:84px;border-radius:50%;background:#e3eee9;margin:0 auto;display:grid;place-items:center">{ic(CHECK,44,"#278566",3)}</div>
  <div data-t="6.35,99" style="font-size:24px;font-weight:800;letter-spacing:-.03em;margin-top:20px">Tu documento está firmado</div>
  <div data-t="6.5,99" style="font-size:14px;color:#5b6b85;margin-top:10px;line-height:1.5">La firma y la fotografía se registraron correctamente. Ya puedes cerrar esta ventana.</div></div></div>'''

JS = """
window.hook=function(t){
  $('ov').style.borderColor=t>=1.2?'#22C55E':'#3B82F6';
  $('docin').style.transform=`translateY(${-260*eInOut(seg(t,2.6,1.2))}px)`;
  $('sig').setAttribute('stroke-dashoffset',800*(1-eInOut(seg(t,4.5,1.0))));
};"""

SPEC = dict(
  name='contratos', css=CSS, js=JS, shell='empleado', nav='Inicio',
  heads=[
    dict(eyebrow='Firma digital', l1='Revisa.', l2='Firma. Listo.', ti=0.1, to=4.1),
    dict(eyebrow='Contratos', l1='Desde donde', l2='estés.', ti=4.3, to=5.9),
    dict(eyebrow='Con foto de evidencia', ec='em', l1='Firmado.', l2='Sin imprimir.', gc='emg', ti=6.05, to=7.1),
  ],
  screens=CAM+DOC+FIRMA+DONE,
  taps=[[1.85,'#b1'],[3.9,'#b2'],[5.65,'#b3']],
  push=[6.1],
  end=dict(eyebrow='Documentos digitales', lines=['Contratos','firmados','sin imprimir.'], sub='Firma con foto como evidencia.'),
  sfx=dict(clicks=[1.85,3.9,5.65], chimes=[1.2,6.2], whoosh=[2.2,4.2,6.0]),
)
