// Pasos del proceso de contratación (R1, 17/12/2026, dueño: «Con paso Documentos»). Sin React: lo prueba
// scripts/test-reclutamiento-adaptador.mjs. 1 Revisión · 2 Entrevista · 3 Documentos · 4 Oferta → Contratado.
// «Nuevo» = aún no entra al paso 1. Descartado conserva el paso donde se quedó (si se conoce).
export const PASOS = [
  { id: "review", texto: "Revisión" },
  { id: "interview", texto: "Entrevista" },
  { id: "documents", texto: "Documentos" },
  { id: "offer", texto: "Oferta" },
];

// Índice (0-3) del paso en curso; 4 = contratado; -1 = nuevo o etapa desconocida.
export function indicePaso(etapa) {
  if (etapa === "hired") return PASOS.length;
  return PASOS.findIndex((p) => p.id === etapa);
}

export function resumenPaso(etapa, pasoDescarte = null) {
  if (etapa === "hired") return "Contratado · proceso completo";
  if (etapa === "rejected") return Number.isInteger(pasoDescarte) && pasoDescarte >= 0 ? `Descartado en el paso ${pasoDescarte + 1} de 4` : "Descartado";
  const i = indicePaso(etapa);
  if (i < 0) return "Nuevo · por revisar";
  return `Paso ${i + 1} de 4 · ${PASOS[i].texto}`;
}
