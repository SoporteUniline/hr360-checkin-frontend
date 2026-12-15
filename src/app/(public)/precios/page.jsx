import PreciosPublicos from "./PreciosPublicos";

// Página pública de precios (maqueta aprobada «Precios ADAMIA», pantalla 6). Lee la misma lista que la facturación
// (GET /checador/precios/publico, sin sesión ni datos internos); si el servidor no responde, muestra los precios de hoy
// ($60 por empleado activo y $15 por archivado). Calculadora, cupón vigente de la web y tarjetas de precio.
export const metadata = {
  title: { absolute: "Precios | ADAMIA" },
  description: "Paga solo por tu gente: un precio por empleado activo y menos por los que ya no están. Calcula tu precio al mes y contrata en línea.",
  alternates: { canonical: "/precios" },
};

export default function PaginaPrecios() {
  return <PreciosPublicos />;
}
