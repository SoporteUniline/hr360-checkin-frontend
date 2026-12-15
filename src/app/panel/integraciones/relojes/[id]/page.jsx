import { Suspense } from "react";
import DetalleEmpresa from "./DetalleEmpresa";

// Ajustes › Relojes checadores › detalle (02/12/2026): si el reloj recibe checadas y quién está en él.
// [id] es la clave del reloj con su marca («zkteco-5», «hikvision-3»). Ver src/components/relojes/DetalleReloj.jsx.
export const metadata = { title: "Reloj checador | ADAMIA" };

export default function PaginaDetalleReloj() {
  return <Suspense fallback={null}><DetalleEmpresa /></Suspense>;
}
