from dcommon import CSS
from d_solicitudes import make, js

SPEC = dict(
  name='vacaciones-desk', fmt='desk', dur=15, css=CSS, js=js("vac"), url='/panel/solicitudes-equipo', side=("Ausencias y permisos","Solicitudes de mi equipo"),
  heads=[
    dict(eyebrow='Vacaciones', l1='Vacaciones', l2='según la ley.', ti=0.1, to=3.2),
    dict(eyebrow='Un clic', l1='Aprueba', l2='en segundos.', ti=3.4, to=5.2),
    dict(eyebrow='Desde WhatsApp', ec='em', l1='O desde', l2='tu WhatsApp.', gc='emg', ti=5.4, to=7.1),
  ],
  screens=make("vac"), taps=[[2.75,'#ap1'],[5.4,'#wa']], push=[], zoom=[[0.9,2.6,55,30,1.3]], confetti=[3.0],
  end=dict(eyebrow='Vacaciones', lines=['Vacaciones','por ley,','sin Excel.'], sub='Saldo, solicitud y aprobación en un solo lugar.'),
  sfx=dict(clicks=[2.75,5.4], chimes=[3.0,5.55]),
)
