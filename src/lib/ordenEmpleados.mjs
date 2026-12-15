// Orden alfabético de personas en selectores y filtros (01/12/2026, pedido del dueño: «ordenar empleados de la A a
// la Z en todas las vistas donde se filtren»). Se ordena por el nombre tal como se muestra (nombre + apellidos), en
// español y sin distinguir acentos ni mayúsculas. No se usa en tablas con columna de orden elegida ni donde el orden
// significa otra cosa (fecha, ranking…).

/** Compara dos nombres A→Z (español, sin acentos ni mayúsculas). */
export const compararNombres = (a, b) =>
  String(a ?? "").trim().localeCompare(String(b ?? "").trim(), "es", { sensitivity: "base" });

/** Nombre a mostrar de un empleado con la forma habitual del backend: nombre + apellidos si vienen separados; si no,
 * el nombre completo que ya trae. */
export const nombreDeEmpleado = (e) => {
  if (e == null) return "";
  if (typeof e === "string") return e;
  if (e.apellido_paterno || e.apellido_materno) return [e.nombre, e.apellido_paterno, e.apellido_materno].filter(Boolean).join(" ");
  return e.nombre_completo || e.nombreCompleto || e.nombre_empleado || e.nombre || e.label || e.name || "";
};

/** Copia de la lista ordenada A→Z por el nombre que da `nombreDe` (por defecto, nombre + apellidos). */
export function ordenarEmpleados(lista, nombreDe = nombreDeEmpleado) {
  if (!Array.isArray(lista)) return [];
  return [...lista].sort((a, b) => compararNombres(nombreDe(a), nombreDe(b)));
}
