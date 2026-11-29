from icons import *

CSS = """
.rt{font-size:28px;font-weight:700;letter-spacing:-.025em}
.rc{border:1px solid var(--s200);border-radius:16px;padding:14px;margin-top:10px;background:#fff}
.rc .top{display:flex;justify-content:space-between;align-items:flex-start}
.rc .per{font-size:13.5px;font-weight:600}
.rc .net{font-size:22px;font-weight:700;color:#1D4ED8;margin-top:4px}
.rc .det{font-size:11px;color:var(--s500);margin-top:2px}
.pill{border-radius:999px;padding:3px 9px;font-size:10.5px;font-weight:500}
.p-ok{background:#DCFCE7;color:#166534}.p-pf{background:#FEF3C7;color:#92400E}
.rbtns{display:flex;gap:8px;margin-top:12px}
.rbtns div{flex:1;height:42px;border-radius:12px;display:flex;align-items:center;justify-content:center;gap:6px;font-size:13px;font-weight:600}
.vr{border:1px solid var(--s300);color:var(--ink)}
.fm{background:#2563EB;color:#fff}
.fh{position:absolute;top:46px;left:0;right:0;height:46px;background:#fff;border-bottom:1px solid #e3e8f2;display:flex;align-items:center;gap:8px;padding:0 16px;font-size:14px;font-weight:600;color:#19243b;z-index:6}
.fs{background:#f5f7fb;color:#19243b}
.ey2{font-size:10.5px;font-weight:700;letter-spacing:.12em;color:#5b6b85}
.sigbox{margin-top:10px;height:170px;border:1.5px solid #c8d6ec;border-radius:14px;background:#fff;position:relative}
.chk{display:flex;gap:10px;align-items:flex-start;margin-top:12px;font-size:12px;color:#3c4a63;line-height:1.4}
.chk i{width:18px;height:18px;border-radius:5px;border:1.5px solid #9fb0cc;flex:none;display:grid;place-items:center;margin-top:1px}
.fbtn{margin-top:14px;height:46px;border-radius:9px;background:#2563eb;color:#fff;font-size:14.5px;font-weight:600;display:flex;align-items:center;justify-content:center}
"""

LISTA = f'''
<div class="scr pad" data-s="0,3.0">
  <div class="rt">Mis recibos de pago</div>
  <div class="rc" data-t="0.4,99"><div class="top"><div><div class="per">Del 16/11/2026 al 30/11/2026</div><div class="net">$6,842.50</div><div class="det">Transferencia $6,842.50 · Efectivo $0.00</div></div><span class="pill p-pf">Por firmar</span></div>
    <div class="rbtns"><div class="vr">{ic(FILE,16)}Ver recibo</div><div class="fm" id="firmar">Firmar</div></div></div>
  <div class="rc" data-t="0.55,99"><div class="top"><div><div class="per">Del 01/11/2026 al 15/11/2026</div><div class="net">$6,842.50</div><div class="det">Transferencia $6,842.50 · Efectivo $0.00</div></div><span class="pill p-ok">Firmado</span></div>
    <div class="rbtns"><div class="vr">{ic(FILE,16)}Ver recibo</div></div></div>
  <div class="rc" data-t="0.7,99"><div class="top"><div><div class="per">Del 16/10/2026 al 31/10/2026</div><div class="net">$7,120.00</div><div class="det">Transferencia $5,000.00 · Efectivo $2,120.00</div></div><span class="pill p-ok">Firmado</span></div></div>
  <div style="font-size:11px;color:var(--s500);margin-top:12px">Tus recibos de pago no son comprobantes fiscales (CFDI).</div>
</div>'''

FIRMA = f'''
<div class="scr fs" data-s="3.0,6.0" style="top:46px;bottom:0;z-index:25">
  <div class="fh" style="top:0">{ic(LOCK,18,"#19243b")}Firma de documentos</div>
  <div style="padding:60px 18px 0">
    <div class="ey2">PASO 3 DE 3</div>
    <div style="font-size:24px;font-weight:800;letter-spacing:-.03em;margin-top:6px">Tu firma, el último paso</div>
    <div style="margin-top:12px;background:#fff;border:1px solid #e3e8f2;border-radius:12px;padding:12px;display:flex;justify-content:space-between;align-items:center">
      <div><div class="ey2" style="font-size:9.5px">VAS A FIRMAR</div><div style="font-size:13.5px;font-weight:700;margin-top:3px">Recibo de pago · 16/11 al 30/11</div></div>
      <span style="font-size:12px;font-weight:600;color:#2563eb;border:1px solid #c8d6ec;border-radius:8px;padding:6px 10px">Revisar</span></div>
    <div style="display:flex;justify-content:space-between;margin-top:14px;font-size:13px;font-weight:700">Tu firma<span style="color:#5b6b85;font-weight:600">Borrar</span></div>
    <div class="sigbox"><svg width="352" height="170" viewBox="0 0 352 170" style="position:absolute;inset:0"><path id="sig" d="M40 112 C60 60 80 52 86 80 C92 108 70 130 64 116 C58 100 100 70 116 96 C126 112 132 86 146 84 C160 82 150 120 168 110 C186 100 190 70 204 80 C218 90 206 118 224 112 C246 104 252 78 270 88 C288 98 280 122 312 100" fill="none" stroke="#0f1f45" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="900" stroke-dashoffset="900"/></svg></div>
    <div class="chk"><i id="cbx"></i>Revisé el documento, la firma es mía y autorizo una foto como evidencia (se toma al firmar).</div>
    <div class="fbtn" id="fdoc">Firmar documento</div>
  </div>
</div>
<div class="scr fs" data-s="6.0,99" style="top:46px;bottom:0;z-index:26">
  <div class="fh" style="top:0">{ic(LOCK,18,"#19243b")}Firma de documentos</div>
  <div style="padding:120px 26px 0;text-align:center">
    <div data-t="6.2,99" data-a="pop" style="width:84px;height:84px;border-radius:50%;background:#e3eee9;margin:0 auto;display:grid;place-items:center">{ic(CHECK,44,"#278566",3)}</div>
    <div data-t="6.35,99" style="font-size:24px;font-weight:800;letter-spacing:-.03em;margin-top:20px">Tu documento está firmado</div>
    <div data-t="6.5,99" style="font-size:14px;color:#5b6b85;margin-top:10px;line-height:1.5">La firma y la fotografía se registraron correctamente. Ya puedes cerrar esta ventana.</div>
  </div>
</div>'''

JS = """
window.hook=function(t){
  $('sig').setAttribute('stroke-dashoffset',900*(1-eInOut(seg(t,3.5,1.4))));
  const c=$('cbx'); const on=t>=5.05; c.style.background=on?'#2563eb':'#fff'; c.style.borderColor=on?'#2563eb':'#9fb0cc';
  c.innerHTML=on?'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>':'';
};"""

SPEC = dict(
  name='recibos', css=CSS, js=JS, shell='empleado', nav='Mi espacio',
  heads=[
    dict(eyebrow='Recibos de nómina', l1='Tu recibo,', l2='en tu celular.', ti=0.1, to=2.9),
    dict(eyebrow='Firma digital', l1='Fírmalo', l2='con tu dedo.', ti=3.1, to=5.85),
    dict(eyebrow='Listo', ec='em', l1='Firmado.', l2='Sin imprimir.', gc='emg', ti=6.05, to=7.1),
  ],
  screens=LISTA+FIRMA,
  taps=[[2.6,'#firmar'],[5.0,'#cbx'],[5.6,'#fdoc']],
  push=[6.1],
  end=dict(eyebrow='Recibos de pago', lines=['Recibos','firmados','sin papel.'], sub='Tu equipo los firma desde su celular.'),
  sfx=dict(clicks=[2.6,5.0,5.6], chimes=[6.2], whoosh=[3.0,6.0]),
)
