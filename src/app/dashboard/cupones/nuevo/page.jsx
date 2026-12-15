import FormularioCupon from "@/components/precios/FormularioCupon";

// Cupones › Nuevo (03/12/2026): qué da, cuánto dura y quién lo puede usar. Backend: POST /checador/cupones (solo Admin).
export const metadata = { title: "Nuevo cupón | ADAMIA" };

export default function PaginaNuevoCupon() {
  return <FormularioCupon />;
}
