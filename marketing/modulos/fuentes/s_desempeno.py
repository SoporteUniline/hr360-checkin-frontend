from icons import *

CSS = """
.evt{display:flex;gap:14px;border-bottom:1px solid var(--s200);font-size:12px;font-weight:600;color:#64748b;white-space:nowrap}
.evt span{padding:8px 0}.evt .on{color:#2563eb;border-bottom:2px solid #2563eb}
.evc{border:1px solid #e2e8f0;border-radius:14px;padding:12px;margin-top:10px;background:#fff}
.prog{height:6px;border-radius:6px;background:#e2e8f0;overflow:hidden;margin-top:6px}
.prog i{display:block;height:100%;background:#2563eb;border-radius:6px}
.scale{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-top:10px}
.scale div{border:1.5px solid #e2e8f0;border-radius:10px;padding:7px 2px;text-align:center;font-size:9.5px;color:#475569;font-weight:600}
.scale b{display:block;font-size:16px;color:#0f172a;margin-bottom:2px}
.scale .sel{border-color:#2563eb;background:#eff6ff;color:#2563eb}.scale .sel b{color:#2563eb}
.ai{border:1px solid #ddd6fe;background:#faf5ff;border-radius:14px;padding:12px;margin-top:10px}
.aib{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 12px;border-radius:8px;background:#7c3aed;color:#fff;font-size:12.5px;font-weight:600;margin-top:8px}
.ta{border:1px solid #cbd5e1;border-radius:10px;padding:9px 10px;font-size:12px;line-height:1.45;min-height:74px;margin-top:8px;background:#fff;color:#0f172a}
.score{display:flex;align-items:center;gap:14px}
.score .n{font-size:52px;font-weight:800;letter-spacing:-.04em;color:#0f172a}
.cat{margin-top:12px}
.cat .r{display:flex;justify-content:space-between;font-size:12.5px;font-weight:600}
.cbar{height:8px;border-radius:8px;background:#e2e8f0;overflow:hidden;margin-top:5px}
.cbar i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#2563eb,#7c3aed)}
"""

RESP = f'''
<div class="scr pad" data-s="0,5.3">
  <div class="evt"><span class="on">Por responder</span><span>Mis resultados</span><span>Objetivos</span><span>1:1</span></div>
  <div style="font-size:21px;font-weight:700;letter-spacing:-.02em;margin-top:12px">Evaluar a Carlos Ruiz</div>
  <div style="display:flex;align-items:center;gap:8px;margin-top:4px"><span style="font-size:12px;color:var(--s500)">Evaluación anual 2026</span><span class="badge b-bl">Descendente · Jefe</span></div>
  <div class="evc"><div style="font-size:11.5px;color:var(--s500)"><span id="resp">3</span> de 12 preguntas respondidas</div><div class="prog"><i id="pg" style="width:25%"></i></div></div>
  <div class="evc">
    <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:14px">1. Liderazgo</b><span class="badge b-sl">25%</span></div>
    <div style="font-size:12.5px;margin-top:8px;font-weight:600">Comunica con claridad las metas del equipo <span style="color:#dc2626">*</span></div>
    <div class="scale"><div><b>1</b>Muy bajo</div><div><b>2</b>Bajo</div><div><b>3</b>Moderado</div><div id="s4"><b>4</b>Alto</div><div><b>5</b>Muy alto</div></div>
  </div>
  <div class="ai" data-t="2.4,99">
    <div style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:700;color:#6d28d9">{ic(SPARK,16,"#7c3aed")}Borrador con Adamia AI</div>
    <div class="aib" id="prep">{ic(SPARK,14,"#fff")}Preparar borrador</div>
    <div class="ta" id="txt"></div>
  </div>
</div>'''

RES = f'''
<div class="scr pad" data-s="5.3,99">
  <div class="evt"><span>Por responder</span><span class="on">Mis resultados</span><span>Objetivos</span><span>1:1</span></div>
  <div class="evc" style="margin-top:12px">
    <div style="font-size:12px;color:var(--s500);font-weight:600">Evaluación anual 2026 · Resultado general</div>
    <div class="score"><span class="n" data-count="4.3" data-ct="5.5,0.9" data-fmt="dec1">0.0</span><span class="badge b-em" style="font-size:12px;padding:5px 10px">Buen desempeño</span></div>
  </div>
  <div class="evc"><b style="font-size:13.5px">Resultados por categoría</b>
    <div class="cat"><div class="r"><span>Liderazgo</span><span>4.5</span></div><div class="cbar"><i data-w="90" data-wt="5.6,0.8"></i></div></div>
    <div class="cat"><div class="r"><span>Comunicación</span><span>4.2</span></div><div class="cbar"><i data-w="84" data-wt="5.7,0.8"></i></div></div>
    <div class="cat"><div class="r"><span>Resultados</span><span>4.0</span></div><div class="cbar"><i data-w="80" data-wt="5.8,0.8"></i></div></div>
    <div class="cat"><div class="r"><span>Trabajo en equipo</span><span>4.4</span></div><div class="cbar"><i data-w="88" data-wt="5.9,0.8"></i></div></div>
  </div>
  <div class="evc" data-t="6.2,99"><b style="font-size:13.5px">Perspectivas</b><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><span class="badge b-bl">Jefe 40%</span><span class="badge b-bl">Colaboradores 25%</span><span class="badge b-bl">Pares 25%</span><span class="badge b-bl">Auto 10%</span></div></div>
</div>'''

TXT = "Fortalezas: comunica las metas con claridad y da seguimiento semanal. Oportunidad: delegar más decisiones al equipo."
JS = f"""
const TXT={TXT!r};
window.hook=function(t){{
  const sel=t>=1.3; $('s4').className=sel?'sel':''; $('resp').textContent=sel?4:3; $('pg').style.width=(sel?33:25)+'%';
  const n=Math.floor(TXT.length*clamp((t-3.3)/1.7)); $('txt').textContent=TXT.slice(0,n)+(t>3.3&&t<5.1&&Math.floor(t*4)%2?'|':'');
}};"""

SPEC = dict(
  name='desempeno', css=CSS, js=JS, shell='empleado', nav='Mi espacio',
  heads=[
    dict(eyebrow='Evaluación de desempeño', l1='Evalúa en', l2='un toque.', ti=0.1, to=2.7),
    dict(eyebrow='Adamia AI', ec='pu', l1='La IA redacta', l2='por ti.', gc='pug', ti=2.9, to=5.2),
    dict(eyebrow='Resultados 360°', ec='em', l1='Resultados', l2='claros.', gc='emg', ti=5.4, to=7.1),
  ],
  screens=RESP+RES,
  taps=[[1.2,'#s4'],[3.0,'#prep']],
  push=[5.5],
  end=dict(eyebrow='Evaluación de desempeño', lines=['Evaluaciones','360° sin','Excel.'], sub='Escala, objetivos y resúmenes con IA.'),
  sfx=dict(clicks=[1.2,3.0], chimes=[5.6], whoosh=[5.3], ticks=[3.3,1.7]),
)
