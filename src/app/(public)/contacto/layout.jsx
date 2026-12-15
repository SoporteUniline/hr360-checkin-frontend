// (04/12/2026, SEO) Título, descripción y canonical propios (la página es de cliente y no puede exportar metadata).
export const metadata = {
  title: { absolute: "Contacto y demo | ADAMIA" },
  description: "Escríbenos o pide una demostración de ADAMIA: control de asistencia, nómina, vacaciones y expediente para tu empresa en México.",
  alternates: { canonical: "/contacto" },
};

export default function Layout({ children }) {
  return children;
}
