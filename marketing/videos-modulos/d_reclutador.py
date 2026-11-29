from dcommon import *

CSS2 = """
.app.desk .scr.bw{padding:0}
.bl{position:absolute;left:0;top:0;bottom:0;width:300px;border-right:1px solid #D1D7DB;background:#fff}
.bl .it{display:flex;gap:10px;padding:10px 12px;border-bottom:1px solid #F0F2F5;align-items:center}
.bl .it span.a{width:40px;height:40px;border-radius:50%;color:#fff;display:grid;place-items:center;font-weight:700;font-size:13px;flex:none}
.bl .it b{font-size:13px;font-weight:600;display:block}.bl .it small{font-size:11.5px;color:#667781;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:160px}
.bl .it.on{background:#F0F2F5}
.cv{position:absolute;left:300px;top:0;bottom:0;right:300px;background:#EFEAE2}
.cvh{height:54px;background:#F0F2F5;border-bottom:1px solid #D1D7DB;display:flex;align-items:center;gap:10px;padding:0 14px}
.ms{position:absolute;top:54px;left:0;right:0;bottom:56px;padding:14px 18px;display:flex;flex-direction:column;justify-content:flex-end;gap:6px}
.bb{max-width:72%;padding:7px 10px 5px;font-size:12.5px;line-height:1.4;box-shadow:0 1px .5px rgba(11,20,26,.13)}
.bb small{display:block;text-align:right;font-size:9.5px;color:#667781}
.bin{align-self:flex-start;background:#fff;border-radius:2px 10px 10px 10px}
.bout{align-self:flex-end;background:#D9FDD3;border-radius:10px 2px 10px 10px}
.cmp{position:absolute;left:0;right:0;bottom:0;height:56px;background:#F0F2F5;display:flex;align-items:center;justify-content:center;gap:10px;font-size:13px;color:#54656F}
.fi{position:absolute;right:0;top:0;bottom:0;width:300px;background:#fff;border-left:1px solid #D1D7DB;padding:14px}
.sc5{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;padding:6px 0;border-bottom:1px solid #F1F5F9}
.d5{display:flex;gap:3px}.d5 i{width:14px;height:6px;border-radius:3px;background:#E2E8F0}.d5 i.on{background:#16A34A}
"""
def it(i,c,n,s,on=False,chip=""):
    return f'<div class="it{" on" if on else ""}"><span class="a" style="background:{c}">{i}</span><div style="flex:1"><b>{n}</b><small>{s}</small></div>{chip}</div>'
def bb(cls,h,t,hr): return f'<div class="bb {cls}" data-t="{t},99" data-a="toast">{h}<small>{hr}</small></div>'
def d5(n): return '<span class="d5">'+''.join(f'<i class="{"on" if k<n else ""}"></i>' for k in range(5))+'</span>'

SCR = f'''
<div class="scr bw" data-s="0,99">
  <div class="bl"><div style="padding:12px;border-bottom:1px solid #F0F2F5"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:15px">Chats de reclutamiento</b><span class="ch2 c-em">Agente encendido</span></div>
    <div style="display:flex;gap:5px;margin-top:10px;flex-wrap:wrap"><span class="ch2 c-bl">Todos</span><span class="ch2 c-sl">Atención</span><span class="ch2 c-sl">Califica</span><span class="ch2 c-sl">Con alerta</span></div></div>
    <div style="margin:10px;border:1px solid #FECACA;background:#FEF2F2;color:#991B1B;border-radius:8px;padding:8px 10px;font-size:11.5px;font-weight:600" data-t="5.2,99">⚠ 1 candidato necesita atención · Iván Robles pidió hablar con una persona</div>
    {it("DO","#2c56e8","Daniela Ortiz Peña","Cajera · jue 3 dic 9:00 am",True,'<span class="ch2 c-em" id="cq" style="opacity:0">Califica</span>')}
    {it("IR","#e11d48","Iván Robles","Quiero hablar con una persona",False,'<span class="ch2 c-rd">Atención</span>')}
    {it("MS","#0d9488","Mónica Salas","Respondiendo preguntas",False,'<span class="ch2 c-sl">En curso</span>')}
    {it("LH","#ca8a04","Luis Herrera","Cajero · vie 4 dic 11:00 am",False,'<span class="ch2 c-em">Califica</span>')}
    {it("PC","#7c3aed","Paola Cruz","Pidiendo aceptar el aviso",False,'')}
  </div>
  <div class="cv"><div class="cvh"><span style="width:38px;height:38px;border-radius:50%;background:#2c56e8;color:#fff;display:grid;place-items:center;font-weight:700">DO</span><div style="flex:1"><b style="font-size:14px">Daniela Ortiz Peña</b><div style="font-size:11.5px;color:#667781">Cajera · Sucursal Norte</div></div><span class="ch2 c-vi" id="who" style="font-size:12px;padding:4px 10px">La IA atiende</span></div>
    <div class="ms">
      {bb("bin","Hola, vi la vacante de Cajera",0.3,"10:02")}
      {bb("bout","¡Hola! Soy Valeria, del equipo de Mercado Aurora 👋 El sueldo es de <b>$9,200 mensuales</b>. ¿Tienes disponibilidad los fines de semana?<div style='font-size:10.5px;color:#667781;margin-top:3px'>Asistente IA</div>",0.9,"10:02")}
      {bb("bin","Sí, sin problema",1.7,"10:03")}
      {bb("bout","¡Perfecto! Tengo estos horarios en 📍 Sucursal Norte · 1.2 km: jue 3 dic 9:00 am o vie 4 dic 11:00 am<div style='font-size:10.5px;color:#667781;margin-top:3px'>Asistente IA</div>",2.3,"10:03")}
      {bb("bin","jue 3 dic 9:00 am",3.1,"10:03")}
      {bb("bout","¡Listo, Daniela! Tu entrevista quedó agendada ✅<div style='font-size:10.5px;color:#667781;margin-top:3px'>Asistente IA</div>",3.6,"10:03")}
      {bb("bout","Hola Daniela, soy Ana de RH. ¡Te esperamos el jueves! 😊",6.2,"10:05")}
    </div>
    <div class="cmp" id="cmp"><span id="tc" style="background:#1D5CF5;color:#fff;border-radius:999px;padding:9px 16px;font-weight:700">Tomar control</span><span id="wr" style="display:none;flex:1;margin:0 14px;height:38px;background:#fff;border-radius:20px;align-items:center;padding:0 14px;color:#8696A0">Escribe un mensaje</span></div>
  </div>
  <div class="fi"><b style="font-size:14px">Ficha del candidato</b>
    <div style="margin-top:10px;display:flex;gap:10px;align-items:center"><span style="width:42px;height:42px;border-radius:50%;background:#EEF2FF;color:#2c56e8;display:grid;place-items:center;font-weight:700">DO</span><div><b style="font-size:13.5px">Daniela Ortiz Peña</b><div style="font-size:11.5px;color:#64748B">Cajera · Sucursal Norte</div></div></div>
    <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:10px;font-size:11px" id="etapas"></div>
    <div style="margin-top:10px">
      <div class="sc5"><span>Comunicación</span>{d5(5)}</div><div class="sc5"><span>Actitud</span>{d5(5)}</div><div class="sc5"><span>Experiencia</span>{d5(3)}</div><div class="sc5"><span>Confiabilidad</span>{d5(4)}</div><div class="sc5"><span>Disponibilidad</span>{d5(5)}</div></div>
    <div style="margin-top:12px;border:1px solid #E2E8F0;border-radius:10px;padding:10px;font-size:12.5px"><b>Entrevista · jue 3 dic, 9:00 a. m.</b><div style="margin-top:6px"><span class="ch2 c-bl" id="ent">Agendada</span></div></div>
  </div>
</div>'''

JS = """
const ET=['Sin iniciar','Pidiendo aceptar el aviso','Respondiendo preguntas','Califica'];
window.hook=function(t){
  const k=t<0.9?0:t<1.7?1:t<3.6?2:3;
  $('etapas').innerHTML=ET.map((e,i)=>`<span class="ch2 ${i==k?(i==3?'c-em':'c-bl'):'c-sl'}" style="opacity:${i<=k?1:.45}">${e}</span>`).join('');
  $('cq').style.opacity=t>=3.7?1:0;
  const c=t>=5.6; $('who').className='ch2 '+(c?'c-bl':'c-vi'); $('who').textContent=c?'Tú tienes el control':'La IA atiende';
  $('tc').style.display=c?'none':'inline-block'; $('wr').style.display=c?'flex':'none';
  const e=$('ent'); const cf=t>=3.7; e.className='ch2 '+(cf?'c-em':'c-bl'); e.textContent=cf?'Agendada ✓':'Agendada';
};"""

SPEC = dict(
  name='reclutador-desk', fmt='desk', dur=15, css=CSS+CSS2, js=JS, url='/panel/whatsapp', side=("Reclutamiento y selección","Chats de reclutamiento"),
  heads=[
    dict(eyebrow='Reclutador IA', ec='pu', l1='Tu reclutador', l2='con IA.', gc='pug', ti=0.1, to=3.2),
    dict(eyebrow='Califica y agenda', l1='Candidatos', l2='ya calificados.', ti=3.4, to=5.3),
    dict(eyebrow='Tú decides', ec='em', l1='Toma el control', l2='cuando quieras.', gc='emg', ti=5.5, to=7.1),
  ],
  screens=SCR, taps=[[5.45,'#tc']], push=[], zoom=[[0.6,3.4,50,55,1.2]], confetti=[3.7],
  end=dict(eyebrow='Reclutamiento con IA', lines=['Contrata','más rápido','con IA.'], sub='Contesta, filtra y agenda entrevistas por chat.'),
  sfx=dict(clicks=[5.45], chimes=[3.7]),
)
