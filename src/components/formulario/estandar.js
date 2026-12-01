// Estándar de EDITAR / CREAR a página completa de ADAMIA (01/12/2026; guía: docs/estandar-editar.md). Las mismas medidas
// que la ficha (src/components/ficha/estandar/Ficha.jsx) y las listas (src/components/tabla/estandar):
//   título de sección 15 px negrita · etiqueta 13 px negritas slate-900 (01/12/2026: todo el texto negro) · campo de 36 px con letra de 13 px (16 en celular, para
//   que iOS no acerque la pantalla al tocarlo), borde slate-200, radio 12 (rounded-xl), foco azul · ayuda y error 12.5 px ·
//   botones de 36 px y 13 px · sin tarjetas grises ni tarjetas dentro de tarjetas.

/**
 * Clases de un campo EN CAJA (input, select nativo, botón de ListaConBuscador). (01/12/2026, cambio del dueño, maqueta
 * aprobada) Los formularios en página ya NO usan la caja: van «en línea» (CLASE_CONTROL_LINEA de CampoFormulario: solo
 * una línea gris #cbd5e1 abajo, 36 px, 13 px; azul de 2 px al enfocar, rojo de 2 px con error). PaginaFormulario y
 * VentanaChica ponen esa variante por omisión; la caja queda para quien la pida con variante="caja".
 */
export const CONTROL =
  "block w-full min-w-0 h-9 rounded-xl border border-slate-200 bg-white px-3 text-[16px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-[#2563eb] focus:outline-none focus:ring-2 focus:ring-[#2563eb]/20 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 md:text-[13px]";
// Rojo #dc2626 (el --adamia-peligro de los demás avisos de error).
export const CONTROL_ERROR = "border-[#dc2626] focus:border-[#dc2626] focus:ring-[#dc2626]/20";
// Ámbar #d97706 (el --adamia-revisar): hay que revisarlo, pero se puede guardar.
export const CONTROL_AVISO = "border-[#d97706] focus:border-[#d97706] focus:ring-[#d97706]/20";
/** Para <textarea>: crece con el texto. */
export const TEXTO_LARGO = "h-auto min-h-[76px] py-2 leading-normal";

export const ETIQUETA = "text-[13px] font-semibold text-slate-900";
/** Un campo de formulario: la etiqueta ARRIBA (13 px, negritas, slate-900) y el control «en línea» debajo. */
export const CAMPO = "flex min-w-0 flex-col gap-1.5";
export const AYUDA = "m-0 text-[12.5px] text-slate-700";
export const ERROR = "m-0 text-[12.5px] font-medium text-red-600";
export const AVISO = "m-0 text-[12.5px] font-medium text-amber-700";
export const TITULO_SECCION = "m-0 text-[15px] font-bold text-slate-900";
export const SUBTITULO_SECCION = "m-0 mt-0.5 text-[13px] text-slate-700";

/**
 * Tokens del sistema de diseño (globals.css, `@theme inline`) redefinidos DENTRO de un formulario en página: así todo lo
 * que todavía usa text-cuerpo, h-campo, h-boton, text-etiqueta… (los <Button> de components/ui, los campos de shadcn
 * con data-formulario-grande, el título de EncabezadoPagina) toma las medidas del estándar sin tocar cada archivo ni las
 * demás pantallas. Lo ponen PaginaFormulario y VentanaChica en su contenedor.
 */
export const TOKENS_ESTANDAR = [
  "[--adamia-alto-boton:36px] [--adamia-alto-boton-principal:36px] [--adamia-alto-icono:32px] [--adamia-radio-boton:12px]",
  "[--adamia-alto-campo:36px] [--adamia-alto-campo-linea:36px] [--adamia-relleno-campo:12px]",
  "[--adamia-letra-cuerpo:13px] [--adamia-letra-boton:13px] [--adamia-letra-boton-principal:13px]",
  "[--adamia-letra-campo:16px] md:[--adamia-letra-campo:13px]",
  "[--adamia-letra-etiqueta:13px] [--adamia-letra-ayuda:12.5px] [--adamia-letra-titulo-seccion:15px] [--adamia-letra-dato-destacado:15px]",
  "[--adamia-letra-titulo-pagina:22px] sm:[--adamia-letra-titulo-pagina:28px]",
  "[--adamia-radio-seccion:12px] [--adamia-radio-tarjeta:12px] [--adamia-alto-icono-seccion:32px]",
  "[--adamia-borde-campo:#e2e8f0] [--adamia-linea-campo:#cbd5e1] [--adamia-texto-apagado:#0f172a] [--adamia-text-secondary:#334155]",
].join(" ");

/**
 * Etiquetas, ayudas y errores de los campos de shadcn (FormLabel / FormDescription / FormMessage) dentro de un
 * formulario en página. globals.css ([data-formulario-grande]) les pone peso 600 y color oscuro fuera de @layer, por eso
 * van con `!`.
 */
export const SHADCN_ESTANDAR = [
  "[&_[data-slot=form-label]]:!text-[13px] [&_[data-slot=form-label]]:!font-semibold [&_[data-slot=form-label]]:!text-slate-900",
  "[&_[data-slot=form-message]]:!text-[12.5px] [&_[data-slot=form-description]]:!text-[12.5px] [&_[data-slot=form-description]]:!text-slate-700",
  "[&_[data-slot=form-item]]:gap-1.5",
].join(" ");
