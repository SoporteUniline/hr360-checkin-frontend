// (04/12/2026, SEO) Título, descripción y canonical propios (la página es de cliente y no puede exportar metadata).
export const metadata = {
  title: { absolute: "Publica vacantes en la bolsa de trabajo | ADAMIA" },
  description: "Da de alta tu empresa en la bolsa de trabajo de ADAMIA: publica vacantes, recibe postulaciones y entrevista sin caos.",
  alternates: { canonical: "/alta-empresas" },
};

export default function Layout({ children }) {
  return children;
}
