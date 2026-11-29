// Permiso en página propia (28/11/2026, pedido del dueño: los formularios grandes dejan de ser ventana). Rutas y reglas
// puras de la página; la lógica del permiso (validar, goce, horas, cancelar con días pasados) NO cambia y sigue en
// src/app/panel/permisos/formulario/usePermisoFormulario.js (la misma que tenía PermisoDialog.jsx).
//   /panel/permisos/nuevo                ?empresa=<id> (la unidad elegida en la lista) &volver=<ruta>
//   /panel/permisos/<id>/editar          ?empresa=<id> &volver=<ruta>
//   /panel/permisos/<id>                 detalle en solo lectura (28/11/2026, estilo ADAMIA)
import { conParametros } from "../formulario/rutaRegreso.mjs";

export const RUTA_PERMISOS = "/panel/permisos";

// La lista manda la empresa del filtro («all» = todas, que es lo de siempre y no hace falta escribirlo).
const empresaParam = (empresa) => (empresa && String(empresa) !== "all" ? String(empresa) : null);

export const rutaNuevoPermiso = ({ empresa = null, volver = null, empleado = null } = {}) =>
  conParametros(`${RUTA_PERMISOS}/nuevo`, { empresa: empresaParam(empresa), empleado, volver });

export const rutaEditarPermiso = (id, { empresa = null, volver = null } = {}) =>
  conParametros(`${RUTA_PERMISOS}/${encodeURIComponent(String(id))}/editar`, { empresa: empresaParam(empresa), volver });

/** (28/11/2026, estilo ADAMIA) Vista de detalle (solo lectura): /panel/permisos/<id>?volver=<ruta>. */
export const rutaDetallePermiso = (id, { volver = null } = {}) =>
  conParametros(`${RUTA_PERMISOS}/${encodeURIComponent(String(id))}`, { volver });

// (28/11/2026) Cada mensaje de la revisión de «Guardar» (usePermisoFormulario.js y erroresPermisoHoras) va a su campo:
// se marca en rojo y el foco va al primero (prepararFocoCampo, INC-012). Los mensajes son los de siempre.
const CAMPOS_ERROR = [
  [/empleado/i, "permiso-empleado"],
  [/tipo de permiso por horas/i, "permiso-tipo-horas"],
  [/tipo de permiso/i, "permiso-que-paso"],
  [/motivo/i, "permiso-motivo"],
  [/día del permiso/i, "permiso-dia"],
  [/repone o se rebaja/i, "permiso-tratamiento"],
  [/desde qué hora/i, "permiso-hora-desde"],
  [/hasta qué hora|hora de regreso/i, "permiso-hora-hasta"],
  [/fecha de inicio/i, "permiso-fecha-inicio"],
  [/fecha fin/i, "permiso-fecha-fin"],
];
/** Campo (id del control) de un mensaje de error, o null si no es de un campo. */
export function campoDeError(mensaje) {
  return CAMPOS_ERROR.find(([re]) => re.test(String(mensaje ?? "")))?.[1] ?? null;
}
// Orden de la hoja (Persona → Razón → Cuándo): el foco va al primero que falta de arriba hacia abajo.
const ORDEN_CAMPOS = ["permiso-empleado", "permiso-que-paso", "permiso-motivo", "permiso-fecha-inicio", "permiso-fecha-fin", "permiso-dia",
  "permiso-tipo-horas", "permiso-hora-desde", "permiso-hora-hasta", "permiso-tratamiento"];
/** Los mensajes en el orden de la hoja (los que no son de un campo, al final). */
export function ordenarErrores(mensajes = []) {
  const pos = (m) => { const i = ORDEN_CAMPOS.indexOf(campoDeError(m)); return i < 0 ? ORDEN_CAMPOS.length : i; };
  return [...mensajes].map((m, i) => [m, i]).sort((a, b) => pos(a[0]) - pos(b[0]) || a[1] - b[1]).map(([m]) => m);
}

/**
 * Lo que la persona puede cambiar, en un texto comparable: si difiere del que había al terminar de cargar, hay cambios
 * sin guardar. La búsqueda de empleados no cuenta (no cambia el permiso); el orden de los elegidos tampoco.
 */
export function fotoPermiso({ form, empleadoId = "", empleadoIds = [], idEmpresa = "" }) {
  return JSON.stringify({ form, empleadoId: String(empleadoId ?? ""), empleadoIds: [...empleadoIds].map(String).sort(), idEmpresa: String(idEmpresa ?? "") });
}
