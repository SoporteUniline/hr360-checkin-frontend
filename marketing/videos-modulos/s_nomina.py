ICON_WALLET = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#2563EB" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/></svg>'

CSS = """
.ntit{display:flex;align-items:center;gap:8px;font-size:24px;font-weight:700;letter-spacing:-.02em}
.nsub{font-size:12.5px;color:var(--s500);margin-top:4px;line-height:1.4}
.ntabs{display:flex;gap:14px;border-bottom:1px solid var(--s200);margin-top:14px;font-size:12.5px;font-weight:600;color:var(--s500);white-space:nowrap}
.ntabs span{padding:8px 0}
.ntabs .on{color:var(--brand);border-bottom:2px solid var(--brand)}
.kp{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:14px}
.kp div{border:1px solid #E5E7EB;border-radius:12px;padding:10px 12px}
.kp small{display:block;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.05em;color:#6B7280}
.kp b{display:block;font-size:18px;font-weight:800;font-variant-numeric:tabular-nums;margin-top:2px}
.kp em{display:block;font-style:normal;font-size:10.5px;color:var(--s500)}
.chip{display:inline-flex;border-radius:999px;padding:2px 8px;font-size:11px;font-weight:600}
.c-bo{background:#F3F4F6;color:#374151}.c-pa{background:#FFFBEB;color:#92400E}.c-au{background:#ECFDF5;color:#047857}
.nrow{display:flex;align-items:center;justify-content:space-between;padding:10px 0;border-top:1px solid var(--s100);font-size:12.5px}
.nrow b{font-weight:600}
.dlg{position:absolute;left:0;right:0;bottom:0;background:#fff;border-radius:24px 24px 0 0;padding:20px 18px 22px;z-index:25;box-shadow:0 -20px 50px rgba(15,23,42,.18)}
.dim{position:absolute;inset:0;background:rgba(15,23,42,.4);z-index:24}
.fld{margin-top:12px}
.fld label{display:block;font-size:12px;font-weight:600;color:var(--s700);margin-bottom:5px}
.fld div{height:40px;border:1px solid var(--s300);border-radius:8px;display:flex;align-items:center;padding:0 12px;font-size:14px}
.row2{display:flex;gap:10px;margin-top:18px}
.row2>div{flex:1}
"""

LISTA = f'''
<div class="scr pad" data-s="0,2.85">
  <div style="display:flex;justify-content:space-between;align-items:flex-start">
    <div><div class="ntit">{ICON_WALLET}Nómina</div><div class="nsub">Calcula, revisa y autoriza el pago de tu equipo.</div></div>
  </div>
  <div class="ntabs"><span class="on">Nóminas</span><span>Bonos y descuentos</span><span>Préstamos</span></div>
  <div class="pbtn" id="nueva" style="margin-top:14px">+ Nueva nómina</div>
  <div class="kp">
    <div><small>Por autorizar</small><b>0</b></div>
    <div><small>En borrador</small><b>0</b></div>
    <div><small>Autorizadas</small><b>21</b></div>
    <div><small>Última autorizada</small><b style="color:var(--brand);font-size:14px">01/11 – 15/11</b></div>
  </div>
  <div class="card" style="margin-top:12px;padding:4px 12px">
    <div class="nrow" style="border:0"><span><b>01/11/2026 – 15/11/2026</b><br><span class="muted" style="font-size:11px">Quincenal · 12 personas</span></span><span style="text-align:right"><b class="tnum">$98,430.00</b><br><span class="chip c-au">Autorizada</span></span></div>
    <div class="nrow"><span><b>16/10/2026 – 31/10/2026</b><br><span class="muted" style="font-size:11px">Quincenal · 12 personas</span></span><span style="text-align:right"><b class="tnum">$97,915.50</b><br><span class="chip c-au">Autorizada</span></span></div>
  </div>
  <div class="dim" data-t="1.25,2.6" data-a="fade"></div>
  <div class="dlg" data-t="1.25,2.6" data-a="sheet">
    <div style="font-size:18px;font-weight:700">Nueva nómina</div>
    <div class="fld"><label>Periodicidad</label><div>Quincenal</div></div>
    <div class="row2"><div class="fld" style="margin:0"><label>Del</label><div>16/11/2026</div></div><div class="fld" style="margin:0"><label>Al</label><div>30/11/2026</div></div></div>
    <div class="row2"><div class="obtn" style="border-color:var(--s300);color:var(--s700)">Cancelar</div><div class="pbtn" id="crear"><span id="crearT">Crear y calcular</span></div></div>
  </div>
</div>'''

DETALLE = '''
<div class="scr pad" data-s="2.85,99">
  <div style="font-size:12.5px;color:var(--s500);font-weight:600">← Nóminas</div>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-top:6px;gap:8px">
    <div><div style="font-size:19px;font-weight:700;letter-spacing:-.02em;line-height:1.25">Nómina del 16/11/2026<br>al 30/11/2026</div><div class="nsub">Quincenal · Creó Ana López</div></div>
    <span class="chip c-bo" id="est">Borrador</span>
  </div>
  <div class="kp">
    <div><small>Personas</small><b data-count="12" data-ct="3.2,0.6">0</b><em>sin avisos</em></div>
    <div><small>Neto a pagar</small><b style="color:#2c56e8" data-count="98430" data-ct="3.3,1.6" data-fmt="money">$0.00</b></div>
    <div><small>Faltas</small><b style="color:#B91C1C" data-count="2" data-ct="3.5,0.6">0</b></div>
    <div><small>Horas extra</small><b><span data-count="6" data-ct="3.6,0.8">0</span> h</b></div>
  </div>
  <div class="card" style="margin-top:12px;padding:4px 12px">
    <div class="nrow" style="border:0" data-t="3.9,99"><span><b>María Pérez</b><br><span class="muted" style="font-size:11px">Cajera · 15 / 15 días</span></span><b class="tnum">$6,842.50</b></div>
    <div class="nrow" data-t="4.05,99"><span><b>Jorge Ramírez</b><br><span class="muted" style="font-size:11px">Almacén · 2 h extra</span></span><b class="tnum">$8,115.00</b></div>
    <div class="nrow" data-t="4.2,99"><span><b>Lucía Gómez</b><br><span class="muted" style="font-size:11px">Ventas · 1 falta</span></span><b class="tnum">$7,020.00</b></div>
  </div>
  <div class="pbtn" id="autorizar" style="margin-top:14px" data-t="4.5,99">Autorizar y enviar recibos</div>
  <div class="dim" data-t="5.75,6.55" data-a="fade"></div>
  <div class="dlg" data-t="5.75,6.55" data-a="sheet">
    <div style="font-size:18px;font-weight:700">Autorizar la nómina</div>
    <div class="nsub" style="font-size:13.5px;margin-top:8px">Se envía a cada persona su recibo en PDF por correo para firmarlo. Neto total: <b style="color:var(--ink)">$98,430.00</b></div>
    <div class="row2"><div class="obtn" style="border-color:var(--s300);color:var(--s700)">Volver</div><div class="pbtn" id="ok">Autorizar</div></div>
  </div>
  <div class="toast" data-t="6.6,99" data-a="toast"><span style="width:36px;height:36px;border-radius:50%;background:var(--em50);display:grid;place-items:center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span style="font-size:14px;font-weight:600">Nómina autorizada. Enviando recibos…</span></div>
</div>'''

JS = """
window.hook=function(t){
  $('crearT').textContent=t>=2.35&&t<2.85?'Calculando…':'Crear y calcular';
  const e=$('est'); if(t>=6.55){e.className='chip c-au';e.textContent='Autorizada'} else {e.className='chip c-bo';e.textContent='Borrador'}
};"""

SPEC = dict(
  name='nomina', css=CSS, js=JS,
  heads=[
    dict(eyebrow='Nómina', l1='Nómina en', l2='minutos.', ti=0.1, to=2.85),
    dict(eyebrow='Cálculo automático', l1='Con la', l2='asistencia real.', ti=3.1, to=5.6),
    dict(eyebrow='Autoriza y listo', ec='em', l1='Autoriza.', l2='Recibos enviados.', gc='emg', ti=5.8, to=7.1),
  ],
  screens=LISTA+DETALLE,
  taps=[[1.1,'#nueva'],[2.3,'#crear'],[5.6,'#autorizar'],[6.45,'#ok']],
  push=[2.9,6.6],
  end=dict(eyebrow='Nómina Adamia', lines=['Tu nómina,','sin hojas','de cálculo.'], sub='Faltas, retardos y horas extra, ya incluidos.'),
  sfx=dict(clicks=[1.1,2.3,5.6,6.45], chimes=[6.6], whoosh=[2.85], ticks=[3.3,1.6]),
)
