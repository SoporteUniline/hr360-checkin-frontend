// Extras de ADAMIA (aprobados por Diego el 08/12/2026): cuenta regresiva de la Ley 2027 en historias (8:00, del 9 al 31 de
// diciembre), campaña «Comenta LEY y te mando el checklist» y posts para contadores. Sin costo.
// Uso: node scripts/social/extras-adamia.mjs <salida.json>
import fs from "node:fs";

const C = (x) => `public/ayuda/capturas/${x}.webp`;
const utm = (ruta, camp) => `https://adamia.com.mx${ruta}?utm_source=facebook&utm_medium=social&utm_campaign=${camp}`;
const HASH = "#RecursosHumanos #Empresas #Ley40Horas #ADAMIA";

// Tips verificados (se citan en cada historia).
const TIPS = [
  ["Registro <b>electrónico</b> de la jornada: hora de inicio y fin de cada trabajador.", "Art. 132, fr. XXXIV LFT"],
  ["La jornada máxima baja a <b>46 horas</b> a la semana.", "Decreto DOF 01/05/2026"],
  ["El sueldo <b>no puede bajar</b> por la reducción de jornada.", "Decreto DOF 01/05/2026, transitorios"],
  ["Horas extra: <b>dobles</b> las primeras 9 a la semana; <b>triples</b> las que pasen.", "Arts. 67 y 68 LFT"],
  ["¿Lista de papel firmada? <b>Ya no cumple</b>: el registro debe ser electrónico.", "Art. 132, fr. XXXIV LFT"],
];

const posts = [];
for (let i = 0; i < 23; i++) {
  const d = new Date(Date.UTC(2026, 11, 9 + i));
  const fecha = d.toISOString().slice(0, 10);
  const faltan = 23 - i; // días que faltan para el 1 de enero de 2027
  const [tip, fuente] = TIPS[i % TIPS.length];
  posts.push({ id: `${fecha}-historia-ley2027-${faltan}`, fecha, hora: "08:00", tipo: "historia", layout: "historia",
    eyebrow: "Ley 2027 · 1 de enero", faltan: faltan === 1 ? "Falta" : "Faltan", grande: String(faltan), dias: faltan === 1 ? "día" : "días",
    tip: tip.replace(/<b>/g, '<b style="color:#7cc4ff">'), fuente, url: "adamia.com.mx",
    fbTipo: "story", content: `Faltan ${faltan} ${faltan === 1 ? "día" : "días"} para la Ley 2027. ${tip.replace(/<\/?b>/g, "")} (${fuente})`,
    enlace: utm("/recursos/ley-2027", "historia") });
}

const ley = utm("/recursos/ley-2027", "comenta");
posts.push({ id: "2026-12-10-comenta-ley", fecha: "2026-12-10", hora: "19:30", tipo: "comenta", layout: "centro",
  eyebrow: "Checklist gratis", titulo: "Comenta <b>LEY</b> y te mando el checklist", sub: "15 puntos para cumplir la Ley 2027 antes del 1 de enero.",
  boton: "Comenta LEY 👇", url: "adamia.com.mx", visual: { tipo: "portada", img: "public/descargas/ebooks/ley-2027/portada.webp" }, enlace: ley,
  content: `¿Tu empresa ya está lista para el 1 de enero? ⏰\n\nComenta LEY y te mando por mensaje el checklist gratis de 15 puntos para revisar con tu contador:\n✅ Registro electrónico de la jornada\n✅ Jornada de 46 horas\n✅ Horas extra con la reforma\n\n👇 Escribe LEY en los comentarios\n\n${HASH}` });

const cont = [
  ["2026-12-11", "contadores-ley2027", "Para contadores y despachos", "Ley 2027: <b>tus clientes</b> te van a preguntar", "El registro de jornada es obligación del patrón desde el 1 de enero.",
    { tipo: "celular", img: C("reloj-checador/kiosco-celular"), atras: C("reloj-checador/configuracion-del-checador") }, "/funcionalidades/reloj-checador",
    "Contador: en enero tus clientes te van a preguntar por el registro electrónico de la jornada (art. 132, fr. XXXIV LFT). Llega con la respuesta 💼",
    ["Checador con rostro, QR o código desde el celular", "GPS y geocercas para personal en campo", "Reporte de horas listo para la nómina"]],
  ["2027-01-06", "contadores-prenomina", "Para contadores y despachos", "<b>Prenómina</b> sin perseguir faltas", "Faltas, retardos y checadas sin salida, listos antes de la nómina.",
    { tipo: "pantalla", img: C("incidencias/centro-de-incidencias") }, "/ayuda/incidencias/centro-de-incidencias",
    "Contador: ¿cuántas horas se te van cada quincena cuadrando faltas y retardos de tus clientes? ⏳",
    ["Faltas, retardos y checadas sin salida por persona", "Todo listo antes de la prenómina", "Nómina calculada con las checadas reales"]],
];
for (const [fecha, slug, eyebrow, titulo, sub, visual, ruta, gancho, vin] of cont) {
  const enlace = utm(ruta, "contadores");
  posts.push({ id: `${fecha}-${slug}`, fecha, hora: "12:00", tipo: "contadores", layout: "derecha", eyebrow, titulo, sub, boton: "Pide una demostración",
    url: "adamia.com.mx", visual, enlace,
    content: `${gancho}\n\nCon ADAMIA:\n${vin.map((v) => `✅ ${v}`).join("\n")}\n\nPide una demostración 👉 ${enlace}\n\n#Contadores #Nómina #RecursosHumanos #ADAMIA` });
}
for (const p of posts) for (const k of ["img", "atras"]) if (p.visual?.[k] && !fs.existsSync(p.visual[k])) throw new Error(`falta ${p.visual[k]}`);
fs.writeFileSync(process.argv[2], JSON.stringify(posts, null, 1));
console.log(posts.length, "extras");
