import { Suspense } from "react";
import ImportarExcelPagina from "./ImportarExcelPagina";

export const metadata = { title: "Importar desde Excel | ADAMIA" };

// (04/12/2026, maqueta aprobada por el dueño) «Importar desde Excel» en página completa: empleados nuevos, actualizar
// empleados y saldos de vacaciones, en 4 pasos (plantilla → subir → revisar → importar). Antes era la ventana
// «Importar empleados» encima de la lista (solo altas, sin revisión previa). ?empresa= la deja elegida; ?tipo= abre
// ese tipo.
export default function PaginaImportarExcel() {
  return (
    <Suspense fallback={null}>
      <ImportarExcelPagina />
    </Suspense>
  );
}
