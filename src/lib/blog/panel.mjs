// Panel del blog automático (/dashboard/blog): reglas puras de la pantalla (sin red ni React). Pruebas: scripts/test-blog.mjs.
// Backend: /api/checador/blog (docs/blog-automatico.md del backend).
export const LIMITES = Object.freeze({ tituloSeo: 60, descripcion: 155, faqMin: 4, faqMax: 6, correos: 5 });

const ESTADOS = Object.freeze({
  publicado: { texto: "Publicado", tono: "exito", color: "#16a34a" },
  programado: { texto: "Programado", tono: "info", color: "#0284c7" },
  borrador: { texto: "Espera tu aprobación", tono: "aviso", color: "#d97706" },
  error: { texto: "No pasó la revisión", tono: "error", color: "#dc2626" },
  despublicado: { texto: "Despublicado", tono: "neutro", color: "#94a3b8" },
});
export const ORDEN_ESTADOS = Object.freeze(["publicado", "programado", "borrador", "error", "despublicado"]);

/** Etiqueta de estado (siempre con texto, no solo color). Un borrador sin contenido se está generando. */
export function estadoArticulo(a) {
  if (a?.estado === "borrador" && !a?.titulo) return { texto: "Generando…", tono: "info", color: "#0284c7" };
  return ESTADOS[a?.estado] ?? { texto: a?.estado || "—", tono: "neutro", color: "#94a3b8" };
}
export const colorEstado = (e) => ESTADOS[e]?.color ?? "#94a3b8";
export const textoEstado = (e) => ESTADOS[e]?.texto ?? e;

/** «2026-11-30 09:00:00» → «30/11/2026 9:00». */
export function fechaHora(local) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(local ?? ""));
  return m ? `${m[3]}/${m[2]}/${m[1]} ${Number(m[4])}:${m[5]}` : "—";
}

/** Fecha que importa en la lista: publicado, o cuándo se publicará, o cuándo se generó. */
export function fechaLista(a) {
  if (a.estado === "publicado" || a.estado === "despublicado") return { etiqueta: "Publicado", valor: fechaHora(a.publicado_en) };
  if (a.estado === "programado") return { etiqueta: "Se publica", valor: fechaHora(a.publicar_en) };
  return { etiqueta: "Generado", valor: fechaHora(a.generado_en) };
}

/** Filtro de la lista: texto (título, categoría, slug) y estado. */
export function filtrar(lista = [], { texto = "", estado = "" } = {}) {
  const t = String(texto).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
  return lista.filter((a) => (!estado || a.estado === estado) && (!t || `${a.titulo ?? ""} ${a.categoria ?? ""} ${a.slug ?? ""}`.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().includes(t)));
}

/** Cuántos hay por estado. */
export const conteo = (lista = []) => Object.fromEntries(ORDEN_ESTADOS.map((e) => [e, lista.filter((a) => a.estado === e).length]));

/** Copia editable de un artículo (solo lo que el panel deja cambiar). */
export function borradorDe(a) {
  return {
    titulo: a?.titulo ?? "", titulo_seo: a?.titulo_seo ?? "", descripcion: a?.descripcion ?? "", extracto: a?.extracto ?? "", categoria: a?.categoria ?? "",
    palabras_clave: (a?.palabras_clave ?? []).join(", "),
    secciones: (a?.contenido?.secciones ?? []).map((s) => ({ id: s.id, h2: s.h2, bloques: s.bloques.map((b) => ({ tipo: b.tipo, texto: b.texto, titulo: b.titulo, items: b.items ? [...b.items] : undefined })) })),
    faq: (a?.faq ?? []).map((f) => ({ p: f.p, r: f.r })),
  };
}

const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const lista = (t) => [...new Set(String(t ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean))];

/** Cuerpo del PUT con SOLO lo que cambió (más la revisión leída). null si no cambió nada. */
export function cambios(original, editado, revision) {
  const o = borradorDe(original);
  const c = {};
  for (const k of ["titulo", "titulo_seo", "descripcion", "extracto", "categoria"]) if (editado[k] !== o[k]) c[k] = editado[k];
  if (!igual(lista(editado.palabras_clave), lista(o.palabras_clave))) c.palabras_clave = lista(editado.palabras_clave);
  const secciones = [];
  for (const s of editado.secciones) {
    const antes = o.secciones.find((x) => x.id === s.id);
    if (!antes) continue;
    const e = { id: s.id };
    if (s.h2 !== antes.h2) e.h2 = s.h2;
    const bloques = s.bloques.map((b, i) => {
      const a = antes.bloques[i];
      if (!a) return null;
      if (b.items && !igual(b.items, a.items)) return { items: b.items };
      if (b.texto !== undefined && b.texto !== a.texto) return { texto: b.texto };
      return null;
    });
    if (bloques.some(Boolean)) e.bloques = bloques.map((b) => b ?? {});
    if (Object.keys(e).length > 1) secciones.push(e);
  }
  if (secciones.length) c.secciones = secciones;
  if (!igual(editado.faq, o.faq)) c.faq = editado.faq;
  return Object.keys(c).length ? { revision, ...c } : null;
}

/** Errores de la edición antes de guardar (los mismos límites que el servidor). → { campo: mensaje } */
export function validar(e) {
  const err = {};
  if (String(e.titulo).trim().length < 15) err.titulo = "Mínimo 15 caracteres.";
  const seo = String(e.titulo_seo).trim().length;
  if (seo < 15 || seo > LIMITES.tituloSeo) err.titulo_seo = `De 15 a ${LIMITES.tituloSeo} caracteres (lleva ${seo}).`;
  const d = String(e.descripcion).trim().length;
  if (d < 50 || d > LIMITES.descripcion) err.descripcion = `De 50 a ${LIMITES.descripcion} caracteres (lleva ${d}).`;
  const faq = e.faq.filter((f) => f.p.trim() && f.r.trim());
  if (faq.length < LIMITES.faqMin || faq.length > LIMITES.faqMax) err.faq = `Deja de ${LIMITES.faqMin} a ${LIMITES.faqMax} preguntas con su respuesta.`;
  if (e.secciones.some((s) => !s.h2.trim())) err.secciones = "Cada sección necesita su título.";
  return err;
}

/** Correos de «Avisar por correo a»: válidos, sin repetir, máximo 5. → { lista } | { error } */
export function validarCorreos(texto) {
  const l = lista(texto);
  const malo = l.find((c) => !/^[^\s@<>(),;:"]+@[^\s@<>(),;:"]+\.[^\s@<>(),;:"]{2,}$/.test(c));
  if (malo) return { error: `«${malo}» no es un correo válido.` };
  if (l.length > LIMITES.correos) return { error: `Hasta ${LIMITES.correos} correos.` };
  return { lista: l };
}

export const DIAS = Object.freeze(["", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]);
/** «Lunes 7:00 genera · 9:00 publica» */
export const textoHorario = (a) => `${DIAS[a?.dia ?? 1] ?? "Lunes"} ${a?.hora_generar ?? 7}:00 genera · ${a?.hora_publicar ?? 9}:00 publica`;
