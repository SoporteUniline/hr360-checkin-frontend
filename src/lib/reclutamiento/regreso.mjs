// Regla 1 en Reclutamiento (F0 · OT-001a): el estado de las listas va en la dirección y la ficha sabe a dónde volver.
// Reglas puras, sin React. Pruebas: node --test scripts/test-reclutamiento-regreso.mjs
export const BASE_RECLUTAMIENTO = "/panel/reclutamiento";
export const TAMANOS = [10, 50, 100];
const ETAPAS = ["new", "review", "interview", "documents", "offer", "hired", "rejected"];
const ORDENES = ["recent", "oldest", "name"];
const PERIODOS = ["7", "30", "90"];

export const FILTROS_INICIALES = Object.freeze({
  search: "",
  stage: "all",
  vacancy: "all",
  page: 1,
  sort: "recent",
  days: "all",
  limit: 10,
});

const valor = (params, k) => String((typeof params?.get === "function" ? params.get(k) : params?.[k]) ?? "");

/** Filtros de la lista de candidatos desde la dirección (?q=&etapa=&vacante=&pagina=&orden=&dias=&por=). */
export function leerFiltros(params) {
  const etapa = valor(params, "etapa");
  const vacante = valor(params, "vacante");
  const pagina = Number(valor(params, "pagina"));
  const orden = valor(params, "orden");
  const dias = valor(params, "dias");
  const por = Number(valor(params, "por"));
  return {
    search: valor(params, "q").slice(0, 80),
    stage: ETAPAS.includes(etapa) ? etapa : "all",
    vacancy: /^[\w-]{1,40}$/.test(vacante) ? vacante : "all",
    page: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
    sort: ORDENES.includes(orden) ? orden : "recent",
    days: PERIODOS.includes(dias) ? dias : "all",
    limit: TAMANOS.includes(por) ? por : 10,
  };
}

/**
 * La consulta para unos filtros, conservando los parámetros ajenos (p. ej. ?seccion=candidates de la vacante).
 * Omite lo que vale por omisión. → "seccion=candidates&q=ana&pagina=2" o "".
 */
export function consultaFiltros(filtros, actuales = "") {
  const p = new URLSearchParams(actuales);
  for (const k of ["q", "etapa", "vacante", "pagina", "orden", "dias", "por"]) p.delete(k);
  const f = { ...FILTROS_INICIALES, ...filtros };
  if (f.search) p.set("q", f.search);
  if (ETAPAS.includes(f.stage)) p.set("etapa", f.stage);
  if (f.vacancy !== "all") p.set("vacante", f.vacancy);
  if (Number(f.page) > 1) p.set("pagina", String(f.page));
  if (f.sort !== "recent") p.set("orden", f.sort);
  if (f.days !== "all") p.set("dias", f.days);
  if (Number(f.limit) !== 10) p.set("por", String(f.limit));
  return p.toString();
}

/** Solo rutas internas de Reclutamiento (sin redirecciones abiertas). → la ruta o null. */
export function volverSeguro(ruta) {
  if (typeof ruta !== "string" || ruta.length > 500) return null;
  if (!ruta.startsWith(`${BASE_RECLUTAMIENTO}/`) && ruta !== BASE_RECLUTAMIENTO) return null;
  if (ruta.includes("//") || ruta.includes("\\") || /[\u0000-\u001f]/.test(ruta)) return null;
  // Volver a otra ficha de candidato no sirve (puede ya no existir): se va a la lista.
  if (/^\/panel\/reclutamiento\/candidatos\/[^/?]+/.test(ruta)) return null;
  return ruta;
}

/** Texto del botón «←» según a dónde regresa. */
export function textoVolver(ruta) {
  const r = volverSeguro(ruta) || `${BASE_RECLUTAMIENTO}/candidatos`;
  const camino = r.split("?")[0];
  if (camino.startsWith(`${BASE_RECLUTAMIENTO}/vacantes/`)) return "Vacante";
  if (camino === `${BASE_RECLUTAMIENTO}/vacantes`) return "Vacantes";
  if (camino.startsWith(`${BASE_RECLUTAMIENTO}/seleccion`)) return "Selección";
  if (camino.startsWith(`${BASE_RECLUTAMIENTO}/contrataciones`)) return "Contrataciones";
  if (camino === BASE_RECLUTAMIENTO) return "Dashboard";
  return "Candidatos";
}

/** href de la ficha con ?volver=<ruta> si la ruta es válida. */
export function conVolver(href, ruta) {
  const v = volverSeguro(ruta);
  if (!v) return href;
  return `${href}${href.includes("?") ? "&" : "?"}volver=${encodeURIComponent(v)}`;
}
