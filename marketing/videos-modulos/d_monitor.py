CSS = """
.seg2{display:flex;border:1px solid #E5E7EB;border-radius:11px;padding:2px;background:#fff;font-size:12.5px;font-weight:600}
.seg2 span{padding:6px 12px;border-radius:9px;color:#4b5270}.seg2 .on{background:#2563EB;color:#fff}
.kc7{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-top:16px}
.kc7 div{border:1px solid #E2E8F0;border-radius:14px;padding:9px 11px;background:#fff}
.kc7 small{display:block;font-size:11.5px;font-weight:600}
.kc7 b{display:block;font-size:24px;font-weight:700;color:#0F172A;line-height:1.2}
.kc7 em{display:block;font-style:normal;font-size:10.5px;color:#475569}
.kc7 .al{border-color:#FCA5A5;background:#FEF2F2}
.tb{margin-top:12px;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden}
.th,.tr{display:grid;grid-template-columns:2.1fr 1.4fr .9fr 2.4fr 1.5fr;align-items:center;padding:0 14px}
.th{height:34px;font-size:11px;font-weight:600;color:#475569;text-transform:uppercase;letter-spacing:.03em;border-bottom:1px solid #E2E8F0}
.gb{height:30px;background:#F8FAFC;display:flex;align-items:center;gap:8px;padding:0 14px;font-size:12px;font-weight:600;color:#334155;border-bottom:1px solid #F1F5F9}
.gb i{width:8px;height:8px;border-radius:50%}
.tr{height:50px;border-bottom:1px solid #F1F5F9;font-size:12.5px}
.pp{display:flex;align-items:center;gap:9px}.pp span{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;color:#fff}
.pp b{display:block;font-weight:600}.pp small{display:block;font-size:11px;color:#64748B}
.ch2{display:inline-flex;border-radius:999px;padding:2px 9px;font-size:11px;font-weight:600;margin-right:4px}
.c-rd{background:#FEE2E2;color:#991B1B}.c-gr{background:#DCFCE7;color:#166534}.c-or{background:#FFEDD5;color:#9A3412}.c-vi{background:#EDE9FE;color:#5B21B6}.c-bl{background:#DBEAFE;color:#1E40AF}.c-ye{background:#FEF9C3;color:#854D0E}
.jb{height:6px;border-radius:6px;background:#E2E8F0;overflow:hidden;width:110px}.jb i{display:block;height:100%;background:#2563EB}
"""

def row(ini, col, nom, area, hor, ent, chips, jor, t, w=0):
    j = f'<div><div style="font-size:11px;color:#475569">{jor}</div><div class="jb"><i data-w="{w}" data-wt="{t+0.2},1.2"></i></div></div>' if jor else '<div></div>'
    return (f'<div class="tr" data-t="{t},99"><div class="pp"><span style="background:{col}">{ini}</span><div><b>{nom}</b><small>{area}</small></div></div>'
            f'<div style="color:#334155">{hor}</div><div class="tnum">{ent}</div><div>{chips}</div>{j}</div>')

SCR = f'''
<div class="scr" data-s="0,99">
  <div style="display:flex;justify-content:space-between;align-items:flex-end">
    <div><div class="ptitle">Monitor</div><div class="pdesc">jueves 26 de noviembre · <span id="hora">10:42</span> a.m. · se actualiza solo</div></div>
    <div style="display:flex;gap:10px;align-items:center"><div class="seg2"><span class="on">Tabla</span><span>Línea del día</span></div><span style="font-size:12.5px;font-weight:600;color:#2563EB">Ver historial en Asistencias →</span></div>
  </div>
  <div class="kc7">
    <div><small style="color:#1D4ED8">Trabajando</small><b data-count="18" data-ct="0.4,1.2">0</b><em>2 en hora extra</em></div>
    <div><small style="color:#854D0E">En comida</small><b data-count="3" data-ct="0.5,1.0">0</b><em>nadie se ha pasado</em></div>
    <div><small style="color:#334155">Ya salieron</small><b data-count="1" data-ct="0.6,0.8">0</b><em>1 salió antes</em></div>
    <div><small style="color:#334155">Por entrar</small><b data-count="4" data-ct="0.6,0.9">0</b><em>el próximo a las 2:00 p.m.</em></div>
    <div class="al" id="nhl"><small style="color:#B91C1C">No han llegado</small><b id="nh">1</b><em>ya pasó su hora</em></div>
    <div><small style="color:#9A3412">Llegaron tarde</small><b data-count="2" data-ct="0.7,0.8">0</b><em>0 con permiso</em></div>
    <div><small style="color:#6D28D9">Con permiso / día</small><b data-count="3" data-ct="0.8,0.8">0</b><em>1 por horas · 2 de día</em></div>
  </div>
  <div style="display:flex;gap:10px;align-items:center;margin-top:12px;font-size:12.5px;color:#475569"><span style="width:240px;height:32px;border:1px solid #E5E7EB;border-radius:8px;display:flex;align-items:center;padding:0 10px;color:#9CA3AF">Buscar persona…</span><span style="height:32px;border:1px solid #E5E7EB;border-radius:8px;display:flex;align-items:center;padding:0 10px">Todas las áreas ⌄</span>32 personas hoy<span style="margin-left:auto;font-size:11.5px">Toca una persona para abrir su reloj del día</span></div>
  <div class="tb">
    <div class="th"><span>Persona</span><span>Horario</span><span>Entrada</span><span>Qué pasa</span><span>Jornada</span></div>
    <div class="gb"><i style="background:#DC2626"></i>Requiere atención · <span id="ra">1</span></div>
    <div id="laura">{row("LM","#e11d48","Laura Méndez","Ventas","9:00 a.m.–6:00 p.m.",'<span id="lent">—</span>','<span class="ch2 c-rd" id="lch">No ha llegado · debía entrar hace 25 min</span>',"",0.9)}</div>
    <div class="gb"><i style="background:#7C3AED"></i>Saldrán tarde / hora extra · 1</div>
    {row("AT","#7c3aed","Ana Torres","Producción","6:00 a.m.–2:00 p.m.","5:55 a.m.",'<span class="ch2 c-vi">En hora extra desde 2:00 p.m.</span>',"8 h 47 min de 8 h",1.1,100)}
    <div class="gb"><i style="background:#2563EB"></i>En jornada · 18</div>
    {row("CR","#0ea5e9","Carlos Ruiz","Almacén","7:00 a.m.–3:00 p.m.",'<span style="color:#C2410C">7:18 a.m.</span>','<span class="ch2 c-gr">A tiempo</span><span class="ch2 c-or">Llegó tarde +18 min</span>',"3 h 24 min de 8 h",1.3,42)}
    {row("JP","#2563eb","Jorge Pérez","Ruta Norte","8:00 a.m.–5:00 p.m.","7:56 a.m.",'<span class="ch2 c-gr">A tiempo</span><span class="ch2 c-bl">Dentro de la geocerca</span>',"2 h 46 min de 8 h",1.45,35)}
    {row("SG","#0d9488","Sofía Gómez","Oficina","9:00 a.m.–6:00 p.m.","8:52 a.m.",'<span class="ch2 c-gr">A tiempo</span>',"1 h 50 min de 8 h",1.6,23)}
    <div class="gb"><i style="background:#CA8A04"></i>En comida · 3</div>
    {row("MV","#ca8a04","Mario Vega","Almacén","7:00 a.m.–3:00 p.m.","6:58 a.m.",'<span class="ch2 c-ye">En comida · 22 min de 60</span>',"3 h 20 min de 8 h",1.75,41)}
  </div>
  <div class="toast" data-t="4.45,99" data-a="toast" style="left:auto;right:22px;bottom:22px;width:380px"><span style="width:36px;height:36px;border-radius:50%;background:#DCFCE7;display:grid;place-items:center;flex:none"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span style="font-size:13.5px;font-weight:600">Laura Méndez checó entrada · 10:43 a.m.<br><span style="font-weight:500;color:#64748B;font-size:12px">Rostro verificado · Dentro de la geocerca</span></span></div>
</div>'''

JS = """
window.hook=function(t){
  const ok=t>=4.4;
  $('nh').textContent=ok?0:1; $('nhl').className=ok?'':'al'; $('ra').textContent=ok?0:1;
  $('lch').className='ch2 '+(ok?'c-or':'c-rd'); $('lch').textContent=ok?'Llegó tarde +43 min':'No ha llegado · debía entrar hace 25 min';
  $('lent').textContent=ok?'10:43 a.m.':'—'; $('lent').style.color=ok?'#C2410C':'';
  $('hora').textContent=t<4.4?'10:42':'10:43';
};"""

SPEC = dict(
  name='monitor-desk', fmt='desk', dur=15, css=CSS, js=JS, url='/panel/monitor', side=("Control de tiempo","Monitor"),
  heads=[
    dict(eyebrow='Monitor en vivo', l1='Toda tu', l2='operación, en vivo.', ti=0.1, to=3.0),
    dict(eyebrow='Al momento', l1='Quién llegó,', l2='quién no.', ti=3.2, to=5.4),
    dict(eyebrow='Se actualiza solo', ec='em', l1='Sin llamar', l2='a nadie.', gc='emg', ti=5.6, to=7.1),
  ],
  screens=SCR, taps=[], push=[], confetti=[], zoom=[[3.4,6.6,62,22,1.55]],
  end=dict(eyebrow='Monitor en vivo', lines=['Tu equipo,','en una','pantalla.'], sub='Quién trabaja, quién falta y quién pide atención.'),
  sfx=dict(chimes=[4.45], ticks=[0.4,1.2]),
)
