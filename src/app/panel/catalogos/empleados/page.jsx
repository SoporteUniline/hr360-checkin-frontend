// (02/12/2026) No hay catálogo de empleados: los enlaces viejos llevan a la lista de empleados.
import { redirect } from "next/navigation";

export default function CatalogoEmpleados() {
  redirect("/panel/empleados");
}
