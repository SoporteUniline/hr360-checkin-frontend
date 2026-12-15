// Comunicados con el estándar de listas y fichas ADAMIA (01/12/2026, docs/homologacion.md): traduce los tonos de
// etiquetaEstado() (src/lib/comunicados/comunicados.mjs, clases de Tailwind) a los TONOS de tabla/estandar/estilos.js.
import { etiqueta } from "@/components/tabla/estandar/estilos";

const TONO_DE = [
  [/blue|sky/, "info"],
  [/amber|yellow/, "aviso"],
  [/green|emerald/, "exito"],
  [/violet|purple/, "violeta"],
  [/red/, "error"],
];

/** Tono estándar (exito, aviso, error, info, violeta, neutro) del resultado de etiquetaEstado() ({ texto, tono }). */
export function tonoEtiqueta(e) {
  const t = String(e?.tono ?? "");
  const hallado = TONO_DE.find(([re]) => re.test(t));
  return hallado ? hallado[1] : "neutro";
}

/** Clases de la etiqueta estándar para el resultado de etiquetaEstado(). */
export const claseEtiqueta = (e) => etiqueta(tonoEtiqueta(e));
