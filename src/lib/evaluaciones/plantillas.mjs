// Galería «Plantillas de evaluación» (15/12/2026, mockup aprobado EvaluacionPlantillas / EvaluacionVistaPrevia).
// Reglas de presentación de las plantillas profesionales: todo el contenido (preguntas, pesos, quién evalúa, minutos)
// llega del servidor (GET /template-library); aquí solo se arma el texto y el color de cada tarjeta.

// Color de la etiqueta por tipo (fondo suave + texto oscuro, sin degradados). Tipo desconocido: gris.
export const COLOR_TIPO = {
  360: "bg-blue-100 text-blue-800",
  180: "bg-green-100 text-green-800",
  competencias: "bg-amber-100 text-amber-900",
  objetivos: "bg-violet-100 text-violet-800",
  periodo_prueba: "bg-teal-100 text-teal-800",
  operativo: "bg-red-100 text-red-800",
  puesto: "bg-slate-100 text-slate-700",
};
export const colorTipo = (tipo) => COLOR_TIPO[tipo] || COLOR_TIPO.puesto;

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// «Jefe 40 %», «Su equipo 25 %»… en el orden del servidor.
export const chipsQuienEvalua = (evaluadores = []) => evaluadores.map((e) => `${e.label} ${e.weight} %`);

// «24 preguntas · 12 min · equipo y pares anónimos».
export function metaTarjeta(p) {
  return [plural(p.questions, "pregunta", "preguntas"), p.minutes ? `${p.minutes} min` : null, p.note || null]
    .filter(Boolean)
    .join(" · ");
}

// Renglón de una categoría en la vista previa: «20 % · 5 preguntas», «2 preguntas abiertas» o, si tiene Sí/No sin
// calificación, «Sin calificación · 2 preguntas».
export function resumenCategoria(c) {
  const n = c.questions?.length || 0;
  if (Number(c.weight) > 0) return `${c.weight} % · ${plural(n, "pregunta", "preguntas")}`;
  if (n && c.questions.every((q) => q.type === "text")) return plural(n, "pregunta abierta", "preguntas abiertas");
  return `Sin calificación · ${plural(n, "pregunta", "preguntas")}`;
}

// Nota de una pregunta que no es de escala (la de escala usa la fila de 1 a 5).
export const TIPO_RESPUESTA = { boolean: "Sí / No", text: "Respuesta abierta", choice: "Opción múltiple", number: "Número" };

// Orden de la galería: la destacada primero; el resto como viene del servidor.
export const ordenGaleria = (lista = []) => [...lista.filter((p) => p.featured), ...lista.filter((p) => !p.featured)];
