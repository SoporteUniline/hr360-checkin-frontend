import DetalleEmpleado from "./DetalleEmpleado";

export const metadata = { title: "Empleado | ADAMIA" };

// (29/11/2026, estilo ADAMIA) Vista de DETALLE del empleado, de solo lectura: la pantalla a la que lleva el renglón de la
// lista y «Guardar y ver empleado». Se edita en /panel/empleados/[id]/editar.
export default async function PaginaEmpleado({ params }) {
  const { id } = await params;
  return <DetalleEmpleado id={id} />;
}
