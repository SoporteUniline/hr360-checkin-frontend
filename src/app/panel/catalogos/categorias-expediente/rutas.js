// Categorías del expediente del empleado (tabla adamia_emp_doc_categorias; backend modules/attendance/routes/docCategoriasRoutes.js).
// El cliente es categoriasApi (src/lib/expedienteApi.js). No confundir con las categorías de la Biblioteca documental
// (/panel/catalogos/categorias-documentos).
export const EMPLEADOS = "/panel/empleados";
export const LLAVE_CATEGORIAS = (idEmpresa) => (idEmpresa ? ["expediente-categorias", Number(idEmpresa)] : null);
export const COLOR_INICIAL = "#2563EB";
export const mensajeServidor = (err, porDefecto) => err?.response?.data?.error || err?.response?.data?.message || porDefecto;
// Orden de la lista: el mismo del servidor (orden y luego nombre).
export const ordenar = (lista) =>
  [...lista].sort((a, b) => (Number(a.orden) || 0) - (Number(b.orden) || 0) || String(a.nombre).localeCompare(String(b.nombre), "es"));
// Mueve la categoría `id` un lugar (-1 arriba, +1 abajo) y devuelve el cuerpo de PUT /reordenar: [{ id, orden }] de toda
// la lista (1, 2, 3…), o null si ya está en la orilla.
export function moverCategoria(lista, id, paso) {
  const orden = ordenar(lista);
  const i = orden.findIndex((c) => c.id === id);
  const j = i + paso;
  if (i < 0 || j < 0 || j >= orden.length) return null;
  [orden[i], orden[j]] = [orden[j], orden[i]];
  return orden.map((c, k) => ({ id: c.id, orden: k + 1 }));
}
