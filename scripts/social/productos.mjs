// Posts de producto (vender ADAMIA): una función por día hábil a las 14:00, con captura real del sistema
// (public/ayuda/capturas) y textos tomados de src/components/landing/home/mosaico.mjs (nada inventado).
// Público: dueños y responsables de RH de empresas pequeñas, medianas y grandes.
// Uso: node scripts/social/productos.mjs <salida.json>
import fs from "node:fs";

const C = (x) => `public/ayuda/capturas/${x}.webp`;
const utm = (ruta) => `https://adamia.com.mx${ruta}?utm_source=facebook&utm_medium=social&utm_campaign=producto`;
const HASH = "#RecursosHumanos #Empresas #SoftwareDeRH #ADAMIA";
const FECHAS = ["2026-12-09", "2026-12-10", "2026-12-11", "2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18",
  "2026-12-21", "2026-12-22", "2026-12-23", "2026-12-24", "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31",
  "2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07"];

// [id, eyebrow, título (acento en <b>), sub, visual, ruta, gancho, viñetas, hashtag]
const P = [
  ["checador", "Listo para la Ley 2027", "<b>Checa</b> con tu rostro desde el celular", "Rostro, QR o código, con GPS y geocercas.",
    { tipo: "celular", img: C("reloj-checador/kiosco-celular"), atras: C("reloj-checador/configuracion-del-checador") }, "/funcionalidades/reloj-checador",
    "Desde el 1 de enero de 2027 el registro de la jornada debe ser electrónico (art. 132, fr. XXXIV LFT). ¿Tu empresa ya lo tiene? ⏱️",
    ["Checa con rostro, QR o código", "Desde el celular o una tableta en la sucursal", "GPS y geocercas para personal en campo", "Entradas, comidas y salidas en vivo"], "#Ley40Horas"],
  ["monitor", "Monitor en vivo", "<b>Quién llegó</b> y quién no, al momento", "Quién trabaja, quién está en comida y quién no ha llegado.",
    { tipo: "celular", img: C("monitor/monitor-celular"), atras: C("monitor/monitor-tabla") }, "/funcionalidades/monitor-en-vivo",
    "Son las 9:15. ¿Sabes quién no ha llegado en cada sucursal? 👀", ["Quién trabaja, quién está en comida y quién falta", "Por área y por sucursal", "Desde tu celular, al momento"], "#Asistencia"],
  ["nomina", "Nómina", "<b>Recibos</b> firmados desde el celular", "Nómina con las checadas reales, bonos, descuentos y préstamos.",
    { tipo: "celular", img: C("nomina/mis-recibos-celular"), atras: C("nomina/nomina-por-autorizar") }, "/funcionalidades/nomina",
    "Se acabó imprimir recibos y perseguir firmas 🧾", ["Calcula con las checadas reales", "Aplica bonos, descuentos y préstamos", "Cada quien firma su recibo desde su celular"], "#Nómina"],
  ["aguinaldos", "Aguinaldos y finiquitos", "<b>Aguinaldos</b> calculados con la LFT", "Cada concepto con su fórmula, en pantalla y en el PDF para firma.",
    { tipo: "pantalla", img: C("nomina/aguinaldo-resultados") }, "/funcionalidades/nomina",
    "El aguinaldo se paga antes del 20 de diciembre (art. 87 LFT). ¿Ya lo tienes calculado? 🎄", ["Aguinaldos, finiquitos y liquidaciones con la LFT", "Cada concepto muestra su fórmula", "PDF listo para firma"], "#Aguinaldo"],
  ["vacaciones", "Vacaciones y permisos", "<b>Vacaciones</b> según la ley, sin papeles", "Los días que le tocan a cada quien y el saldo a la vista.",
    { tipo: "celular", img: C("vacaciones/mis-solicitudes-celular"), atras: C("vacaciones/panel-de-vacaciones") }, "/funcionalidades/vacaciones",
    "¿Cuántos días de vacaciones le quedan a cada quien? Sin Excel ni libretas 🏖️", ["Días por ley según antigüedad", "Permisos por día u hora", "Cada quien pide desde su celular"], "#Vacaciones"],
  ["solicitudes", "Para los jefes", "El jefe <b>aprueba</b> desde su celular", "Vacaciones y permisos de su equipo, con el saldo a la vista.",
    { tipo: "celular", img: C("solicitudes-equipo/solicitudes-de-mi-equipo-celular"), atras: C("vacaciones/planeacion-de-vacaciones") }, "/funcionalidades/permisos",
    "Que las solicitudes no se queden en un chat perdido 📲", ["El jefe ve las solicitudes de su equipo", "Aprueba con el saldo a la vista", "Historial y calendario del equipo"], "#Liderazgo"],
  ["reclutador", "Reclutador IA", "Tu <b>reclutador</b> con IA en WhatsApp", "Contesta a tus candidatos, los filtra y les agenda la entrevista.",
    { tipo: "pantalla", img: C("reclutamiento/bandeja") }, "/funcionalidades/reclutador-ia",
    "¿Cuántos mensajes de candidatos se te quedan sin contestar? 💬", ["Contesta a tus candidatos por WhatsApp", "Los filtra con tus requisitos", "Les agenda la entrevista y les recuerda"], "#Reclutamiento"],
  ["firma", "Documentos y firma", "<b>Contratos</b> firmados desde el celular", "Contratos, actas y finiquitos con foto de quien firmó.",
    { tipo: "celular", img: C("documentos/firmar-con-pin"), atras: C("documentos/contratos") }, "/funcionalidades/firma-en-linea",
    "Un contrato sin firma es un problema esperando a pasar ✍️", ["Contratos, actas y finiquitos", "Firma con PIN desde el celular", "Con foto de quien firmó"], "#Contratos"],
  ["expediente", "Expediente 360°", "<b>Expediente</b> digital de cada persona", "Con aviso de los documentos por vencer.",
    { tipo: "celular", img: C("empleados/lista-empleados-celular"), atras: C("empleados/alta-personal") }, "/funcionalidades/expediente-360",
    "En un juicio laboral el patrón tiene que probar casi todo. ¿Tienes los papeles de cada quien? 🗂️", ["La ficha completa de cada persona", "Expediente digital", "Aviso de documentos por vencer"], "#Expediente"],
  ["horas-extra", "Horas extra y turnos", "<b>Horas extra</b> dobles y triples, calculadas solas", "Turnos extra con avisos de ley por persona.",
    { tipo: "pantalla", img: C("turnos-extra/turnos-extra") }, "/funcionalidades/horas-extra",
    "Con 46 horas en 2027, las horas extra van a aumentar. Que no se te escape ninguna ⏱️", ["Turnos extra con avisos de ley", "Dobles y triples calculados solos", "Reporte de horas listo para firmar"], "#HorasExtra"],
  ["tareas", "Tareas y checklists", "<b>Checklists</b> que se califican solos", "Con foto y firma. Cumplimiento listo para bonos.",
    { tipo: "celular", img: C("tareas/contestar-checklist"), atras: C("tareas/cumplimiento") }, "/ayuda/tareas",
    "¿Se abrió la sucursal a tiempo? ¿Se limpió el área? Ya no tienes que preguntar ✅", ["Checklists con foto y firma", "Se califican solos", "Cumplimiento listo para bonos"], "#Operación"],
  ["muro", "Muro y comunicados", "<b>Avisos</b> que sí se leen", "Sabes quién ya confirmó de leído.",
    { tipo: "celular", img: C("comunicados/muro-empleado-movil"), atras: C("comunicados/administrar") }, "/ayuda/comunicados",
    "¿Tu aviso de la posada se perdió en el grupo de WhatsApp? 🎉", ["Avisos, fotos y eventos para tu equipo", "Confirmación de leído", "Directo al celular de cada quien"], "#Comunicación"],
  ["clima", "Clima laboral y NOM-035", "<b>NOM-035</b> y clima laboral con IA", "Encuestas anónimas y un plan de acción sugerido.",
    { tipo: "celular", img: C("clima/nom035-inicio-celular"), atras: C("clima/analitica") }, "/funcionalidades/clima-laboral",
    "Cierra el año sabiendo cómo está tu gente 🧠", ["Encuestas anónimas desde el celular", "Cuestionarios de la NOM-035", "Plan de acción que te sugiere Adamia AI"], "#NOM035"],
  ["incidencias", "Incidencias", "<b>Faltas y retardos</b> antes de la prenómina", "Por persona, con el reporte de horas listo para firmar.",
    { tipo: "pantalla", img: C("incidencias/centro-de-incidencias") }, "/ayuda/incidencias/centro-de-incidencias",
    "Que la prenómina no sea una cacería de faltas y retardos 📋", ["Faltas, retardos y checadas sin salida", "Por persona, antes de la prenómina", "Reporte de horas listo para firmar"], "#Nómina"],
  ["rutas", "Mapa de rutas", "<b>Tu equipo en campo</b>, en el mapa", "Dónde checó, cuánto estuvo y su recorrido.",
    { tipo: "pantalla", img: C("mapa-de-rutas/mapa-de-rutas") }, "/ayuda/mapa-de-rutas/ver-recorridos",
    "Vendedores, técnicos, choferes: ¿dónde está tu equipo en campo? 🗺️", ["Dónde checó cada persona", "Cuánto estuvo en cada lugar", "Reproduce su recorrido"], "#Ventas"],
  ["mi-espacio", "App del empleado", "Tu gente, en <b>su celular</b>", "Checa, pide permisos y vacaciones y ve sus recibos.",
    { tipo: "celular", img: C("mi-espacio/inicio"), atras: C("asistencias/asistencias-registros") }, "/ayuda/mi-espacio",
    "Menos filas en RH, más autoservicio para tu equipo 📱", ["Checa entrada y salida", "Pide permisos y vacaciones", "Ve y firma sus recibos"], "#Productividad"],
  ["evaluacion", "Evaluación de desempeño", "<b>Evaluación</b> 180°, 270° o 360°", "Con acuse de recibido y calibración en el 9-box.",
    { tipo: "celular", img: C("evaluaciones/reconocimientos"), atras: C("evaluaciones/campanas") }, "/funcionalidades/evaluacion-desempeno",
    "Arranca 2027 midiendo el desempeño con datos, no con corazonadas 🎯", ["Campañas de 180°, 270° o 360°", "Resultados con acuse de recibido", "Calibración en el 9-box"], "#Desempeño"],
  ["prestamos", "Préstamos y bonos", "<b>Préstamos</b> sin intereses que se cobran solos", "Se descuentan en cada nómina. Y bonos por asistencia.",
    { tipo: "celular", img: C("nomina/pedir-prestamo-celular"), atras: C("nomina/prestamos-lista") }, "/ayuda/nomina/prestamos",
    "La cuesta de enero llega para todos. Dale a tu equipo un préstamo en orden 💳", ["Préstamos sin intereses", "Se cobran solos en cada nómina", "Bonos por asistencia"], "#Prestaciones"],
  ["activos", "Activos y uniformes", "<b>Uniformes y equipo</b> con resguardo", "Qué tiene cada quien, confirmado desde su app.",
    { tipo: "celular", img: C("activos/mis-activos-y-uniformes"), atras: C("activos/inventario") }, "/ayuda/activos",
    "¿Quién tiene la laptop, la terminal o los uniformes? 🧰", ["Equipo y prendas por persona", "Resguardo confirmado desde su app", "Inventario al día"], "#Operación"],
  ["avisos", "Reglas de aviso", "<b>Avisos automáticos</b> de lo importante", "Retardos, faltas, contratos por vencer y cumpleaños.",
    { tipo: "pantalla", img: C("avisos/reglas-lista") }, "/funcionalidades/notificaciones-reglas",
    "Que el sistema te avise antes de que sea problema 🔔", ["Retardos y faltas", "Contratos por vencer", "Cumpleaños de tu equipo"], "#Automatización"],
];

const LAY = ["derecha", "azul"];
const posts = P.map(([slug, eyebrow, titulo, sub, visual, ruta, gancho, vin, tag], i) => {
  const enlace = utm(ruta);
  const content = `${gancho}\n\nCon ADAMIA:\n${vin.map((v) => `✅ ${v}`).join("\n")}\n\nPara empresas pequeñas, medianas y grandes.\nPide una demostración 👉 ${enlace}\n\n${HASH} ${tag}`;
  return { id: `${FECHAS[i]}-producto-${slug}`, fecha: FECHAS[i], hora: "14:00", tipo: "producto", slug, enlace, content,
    layout: LAY[i % 2], eyebrow, titulo, sub, boton: "Pide una demostración", url: "adamia.com.mx", visual };
});
if (posts.length !== FECHAS.length) throw new Error("fechas ≠ posts");
for (const p of posts) for (const k of ["img", "atras"]) if (p.visual[k] && !fs.existsSync(p.visual[k])) throw new Error(`falta ${p.visual[k]}`);
fs.writeFileSync(process.argv[2], JSON.stringify(posts, null, 1));
console.log(posts.length, "productos");
