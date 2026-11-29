from icons import *

CSS = """
.aih{display:flex;align-items:center;gap:10px}
.aih .sq{width:38px;height:38px;border-radius:10px;background:#2563eb;display:grid;place-items:center}
.aitabs{display:flex;background:#f8fafc;border-radius:10px;padding:4px;margin-top:12px}
.aitabs div{flex:1;text-align:center;padding:7px 0;border-radius:8px;font-size:12.5px;font-weight:600;color:#64748b}
.aitabs .on{background:#fff;color:#2563eb;box-shadow:0 1px 3px rgba(0,0,0,.1)}
.sug{border:1px solid #e2e8f0;border-radius:10px;padding:9px 11px;font-size:12.5px;color:#334155;margin-top:7px;background:#fff}
.ub{margin-left:32px;border-radius:12px 12px 3px 12px;background:#2563eb;color:#fff;padding:10px 12px;font-size:13px;line-height:1.45;margin-top:12px}
.ab{border-radius:12px 12px 12px 3px;border:1px solid #e2e8f0;background:#fff;padding:10px 12px;font-size:13px;line-height:1.5;margin-top:10px;min-height:20px;color:#0f172a}
.cite{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:600;color:#2563eb;margin-top:8px}
.inp{position:absolute;left:12px;right:12px;bottom:12px;display:flex;gap:8px;align-items:center}
.inp .f{flex:1;height:42px;border:1px solid #cbd5e1;border-radius:10px;display:flex;align-items:center;padding:0 12px;font-size:12.5px;color:#94a3b8}
.inp .s{width:42px;height:42px;border-radius:10px;background:#2563eb;display:grid;place-items:center}
.ld{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#64748b;margin-top:10px}
.spin{width:14px;height:14px;border-radius:50%;border:2px solid #2563eb;border-top-color:transparent}
"""

HDR = f'<span style="display:flex;align-items:center;gap:5px;border:1px solid rgba(37,99,235,.3);background:rgba(37,99,235,.05);color:#2563eb;font-size:12px;font-weight:600;border-radius:8px;padding:5px 9px">{ic(SPARK,14,"#2563eb")}Adamia AI</span>'

Q = "¿Cuántos días de vacaciones le tocan a alguien con 3 años?"
SCR = f'''
<div class="scr pad" data-s="0,99">
  <div class="aih"><span class="sq">{ic(SPARK,20,"#fff")}</span><div><div style="font-size:16px;font-weight:700">Adamia AI</div><div style="font-size:11.5px;color:var(--s500)">Ley Federal del Trabajo para tu empresa</div></div></div>
  <div class="aitabs"><div class="on">Ley laboral</div><div>Cómo usar ADAMIA</div></div>
  <div id="intro">
    <div style="font-size:12.5px;color:#475569;margin-top:12px;line-height:1.5">Pregunta lo que necesites de la Ley Federal del Trabajo. Te respondo con el texto oficial y el artículo.</div>
    <div class="sug" id="q1">{Q}</div>
    <div class="sug">¿Cómo calculo el aguinaldo de alguien que entró en julio y gana $9,000 al mes?</div>
    <div class="sug">¿Cuánto se paga la hora extra después de las 9 horas a la semana?</div>
  </div>
  <div id="chat" style="display:none">
    <div class="ub">{Q}</div>
    <div class="ld" id="ld"><span class="spin" id="sp"></span>Consultando la ley…</div>
    <div class="ab" id="ab"><span id="ans"></span><div class="cite" id="cite">{ic(BOOK,15,"#2563eb")}Art. 76 LFT</div></div>
  </div>
  <div class="inp"><div class="f">Ej. ¿Cuánto es la prima vacacional?</div><div class="s">{ic(SEND,18,"#fff")}</div></div>
</div>'''

ANS = "Con 3 años de servicio le corresponden 16 días de vacaciones pagadas. Además, recibe una prima vacacional de al menos 25% sobre el salario de esos días."
JS = f"""
const ANS={ANS!r};
window.hook=function(t){{
  const chat=t>=1.6; $('intro').style.display=chat?'none':'block'; $('chat').style.display=chat?'block':'none';
  $('ld').style.display=(t>=1.8&&t<3.0)?'flex':'none'; $('sp').style.transform=`rotate(${{t*720}}deg)`;
  $('ab').style.display=t>=3.0?'block':'none';
  const n=Math.floor(ANS.length*clamp((t-3.0)/2.2)); $('ans').textContent=ANS.slice(0,n);
  $('cite').style.opacity=clamp((t-5.3)/0.3);
}};"""

SPEC = dict(
  name='ia', css=CSS, js=JS, hdr_right=HDR,
  heads=[
    dict(eyebrow='Adamia AI', ec='pu', l1='Pregúntale', l2='a la ley.', gc='pug', ti=0.1, to=2.8),
    dict(eyebrow='Ley Federal del Trabajo', l1='Respuesta', l2='al instante.', ti=3.0, to=5.4),
    dict(eyebrow='Con fundamento', ec='pu', l1='Con el artículo', l2='exacto.', gc='pug', ti=5.6, to=7.1),
  ],
  screens=SCR,
  taps=[[1.3,'#q1']],
  push=[5.4],
  end=dict(eyebrow='Adamia AI', lines=['Tu experta','en ley laboral,','24/7.'], sub='Respuestas con el artículo de la LFT.'),
  sfx=dict(clicks=[1.3], chimes=[5.35], whoosh=[], ticks=[3.0,2.2]),
)
