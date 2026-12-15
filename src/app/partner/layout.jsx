import { outfit } from "@/fonts";

// Panel del partner (/partner): privado, no se indexa. Entra con el enlace de un solo uso que le llega a su correo.
export const metadata = {
  title: "Panel de partner | ADAMIA",
  description: "Tus visitas, tus prospectos y tu comisión como partner de ADAMIA.",
  robots: { index: false, follow: false },
};

export default function LayoutPartner({ children }) {
  return <div className={`${outfit.variable} min-h-dvh bg-[#F5F6FB]`}>{children}</div>;
}
