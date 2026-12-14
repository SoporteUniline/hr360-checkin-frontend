// Datos de ejemplo por giro. Cada tablero tiene su propio tema (paleta) y su propio tipo de visual.
// Visuales: main (izq. 620px), second (centro 360px), tabla (der. 220px), bottom (abajo, ancho completo).
// tipos: hbar (barras horizontales + marcador de meta), col (columnas verticales: meta como línea o serie 2 agrupada),
//        pie, donut, halfdonut, treemap, stack100 (barra apilada 100 %), line (1-2 series), area, coltime (columnas en el tiempo).
// c: índices de la paleta del tema para [serie principal, meta/serie 2].
window.GIROS=[
{slug:"distribuidora",titulo:"Distribuidora · Venta en ruta",filtros:[["Fecha","Hoy"],["Ruta","Todas"],["Vendedor","Todos"]],
 theme:{nombre:"Power BI (predeterminado)",pal:["#118DFF","#12239E","#E66C37","#6B007B","#E044A7","#744EC2","#D9B300","#D64550"],accent:"#118DFF",card:"#12239E"},
 cards:[["$184.3 mil","Venta hoy"],["87.8 %","% de meta"],["71 %","Efectividad de visita"],["$1,298","Ticket promedio"],["$96.8 mil","Cobrado hoy"]],
 main:{tipo:"hbar",t:"Venta por vendedor y meta",u:" mil",c:[0,2],rows:[["Ana",41.2,37.8],["Luis",38.1,40.1],["Sofía",36.5,39.7],["Pedro",30.4,42.2],["Raúl",24.6,38.4],["Marta",13.5,11.8]],leg:["Venta","Meta"]},
 second:{tipo:"donut",t:"Cartera por antigüedad",c:"$1.42 M",lt:"Antigüedad",colors:[0,1,2,3],s:[[52,"0-30 días"],[23,"31-60 días"],[14,"61-90 días"],[11,"+90 días"]]},
 tabla:{t:"Clientes sin compra (+15 días)",h:["Cliente","Días"],rows:[["Abarrotes El Sol",22],["Mini Súper Lupita",19],["Cremería Norte",17],["Tienda Don Beto",16],["Frutas La Joya",16]],tot:["Total",5],alert:true},
 bottom:{tipo:"line",t:"Venta diaria · diciembre",u:" mil",min:140,max:200,step:20,c:[0],labels:"all",x:["1 dic","2 dic","3 dic","4 dic","5 dic","6 dic","7 dic","8 dic","9 dic","10 dic","11 dic","12 dic","13 dic","14 dic"],s:[[148,162,155,171,160,182,176,169,188,179,191,184,196,184]]},
 hook:"Lo que un dueño de distribuidora debería ver cada mañana",
 why:[["Venta vs meta, primero","Es lo primero que lee el ojo: ¿vamos bien hoy?"],["Efectividad de visita","Visitar no es vender: cuántas visitas terminan en pedido."],["Cada vendedor contra SU meta","La raya naranja evita comparar rutas distintas."],["Cartera por antigüedad","Pasando 90 días, cobrar se vuelve muy difícil."],["Clientes sin comprar","Alerta para recuperarlos antes de que se vayan."]]},

{slug:"restaurante",titulo:"Restaurante · Operación del día",filtros:[["Fecha","Hoy"],["Sucursal","Centro"],["Turno","Todos"]],
 theme:{nombre:"Executive",pal:["#3257A8","#37A794","#8B3D88","#DD6B7F","#6B91C9","#F5C869"],accent:"#3257A8",card:"#3257A8"},
 cards:[["$68.5 mil","Venta hoy"],["412","Comensales"],["$166","Ticket promedio"],["31.4 %","Costo de alimentos"],["$2,180","Merma del día"]],
 main:{tipo:"col",t:"Margen por platillo (%) y meta",u:" %",c:[0,2],meta:60,rows:[["Tacos de arrachera",68],["Hamburguesa",61],["Enchiladas",58],["Pozole",55],["Ensalada César",49],["Camarones",34]],leg:["Margen","Meta (60 %)"]},
 second:{tipo:"pie",t:"Venta por canal ($68.5 mil)",colors:[0,1,2],s:[[58,"Salón"],[25,"Apps entrega"],[17,"Para llevar"]]},
 tabla:{t:"Insumos con más merma (hoy)",h:["Insumo","$"],rows:[["Aguacate","$640"],["Camarón","$520"],["Lechuga","$310"],["Pan","$260"],["Tomate","$180"]],tot:["Top 5","$1,910"],alert:true},
 bottom:{tipo:"area",t:"Comensales por hora",u:"",c:[1],labels:"all",x:["13 h","14 h","15 h","16 h","17 h","18 h","19 h","20 h","21 h","22 h","23 h"],s:[[22,58,71,30,18,26,49,74,61,34,12]]},
 hook:"Lo que un dueño de restaurante debería ver al cerrar el día",
 why:[["Costo de alimentos %","El número que decide si el restaurante gana o pierde. Meta: 30 %."],["Margen por platillo","Vende más lo que más deja, no lo que más sale."],["Venta por canal","Las apps cobran comisión: 25 % de la venta ya no es tuya completa."],["Merma por insumo","Lo que tiras es utilidad que se va a la basura."],["Comensales por hora","Pon personal en las horas pico, no todo el día."]]},

{slug:"clinica",titulo:"Clínica · Agenda y pacientes",filtros:[["Fecha","Hoy"],["Doctor","Todos"],["Especialidad","Todas"]],
 theme:{nombre:"Frontier",pal:["#01B8AA","#374649","#FD625E","#F2C80F","#5F6B6D","#8AD4EB"],accent:"#01B8AA",card:"#374649"},
 cards:[["46","Citas hoy"],["82 %","Asistencia"],["$38.9 mil","Ingreso del día"],["76 %","Ocupación de agenda"],["9","Pacientes nuevos"]],
 main:{tipo:"hbar",t:"Ocupación de agenda por doctor (%) y meta",u:" %",c:[0,1],rows:[["Dra. Ruiz",92,85],["Dr. Gómez",84,85],["Dra. Paz",78,85],["Dr. Lara",66,85],["Dr. Vela",58,85]],leg:["Ocupación","Meta"]},
 // 184 pacientes: 41 % = 75, 27 % = 50, 19 % = 35, 13 % = 24
 second:{tipo:"treemap",t:"Origen de pacientes nuevos (mes) · 184",colors:[0,1,3,5],s:[[41,"Recomendación",75],[27,"Google",50],[19,"Facebook",35],[13,"Aseguradora",24]]},
 tabla:{t:"Pacientes sin control (+6 meses)",h:["Paciente","Meses"],rows:[["M. Hernández",11],["J. Castillo",9],["A. Ríos",8],["L. Torres",7],["R. Medina",7]],tot:["Total",37],alert:true},
 bottom:{tipo:"coltime",t:"Citas que no llegaron (%) por día",u:" %",c:[0],hi:{op:">=",v:20,c:2},x:["Lun","Mar","Mié","Jue","Vie","Sáb"],s:[[14,11,12,16,24,19]]},
 hook:"Lo que el director de una clínica debería ver cada mañana",
 why:[["Asistencia","Cada cita que no llega es una hora pagada sin ingreso."],["Ocupación por doctor","Dónde sobra agenda y dónde hay que abrir horario."],["Origen de pacientes","Invierte donde sí llegan pacientes: aquí, la recomendación."],["Pacientes sin control","Una llamada a tiempo es un paciente que regresa."],["Faltas por día","El viernes falla más: ahí van los recordatorios por WhatsApp."]]},

{slug:"rh",titulo:"Recursos Humanos · Plantilla",filtros:[["Periodo","Diciembre"],["Área","Todas"],["Sucursal","Todas"]],
 theme:{nombre:"Morado",pal:["#6B007B","#E044A7","#744EC2","#B887AD","#9B59B6","#D9B3E6"],accent:"#6B007B",card:"#6B007B"},
 cards:[["238","Plantilla activa"],["3.4 %","Rotación mensual"],["2.1 %","Ausentismo"],["412 h","Horas extra (semana)"],["$61.8 mil","Costo de horas extra"]],
 main:{tipo:"col",t:"Rotación por área (%) y meta",u:" %",c:[0,1],meta:3,rows:[["Almacén",6.8],["Ventas",4.9],["Producción",3.6],["Atención",2.4],["Administración",1.2]],leg:["Rotación","Meta (3 %)"]},
 // 97 bajas en el año
 second:{tipo:"hbar",t:"Motivo de baja (año) · 97 bajas",u:" %",c:[2],rows:[["Sueldo",34],["Horario",22],["Jefe directo",19],["Otro empleo",15],["Personal",10]]},
 tabla:{t:"Cerca del límite de horas (semana)",h:["Empleado","Horas"],rows:[["J. Pérez",45.5],["M. Soto",45],["L. Vargas",44.5],["C. Núñez",44],["E. Rojas",43.5]],tot:["Total",14],alert:true},
 bottom:{tipo:"line",t:"Ausentismo semanal (%)",u:" %",min:0,max:3,step:1,c:[1],labels:"all",x:["S45","S46","S47","S48","S49","S50"],s:[[1.6,1.9,2.4,1.8,2.2,2.1]]},
 hook:"Lo que un director de RH debería ver cada lunes",
 why:[["Rotación por área","Cada baja cuesta reclutar y capacitar de nuevo: almacén se está vaciando."],["Motivo de baja","Si es el jefe directo, no se arregla con sueldo."],["Horas extra y su costo","Lo que pagas de más cada semana, en pesos."],["Cerca del límite de horas","Con la jornada de 46 h desde 2027, te avisa antes de pasarte."],["Ausentismo por semana","Detecta el patrón antes de que se vuelva costumbre."]]},

{slug:"muebleria",titulo:"Mueblería · Crédito y cobranza",filtros:[["Fecha","Hoy"],["Cobrador","Todos"],["Zona","Todas"]],
 theme:{nombre:"Crédito (verde a rojo)",pal:["#1B7F3B","#5CB85C","#F0AD4E","#E8710A","#C9302C"],accent:"#1B7F3B",card:"#1B7F3B",alert:"#C9302C"},
 cards:[["$3.86 M","Cartera total"],["$54.2 mil","Cobrado hoy"],["64 %","Cartera al corriente"],["$425 mil","Vencido +60 días","#C9302C"],["$910 mil","Ventas a crédito (mes)"]],
 main:{tipo:"hbar",t:"Efectividad de cobro por cobrador (%) y meta",u:" %",c:[0,3],rows:[["Jorge",91,85],["Rosa",87,85],["Iván",79,85],["Paty",72,85],["Beto",63,85]],leg:["Efectividad","Meta"]},
 // Cartera $3.86 M por zona: Norte $1.52 M, Centro $1.38 M, Sur $0.96 M; el total ponderado da 64 / 14 / 11 / 11 %
 second:{tipo:"stack100",t:"Cartera por antigüedad y zona",colors:[0,2,3,4],cats:["Al corriente","1-30 días","31-60 días","+60 días"],rows:[["Norte",[70,12,9,9]],["Centro",[63,15,11,11]],["Sur",[55,16,15,14]],["Total",[64,14,11,11]]]},
 tabla:{t:"Clientes con más atraso",h:["Cliente","Días"],rows:[["F. Molina",112],["G. Ortiz",96],["S. Rangel",88],["D. Cano",74],["T. Lugo",69]],tot:["Total",41],alert:true},
 bottom:{tipo:"coltime",t:"Cobranza diaria · diciembre",u:" mil",c:[0],hi:{op:"<",v:46,c:2},x:["1 dic","2 dic","3 dic","4 dic","5 dic","6 dic","7 dic","8 dic","9 dic","10 dic","11 dic","12 dic","13 dic","14 dic"],s:[[48,52,46,58,55,41,38,51,57,60,49,62,45,54]]},
 hook:"Lo que un dueño de mueblería a crédito debería ver cada mañana",
 why:[["Cartera al corriente","Vender a crédito es fácil; el negocio es cobrar."],["Efectividad por cobrador","Quién sí cobra lo que visita y quién necesita apoyo."],["Cartera por antigüedad","Lo vencido a más de 60 días es lo que más se pierde."],["Clientes con más atraso","La lista de visitas de hoy, ya ordenada."],["Cobranza diaria","Los domingos y fines de quincena se cae: ahí se refuerza."]]},

{slug:"constructora",titulo:"Constructora · Control de obra",filtros:[["Obra","Torre Norte"],["Periodo","Acumulado"],["Partida","Todas"]],
 theme:{nombre:"Pizarra y ámbar",pal:["#2F3E4E","#F2A900","#5B7083","#C8102E","#8FA3B8"],accent:"#F2A900",card:"#2F3E4E",alert:"#C8102E"},
 cards:[["64 %","Avance físico"],["71 %","Presupuesto ejercido"],["+$1.1 M","Sobrecosto en partidas","#C8102E"],["9","Días de atraso"],["0","Incidentes de seguridad"]],
 main:{tipo:"col",mode:"clu",t:"Gasto real vs presupuesto por partida (M)",u:" M",c:[0,4],rows:[["Cimentación",6.8,6.2],["Estructura",7.9,7.4],["Albañilería",3.1,3.5],["Instalaciones",2.4,2.9],["Acabados",0.9,4.8]],leg:["Real","Presupuesto"]},
 second:{tipo:"halfdonut",t:"Gasto por rubro",c:"$21.1 M",sub:"Gasto total",colors:[0,1,2,4],s:[[48,"Materiales"],[31,"Mano de obra"],[13,"Maquinaria"],[8,"Indirectos"]]},
 tabla:{t:"Partidas arriba del presupuesto",h:["Partida","Exceso"],rows:[["Cimentación","+$0.6 M"],["Estructura","+$0.5 M"]],tot:["Total","+$1.1 M"],alert:true},
 bottom:{tipo:"line",t:"Curva S: avance planeado vs real (%)",u:" %",min:0,max:100,step:25,c:[2,1],dash:[true,false],labels:"last",x:["Ene","Feb","Mar","Abr","May","Jun","Jul","Ago","Sep","Oct","Nov","Dic"],s:[[3,8,15,24,34,44,53,61,68,74,79,82],[2,6,12,20,28,37,45,52,57,60,62,64]],leg:["Planeado","Real"]},
 hook:"Lo que un director de obra debería ver cada semana",
 why:[["Avance físico vs presupuesto","64 % hecho con 71 % gastado: la obra se está comiendo el margen."],["Real vs presupuesto por partida","Dónde se fue el dinero, partida por partida."],["Partidas arriba del presupuesto","Lo que hay que renegociar o frenar hoy."],["Curva S","La distancia entre las líneas es el atraso, en una imagen."],["Incidentes en cero","La seguridad también se mide, y va al frente."]]}
];
