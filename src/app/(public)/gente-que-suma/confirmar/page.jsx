import { Suspense } from "react";
import Confirmar from "./Confirmar";

// Doble confirmación de Gente que Suma (05/12/2026, docs/marketing-rh.md): el enlace del correo que recibe un contacto
// importado. No se indexa.
export const metadata = {
  title: "Confirma tu suscripción a Gente que Suma | ADAMIA",
  description: "Confirma que quieres recibir Gente que Suma, el newsletter mensual de ADAMIA sobre Recursos Humanos.",
  robots: { index: false, follow: false },
};

export default function Pagina() {
  return <Suspense fallback={null}><Confirmar /></Suspense>;
}
