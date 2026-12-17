// Direcciones de antes de F1 (OT-003) → su lugar nuevo en Candidatos, conservando los filtros que traían.
// /seleccion → /candidatos?vista=kanban · /contrataciones → /candidatos?etapa=offer,hired (si no traía etapa).
// Pruebas: scripts/test-reclutamiento-candidatos.mjs.
const BASE = "/panel/reclutamiento/candidatos";
const FIJO = { seleccion: { vista: "kanban" }, contrataciones: { etapa: "offer,hired" } };

export function redirigirACandidatos(origen, searchParams = {}) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(searchParams || {})) {
    if (typeof v === "string") p.set(k, v);
    else if (Array.isArray(v) && typeof v[0] === "string") p.set(k, v[0]);
  }
  for (const [k, v] of Object.entries(FIJO[origen] || {})) if (!p.has(k)) p.set(k, v);
  const q = p.toString();
  return q ? `${BASE}?${q}` : BASE;
}
