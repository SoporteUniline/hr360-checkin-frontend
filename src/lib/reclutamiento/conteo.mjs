// Conteo único de candidatos por vacante (F0 · OT-001a).
// postulaciones = candidatos con proceso (web, bolsa, registro de RH o WhatsApp que ya inició proceso).
// sinProceso = conversaciones de WhatsApp que aún no son postulación (solo lectura).
// Ambos grupos no se traslapan: un candidato de WhatsApp con proceso ya es postulación.
export function candidatosDeVacante(data, vacancyId) {
  const id = String(vacancyId);
  const postulaciones = (data?.candidates || []).filter((c) => String(c.vacancyId) === id);
  const sinProceso = (data?.whatsappCandidates || []).filter((c) => String(c.vacancyId) === id);
  const todos = [...postulaciones, ...sinProceso];
  return {
    postulaciones,
    sinProceso,
    todos,
    total: todos.length,
    porRevisar: todos.filter((c) => c.stage === "new").length,
    porWhatsapp: todos.filter((c) => c.origin === "whatsapp").length,
  };
}
