from icons import *

CSS = """
.hdr{display:none}
.wa{position:absolute;top:46px;left:0;right:0;bottom:0;background:#EFEAE2}
.wah{height:58px;background:#F0F2F5;display:flex;align-items:center;gap:10px;padding:0 12px;border-bottom:1px solid #D1D7DB}
.wah .av{width:38px;height:38px;border-radius:50%;background:#2c56e8;color:#fff;display:grid;place-items:center;font-weight:700;font-size:14px}
.msgs{position:absolute;top:58px;left:0;right:0;bottom:56px;padding:10px 10px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px;overflow:hidden}
.b{max-width:80%;padding:7px 9px 5px;font-size:12.5px;line-height:1.4;color:#111B21;box-shadow:0 1px .5px rgba(11,20,26,.13)}
.b small{display:block;text-align:right;font-size:9.5px;color:#667781;margin-top:2px}
.in{align-self:flex-start;background:#fff;border-radius:2px 10px 10px 10px}
.out{align-self:flex-end;background:#D9FDD3;border-radius:10px 2px 10px 10px}
.opts{display:flex;gap:5px;margin-top:6px}
.opts span{flex:1;text-align:center;background:#fff;border:1px solid #D1D7DB;border-radius:8px;padding:5px 0;font-size:11.5px;font-weight:600;color:#027EB5}
.comp{position:absolute;left:0;right:0;bottom:0;height:56px;background:#F0F2F5;display:flex;align-items:center;gap:8px;padding:0 10px}
.comp .f{flex:1;height:38px;border-radius:20px;background:#fff;display:flex;align-items:center;padding:0 14px;font-size:12.5px;color:#8696A0}
.typing{align-self:flex-start;background:#fff;border-radius:2px 10px 10px 10px;padding:9px 12px;display:flex;gap:4px}
.typing i{width:6px;height:6px;border-radius:50%;background:#8696A0}
.ficha{position:absolute;top:46px;left:0;right:0;bottom:0;background:#fff;padding:16px}
.att{border:1px solid #FECACA;background:#FEF2F2;color:#991B1B;border-radius:8px;padding:10px;font-size:12px;font-weight:600;display:flex;gap:8px;align-items:center}
.sc{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;padding:7px 0;border-top:1px solid #F1F5F9}
.dots{display:flex;gap:3px}.dots i{width:14px;height:6px;border-radius:3px;background:#E2E8F0}.dots i.on{background:#16A34A}
"""

def b(cls, html, t, hora, extra=""):
    return f'<div class="b {cls}" data-t="{t},99" data-a="toast" {extra}>{html}<small>{hora}</small></div>'

CHAT = f'''
<div class="scr wa" data-s="0,5.2">
  <div class="wah"><span class="av">MA</span><div style="flex:1"><div style="font-size:14.5px;font-weight:600">Mercado Aurora · Vacantes</div><div style="font-size:11.5px;color:#667781" id="estado">en línea</div></div>{ic(CLOCK,18,"#54656F")}</div>
  <div class="msgs">
    {b("out","Hola, vi la vacante de Cajera",0.3,"10:02")}
    {b("in","¡Hola! Soy Valeria, del equipo de Mercado Aurora 👋 Te hago unas preguntas rápidas para la vacante de <b>Cajera</b>. El sueldo es de <b>$9,200 mensuales</b>.",0.9,"10:02")}
    {b("in","¿Tienes disponibilidad para trabajar fines de semana?<div class='opts'><span>Sí</span><span>No</span></div>",1.7,"10:02")}
    {b("out","Sí",2.4,"10:03")}
    {b("in","¡Perfecto! Te propongo estos horarios para tu entrevista en 📍 Sucursal Norte · 1.2 km:<div class='opts'><span id='slot'>jue 3 dic 9:00 am</span><span>vie 4 dic 11:00 am</span></div>",3.0,"10:03")}
    {b("out","jue 3 dic 9:00 am",3.9,"10:03")}
    {b("in","¡Listo, Daniela! Tu entrevista quedó agendada ✅ Te mando un recordatorio un día antes.",4.5,"10:03")}
  </div>
  <div class="comp"><div class="f">Escribe un mensaje</div><span style="width:38px;height:38px;border-radius:50%;background:#2c56e8;display:grid;place-items:center">{ic(SEND,16,"#fff")}</span></div>
</div>'''

FICHA = f'''
<div class="scr ficha" data-s="5.2,99">
  <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">Chats de reclutamiento</b><span class="badge b-em">Agente encendido</span></div>
  <div style="font-size:12px;color:var(--s500);margin-top:2px">Así lo ve tu equipo en ADAMIA</div>
  <div class="card" style="margin-top:12px">
    <div style="display:flex;gap:10px;align-items:center"><span style="width:40px;height:40px;border-radius:50%;background:#EEF2FF;color:#2c56e8;display:grid;place-items:center;font-weight:700">DO</span><div style="flex:1"><b style="font-size:14px">Daniela Ortiz Peña</b><div style="font-size:11.5px;color:var(--s500)">Cajera · Sucursal Norte</div></div><span class="badge b-em" data-t="5.6,99" data-a="pop">Califica</span></div>
    <div style="margin-top:10px">
      <div class="sc"><span>Comunicación</span><span class="dots"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></span></div>
      <div class="sc"><span>Actitud</span><span class="dots"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></span></div>
      <div class="sc"><span>Experiencia</span><span class="dots"><i class="on"></i><i class="on"></i><i class="on"></i><i></i><i></i></span></div>
      <div class="sc"><span>Disponibilidad</span><span class="dots"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></span></div>
    </div>
    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:10px;font-size:12.5px;font-weight:600">{ic(CAL,16,"#2c56e8")} Entrevista · jue 3 dic, 9:00 a. m.<span class="badge b-bl" id="ent">Agendada</span></div>
  </div>
  <div class="att" style="margin-top:12px" data-t="6.1,99">⚠ 1 candidato necesita atención · Iván Robles pidió hablar con una persona<span style="margin-left:auto;color:#2c56e8">Abrir chat</span></div>
  <div style="display:flex;gap:8px;margin-top:12px" data-t="6.3,99"><span class="badge" style="background:#EDE9FE;color:#5B21B6;font-size:12px;padding:5px 10px">La IA atiende</span><span style="margin-left:auto;background:#1D5CF5;color:#fff;border-radius:999px;padding:7px 14px;font-size:12.5px;font-weight:700">Tomar control</span></div>
</div>'''

JS = """
window.hook=function(t){
  const typing=(t>0.5&&t<0.9)||(t>2.6&&t<3.0)||(t>4.1&&t<4.5);
  $('estado').textContent=typing?'escribiendo…':'en línea';
  const e=$('ent'); const c=t>=6.6; e.textContent=c?'Confirmada':'Agendada'; e.className='badge '+(c?'b-em':'b-bl');
};"""

SPEC = dict(
  name='reclutador', css=CSS, js=JS,
  heads=[
    dict(eyebrow='Reclutador IA', ec='pu', l1='Tu reclutador', l2='con IA.', gc='pug', ti=0.1, to=2.7),
    dict(eyebrow='Responde en segundos', l1='Entrevista y', l2='agenda solo.', ti=2.9, to=5.1),
    dict(eyebrow='Tú decides', ec='em', l1='Candidatos', l2='ya calificados.', gc='emg', ti=5.3, to=7.1),
  ],
  screens=CHAT+FICHA, taps=[[3.75,'#slot']], push=[5.6],
  end=dict(eyebrow='Reclutamiento con IA', lines=['Contrata','más rápido','con IA.'], sub='Contesta, filtra y agenda entrevistas por chat.'),
  sfx=dict(clicks=[3.75], chimes=[4.5,5.6], whoosh=[5.2]),
)
