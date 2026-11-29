from dcommon import *

CSS2 = """
.sheetai{position:absolute;right:0;top:0;bottom:0;width:430px;background:#fff;border-left:1px solid #E2E8F0;box-shadow:-20px 0 50px rgba(15,23,42,.12);padding:16px;z-index:25}
.aitabs{display:flex;background:#F8FAFC;border-radius:10px;padding:4px;margin-top:12px}
.aitabs div{flex:1;text-align:center;padding:7px 0;border-radius:8px;font-size:12.5px;font-weight:600;color:#64748B}
.aitabs .on{background:#fff;color:#2563EB;box-shadow:0 1px 3px rgba(0,0,0,.1)}
.sg{border:1px solid #E2E8F0;border-radius:10px;padding:9px 11px;font-size:12.5px;color:#334155;margin-top:7px}
.ub{margin-left:40px;border-radius:12px 12px 3px 12px;background:#2563EB;color:#fff;padding:10px 12px;font-size:13px;line-height:1.45;margin-top:12px}
.ab{border-radius:12px 12px 12px 3px;border:1px solid #E2E8F0;padding:10px 12px;font-size:13px;line-height:1.5;margin-top:10px}
.inp{position:absolute;left:16px;right:16px;bottom:30px;display:flex;gap:8px}
.inp .f{flex:1;height:40px;border:1px solid #CBD5E1;border-radius:10px;display:flex;align-items:center;padding:0 12px;font-size:12.5px;color:#94A3B8}
.inp .s{width:40px;height:40px;border-radius:10px;background:#2563EB;display:grid;place-items:center}
"""
Q = "¿Cómo calculo el aguinaldo de alguien que entró en julio y gana $9,000 al mes?"
ANS = "El aguinaldo mínimo es de 15 días de salario al año. Si entró el 1 de julio, le toca la parte proporcional: 184 días trabajados ÷ 365 × 15 días ≈ 7.56 días. Con un salario diario de $300, son unos $2,268. Se paga antes del 20 de diciembre."

BG = f'''{header("Aguinaldos","Calcula el aguinaldo de todo tu personal · 2026",'<span class="btnp">Calcular</span>')}
<div class="tbl"><div class="h" style="grid-template-columns:2fr 1fr 1fr 1fr"><span>Empleado</span><span>Ingreso</span><span>Días</span><span>Aguinaldo</span></div>
''' + ''.join(f'<div class="r" style="grid-template-columns:2fr 1fr 1fr 1fr">{pp(i,c,n,p)}<span>{f}</span><span>{d}</span><b>{a}</b></div>' for i,c,n,p,f,d,a in [
  ("AM","#2563eb","Ana Martínez","Ventas","2023","15","$4,500.00"),("CR","#0ea5e9","Carlos Ruiz","Almacén","2021","15","$4,950.00"),("PC","#e11d48","Paola Cruz","Cajera","01/07/2026","7.56","$2,268.00")]) + '</div>'

SCR = f'''
<div class="scr" data-s="0,99">{BG}
  <div class="dmask" data-t="0.5,99" data-a="fade" style="background:rgba(15,23,42,.18)"></div>
  <div class="sheetai" data-t="0.5,99" data-a="up">
    <div style="display:flex;gap:10px;align-items:center"><span style="width:38px;height:38px;border-radius:10px;background:#2563EB;display:grid;place-items:center"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/></svg></span><div><b style="font-size:16px">Adamia AI</b><div style="font-size:11.5px;color:#64748B">Ley Federal del Trabajo para tu empresa</div></div></div>
    <div class="aitabs"><div class="on">Ley laboral</div><div>Cómo usar ADAMIA</div></div>
    <div id="intro"><div style="font-size:12.5px;color:#475569;margin-top:12px;line-height:1.5">Pregunta lo que necesites de la Ley Federal del Trabajo. Te respondo con el texto oficial y el artículo.</div>
      <div class="sg">¿Cuántos días de vacaciones le tocan a alguien con 3 años?</div><div class="sg" id="q">{Q}</div><div class="sg">¿Cuánto se paga la hora extra después de las 9 horas a la semana?</div></div>
    <div id="chat" style="display:none"><div class="ub">{Q}</div>
      <div id="ld" style="display:flex;gap:8px;align-items:center;font-size:12.5px;color:#64748B;margin-top:10px"><span id="sp" style="width:14px;height:14px;border-radius:50%;border:2px solid #2563EB;border-top-color:transparent"></span>Consultando la ley…</div>
      <div class="ab" id="ab"><span id="ans"></span><div id="cite" style="font-size:12px;font-weight:600;color:#2563EB;margin-top:8px">📖 Art. 87 LFT</div></div></div>
    <div style="position:absolute;left:16px;right:16px;bottom:8px;font-size:10px;color:#94A3B8">Orientación con base en la LFT vigente. No sustituye asesoría legal.</div>
    <div class="inp"><div class="f">Ej. ¿Cuánto es la prima vacacional?</div><div class="s"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2"><path d="m22 2-7 20-4-9-9-4z"/></svg></div></div>
  </div>
</div>'''

JS = f"""
const ANS={ANS!r};
window.hook=function(t){{
  const c=t>=1.75; $('intro').style.display=c?'none':'block'; $('chat').style.display=c?'block':'none';
  $('ld').style.display=(t>=1.8&&t<2.8)?'flex':'none'; $('sp').style.transform=`rotate(${{t*720}}deg)`;
  $('ab').style.display=t>=2.8?'block':'none';
  $('ans').textContent=ANS.slice(0,Math.floor(ANS.length*clamp((t-2.8)/2.6)));
  $('cite').style.opacity=clamp((t-5.5)/0.3);
}};"""

SPEC = dict(
  name='ia-desk', fmt='desk', dur=15, css=CSS+CSS2, js=JS, url='/panel/aguinaldos', side=("Nómina","Nóminas"),
  heads=[
    dict(eyebrow='Adamia AI', ec='pu', l1='Pregúntale', l2='a la ley.', gc='pug', ti=0.1, to=2.7),
    dict(eyebrow='Ley Federal del Trabajo', l1='Respuesta', l2='con cálculo.', ti=2.9, to=5.4),
    dict(eyebrow='Con fundamento', ec='pu', l1='Con el artículo', l2='exacto.', gc='pug', ti=5.6, to=7.1),
  ],
  screens=SCR, taps=[[1.5,'#q']], push=[], zoom=[[1.9,6.8,85,45,1.35]], confetti=[],
  end=dict(eyebrow='Adamia AI', lines=['Tu experta','en ley laboral,','24/7.'], sub='Respuestas con el artículo de la LFT.'),
  sfx=dict(clicks=[1.5], chimes=[5.5], ticks=[2.8,2.6]),
)
