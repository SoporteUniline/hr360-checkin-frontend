// (04/12/2026, SEO) Título, descripción y canonical propios (la página es de cliente y no puede exportar metadata).
export const metadata = {
  title: { absolute: "Cotiza ADAMIA para tu empresa | ADAMIA" },
  description: "Calcula en línea cuánto cuesta ADAMIA para tu empresa: precio por empleado activo, módulos que necesitas y descuentos. Sin compromiso.",
  alternates: { canonical: "/cotiza" },
};

export default function Layout({ children }) {
  return children;
}
