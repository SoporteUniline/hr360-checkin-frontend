// (04/12/2026, SEO) Título, descripción y canonical propios (la página es de cliente y no puede exportar metadata).
export const metadata = {
  title: { absolute: "Calculadora de aguinaldo en línea | ADAMIA" },
  description: "Calcula el aguinaldo que corresponde por ley (artículo 87 de la LFT): días trabajados, salario diario y proporcional. Gratis y en línea.",
  alternates: { canonical: "/calculadora-aguinaldos" },
};

export default function Layout({ children }) {
  return children;
}
