// Respuestas del cuestionario en la ficha del candidato (OT-004 · F2c, 18/12/2026). Puro: lo prueba
// scripts/test-reclutamiento-respuestas.mjs. El servidor repite las validaciones (services/panel/respuestasReglas.js).

// Preguntas en el orden del cuestionario, cada una con sus respuestas (una por canal; casi siempre una).
export function agrupar(preguntas = [], respuestas = []) {
  return preguntas.map((pregunta) => ({ pregunta, respuestas: respuestas.filter((r) => r.id_pregunta === pregunta.id) }));
}

const fecha = (v) => new Intl.DateTimeFormat("es-MX", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })
  .format(new Date(`${v}T00:00:00Z`)).replace(/\./g, "").replace(/ de /g, " ");

export function textoValor(valor, tipo) {
  if (valor == null || valor === "") return "Sin respuesta escrita";
  if (Array.isArray(valor)) return valor.join(", ");
  if (typeof valor === "number") return new Intl.NumberFormat("es-MX").format(valor);
  if (tipo === "fecha" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) return fecha(valor);
  return String(valor);
}

const ORIGEN = { pagina: "Página", whatsapp: "Asistente de WhatsApp", formulario: "Formulario por enlace", rh: "Anotada por RH" };
export const textoOrigen = (origen) => ORIGEN[origen] ?? "—";

const ANTES = {
  pagina: "en la página había contestado", whatsapp: "el asistente había anotado", formulario: "en el formulario había contestado", rh: "RH había anotado",
};
export function textoCorreccion(r) {
  if (!r?.corregida) return "";
  const antes = ANTES[r.corregida.origen_original] ?? "antes decía";
  return `Corregida por ${r.corregida.por || "RH"} · ${antes} «${textoValor(r.corregida.valor_original)}»`;
}

// Corregir lo que contestó el candidato o anotó el asistente pide motivo; lo que anotó RH, no.
export const pideMotivo = (r) => Boolean(r) && (r.origen !== "rh" || Boolean(r.corregida));

export function entradaInicial(p, r) {
  const v = r?.valor;
  if (p.tipo === "varias") return Array.isArray(v) ? [...v] : [];
  return v == null ? "" : String(v);
}

export function aValor(p, entrada) {
  if (p.tipo === "varias") return Array.isArray(entrada) ? entrada : [];
  if (p.tipo === "numero") return Number(String(entrada).trim().replace(/,/g, ""));
  return String(entrada ?? "").trim();
}

export function errorEntrada(p, entrada) {
  const vacio = p.tipo === "varias" ? !Array.isArray(entrada) || !entrada.length : !String(entrada ?? "").trim();
  if (vacio) return "Escribe la respuesta.";
  if (p.tipo === "numero" && !Number.isFinite(aValor(p, entrada))) return "Escribe un número.";
  if (["texto", "texto_largo"].includes(p.tipo) && String(entrada).trim().length > 500) return "La respuesta es muy larga (máximo 500 caracteres).";
  return "";
}

const DONDE = [["en_pagina", "la página"], ["en_whatsapp", "WhatsApp"], ["en_entrevista", "la entrevista"]];
export function pendienteEn(p) {
  if (!p.activa) return "Ya no se pregunta";
  const donde = DONDE.filter(([k]) => p[k]).map(([, t]) => t);
  if (!donde.length) return "Pendiente";
  const lista = donde.length === 1 ? donde[0] : `${donde.slice(0, -1).join(", en ")} y en ${donde.at(-1)}`;
  return `Pendiente · se pregunta en ${lista}`;
}
