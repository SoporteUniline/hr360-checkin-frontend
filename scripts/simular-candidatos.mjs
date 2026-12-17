// Simulación de GET /reclutamiento/panel/postulaciones y POST …/etapa-varias para las verificaciones de navegador
// (F1 · OT-003). Mismas reglas que el servidor (modules/recruitment/services/panel/candidatos.js del backend):
// WhatsApp sin proceso con etapa por calificación, conteos sin el filtro de etapa, búsqueda por nombre, correo o
// teléfono, orden y página. Solo para pruebas: nada sale a internet.
const ETAPAS = ["nuevo", "revision", "entrevista", "documentos", "oferta", "contratado", "descartado"];
const NOMBRE = { nuevo: "Nuevo", revision: "En revisión", entrevista: "Entrevista", documentos: "Documentos", oferta: "Oferta", descartado: "Descartado" };
const etapaWhatsapp = (w) =>
  w.calificacion === "no_califica" || w.etapa_whatsapp === "rechazada" ? "descartado" : ["califica", "con_alerta"].includes(w.calificacion) ? "revision" : "nuevo";

// S: { postulaciones, sinProceso, etapas (id → etapa cambiada), vacantes, hoy? }. url: URL del pedido.
export function listaSimulada(S, url) {
  const q = url.searchParams;
  const titulo = (id) => (S.vacantes || []).find((v) => String(v.id) === String(id))?.titulo || "";
  let todos = [
    ...(S.postulaciones || []).map((c) => ({
      ...c, etapa: S.etapas?.[c.id] || c.etapa || "nuevo", origen: c.origen || "web", titulo_vacante: titulo(c.id_vacante),
      ultima_actividad: c.ultima_actividad || c.recibida_en,
    })),
    ...(S.sinProceso || []).map((w) => ({
      ...w, sin_proceso: true, etapa: etapaWhatsapp(w), origen: "whatsapp", titulo_vacante: titulo(w.id_vacante), ultima_actividad: w.recibida_en,
    })),
  ];
  if (q.get("vacante")) todos = todos.filter((c) => String(c.id_vacante) === q.get("vacante"));
  if (q.get("origen")) todos = todos.filter((c) => c.origen === q.get("origen"));
  const buscar = (q.get("q") || "").toLowerCase();
  if (buscar) todos = todos.filter((c) => [c.nombre, c.correo, c.telefono].some((v) => String(v || "").toLowerCase().includes(buscar)));
  if (q.get("dias")) {
    const desde = new Date(S.hoy || Date.now());
    desde.setDate(desde.getDate() - Number(q.get("dias")) + 1);
    todos = todos.filter((c) => new Date(c.recibida_en) >= new Date(desde.toISOString().slice(0, 10) + "T00:00:00-06:00"));
  }
  const conteos = Object.fromEntries(ETAPAS.map((e) => [e, todos.filter((c) => c.etapa === e).length]));
  const etapas = (q.get("etapa") || "").split(",").filter(Boolean);
  if (etapas.length) todos = todos.filter((c) => etapas.includes(c.etapa));
  const orden = q.get("orden") || "recientes";
  const porFecha = (a, b, k) => String(a[k]).localeCompare(String(b[k]));
  todos.sort(
    orden === "nombre" ? (a, b) => a.nombre.localeCompare(b.nombre, "es")
      : orden === "antiguos" ? (a, b) => porFecha(a, b, "recibida_en")
      : orden === "actividad" ? (a, b) => porFecha(b, a, "ultima_actividad")
      : orden === "etapa" ? (a, b) => ETAPAS.indexOf(a.etapa) - ETAPAS.indexOf(b.etapa) || porFecha(b, a, "recibida_en")
      : (a, b) => porFecha(b, a, "recibida_en"),
  );
  const pagina = Number(q.get("pagina") || 1);
  const porPagina = Number(q.get("por_pagina") || 25);
  return { datos: todos.slice((pagina - 1) * porPagina, pagina * porPagina), total: todos.length, conteos_por_etapa: conteos, pagina, por_pagina: porPagina };
}

// POST etapa-varias: mueve en S.etapas y responde { movidos, omitidos } como el servidor.
export function moverSimulado(S, cuerpo) {
  const movidos = [];
  const omitidos = [];
  for (const id of [...new Set(cuerpo.ids)]) {
    const c = (S.postulaciones || []).find((x) => Number(x.id) === Number(id));
    const actual = c ? S.etapas?.[c.id] || c.etapa : null;
    if (!c) omitidos.push({ id, razon: "no_encontrada", mensaje: "No se encontró la postulación." });
    else if (actual === "contratado") omitidos.push({ id, razon: "ya_contratada", mensaje: "Ya fue contratada; su etapa no se cambia." });
    else if (actual === cuerpo.etapa) omitidos.push({ id, razon: "misma_etapa", mensaje: `Ya estaba en ${NOMBRE[cuerpo.etapa]}.` });
    else {
      S.etapas[c.id] = cuerpo.etapa;
      movidos.push(Number(id));
    }
  }
  return { movidos, omitidos };
}
