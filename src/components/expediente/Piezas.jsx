"use client";

// Piezas del expediente de cada persona (28/11/2026). (01/12/2026) Pasan al estándar compacto de fichas y acciones
// (docs/estandar-fichas.md): letra de 13 px (etiqueta y valor del mismo tamaño), etiquetas de estado como las de las
// listas, botones de texto de 36 px (los de BotonTexto) y campos de 36 px. Las usan ExpedientePersona, PasoLey, Carpeta
// y FormArchivo; el tablero de cumplimiento usa directamente las clases de tabla/estandar.
import { BOTON_TEXTO, VARIANTE_TEXTO } from "@/components/tabla/estandar/Acciones";
import { etiqueta as clasesEtiqueta } from "@/components/tabla/estandar/estilos";

export const SECUNDARIO = "text-slate-500";
export const ETIQUETA_FORM = "text-[13px] font-semibold text-slate-700";
export const CAMPO = "h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-[13px] text-slate-800 placeholder:text-slate-400 outline-none focus-visible:border-[#2563eb] focus-visible:ring-2 focus-visible:ring-[#2563eb]/30";
export const BOTON = `${BOTON_TEXTO} ${VARIANTE_TEXTO.primario}`;
export const BOTON_SECUNDARIO = `${BOTON_TEXTO} ${VARIANTE_TEXTO.secundario}`;
export const BOTON_PELIGRO = `${BOTON_TEXTO} ${VARIANTE_TEXTO.peligro}`;
// Celda de la fila que se abre debajo de un renglón (subir, «no aplica», reemplazar, depurar): en la página, sin ventanas.
export const CELDA_ABIERTA = "whitespace-normal border-b border-gray-100 bg-slate-50/70 px-3 py-3 text-[13px] text-slate-700";

// Tonos de presentacion.mjs (verde/ambar/rojo/gris/azul) → tonos de las etiquetas del estándar de listas.
export const TONO_ESTANDAR = { verde: "exito", ambar: "aviso", rojo: "error", gris: "neutro", azul: "info" };

export function Etiqueta({ tono = "gris", children, ...resto }) {
  return <span {...resto} className={clasesEtiqueta(TONO_ESTANDAR[tono] ?? tono)}>{children}</span>;
}

// Aviso compacto (errores de carga).
export function Aviso({ tono = "ambar", titulo, children }) {
  const estilos = { ambar: "border-amber-200 bg-amber-50 text-amber-900", rojo: "border-red-200 bg-red-50 text-red-800" };
  return (
    <div role={tono === "rojo" ? "alert" : "status"} className={`rounded-xl border px-4 py-2.5 text-[13px] ${estilos[tono] ?? estilos.ambar}`}>
      {titulo ? <b className="font-semibold">{titulo}: </b> : null}{children}
    </div>
  );
}

// Barra de porcentaje de color sólido (sin degradado), delgada como la del tablero.
export function Barra({ porcentaje, tono }) {
  const color = { verde: "bg-green-500", ambar: "bg-amber-500", rojo: "bg-red-500" }[tono] ?? "bg-[#2563eb]";
  const p = Math.max(0, Math.min(100, Number(porcentaje) || 0));
  return (
    <span className="inline-block h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 align-middle" role="progressbar" aria-valuenow={p} aria-valuemin={0} aria-valuemax={100} aria-label={`Cumplimiento ${p} %`}>
      <span className={`block h-full rounded-full ${color}`} style={{ width: `${p}%` }} />
    </span>
  );
}

export function Cargando({ texto = "Cargando…" }) {
  return <p role="status" className={`p-6 text-[13px] ${SECUNDARIO}`}>{texto}</p>;
}
