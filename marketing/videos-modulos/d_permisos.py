from dcommon import CSS
from d_solicitudes import make, js

SPEC = dict(
  name='permisos-desk', fmt='desk', dur=15, css=CSS, js=js("per"), url='/panel/permisos', side=("Ausencias y permisos","Permisos"),
  heads=[
    dict(eyebrow='Permisos', l1='Por día', l2='o por horas.', ti=0.1, to=3.2),
    dict(eyebrow='Con o sin goce', l1='Todo queda', l2='registrado.', ti=3.4, to=5.2),
    dict(eyebrow='Aprobación por WhatsApp', ec='em', l1='Tu jefe aprueba', l2='desde WhatsApp.', gc='emg', ti=5.4, to=7.1),
  ],
  screens=make("per"), taps=[[2.75,'#ap1'],[5.4,'#wa']], push=[], zoom=[[0.9,2.6,55,30,1.3]], confetti=[],
  end=dict(eyebrow='Permisos', lines=['Permisos','sin papelitos','ni pleitos.'], sub='Por día u hora, aprobados desde WhatsApp.'),
  sfx=dict(clicks=[2.75,5.4], chimes=[3.0,5.55]),
)
