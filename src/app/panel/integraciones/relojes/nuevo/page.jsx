import { Suspense } from "react";
import AsistenteEmpresa from "./AsistenteEmpresa";

// Ajustes › Relojes checadores › Agregar reloj (01/12/2026): asistente paso a paso (src/components/relojes/AsistenteReloj.jsx).
export const metadata = { title: "Agregar reloj checador | ADAMIA" };

export default function PaginaNuevoReloj() {
  return <Suspense fallback={null}><AsistenteEmpresa /></Suspense>;
}
