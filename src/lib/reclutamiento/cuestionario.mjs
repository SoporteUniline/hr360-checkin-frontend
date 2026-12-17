// Cuestionario único de la vacante (OT-004 · F2b, 17/12/2026): una lista de preguntas para la página, el asistente de
// WhatsApp y la entrevista. Lógica pura de la pantalla (sin React): tipos, dónde se pregunta, uso, escalas configurables
// (D-007: números, estrellas, caritas, puntos o solo etiquetas; 2 a 10 niveles con su nombre), conteos contra los límites
// del servidor, validación rápida y el cuerpo del PUT. Las reglas de filtro se editan con las piezas del editor del
// agente (lib/whatsapp/entrevista.mjs) para no duplicar su lógica. El servidor valida todo otra vez.
import { preguntaDesdeApi, validarPreguntas as validarAgente } from "../whatsapp/entrevista.mjs";

export const TIPOS = [
  { valor: "texto", texto: "Texto corto" },
  { valor: "texto_largo", texto: "Texto largo" },
  { valor: "si_no", texto: "Sí / No" },
  { valor: "opciones", texto: "Una opción" },
  { valor: "varias", texto: "Varias opciones" },
  { valor: "numero", texto: "Número" },
  { valor: "fecha", texto: "Fecha" },
  { valor: "archivo", texto: "Archivo (solo WhatsApp)" },
];
export const textoTipo = (tipo) => TIPOS.find((t) => t.valor === tipo)?.texto ?? tipo;

export const CANALES = [
  { valor: "en_pagina", texto: "Página", detalle: "La llena el candidato al postularse", tono: "azul" },
  { valor: "en_whatsapp", texto: "WhatsApp", detalle: "La hace el asistente por mensaje", tono: "verde" },
  { valor: "en_entrevista", texto: "Entrevista", detalle: "La hace RH en persona o llamada", tono: "morado" },
];

export const USOS = [
  { valor: "dato", texto: "Dato", detalle: "Solo informa" },
  { valor: "filtro", texto: "Filtro", detalle: "Descarta o alerta según la respuesta" },
  { valor: "criterio", texto: "Se califica", detalle: "Con la escala que tú elijas" },
];

export const LIMITES = { pagina: 26, whatsapp: 20, filtros: 8, opciones: 30, niveles: [2, 10] };
export const BASE_TEXTO = "Nombre, teléfono, correo y CV: siempre se piden (nombre y teléfono llegan solos por WhatsApp).";

// ——— Escalas ———
export const ESTILOS = [
  { valor: "numeros", texto: "Números" },
  { valor: "estrellas", texto: "Estrellas" },
  { valor: "caritas", texto: "Caritas" },
  { valor: "puntos", texto: "Puntos" },
  { valor: "etiquetas", texto: "Solo etiquetas" },
];
export const CARAS = ["😞", "🙁", "😐", "🙂", "😄"];
const NOMBRES = {
  2: ["No cumple", "Cumple"],
  3: ["Bajo", "Medio", "Alto"],
  4: ["Bajo", "Regular", "Bueno", "Excelente"],
  5: ["Muy bajo", "Bajo", "Medio", "Bueno", "Excelente"],
};
export const etiquetasBase = (n) => NOMBRES[n] ?? Array.from({ length: n }, (_, i) => `Nivel ${i + 1}`);
export const escalaNueva = (estilo = "estrellas", niveles = 5) => ({ estilo, niveles, etiquetas: etiquetasBase(niveles), id_escala: null });

// Cambiar los niveles conserva los nombres escritos y completa los que falten.
export function cambiarNiveles(escala, niveles) {
  const n = Math.min(LIMITES.niveles[1], Math.max(LIMITES.niveles[0], Number(niveles) || 2));
  const base = etiquetasBase(n);
  const propias = (escala?.etiquetas ?? []).slice(0, n);
  const mismasDeAntes = propias.join("|") === etiquetasBase(escala?.niveles ?? 0).slice(0, n).join("|");
  return { ...escala, niveles: n, etiquetas: mismasDeAntes ? base : base.map((b, i) => propias[i] ?? b), id_escala: null };
}

// Símbolo del nivel i (1..n). sel = nivel elegido (estrellas y puntos se «llenan» hasta él).
export function simbolo(escala, i, sel = 0) {
  const n = escala?.niveles ?? 5;
  switch (escala?.estilo) {
    case "numeros": return String(i);
    case "estrellas": return sel && i <= sel ? "★" : "☆";
    case "puntos": return sel && i <= sel ? "●" : "○";
    case "caritas": return CARAS[Math.round(((i - 1) / Math.max(1, n - 1)) * (CARAS.length - 1))];
    default: return escala?.etiquetas?.[i - 1] || `Nivel ${i}`;
  }
}
export const textoEstilo = (estilo) => ESTILOS.find((e) => e.valor === estilo)?.texto ?? estilo;
export const resumenEscala = (e) => (e ? `${textoEstilo(e.estilo)} · ${e.niveles} niveles` : "");

export function errorEscala(e) {
  if (!e || !ESTILOS.some((x) => x.valor === e.estilo)) return "Elige el estilo de la escala.";
  if (!(e.niveles >= LIMITES.niveles[0] && e.niveles <= LIMITES.niveles[1])) return "La escala debe tener de 2 a 10 niveles.";
  const t = (e.etiquetas ?? []).map((x) => String(x ?? "").trim());
  if (t.length !== e.niveles || t.some((x) => !x || x.length > 40)) return "Escribe el nombre de cada nivel (hasta 40 caracteres).";
  const norm = t.map((x) => x.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase());
  if (new Set(norm).size !== norm.length) return "Hay niveles con el mismo nombre.";
  return "";
}

// ——— Preguntas ———
export const preguntaNueva = () => ({
  id: null, texto: "", texto_whatsapp: "", tipo: "texto", opciones: null, obligatoria: false,
  en_pagina: true, en_whatsapp: false, en_entrevista: false, uso: "dato", regla: null, que_buscar: "", escala: null, agente_sugiere: false,
});
const CON_OPCIONES = new Set(["opciones", "varias"]);
export const tieneOpciones = (tipo) => CON_OPCIONES.has(tipo);
export const puedeFiltrar = (tipo) => ["si_no", "opciones", "numero"].includes(tipo);
const TIPO_AGENTE = { texto: "texto", texto_largo: "texto", si_no: "si_no", opciones: "opciones", varias: "opciones", numero: "numero", fecha: "fecha", archivo: "archivo" };

// Cambiar el tipo conserva lo que sigue aplicando y quita lo que ya no.
export function cambiarTipo(p, tipo) {
  const q = { ...p, tipo };
  q.opciones = tieneOpciones(tipo) ? (p.opciones?.length ? p.opciones : ["", ""]) : null;
  if (tipo === "archivo") q.en_pagina = false;
  if (tipo === "varias") q.en_whatsapp = false;
  if (q.uso === "filtro" && (!puedeFiltrar(tipo) || tipo !== p.tipo)) q.regla = null;
  if (q.uso === "filtro" && !puedeFiltrar(tipo)) q.uso = "dato";
  if (!q.en_pagina && !q.en_whatsapp && !q.en_entrevista) q.en_whatsapp = tipo === "archivo";
  return q;
}

export function cambiarUso(p, uso) {
  return {
    ...p, uso, regla: uso === "filtro" ? p.regla : null, obligatoria: uso === "filtro" ? true : p.obligatoria,
    escala: uso === "criterio" ? p.escala ?? escalaNueva() : p.escala, agente_sugiere: uso === "criterio" ? p.agente_sugiere : false,
  };
}

// Regla de filtro ↔ formulario del editor del agente (opciones con efecto, rangos como texto).
export const reglaAFormulario = (p) => preguntaDesdeApi({
  tipo: TIPO_AGENTE[p.tipo], opciones: p.tipo === "si_no" ? null : p.opciones, uso: "filtro",
  descartan: p.regla?.descartan ?? null, alertan: p.regla?.alertan ?? null,
});
// → { regla, error }
export function reglaDesdeFormulario(form) {
  const r = validarAgente([{ ...form, texto: form.texto || "x" }]);
  const e = r.errores[0] ?? {};
  const error = e.descartan || e.alertan || "";
  const c = r.cuerpo.preguntas[0];
  return { regla: { descartan: c.descartan?.length === 0 ? null : c.descartan ?? null, alertan: c.alertan?.length === 0 ? null : c.alertan ?? null }, error };
}

// Qué hace la regla, en una línea (lista y tarjetas).
export function resumenRegla(regla) {
  const lista = (v) => (Array.isArray(v) ? v.map((x) => `«${x}»`).join(" o ") : "");
  const rango = (v) => (v && !Array.isArray(v) ? (v.min != null && v.max != null ? `fuera de ${v.min} a ${v.max}` : v.min != null ? `menos de ${v.min}` : `más de ${v.max}`) : "");
  const partes = [];
  const d = Array.isArray(regla?.descartan) ? lista(regla.descartan) : rango(regla?.descartan);
  const a = Array.isArray(regla?.alertan) ? lista(regla.alertan) : rango(regla?.alertan);
  if (d) partes.push(`Descarta si ${d}`);
  if (a) partes.push(`Alerta si ${a}`);
  return partes.join(" · ") || "Sin regla";
}

export function resumenUso(p) {
  if (p.uso === "filtro") return `Filtro · ${resumenRegla(p.regla)}`;
  if (p.uso === "criterio") return `Se califica · ${resumenEscala(p.escala)}`;
  return "Dato";
}

// Revisión rápida antes de mandar (el servidor decide). → texto del error o "".
export function errorPregunta(p) {
  const t = String(p.texto ?? "").trim();
  if (!t) return "Escribe la pregunta.";
  if (t.length > 255) return "La pregunta admite hasta 255 caracteres.";
  if (String(p.texto_whatsapp ?? "").trim().length > 300) return "El texto para WhatsApp admite hasta 300 caracteres.";
  if (!p.en_pagina && !p.en_whatsapp && !p.en_entrevista) return "Elige dónde se pregunta.";
  if (p.tipo === "archivo" && p.en_pagina) return "En la página solo se pide el currículum como archivo; pide los demás por WhatsApp.";
  if (p.tipo === "varias" && p.en_whatsapp) return "«Varias opciones» no se puede preguntar por WhatsApp; usa «Una opción».";
  if (tieneOpciones(p.tipo)) {
    const ops = (p.opciones ?? []).map((o) => String(o ?? "").trim());
    if (ops.some((o) => !o)) return "No dejes opciones vacías.";
    if (ops.length < 2) return "Agrega al menos 2 opciones.";
    if (ops.length > (p.en_whatsapp ? 10 : LIMITES.opciones)) return `Máximo ${p.en_whatsapp ? 10 : LIMITES.opciones} opciones${p.en_whatsapp ? " si la hace el asistente" : ""}.`;
    if (new Set(ops.map((o) => o.toLowerCase())).size !== ops.length) return "Hay opciones repetidas.";
  }
  if (p.uso === "filtro" && !puedeFiltrar(p.tipo)) return "Solo las de sí/no, una opción o número pueden filtrar.";
  if (p.uso === "criterio") return errorEscala(p.escala);
  return "";
}

export function conteos(lista) {
  const wa = lista.filter((p) => p.en_whatsapp);
  return {
    total: lista.length, pagina: lista.filter((p) => p.en_pagina).length, whatsapp: wa.length,
    filtros: wa.filter((p) => p.uso === "filtro").length,
  };
}
export function errorLimites(lista) {
  const c = conteos(lista);
  if (c.pagina > LIMITES.pagina) return `La página admite hasta ${LIMITES.pagina + 4} preguntas (contando las 4 fijas).`;
  if (c.whatsapp > LIMITES.whatsapp) return `Máximo ${LIMITES.whatsapp} preguntas por WhatsApp.`;
  if (c.filtros > LIMITES.filtros) return `Máximo ${LIMITES.filtros} preguntas de filtro por WhatsApp.`;
  return "";
}

// Toda la lista (asistente de alta): primer error con su número, o el de los límites.
export function errorCuestionario(lista) {
  for (let i = 0; i < lista.length; i += 1) {
    const e = errorPregunta(lista[i]);
    if (e) return `Pregunta ${i + 1}: ${e}`;
  }
  return errorLimites(lista);
}

export function mover(lista, i, delta) {
  const j = i + delta;
  if (i < 0 || j < 0 || i >= lista.length || j >= lista.length) return lista;
  const copia = [...lista];
  [copia[i], copia[j]] = [copia[j], copia[i]];
  return copia;
}

// Pregunta → cuerpo del PUT /vacantes/:id/cuestionario.
export function aCuerpo(p) {
  const opciones = tieneOpciones(p.tipo) ? (p.opciones ?? []).map((o) => String(o ?? "").trim()) : null;
  return {
    ...(p.id ? { id: p.id } : {}),
    texto: String(p.texto ?? "").trim(), texto_whatsapp: p.en_whatsapp ? String(p.texto_whatsapp ?? "").trim() || null : null,
    tipo: p.tipo, opciones, obligatoria: Boolean(p.obligatoria), en_pagina: Boolean(p.en_pagina), en_whatsapp: Boolean(p.en_whatsapp),
    en_entrevista: Boolean(p.en_entrevista), uso: p.uso, regla: p.uso === "filtro" ? p.regla ?? null : null,
    que_buscar: p.uso === "criterio" ? String(p.que_buscar ?? "").trim() || null : null,
    escala: p.uso === "criterio" ? p.escala : null, agente_sugiere: p.uso === "criterio" && Boolean(p.agente_sugiere),
  };
}

// Pregunta de otra vacante → nueva aquí (sin id ni ligas).
export const copiaDe = (p) => ({ ...aCuerpo(p), id: null });

// Sugerencia de la IA (formulario del agente) → pregunta del cuestionario por WhatsApp.
export function desdeSugerencia(s) {
  const c = validarAgente([s]).cuerpo.preguntas[0];
  const filtro = s.uso !== "dato" && puedeFiltrar(c.tipo);
  return {
    ...preguntaNueva(), texto: c.texto, tipo: c.tipo === "opciones" ? "opciones" : c.tipo, opciones: c.tipo === "opciones" ? c.opciones : null,
    en_pagina: false, en_whatsapp: true, uso: filtro ? "filtro" : "dato", obligatoria: filtro ? true : s.obligatoria !== false,
    regla: filtro ? { descartan: c.descartan?.length ? c.descartan : null, alertan: c.alertan?.length ? c.alertan : null } : null,
  };
}
