// Estándar de listas ADAMIA (01/12/2026, vista previa): clases tomadas tal cual de Asistencias
// (src/app/panel/registro-asistencia), la referencia visual oficial. Letra Plus Jakarta Sans (la del panel):
// encabezados de tabla 12.5 px (regla global de globals.css), datos 13 px, etiquetas 11–12.5 px.

// Contenedor de la tabla (AsistenciaTable.jsx:686).
export const TARJETA_TABLA = "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm";
// Desplazamiento horizontal con barra delgada (AsistenciaTable.jsx:804).
export const DESPLAZA_TABLA = "overflow-x-auto [scrollbar-color:#cbd5e1_transparent] [scrollbar-width:thin]";
// Fila de encabezados y celda de encabezado fija arriba (AsistenciaTable.jsx:77 y 807).
export const FILA_ENCABEZADO = "bg-slate-50 hover:bg-slate-50";
export const TH = "sticky top-0 z-10 h-10 whitespace-nowrap bg-slate-50 px-3 text-left align-middle font-semibold text-slate-500";
// Fila de datos (AsistenciaRow.jsx:95): 13 px, números tabulares, separador sutil.
export const FILA = "group border-b border-gray-100 text-[13px] tabular-nums text-slate-700 hover:bg-gray-50 [&>td]:whitespace-nowrap [&>td]:px-3 [&>td]:py-2.5";
export const FILA_CLIC = `${FILA} cursor-pointer`;
// Primera columna (nombre) fija a la izquierda.
export const CELDA_NOMBRE = "sticky left-0 z-[5] bg-white font-semibold text-slate-800 shadow-[8px_0_8px_-8px_rgba(15,23,42,0.18)] group-hover:bg-gray-50";
export const TH_NOMBRE = `${TH} left-0 z-20 shadow-[8px_0_8px_-8px_rgba(15,23,42,0.18)]`;
export const VACIO = "text-slate-300";
export const SIN_DATOS = "py-12 text-center text-sm text-slate-400";

// Barra de herramientas sobre la tabla (AsistenciaTable.jsx:688).
// (16/12/2026) En celular el relleno baja a 8 px para que 10/50/100, «1–10 de N» y las flechas de 44 px quepan en un renglón a 390.
export const BARRA_TABLA = "flex flex-col gap-3 border-b border-slate-100 px-2 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between";
export const BOTON_BARRA = "rounded-xl border-slate-200 text-slate-600 shadow-none hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900";

// Filtros de la página (registro-asistencia/page.jsx:544-615).
// (16/12/2026, decisiones definitivas, regla 3) Filtros y buscadores CON CAJA, exactamente como Permisos (nunca «en
// línea»); regla 6: 44 px en celular (bajo md), 36 px desde md. Las piezas armadas están en ./Filtros.jsx.
export const FILA_FILTROS = "flex flex-wrap items-center gap-2.5";
export const BUSCADOR = "relative min-w-[220px] max-w-[340px] flex-1";
export const BUSCADOR_ICONO = "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400";
export const BUSCADOR_CAMPO = "h-11 rounded-xl pl-9 md:h-9";
export const BOTON_FILTRO = "rounded-xl border-gray-200 font-semibold text-gray-700";
// Lista nativa (opciones cortas y fijas) con la misma caja que SELECT_FILTRO; 16 px en celular para que iOS no acerque.
export const SELECT_FILTRO_NATIVO = "h-11 min-w-[170px] max-w-full cursor-pointer rounded-xl border border-gray-200 bg-white px-3 text-[16px] font-semibold text-gray-700 focus:border-brand focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/20 md:h-9 md:text-[13px]";
// Control con caja para ListaConBuscador usada como filtro (el «Tipo de permiso» de Permisos).
export const CONTROL_FILTRO = "h-11 min-w-[190px] max-w-[260px] rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 md:h-9";
export const SELECT_FILTRO = "h-11 md:h-9 w-auto min-w-[170px] whitespace-nowrap rounded-xl border-gray-200 font-semibold text-gray-700 [&>span]:flex [&>span]:items-center [&>span]:gap-1.5";
export const BOTON_LIMPIAR = "rounded-xl font-semibold text-gray-500 hover:text-gray-900";

// Etiquetas de estado (11.5–12 px, píldora). Tonos con los colores de Asistencias.
export const ETIQUETA = "inline-flex w-fit items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold";
export const TONOS = {
  exito: "bg-green-100 text-green-800",
  aviso: "bg-amber-100 text-amber-800",
  error: "bg-red-100 text-red-700",
  info: "bg-sky-100 text-sky-800",
  violeta: "bg-violet-100 text-violet-800",
  neutro: "bg-slate-100 text-slate-500",
};
export const etiqueta = (tono = "neutro") => `${ETIQUETA} ${TONOS[tono] ?? TONOS.neutro}`;
// Texto secundario dentro de una celda (una sola línea, más tenue).
export const SECUNDARIO = "text-slate-400";
// Última columna (acciones «⋯») fija a la derecha, para que no se pierda al desplazar la tabla.
export const TH_ACCIONES = `${TH} right-0 z-20 text-right shadow-[-8px_0_8px_-8px_rgba(15,23,42,0.18)]`;
export const CELDA_ACCIONES = "sticky right-0 z-[5] bg-white !py-1.5 text-right shadow-[-8px_0_8px_-8px_rgba(15,23,42,0.18)] group-hover:bg-gray-50";
