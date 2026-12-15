// Redes sociales · reglas puras del panel /dashboard/redes (publicación automática en Facebook por Zernio).
// Backend: /api/checador/redes (modules/redes del backend). Sin navegador ni red: las prueba scripts/test-redes.mjs.
export const CUENTA_TEXTO = "Facebook · Adamia.oficial";
export const ORDEN_ESTADOS = ["publicado", "pendiente", "fallido"];
const ESTADOS = {
  publicado: { texto: "Publicado", tono: "exito", color: "#16a34a" },
  pendiente: { texto: "Pendiente", tono: "aviso", color: "#f59e0b" },
  fallido: { texto: "Fallido", tono: "error", color: "#dc2626" },
};
const TIPOS = { blog: "Blog", ebook: "Ebook", otro: "Otro" };
const DIAS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

export const textoEstado = (e) => ESTADOS[e]?.texto ?? e;
/** Leyenda de la franja: «Publicados», «Pendientes», «Fallidos». */
export const textoResumen = (e) => ({ publicado: "Publicados", pendiente: "Pendientes", fallido: "Fallidos" })[e] ?? e;
export const colorEstado = (e) => ESTADOS[e]?.color ?? "#94a3b8";

/** Etiqueta de la fila: «Fallido · sin más intentos» cuando ya se agotaron los 3. */
export function estadoPublicacion(p) {
  const base = ESTADOS[p?.estado] ?? { texto: String(p?.estado ?? "—"), tono: "neutro" };
  if (p?.agotada) return { texto: `${base.texto} · sin más intentos`, tono: base.tono };
  if (p?.estado === "fallido" && p?.origen === "auto") return { texto: `${base.texto} · se reintenta`, tono: base.tono };
  return { texto: base.texto, tono: base.tono };
}

/** «Blog», «Ebook» o, para lo hecho por fuera, «Gestor de RS AI». */
export const textoTipo = (p) => (p?.origen === "gestor" ? "Gestor de RS AI" : TIPOS[p?.tipo] ?? p?.tipo ?? "—");

/** «2027-01-19 09:15:00» (hora de la CDMX) → «19 ene 2027, 9:15». */
export function fechaCorta(f) {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})/.exec(String(f ?? ""));
  if (!m) return "—";
  return `${Number(m[3])} ${MESES[Number(m[2]) - 1]} ${m[1]}, ${Number(m[4])}:${m[5]}`;
}

export function conteo(lista = []) {
  const n = { publicado: 0, pendiente: 0, fallido: 0 };
  for (const p of lista) if (p?.estado in n) n[p.estado] += 1;
  return n;
}

const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export function filtrar(lista = [], { texto = "", estado = "" } = {}) {
  const q = sinAcentos(texto).trim();
  return lista.filter((p) => (!estado || p.estado === estado) && (!q || sinAcentos(`${p.titulo ?? ""} ${p.referencia ?? ""} ${textoTipo(p)}`).includes(q)));
}

/** «de lunes a viernes, de 9:00 a 10:00» */
export function textoHorario(a) {
  if (!a) return "";
  const dias = [...(a.dias ?? [])].sort((x, y) => x - y);
  const seguidos = dias.length > 2 && dias.every((d, i) => i === 0 || d === dias[i - 1] + 1);
  const textoDias = !dias.length ? "ningún día" : dias.length === 7 ? "todos los días" : seguidos ? `de ${DIAS[dias[0]]} a ${DIAS[dias.at(-1)]}` : dias.map((d) => DIAS[d]).join(", ");
  return `${textoDias}, de ${a.hora_inicio}:00 a ${a.hora_fin}:00`;
}

/** Lo que saldría después: «Ebook · Ley 2027 sin sustos» (o reintento). */
export function textoSiguiente(s) {
  if (!s) return "Nada pendiente por ahora.";
  const tipo = TIPOS[s.tipo] ?? s.tipo;
  return `${s.reintento ? "Reintento · " : ""}${tipo} · ${s.titulo || s.referencia}`;
}

/** Acciones del menú «⋯» de una fila. */
export function accionesDe(p) {
  return {
    reintentar: p?.origen === "auto" && p?.estado === "fallido",
    verPost: typeof p?.url_post === "string" && /^https:\/\//.test(p.url_post),
  };
}
