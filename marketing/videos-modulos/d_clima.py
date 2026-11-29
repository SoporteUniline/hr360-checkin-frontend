from dcommon import *

CSS2 = """
.cg{display:grid;grid-template-columns:1.2fr 1fr 1fr 1.2fr;gap:10px;margin-top:14px}
.cg>div{border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;background:#fff}
.cg small{display:block;font-size:11px;font-weight:600;color:#64748B;text-transform:uppercase;letter-spacing:.04em}
.sb3{display:flex;height:10px;border-radius:6px;overflow:hidden;margin-top:8px}
.dim{display:grid;grid-template-columns:130px 1fr 40px;align-items:center;gap:10px;font-size:12.5px;padding:5px 0}
.dbar{height:10px;border-radius:6px;background:#F1F5F9;overflow:hidden}.dbar i{display:block;height:100%;border-radius:6px}
.sug{border:1px solid #E2E8F0;border-radius:10px;padding:10px 12px;font-size:12.5px;display:flex;gap:10px;align-items:flex-start;margin-top:8px;background:#fff}
.sug .add{margin-left:auto;font-weight:600;color:#2563EB;white-space:nowrap}
"""
def dim(n,v,t):
    col = "#16A34A" if v>=70 else ("#F59E0B" if v>=55 else "#DC2626")
    return f'<div class="dim"><span>{n}</span><div class="dbar"><i style="background:{col}" data-w="{v}" data-wt="{t},1.0"></i></div><b>{v}</b></div>'

SCR = f'''
<div class="scr" data-s="0,99">
  {header("Clima laboral · Medición de noviembre","Cerrada · respuestas anónimas",'<span class="btno">Descargar informe PDF</span>')}
  <div class="cg">
    <div><small>% favorable</small><div style="font-size:26px;font-weight:800"><span data-count="71" data-ct="0.4,1.2">0</span>%</div><div class="sb3"><i style="width:71%;background:#16A34A"></i><i style="width:17%;background:#CBD5E1"></i><i style="width:12%;background:#DC2626"></i></div><div style="font-size:11px;color:#64748B;margin-top:4px">Promedio 7.4 de 10</div></div>
    <div><small>eNPS</small><div style="font-size:26px;font-weight:800">+<span data-count="24" data-ct="0.5,1.1">0</span></div><div class="sb3"><i style="width:18%;background:#DC2626"></i><i style="width:40%;background:#CBD5E1"></i><i style="width:42%;background:#16A34A"></i></div></div>
    <div style="display:flex;gap:12px;align-items:center"><svg width="70" height="70" viewBox="0 0 120 120" style="transform:rotate(-90deg)"><circle cx="60" cy="60" r="50" fill="none" stroke="#E2E8F0" stroke-width="12"/><circle id="arc" cx="60" cy="60" r="50" fill="none" stroke="#2563EB" stroke-width="12" stroke-linecap="round" stroke-dasharray="314.16" stroke-dashoffset="314.16"/></svg><div><small>Participación</small><div style="font-size:22px;font-weight:800"><span data-count="86" data-ct="0.6,1.2">0</span>%</div><div style="font-size:11px;color:#64748B">37 de 43 · Muy buena</div></div></div>
    <div><small>NOM-035 · riesgo psicosocial</small><div style="display:flex;gap:4px;margin-top:8px">{''.join(f'<span class="ch2" style="background:{b};color:{c};opacity:{1 if n=="Medio" else .45}">{n}</span>' for n,b,c in [("Nulo","#E0F2FE","#075985"),("Bajo","#DCFCE7","#166534"),("Medio","#FEF3C7","#78350F"),("Alto","#FFEDD5","#7C2D12"),("Muy alto","#FEE2E2","#991B1B")])}</div><div style="font-size:11.5px;color:#475569;margin-top:6px">1 dominio en alto · Carga de trabajo</div></div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:12px">
    <div style="border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px"><b style="font-size:13.5px">Por dimensión</b>{dim("Liderazgo",82,1.0)}{dim("Ambiente",78,1.1)}{dim("Crecimiento",66,1.2)}{dim("Comunicación",61,1.3)}{dim("Carga de trabajo",52,1.4)}{dim("Reconocimiento",44,1.5)}</div>
    <div style="border:1px solid #DDD6FE;background:#FAF5FF;border-radius:12px;padding:12px 14px"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13.5px;color:#5B21B6">✨ Plan de acción sugerido</b><span class="btnp" id="prop" style="background:#7C3AED;height:30px"><span id="propT">Proponer plan</span></span></div>
      <div class="sug" data-t="3.9,99" data-a="toast"><span>🏆</span><span>Reconocer cada mes a una persona por área frente a su equipo.<br><small style="color:#64748B">Por qué: Reconocimiento salió en 44.</small></span><span class="add" id="a1">+ Agregar al plan</span></div>
      <div class="sug" data-t="4.15,99" data-a="toast"><span>⚖️</span><span>Revisar cargas de trabajo en Almacén y redistribuir turnos.<br><small style="color:#64748B">Por qué: Carga de trabajo en alto (NOM-035).</small></span><span class="add">+ Agregar al plan</span></div>
      <div class="sug" data-t="4.4,99" data-a="toast"><span>💬</span><span>Junta 1:1 mensual de cada jefe con su equipo.<br><small style="color:#64748B">Por qué: Comunicación salió en 61.</small></span><span class="add">+ Agregar al plan</span></div>
    </div>
  </div>
</div>'''

JS = """
window.hook=function(t){
  $('arc').setAttribute('stroke-dashoffset',314.16*(1-0.86*eInOut(seg(t,0.6,1.2))));
  $('propT').textContent=t>=3.2&&t<3.9?'Pensando…':(t>=3.9?'Volver a proponer':'Proponer plan');
  $('a1').textContent=t>=5.7?'✓ Ya está en el plan':'+ Agregar al plan'; $('a1').style.color=t>=5.7?'#16A34A':'#2563EB';
};"""

SPEC = dict(
  name='clima-desk', fmt='desk', dur=15, css=CSS+CSS2, js=JS, url='/panel/clima', side=("Clima y NOM-035","Resultados"),
  heads=[
    dict(eyebrow='Clima laboral', l1='Mide el clima', l2='de tu equipo.', ti=0.1, to=3.0),
    dict(eyebrow='Adamia AI', ec='pu', l1='La IA te dice', l2='qué hacer.', gc='pug', ti=3.2, to=5.5),
    dict(eyebrow='NOM-035', ec='em', l1='Cumple la', l2='NOM-035.', gc='emg', ti=5.7, to=7.1),
  ],
  screens=SCR, taps=[[3.1,'#prop'],[5.6,'#a1']], push=[], zoom=[[3.4,6.8,75,62,1.3]], confetti=[],
  end=dict(eyebrow='Clima laboral con IA', lines=['Escucha a','tu equipo','y actúa.'], sub='Encuestas anónimas, NOM-035 y plan de acción con IA.'),
  sfx=dict(clicks=[3.1,5.6], chimes=[3.9,5.7], ticks=[0.4,1.2]),
)
