// Carruseles (posts de varias fotos) para Facebook: un sábado por semana a las 11:00. Láminas 1080×1350.
// Cada dato de ley cita su artículo; nada de cifras no publicadas en el DOF.
// Uso: node scripts/social/carruseles.mjs <salida.json>   →  render.mjs <salida.json> <carpeta>  (una imagen por lámina)
import fs from "node:fs";

const C = (x) => `public/ayuda/capturas/${x}.webp`;
const utm = (ruta) => `https://adamia.com.mx${ruta}?utm_source=facebook&utm_medium=social&utm_campaign=carrusel`;
const HASH = "#RecursosHumanos #Empresas #LeyFederalDelTrabajo #ADAMIA";

const CARRUSELES = [
  { slug: "ley-2027-5-cosas", fecha: "2026-12-12", ruta: "/funcionalidades/reloj-checador",
    gancho: "Faltan días para el 1 de enero. ¿Tu empresa ya tiene estas 5 cosas listas? 👉 Desliza",
    laminas: [
      { clase: "portada-car", titulo: "<b>Ley 2027</b>: 5 cosas antes del 1 de enero", sub: "Lo que dice la reforma a la LFT, sin rollo." },
      { num: "01", titulo: "Registro <b>electrónico</b> de la jornada", sub: "Hora de inicio y de fin de cada trabajador, por medios electrónicos.", fuente: "Art. 132, fr. XXXIV LFT" },
      { num: "02", titulo: "Jornada máxima de <b>46 horas</b>", sub: "Y baja 2 horas por año hasta llegar a 40 en 2030.", fuente: "Decreto DOF 01/05/2026" },
      { num: "03", titulo: "El sueldo <b>no baja</b>", sub: "El decreto prohíbe reducir sueldos o prestaciones por la reducción de jornada.", fuente: "Decreto DOF 01/05/2026, transitorios" },
      { num: "04", titulo: "Horas extra: <b>dobles</b> y triples", sub: "Dobles las primeras 9 a la semana; triples las que pasen de ahí.", fuente: "Arts. 67 y 68 LFT" },
      { num: "05", titulo: "Revisa tus <b>horarios</b>", sub: "Si hoy son 6 días de 8 horas, son 48: en 2027 te pasas por 2.", fuente: "Decreto DOF 01/05/2026" },
      { clase: "cierre", titulo: "ADAMIA ya registra <b>la jornada</b>", sub: "Con rostro, QR o código desde el celular, y GPS.", boton: "Pide una demostración", tel: C("reloj-checador/kiosco-celular") },
    ],
    resumen: ["Registro electrónico de la jornada (art. 132, fr. XXXIV LFT)", "Jornada máxima de 46 horas (DOF 01/05/2026)", "El sueldo no baja (DOF 01/05/2026)", "Horas extra dobles y triples (arts. 67 y 68 LFT)", "Revisa tus horarios: 48 h ya no caben"] },
  { slug: "cierre-de-ano-4-fechas", fecha: "2026-12-19", ruta: "/funcionalidades/nomina",
    gancho: "Cierre de año en RH: 4 fechas que no se te pueden pasar 📅 👉 Desliza",
    laminas: [
      { clase: "portada-car", titulo: "Cierre de año: <b>4 fechas</b> que no puedes olvidar", sub: "Aguinaldo, días de descanso y salario mínimo." },
      { num: "20/dic", titulo: "Último día para el <b>aguinaldo</b>", sub: "Al menos 15 días de salario, antes del 20 de diciembre.", fuente: "Art. 87 LFT" },
      { num: "25/dic", titulo: "Descanso <b>obligatorio</b>", sub: "Si alguien lo trabaja, recibe salario doble además del de ese día.", fuente: "Arts. 74, fr. VIII y 75 LFT" },
      { num: "1/ene", titulo: "Descanso <b>obligatorio</b>", sub: "La misma regla: si se trabaja, salario doble adicional.", fuente: "Arts. 74, fr. I y 75 LFT" },
      { num: "1/ene", titulo: "Nuevo <b>salario mínimo</b>", sub: "Rige el monto que publique la CONASAMI en el DOF. Nadie puede ganar menos.", fuente: "Art. 90 LFT · CONASAMI" },
      { clase: "cierre", titulo: "Aguinaldos calculados <b>con la LFT</b>", sub: "Cada concepto con su fórmula, en pantalla y en PDF.", boton: "Pide una demostración", tel: C("nomina/mis-recibos-celular") },
    ],
    resumen: ["20 de diciembre: aguinaldo (art. 87 LFT)", "25 de diciembre: descanso obligatorio (arts. 74 y 75 LFT)", "1 de enero: descanso obligatorio (arts. 74 y 75 LFT)", "1 de enero: nuevo salario mínimo, el que publique la CONASAMI en el DOF (art. 90 LFT)"] },
  { slug: "finiquito-o-liquidacion", fecha: "2026-12-26", ruta: "/funcionalidades/nomina",
    gancho: "¿Finiquito o liquidación? Lo que sí dice la ley, en 4 láminas ⚖️ 👉 Desliza",
    laminas: [
      { clase: "portada-car", titulo: "<b>Finiquito</b> o liquidación: lo que sí dice la ley", sub: "Para que una salida no termine en demanda." },
      { num: "01", titulo: "El <b>finiquito</b> se paga en toda salida", sub: "Con las partes proporcionales de aguinaldo, vacaciones y prima vacacional.", fuente: "Arts. 79, 80 y 87 LFT" },
      { num: "02", titulo: "Despido injustificado: <b>3 meses</b>", sub: "De salario como indemnización, si la persona no pide la reinstalación.", fuente: "Art. 48 LFT" },
      { num: "03", titulo: "Prima de antigüedad: <b>12 días</b> por año", sub: "Con tope de salario del doble del mínimo.", fuente: "Arts. 162 y 486 LFT" },
      { num: "04", titulo: "Sin aviso <b>por escrito</b>, pierdes", sub: "El despido se presume injustificado.", fuente: "Art. 47 LFT" },
      { clase: "cierre", titulo: "Finiquitos con <b>su fórmula</b>", sub: "ADAMIA calcula finiquitos y liquidaciones con la LFT, listos para firma.", boton: "Pide una demostración", tel: C("documentos/firmar-con-pin") },
    ],
    resumen: ["El finiquito se paga en toda salida (arts. 79, 80 y 87 LFT)", "Despido injustificado: 3 meses de salario (art. 48 LFT)", "Prima de antigüedad: 12 días por año (arts. 162 y 486 LFT)", "Sin aviso por escrito, el despido se presume injustificado (art. 47 LFT)"] },
  { slug: "adamia-en-5-pantallas", fecha: "2027-01-02", ruta: "/",
    gancho: "Arranca 2027 con todo RH en un solo lugar. ADAMIA en 5 pantallas 📲 👉 Desliza",
    laminas: [
      { clase: "portada-car", titulo: "Todo tu RH, <b>en el celular</b>", sub: "ADAMIA en 5 pantallas." },
      { num: "01", titulo: "<b>Checa</b> con tu rostro", sub: "Rostro, QR o código, con GPS.", tel: C("reloj-checador/kiosco-celular") },
      { num: "02", titulo: "<b>Quién llegó</b>, al momento", sub: "Monitor en vivo por área y sucursal.", tel: C("monitor/monitor-celular") },
      { num: "03", titulo: "<b>Recibos</b> firmados", sub: "Cada quien firma su recibo desde su celular.", tel: C("nomina/mis-recibos-celular") },
      { num: "04", titulo: "<b>Vacaciones</b> sin papeles", sub: "Los días por ley y el saldo a la vista.", tel: C("vacaciones/mis-solicitudes-celular") },
      { num: "05", titulo: "<b>Firma</b> con tu PIN", sub: "Contratos, actas y finiquitos desde el celular.", tel: C("documentos/firmar-con-pin") },
      { clase: "cierre", titulo: "Pruébalo en <b>tu empresa</b>", sub: "Para empresas pequeñas, medianas y grandes.", boton: "Pide una demostración" },
    ],
    resumen: ["Checador con rostro, QR o código", "Monitor en vivo", "Recibos firmados desde el celular", "Vacaciones según la ley", "Firma con PIN"] },
];

const posts = [];
for (const c of CARRUSELES) {
  const enlace = utm(c.ruta);
  const n = c.laminas.length;
  const imagenes = c.laminas.map((l, i) => {
    const id = `${c.fecha}-carrusel-${c.slug}-${String(i + 1).padStart(2, "0")}`;
    posts.push({ id, layout: "lamina", clase: l.clase ?? "paso", pag: `${i + 1}/${n}`, ...l });
    return id;
  });
  c.post = { id: `${c.fecha}-carrusel-${c.slug}`, fecha: c.fecha, hora: "11:00", tipo: "carrusel", slug: c.slug, enlace, imagenes,
    content: `${c.gancho}\n\n${c.resumen.map((r) => `✅ ${r}`).join("\n")}\n\nCon ADAMIA lo tienes resuelto. Pide una demostración 👉 ${enlace}\n\n${HASH}` };
  for (const l of c.laminas) if (l.tel && !fs.existsSync(l.tel)) throw new Error(`falta ${l.tel}`);
}
const [, , salida] = process.argv;
fs.writeFileSync(salida, JSON.stringify(posts, null, 1));
fs.writeFileSync(salida.replace(/\.json$/, "-posts.json"), JSON.stringify(CARRUSELES.map((c) => c.post), null, 1));
console.log(CARRUSELES.length, "carruseles,", posts.length, "láminas");
