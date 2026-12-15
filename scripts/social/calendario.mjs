// Calendario de Facebook (Gestor de RS): 30 días desde el 09/12/2026, 2 posts diarios (recurso 10:00, ley 17:30 CDMX).
// Uso: node scripts/social/calendario.mjs <salida.json>
// Cada tip de ley cita su artículo; nada de cifras no publicadas en el DOF (p. ej. salario mínimo 2027).
import fs from "node:fs";
import { RECURSOS } from "../../src/lib/recursos/catalogo.mjs";
import { EBOOKS } from "../../src/lib/ebooks/catalogo.mjs";

const SITIO = "https://adamia.com.mx";
const utm = (ruta, camp) => `${SITIO}${ruta}?utm_source=facebook&utm_medium=social&utm_campaign=${camp}`;
const corto = (ruta) => `adamia.com.mx${ruta}`;
const HASH = "#RecursosHumanos #Pymes #ADAMIA";

// [slug, título imagen, sub imagen, gancho del copy, hashtags extra]
export const REC = [
  ["aguinaldo-ptu", "<b>Aguinaldo</b> sin errores este diciembre", "Quién, cuánto, cuándo y la parte exenta de ISR.", "¿Ya calculaste el aguinaldo? Faltan días para el 20 de diciembre 🎄", "#Aguinaldo"],
  ["excel-presupuesto-anual-de-rh", "<b>Presupuesto</b> de RH 2027 en un Excel", "Presupuesto contra real, por rubro y por mes.", "Cierra 2026 y arranca 2027 con números claros 📊", "#Presupuesto"],
  ["vacaciones-dignas", "<b>Vacaciones</b> dignas sin errores", "Tabla por antigüedad, prima vacacional y calculadora.", "¿Cuántos días le tocan a cada quien? Que no te agarren en curva 🏖️", "#Vacaciones"],
  ["plantilla-politica-de-empresa", "<b>Políticas</b> claras, equipo tranquilo", "La estructura de 6 partes con acuse de recibo.", "Una regla que no está por escrito es una regla que se discute 📝", "#Políticas"],
  ["ley-2027", "<b>Ley 2027</b> sin sustos", "Registro electrónico de jornada y 46 horas.", "El 1 de enero cambia la jornada laboral. ¿Tu empresa ya está lista? ⏰", "#Ley40Horas"],
  ["horas-extra-2027", "<b>Horas extra</b> sin sorpresas", "Dobles, triples, topes 2026–2030 y calculadora.", "Con 46 horas, horas que eran normales pueden volverse extra ⏱️", "#HorasExtra"],
  ["calendario-2027", "<b>Todo 2027</b> en un calendario", "IMSS, INFONAVIT, PTU, aguinaldo y días festivos.", "Las fechas que tu nómina no puede olvidar en 2027 📅", "#Nómina"],
  ["salario-minimo-2027", "<b>Salario mínimo</b> 2027: prepárate", "Escenarios, impacto en IMSS e ISR y calculadora.", "El 1 de enero sube el mínimo y mueve toda la nómina 💰", "#SalarioMínimo"],
  ["excel-indicadores-de-rh", "<b>Mide</b> tu rotación y ausentismo", "Indicadores de RH con cada fórmula explicada.", "Lo que no se mide no se mejora 📈", "#IndicadoresRH"],
  ["ia-politica", "Tu <b>política</b> en 1 minuto con IA", "Asistencia, vacaciones, celular, home office o vestimenta.", "¿Hoja en blanco? Deja que la IA te dé el primer borrador ✨", "#IA"],
  ["expediente-laboral", "<b>Expediente</b> laboral completo", "Qué guardar, cuánto tiempo y checklist en Excel.", "En un juicio laboral, el patrón tiene que probar casi todo 🗂️", "#Expediente"],
  ["contratar-sin-errores", "<b>Contrata</b> sin errores", "De la vacante al alta en el IMSS en 10 pasos.", "Contratar mal sale caro: demandas, multas y rotación 🤝", "#Reclutamiento"],
  ["plantilla-perfil-de-puesto", "<b>Perfil</b> de puesto listo en Word", "Escolaridad, experiencia y competencias por nivel.", "Antes de publicar la vacante, define a quién buscas 🎯", "#PerfilDePuesto"],
  ["plantilla-descripcion-de-puesto", "<b>Descripción</b> de puesto que sí se usa", "Funciones, indicadores y condiciones de trabajo.", "Que cada quien sepa qué se espera de su puesto 📋", "#DescripciónDePuesto"],
  ["ia-descripcion-puesto", "<b>Describe</b> un puesto con IA", "Escribe el puesto y ADAMIA propone funciones e indicadores.", "Escribe el nombre del puesto y listo ✨", "#IA"],
  ["primer-ano-en-rh", "Tu <b>primer año</b> en RH", "Leyes, calendario, nómina básica y plan de 90 días.", "¿Te tocó RH en una pyme y nadie te explicó nada? Esto es para ti 🙌", "#RH"],
  ["despidos-y-bajas", "<b>Despidos</b> y bajas sin demandas", "Finiquito vs. liquidación, rescisión y aviso.", "Un despido sin aviso por escrito se presume injustificado ⚠️", "#Despidos"],
  ["finiquito-y-liquidacion", "<b>Finiquito</b> y liquidación paso a paso", "Prima de antigüedad, indemnización y calculadora.", "¿Finiquito o liquidación? No son lo mismo 🧮", "#Finiquito"],
  ["salario-diario-integrado", "<b>SDI</b> sin enredos", "Factores por antigüedad, topes y calculadora.", "El SDI no es el sueldo, y el IMSS lo sabe 📑", "#IMSS"],
  ["excel-organigrama-plantilla-de-personal", "<b>Organigrama</b> y plantilla de personal", "Puestos, vacantes y costo mensual por área.", "¿Cuántos puestos tienes y cuánto cuestan? 🏢", "#Organigrama"],
  ["reglamento-interior", "<b>Reglamento</b> interior que sí se puede aplicar", "Las 11 fracciones del art. 423 y plantilla en Word.", "Sin reglamento depositado, sancionar es tu palabra contra la suya ⚖️", "#Reglamento"],
  ["plantilla-reglamento-interior-de-trabajo", "<b>Reglamento</b> interior en Word", "Los temas del art. 423 LFT, listos para completar.", "Empieza el año con las reglas claras 📘", "#Reglamento"],
  ["ley-silla", "<b>Ley Silla</b> en una semana", "Lo que pide la ley y un plan para cumplir.", "¿Tu equipo trabaja de pie? Esto ya es obligatorio 🪑", "#LeySilla"],
  ["incapacidades-imss", "<b>Incapacidades</b> IMSS sin dudas", "Quién paga, formatos ST-7 y ST-2 y checklist.", "¿Pagas los primeros 3 días? ¿Pagas cuotas? Te lo explicamos 🏥", "#IMSS"],
  ["nom-035", "<b>NOM-035</b> según tu tamaño", "Qué te toca con 15, 50 o más personas.", "La NOM-035 no pide lo mismo a todas las empresas 🧠", "#NOM035"],
  ["teletrabajo-nom-037", "<b>Teletrabajo</b> en regla", "Contrato, equipo, desconexión y NOM-037.", "Si trabajan desde casa más del 40 % del tiempo, ya es teletrabajo 🏠", "#Teletrabajo"],
  ["excel-dnc-plan-de-capacitacion", "<b>Plan anual</b> de capacitación 2027", "DNC, calendario, costos y datos para la DC-3.", "Enero es el mes para planear la capacitación del año 🎓", "#Capacitación"],
  ["excel-matriz-de-competencias", "<b>Brechas</b> de competencias a la vista", "Nivel requerido vs. nivel real, en colores.", "¿Quién necesita capacitación y en qué? 🧩", "#Competencias"],
  ["excel-encuesta-de-salida", "<b>Por qué</b> se va tu gente", "Encuesta de salida con análisis automático.", "Cada renuncia trae un dato que vale oro 🚪", "#Rotación"],
  ["como-redactar-una-politica-de-empresa", "Cómo <b>redactar</b> una política", "Las 6 partes que toda política necesita.", "Guía rápida con ejemplos de asistencia, vacaciones y celular ✍️", "#Políticas"],
];

// [eyebrow-k, grande, texto tarjeta, título imagen, fuente, copy, ruta de enlace]
const LEY = [
  ["Art. 87 LFT", "15", "días de salario, como mínimo, de aguinaldo", "<b>Aguinaldo</b> antes del 20 de diciembre", "Art. 87, Ley Federal del Trabajo", "El aguinaldo es de al menos 15 días de salario y se paga antes del 20 de diciembre (art. 87 LFT). Aplica a toda persona trabajadora, sin importar su puesto.", "/recursos/aguinaldo-ptu"],
  ["Art. 87 LFT", "Sí", "proporcional al tiempo trabajado si no cumplió el año", "¿<b>Entró a medio año</b>? También le toca", "Art. 87, Ley Federal del Trabajo", "¿Alguien entró en junio o salió en octubre? También le toca aguinaldo, en proporción al tiempo trabajado en el año (art. 87 LFT).", "/recursos/aguinaldo-ptu"],
  ["Art. 76 LFT", "12", "días mínimos de vacaciones al cumplir 1 año", "<b>12 días</b> de vacaciones desde el primer año", "Art. 76, Ley Federal del Trabajo", "Desde el primer año de servicio corresponden al menos 12 días de vacaciones pagadas; suben 2 días por año hasta 20 en el quinto año, y después 2 más por cada 5 años (art. 76 LFT).", "/recursos/vacaciones-dignas"],
  ["Art. 80 LFT", "25%", "de prima vacacional, como mínimo", "La <b>prima vacacional</b> no es opcional", "Art. 80, Ley Federal del Trabajo", "Sobre los salarios del periodo de vacaciones se paga una prima de al menos 25 % (art. 80 LFT).", "/recursos/vacaciones-dignas"],
  ["Art. 132, fr. XXXIV LFT", "1/ene", "registro electrónico de la jornada obligatorio", "<b>Registro</b> electrónico de jornada en 2027", "Art. 132, fr. XXXIV LFT (DOF 01/05/2026)", "Desde el 1 de enero de 2027 el patrón debe registrar por medios electrónicos la hora de inicio y fin de la jornada de cada trabajador (art. 132, fr. XXXIV LFT, reforma DOF 01/05/2026). Las disposiciones de detalle las publica la STPS.", "/recursos/ley-2027"],
  ["Arts. 67 y 68 LFT", "×2 ×3", "horas extra: dobles las primeras 9 semanales; triples el excedente", "<b>Horas extra:</b> dobles y triples", "Arts. 67 y 68, Ley Federal del Trabajo", "Las horas extra se pagan al doble. Las que pasen de 9 a la semana se pagan al triple (arts. 67 y 68 LFT).", "/recursos/horas-extra-2027"],
  ["Decreto DOF 01/05/2026", "46 h", "jornada máxima semanal en 2027, rumbo a 40 en 2030", "En 2027 la jornada baja a <b>46 horas</b>", "Decreto de reforma a la LFT, DOF 01/05/2026", "En 2027 la jornada máxima semanal baja de 48 a 46 horas y seguirá bajando 2 horas por año hasta 40 en 2030. El decreto prohíbe reducir sueldos por este cambio (DOF 01/05/2026, transitorios).", "/recursos/ley-2027"],
  ["Art. 90 LFT", "$", "nadie puede ganar menos del salario mínimo de su zona", "<b>Salario mínimo</b> 2027: lo que sí es oficial", "Art. 90 LFT · resolución CONASAMI en el DOF", "Nadie puede ganar menos del salario mínimo de su zona (art. 90 LFT). La cifra de 2027 la fija la CONASAMI y es oficial cuando se publica en el DOF; rige desde el 1 de enero. Desconfía de montos que circulen antes.", "/recursos/salario-minimo-2027"],
  ["Art. 88 LFT", "7 / 15", "días máximos entre pagos: trabajo material / demás", "¿Cada cuánto <b>debes pagar</b>?", "Art. 88, Ley Federal del Trabajo", "El salario se paga en plazos de máximo una semana para quien hace trabajo material y de máximo 15 días para los demás (art. 88 LFT).", "/blog/recursos"],
  ["Art. 110 LFT", "No", "descuentos al salario fuera de los casos que marca la ley", "<b>Descuentos</b> al salario: solo los que permite la ley", "Art. 110, Ley Federal del Trabajo", "Los descuentos al salario están prohibidos salvo los casos y con los límites del art. 110 LFT (deudas con el patrón, INFONAVIT, pensión alimenticia, entre otros).", "/blog/recursos/ia-politica"],
  ["Art. 804 LFT", "+1 año", "conserva contratos, nóminas y recibos tras la baja", "<b>Guarda</b> los documentos de cada trabajador", "Art. 804, Ley Federal del Trabajo", "Contratos, listas de raya o nómina, recibos y controles de asistencia se conservan mientras dure la relación y hasta un año después (art. 804 LFT).", "/recursos/expediente-laboral"],
  ["Arts. 24 y 25 LFT", "Por escrito", "las condiciones de trabajo se hacen constar por escrito", "El contrato va <b>por escrito</b>", "Arts. 24 y 25, Ley Federal del Trabajo", "Las condiciones de trabajo deben constar por escrito, y el contrato lleva datos mínimos: puesto, jornada, salario, lugar de trabajo y más (arts. 24 y 25 LFT).", "/recursos/contratar-sin-errores"],
  ["Art. 133, fr. I LFT", "0", "requisitos discriminatorios en una vacante", "Vacantes <b>sin discriminar</b>", "Art. 133, fr. I, Ley Federal del Trabajo", "El patrón no puede negarse a aceptar trabajadores por origen, género, edad, discapacidad, estado civil u otro criterio discriminatorio (art. 133, fr. I LFT). Revisa tus vacantes.", "/blog/recursos/plantilla-perfil-de-puesto"],
  ["Arts. 74 y 75 LFT", "25/dic", "descanso obligatorio; si se trabaja, salario doble adicional", "El <b>25 de diciembre</b> es descanso obligatorio", "Arts. 74, fr. VIII y 75, Ley Federal del Trabajo", "El 25 de diciembre es día de descanso obligatorio. Quien lo trabaje recibe, además de su salario del día, un salario doble (arts. 74 y 75 LFT).", "/recursos/calendario-2027"],
  ["Art. 39-A LFT", "30", "días máximos de periodo de prueba (180 en puestos de dirección)", "<b>Periodo de prueba:</b> máximo 30 días", "Art. 39-A, Ley Federal del Trabajo", "El periodo de prueba no puede pasar de 30 días; solo en puestos de dirección, gerenciales o técnicos especializados llega a 180 (art. 39-A LFT).", "/recursos/contratar-sin-errores"],
  ["Art. 69 LFT", "6 + 1", "por cada 6 días de trabajo, 1 de descanso con goce de salario", "Un día de <b>descanso</b> por cada seis", "Art. 69, Ley Federal del Trabajo", "Por cada seis días de trabajo corresponde al menos un día de descanso con salario íntegro (art. 69 LFT).", "/recursos/primer-ano-en-rh"],
  ["Art. 47 LFT", "Aviso", "sin aviso de rescisión por escrito, el despido se presume injustificado", "Despide <b>por escrito</b> o pierdes", "Art. 47, Ley Federal del Trabajo", "Al rescindir por causa justificada debes dar aviso por escrito con la conducta y la fecha. Si falta, el despido se presume injustificado (art. 47 LFT).", "/recursos/despidos-y-bajas"],
  ["Art. 48 LFT", "3 meses", "de salario de indemnización en despido injustificado", "Despido injustificado: <b>3 meses</b>", "Art. 48, Ley Federal del Trabajo", "Ante un despido injustificado, la persona puede pedir la reinstalación o una indemnización de 3 meses de salario, más salarios vencidos con los límites de la ley (art. 48 LFT).", "/recursos/finiquito-y-liquidacion"],
  ["Arts. 162 y 486 LFT", "12", "días de salario por año: prima de antigüedad", "<b>Prima de antigüedad:</b> 12 días por año", "Arts. 162 y 486, Ley Federal del Trabajo", "La prima de antigüedad es de 12 días de salario por año de servicio, con tope de salario del doble del mínimo (arts. 162 y 486 LFT).", "/recursos/finiquito-y-liquidacion"],
  ["Art. 15, fr. I LSS", "5", "días hábiles para dar de alta en el IMSS", "<b>Alta en el IMSS</b>: 5 días hábiles", "Art. 15, fr. I, Ley del Seguro Social", "El patrón debe inscribir a sus trabajadores en el IMSS en un plazo no mayor de 5 días hábiles (art. 15, fr. I LSS). Lo prudente: darlo de alta antes de que empiece.", "/recursos/contratar-sin-errores"],
  ["Art. 423, fr. X LFT", "8", "días máximos de suspensión como medida disciplinaria", "Suspensión: <b>máximo 8 días</b>", "Art. 423, fr. X, Ley Federal del Trabajo", "Una suspensión disciplinaria no puede exceder de 8 días, y la persona tiene derecho a ser oída antes de aplicarla (art. 423, fr. X LFT).", "/recursos/reglamento-interior"],
  ["Art. 74, fr. I LFT", "1/ene", "día de descanso obligatorio", "El <b>1 de enero</b> se descansa", "Art. 74, fr. I, Ley Federal del Trabajo", "El 1 de enero es descanso obligatorio. Si alguien lo trabaja, recibe salario doble además del de ese día (arts. 74 y 75 LFT).", "/recursos/calendario-2027"],
  ["Art. 132, fr. V LFT", "🪑", "asientos con respaldo suficientes para tu equipo", "La <b>Ley Silla</b> ya es obligatoria", "Art. 132, fr. V LFT (DOF 19/12/2024)", "El patrón debe tener sillas o asientos con respaldo suficientes y permitir que su gente se siente periódicamente (art. 132, fr. V LFT, reforma DOF 19/12/2024).", "/recursos/ley-silla"],
  ["Arts. 96 y 98 LSS", "60%", "del salario lo paga el IMSS desde el 4.º día de incapacidad", "<b>Incapacidad</b> por enfermedad: ¿quién paga?", "Arts. 96 y 98, Ley del Seguro Social", "En enfermedad general, el IMSS paga un subsidio del 60 % del salario de cotización a partir del 4.º día de incapacidad (arts. 96 y 98 LSS).", "/recursos/incapacidades-imss"],
  ["NOM-035-STPS-2018", "Todas", "las empresas necesitan su política de riesgo psicosocial", "<b>NOM-035</b>: la política es para todos", "NOM-035-STPS-2018, numeral 5.1", "Sin importar su tamaño, todo centro de trabajo debe tener por escrito, aplicar y difundir una política de prevención de riesgos psicosociales (NOM-035-STPS-2018, 5.1).", "/recursos/nom-035"],
  ["Art. 330-A LFT", "40%", "del tiempo en casa ya es teletrabajo", "¿Home office o <b>teletrabajo</b>?", "Art. 330-A, Ley Federal del Trabajo", "Si más del 40 % del tiempo se trabaja en casa u otro lugar elegido por la persona, aplica el régimen de teletrabajo (art. 330-A LFT).", "/recursos/teletrabajo-nom-037"],
  ["Art. 153-V LFT", "DC-3", "constancia de competencias de cada capacitación", "Capacitación con <b>constancia</b>", "Art. 153-V, Ley Federal del Trabajo", "Al terminar una capacitación, la persona recibe su constancia de competencias o habilidades laborales (art. 153-V LFT); en la STPS se conoce como formato DC-3.", "/blog/recursos/excel-dnc-plan-de-capacitacion"],
  ["Art. 170, fr. II LFT", "6 + 6", "semanas de descanso antes y después del parto", "<b>Maternidad:</b> 12 semanas de descanso", "Art. 170, fr. II, Ley Federal del Trabajo", "Las madres trabajadoras tienen 6 semanas de descanso antes y 6 después del parto, con salario íntegro; pueden pasar hasta 4 de las previas a después (art. 170, fr. II LFT).", "/recursos/primer-ano-en-rh"],
  ["Art. 132, fr. XXVII Bis LFT", "5", "días laborables de permiso de paternidad con goce de sueldo", "<b>Paternidad:</b> 5 días con goce", "Art. 132, fr. XXVII Bis, Ley Federal del Trabajo", "Los hombres trabajadores tienen 5 días laborables de permiso con goce de sueldo por el nacimiento o la adopción de un hijo (art. 132, fr. XXVII Bis LFT).", "/recursos/primer-ano-en-rh"],
  ["Art. 71 LFT", "25%", "de prima dominical, como mínimo", "¿Trabajan en <b>domingo</b>?", "Art. 71, Ley Federal del Trabajo", "Quien trabaje en domingo recibe una prima de al menos 25 % sobre su salario de los días ordinarios (art. 71 LFT).", "/blog/como-redactar-una-politica-de-empresa"],
];

const LAY_R = ["derecha", "centro", "azul"];
const LAY_L = ["dato-navy", "derecha", "dato"];
const W_LETRA = { word: ["W", "#1d5cf5", "Plantilla Word"], guia: ["G", "#0b1240", "Guía ADAMIA"] };

export function visualRecurso(r) {
  if (r.tipo === "ebook") return { tipo: "portada", img: `public${r.portada.split("?")[0]}` };
  if (r.tipo === "excel") return { tipo: "hoja", img: `public${r.vista}` };
  if (r.tipo === "ia") return { tipo: "ia", titulo: r.titulo, campo: r.slug === "ia-politica" ? "TEMA" : "PUESTO", valor: r.slug === "ia-politica" ? "Asistencia y puntualidad" : "Auxiliar de almacén" };
  const [letra, color, etiqueta] = W_LETRA[r.tipo];
  const items = r.incluye?.slice(0, 4) ?? (r.tipo === "guia" ? ["Objetivo y alcance", "Qué sí y qué no", "Consecuencias", "Ejemplos listos"] : []);
  return { tipo: "doc", letra, color, etiqueta, titulo: r.titulo, items };
}
export const eyebrowRec = (r) => ({ ebook: "Ebook gratis", word: "Plantilla Word gratis", excel: "Plantilla Excel gratis", ia: "Hazlo con IA · gratis", guia: "Guía gratis" })[r.tipo];
export const botonRec = (r) => ({ ebook: "Descárgalo gratis", word: "Descárgala gratis", excel: "Descárgala gratis", ia: "Pruébalo gratis", guia: "Lee la guía" })[r.tipo];
const bulletsDe = (r) => {
  if (r.tipo === "ebook") return EBOOKS.find((e) => e.slug === r.slug).bullets;
  return r.incluye ?? [];
};

if (import.meta.url === `file://${process.argv[1]}`) {
const fecha = (i) => { const d = new Date(Date.UTC(2026, 11, 9 + i)); return d.toISOString().slice(0, 10); };
const posts = [];
REC.forEach(([slug, tImg, sub, gancho, tag], i) => {
  const r = RECURSOS.find((x) => x.slug === slug);
  if (!r) throw new Error(`No existe el recurso ${slug}`);
  const link = utm(r.ruta, "recurso");
  const bl = bulletsDe(r).slice(0, 4).map((b) => `✅ ${b}`).join("\n");
  const content = `${gancho}\n\n${r.titulo}: ${r.descripcion}\n${bl ? `\n${bl}\n` : ""}\n${botonRec(r)} 👉 ${link}\n\n${HASH} ${tag}`;
  const f = fecha(i);
  posts.push({ id: `${f}-recurso-${slug}`, fecha: f, hora: "10:00", tipo: "recurso", recurso: r.tipo, slug, enlace: link, content,
    layout: LAY_R[i % 3], eyebrow: eyebrowRec(r), titulo: tImg, sub, boton: botonRec(r), url: corto(r.ruta), visual: visualRecurso(r) });

  const [k, grande, texto, tLey, fuente, copy, ruta] = LEY[i];
  const linkL = utm(ruta, "ley");
  const contentL = `📌 Lo que dice la ley\n\n${copy}\n\nFuente: ${fuente}.\n\nMás detalle, gratis 👉 ${linkL}\n\n#LeyFederalDelTrabajo ${HASH}`;
  posts.push({ id: `${f}-ley-${i + 1}`, fecha: f, hora: "17:30", tipo: "ley", fuente, enlace: linkL, content: contentL,
    layout: LAY_L[i % 3], eyebrow: "Lo que dice la ley", titulo: tLey, sub: null, boton: "Conoce más", url: corto(ruta),
    visual: { tipo: "ley", k, grande, texto, fuente } });
});
fs.writeFileSync(process.argv[2], JSON.stringify(posts, null, 1));
console.log(posts.length, "posts");
}
