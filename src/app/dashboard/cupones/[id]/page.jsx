import FormularioCupon from "@/components/precios/FormularioCupon";

// Cupones › Editar (03/12/2026). Backend: PUT /checador/cupones/:id (solo Admin). Lo ya aplicado conserva sus condiciones.
export const metadata = { title: "Editar cupón | ADAMIA" };

export default async function PaginaEditarCupon({ params }) {
  const { id } = await params;
  return <FormularioCupon id={id} />;
}
