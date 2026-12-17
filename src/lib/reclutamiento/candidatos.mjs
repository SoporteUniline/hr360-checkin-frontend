// Candidatos en el servidor (F1 · OT-003): la dirección de la consulta paginada, la traducción de su respuesta al
// modelo de las pantallas y el resumen de «mover varios». Sin React ni red: scripts/test-reclutamiento-candidatos.mjs.
import { ETAPA_A_VISTA, VISTA_A_ETAPA, aCandidato, aCandidatoWhatsapp } from "./adaptador.mjs";

export const RUTA_CANDIDATOS = "/reclutamiento/panel/postulaciones";
// En Kanban se piden hasta 100 a la vez (las columnas muestran la página; si hay más, se avisa).
export const KANBAN_POR_PAGINA = 100;
export const MAX_MOVER = 100;
const ORDEN = { recent: "recientes", oldest: "antiguos", name: "nombre", stage: "etapa", activity: "actividad" };
const ETAPAS_VISTA = Object.values(ETAPA_A_VISTA);

/**
 * GET de la lista para unos filtros (los de regreso.mjs). vacanteFija: la pestaña de una vacante (manda sobre el filtro).
 * → "/reclutamiento/panel/postulaciones?empresa=7&vacante=3&etapa=oferta,contratado&…" o null sin empresa.
 */
export function rutaCandidatos(empresa, filtros, { vacanteFija = null, kanban = false } = {}) {
  if (!empresa) return null;
  const p = new URLSearchParams({ empresa: String(empresa) });
  const vacante = vacanteFija ?? (filtros.vacancy && filtros.vacancy !== "all" ? filtros.vacancy : null);
  if (vacante) p.set("vacante", String(vacante));
  const etapas = (filtros.stages || []).map((e) => VISTA_A_ETAPA[e]).filter(Boolean);
  if (etapas.length) p.set("etapa", etapas.join(","));
  if (filtros.origin === "web" || filtros.origin === "whatsapp") p.set("origen", filtros.origin);
  if (filtros.search) p.set("q", filtros.search.trim().slice(0, 100));
  if (filtros.days && filtros.days !== "all") p.set("dias", String(filtros.days));
  p.set("orden", ORDEN[filtros.sort] || "recientes");
  p.set("pagina", String(kanban ? 1 : filtros.page || 1));
  p.set("por_pagina", String(kanban ? KANBAN_POR_PAGINA : filtros.limit || 25));
  return `${RUTA_CANDIDATOS}?${p.toString()}`;
}

/** Respuesta del servidor → { rows, total, counts (por etapa de pantalla), page, limit }. */
export function aListaCandidatos(r) {
  const rows = (r?.datos || []).map((c) => {
    const base = c.sin_proceso ? aCandidatoWhatsapp(c) : aCandidato(c);
    return {
      ...base,
      // La etapa de quien llegó por WhatsApp sin proceso es la del servidor (mismo criterio con que filtró y contó).
      stage: ETAPA_A_VISTA[c.etapa] || base.stage,
      vacancyTitle: c.titulo_vacante || "",
      lastActivity: c.ultima_actividad || base.submittedAt,
    };
  });
  const counts = Object.fromEntries(ETAPAS_VISTA.map((e) => [e, 0]));
  for (const [etapa, n] of Object.entries(r?.conteos_por_etapa || {})) if (ETAPA_A_VISTA[etapa]) counts[ETAPA_A_VISTA[etapa]] = Number(n) || 0;
  return { rows, total: Number(r?.total) || 0, counts, page: Number(r?.pagina) || 1, limit: Number(r?.por_pagina) || 25 };
}

/** Botón de la fila según la etapa: en Oferta «Contratar», contratado «Ver ingreso», lo demás «Abrir». */
export function accionDeFila(candidato) {
  if (candidato.readOnly) return { texto: "Ver", tab: "profile" };
  if (candidato.stage === "offer") return { texto: "Contratar", tab: "hiring", primaria: true };
  if (candidato.stage === "hired") return { texto: "Ver ingreso", tab: "hiring" };
  return { texto: "Abrir", tab: "profile" };
}

/**
 * Qué se puede mover de una selección (Map id → candidato): las postulaciones; quien llegó por WhatsApp sin proceso aún
 * no tiene postulación (se omite aquí con su razón, antes de ir al servidor). → { ids, omitidos }.
 */
export function separarSeleccion(seleccion) {
  const ids = [];
  const omitidos = [];
  for (const c of seleccion.values()) {
    if (c.readOnly || !/^\d+$/.test(String(c.id))) omitidos.push({ id: c.id, razon: "sin_proceso", mensaje: "Llegó por WhatsApp y aún no tiene proceso." });
    else ids.push(Number(c.id));
  }
  return { ids, omitidos };
}

const RAZONES = {
  misma_etapa: ["ya estaba en esa etapa", "ya estaban en esa etapa"],
  ya_contratada: ["ya fue contratada", "ya fueron contratadas"],
  no_encontrada: ["ya no está disponible", "ya no están disponibles"],
  sin_proceso: ["llegó por WhatsApp y aún no tiene proceso", "llegaron por WhatsApp y aún no tienen proceso"],
  cambio: ["cambió mientras se movía", "cambiaron mientras se movían"],
};

/**
 * Texto del resultado de «mover varios». nombres: Map id → nombre (para decir quién se omitió).
 * → { titulo: "3 movidos a En revisión", detalles: ["1 ya fue contratada: Dora", …] }
 */
export function resumenMovidos({ movidos = [], omitidos = [] }, etiquetaEtapa, nombres = new Map()) {
  const n = movidos.length;
  const titulo = n ? `${n} ${n === 1 ? "movido" : "movidos"} a ${etiquetaEtapa}` : `Ninguno se movió a ${etiquetaEtapa}`;
  const grupos = new Map();
  for (const o of omitidos) {
    const clave = RAZONES[o.razon] ? o.razon : "cambio";
    grupos.set(clave, [...(grupos.get(clave) || []), o]);
  }
  const detalles = [...grupos.entries()].map(([razon, lista]) => {
    const [uno, varios] = RAZONES[razon];
    const quienes = lista.map((o) => nombres.get(String(o.id))).filter(Boolean);
    return `${lista.length} ${lista.length === 1 ? uno : varios}${quienes.length ? `: ${quienes.slice(0, 5).join(", ")}${quienes.length > 5 ? "…" : ""}` : ""}`;
  });
  return { titulo, detalles };
}
