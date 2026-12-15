import { Suspense } from "react";
import ContratarPlanContent from "./ContratarPlanContent";

// (04/12/2026, SEO) Título, descripción y canonical propios.
export const metadata = {
  title: { absolute: "Contratar ADAMIA en línea | ADAMIA" },
  description: "Contrata ADAMIA en línea: elige tus módulos, paga por empleado activo y empieza hoy con el control de asistencia y la nómina de tu empresa.",
  alternates: { canonical: "/contratar-plan" },
};

export default function ContratarPlanPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <p>Cargando formulario...</p>
        </div>
      }
    >
      <ContratarPlanContent />
    </Suspense>
  );
}
