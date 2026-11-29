from dcommon import *

CSS2 = """
.ev{display:grid;grid-template-columns:1.2fr 1fr;gap:12px;margin-top:14px}
.box{border:1px solid #E2E8F0;border-radius:12px;padding:12px 14px;background:#fff}
.pr{display:grid;grid-template-columns:1.6fr .6fr 1.3fr;align-items:center;gap:8px;padding:9px 0;border-bottom:1px solid #F1F5F9;font-size:12.5px}
.cb{display:grid;grid-template-columns:150px 1fr 36px;gap:10px;align-items:center;font-size:12.5px;padding:5px 0}
.cbar{height:10px;border-radius:6px;background:#E2E8F0;overflow:hidden}.cbar i{display:block;height:100%;border-radius:6px;background:#2563EB}
"""
def pr(i,c,n,p,s,band,cls,t): return f'<div class="pr" data-t="{t},99">{pp(i,c,n,p)}<b style="font-size:16px">{s}</b><span><span class="ch2 {cls}">{band}</span></span></div>'
def cb(n,v,t): return f'<div class="cb"><span>{n}</span><div class="cbar"><i data-w="{v*20}" data-wt="{t},1.0"></i></div><b>{v}</b></div>'

TXT_F = "Comunica las metas con claridad y da seguimiento semanal. Su equipo destaca su apoyo en temporada alta."
TXT_O = "Delegar más decisiones al equipo y documentar procesos del almacén."

SCR = f'''
<div class="scr" data-s="0,99">
  {header("Resultados · Evaluación anual 2026","Campaña 360° · 42 personas · cerrada el 20 nov",'<span class="btno">Exportar</span>')}
  <div style="display:flex;gap:10px;margin-top:12px" data-t="0.3,99"><span class="ch2 c-bl">Jefe 40%</span><span class="ch2 c-bl">Colaboradores 25%</span><span class="ch2 c-bl">Pares 25%</span><span class="ch2 c-bl">Autoevaluación 10%</span></div>
  <div class="ev">
    <div class="box"><b style="font-size:13.5px">Resultados por persona</b>
      {pr("CR","#0ea5e9","Carlos Ruiz","Supervisor de Almacén","4.3","Buen desempeño","c-em",0.5)}
      {pr("AM","#2563eb","Ana Martínez","Ventas","4.6","Buen desempeño","c-em",0.65)}
      {pr("LG","#7c3aed","Lucía Gómez","Oficina","3.7","En progreso","c-am",0.8)}
      {pr("JR","#ca8a04","Jorge Ramírez","Almacén","3.4","En progreso","c-am",0.95)}
      {pr("PC","#e11d48","Paola Cruz","Cajera","2.8","Requiere seguimiento","c-rd",1.1)}
    </div>
    <div class="box"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13.5px">Carlos Ruiz · Resultados por categoría</b><b style="font-size:22px" data-count="4.3" data-ct="1.2,1.0" data-fmt="dec1">0.0</b></div>
      {cb("Liderazgo",4.5,1.3)}{cb("Comunicación",4.2,1.4)}{cb("Resultados",4.0,1.5)}{cb("Trabajo en equipo",4.4,1.6)}
      <div style="margin-top:12px;border:1px solid #DDD6FE;background:#FAF5FF;border-radius:10px;padding:10px 12px">
        <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:13px;color:#5B21B6">✨ Resumen 360°</b><span class="btnp" id="res" style="height:28px;background:#7C3AED">Resumir con IA</span></div>
        <div style="font-size:12px;margin-top:8px"><b style="color:#166534">Fortalezas</b><div id="tf" style="min-height:34px;color:#334155"></div><b style="color:#92400E">Oportunidades</b><div id="to" style="min-height:18px;color:#334155"></div></div>
      </div>
    </div>
  </div>
</div>'''

JS = f"""
const TF={TXT_F!r}, TO={TXT_O!r};
window.hook=function(t){{
  $('tf').textContent=TF.slice(0,Math.floor(TF.length*clamp((t-3.6)/1.3)));
  $('to').textContent=TO.slice(0,Math.floor(TO.length*clamp((t-4.9)/0.9)));
}};"""

SPEC = dict(
  name='evaluacion-desk', fmt='desk', dur=15, css=CSS+CSS2, js=JS, url='/panel/evaluaciones', side=("Evaluación de desempeño","Resultados"),
  heads=[
    dict(eyebrow='Evaluación de desempeño', l1='Evaluaciones', l2='360° reales.', ti=0.1, to=3.2),
    dict(eyebrow='Adamia AI', ec='pu', l1='La IA resume', l2='por ti.', gc='pug', ti=3.4, to=5.6),
    dict(eyebrow='Decisiones claras', ec='em', l1='Sabes a quién', l2='impulsar.', gc='emg', ti=5.8, to=7.1),
  ],
  screens=SCR, taps=[[3.35,'#res']], push=[], zoom=[[3.4,6.7,80,70,1.35]], confetti=[],
  end=dict(eyebrow='Evaluación de desempeño', lines=['Evaluaciones','360° sin','Excel.'], sub='Campañas, objetivos y resúmenes con IA.'),
  sfx=dict(clicks=[3.35], chimes=[5.8], ticks=[3.6,2.2]),
)
