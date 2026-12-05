import { Suspense } from "react";
import Encuesta from "./Encuesta";

// «Pregunta rápida» de Gente que Suma (05/12/2026, docs/marketing-rh.md): la respuesta de un clic del correo. No se indexa.
export const metadata = {
  title: "Gracias por responder | Gente que Suma · ADAMIA",
  description: "Tu respuesta a la pregunta rápida de Gente que Suma.",
  robots: { index: false, follow: false },
};

export default function Pagina() {
  return <Suspense fallback={null}><Encuesta /></Suspense>;
}
