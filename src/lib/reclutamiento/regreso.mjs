// Regla 1 en Reclutamiento (F0 · OT-001a): el estado de las listas va en la dirección y la ficha sabe a dónde volver.
// Reglas puras, sin React. Pruebas: node --test scripts/test-reclutamiento-regreso.mjs
export const BASE_RECLUTAMIENTO = "/panel/reclutamiento";
// F1 (OT-003): la lista pagina en el servidor (25/50/100), acepta varias etapas (?etapa=offer,hired), el origen y la
// vista (tabla o Kanban). Las direcciones de antes (?etapa=new, ?dias=7, ?por=10) siguen abriendo algo válido.
export const TAMANOS = [25, 50, 100];
const ETAPAS = ["new", "review", "interview", "documents", "offer", "hired", "rejected"];
// Nombres del servidor también valen en la dirección (?etapa=oferta,contratado), se guardan con los de la pantalla.
const ETAPA_SERVIDOR = { nuevo: "new", revision: "review", entrevista: "interview", documentos: "documents", oferta: "offer", contratado: "hired", descartado: "rejected" };
const ORDENES = ["recent", "oldest", "name", "stage", "activity"];
const PERIODOS = ["7", "30", "90"];
const ORIGENES = ["web", "whatsapp"];
const VISTAS = ["tabla", "kanban"];

export const FILTROS_INICIALES = Object.freeze({
  search: "",
  stages: [],
  origin: "all",
  vacancy: "all",
  page: 1,
  sort: "recent",
  days: "all",
  limit: 25,
  view: "tabla",
});

const valor = (params, k) => String((typeof params?.get === "function" ? params.get(k) : params?.[k]) ?? "");

/** Etapas de ?etapa= (una o varias separadas por coma; nombres de pantalla o del servidor), sin repetir y en orden. */
export function leerEtapas(texto) {
  const pedidas = new Set(String(texto ?? "").split(",").map((e) => ETAPA_SERVIDOR[e.trim()] || e.trim()));
  return ETAPAS.filter((e) => pedidas.has(e));
}

/** Filtros de la lista de candidatos desde la dirección (?q=&etapa=&origen=&vacante=&pagina=&orden=&dias=&por=&vista=). */
export function leerFiltros(params) {
  const vacante = valor(params, "vacante");
  const pagina = Number(valor(params, "pagina"));
  const orden = valor(params, "orden");
  const dias = valor(params, "dias");
  const por = Number(valor(params, "por"));
  const origen = valor(params, "origen");
  const vista = valor(params, "vista");
  return {
    search: valor(params, "q").slice(0, 80),
    stages: leerEtapas(valor(params, "etapa")),
    origin: ORIGENES.includes(origen) ? origen : "all",
    vacancy: /^[\w-]{1,40}$/.test(vacante) ? vacante : "all",
    page: Number.isInteger(pagina) && pagina > 0 ? pagina : 1,
    sort: ORDENES.includes(orden) ? orden : "recent",
    days: PERIODOS.includes(dias) ? dias : "all",
    limit: TAMANOS.includes(por) ? por : 25,
    view: VISTAS.includes(vista) ? vista : "tabla",
  };
}

const CLAVES = ["q", "etapa", "origen", "vacante", "pagina", "orden", "dias", "por", "vista"];

/**
 * La consulta para unos filtros, conservando los parámetros ajenos (p. ej. ?seccion=candidates de la vacante).
 * Omite lo que vale por omisión. → "seccion=candidates&q=ana&pagina=2" o "".
 */
export function consultaFiltros(filtros, actuales = "") {
  const p = new URLSearchParams(actuales);
  for (const k of CLAVES) p.delete(k);
  const f = { ...FILTROS_INICIALES, ...filtros };
  const etapas = leerEtapas((f.stages || []).join(","));
  if (f.search) p.set("q", f.search);
  if (etapas.length) p.set("etapa", etapas.join(","));
  if (ORIGENES.includes(f.origin)) p.set("origen", f.origin);
  if (f.vacancy !== "all") p.set("vacante", f.vacancy);
  if (Number(f.page) > 1) p.set("pagina", String(f.page));
  if (f.sort !== "recent") p.set("orden", f.sort);
  if (f.days !== "all") p.set("dias", f.days);
  if (Number(f.limit) !== 25) p.set("por", String(f.limit));
  if (f.view === "kanban") p.set("vista", "kanban");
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
  // F1 · OT-003: /seleccion y /contrataciones redirigen a Candidatos (caen en el «Candidatos» de abajo).
  if (camino === BASE_RECLUTAMIENTO) return "Resumen";
  return "Candidatos";
}

/** href de la ficha con ?volver=<ruta> si la ruta es válida. */
export function conVolver(href, ruta) {
  const v = volverSeguro(ruta);
  if (!v) return href;
  return `${href}${href.includes("?") ? "&" : "?"}volver=${encodeURIComponent(v)}`;
}
