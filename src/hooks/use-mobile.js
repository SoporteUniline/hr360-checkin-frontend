import { useEffect, useState, useSyncExternalStore } from "react";

const MOBILE_BREAKPOINT = 768;
// Misma consulta que useIsMobile, para leerla de inmediato en un efecto (useIsMobile empieza en false).
export const CONSULTA_MOVIL = `(max-width: ${MOBILE_BREAKPOINT}px)`;
export const esMovilAhora = () => typeof window !== "undefined" && window.matchMedia(CONSULTA_MOVIL).matches;

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia(CONSULTA_MOVIL);

    const onChange = (e) => {
      setIsMobile(e.matches);
    };

    setIsMobile(mql.matches);

    mql.addEventListener("change", onChange);

    return () => mql.removeEventListener("change", onChange);
  }, []);

  return isMobile;
}

// (15/12/2026, «Propuesta ADAMIA» en celular) Menos de 768 px, la MISMA frontera que `md:` de Tailwind (useIsMobile
// incluye los 768 exactos). Para pantallas que pintan otro acomodo en celular y dejan el de escritorio tal cual: en el
// servidor y al hidratar es false (escritorio) y se corrige en el primer pintado del cliente.
const CONSULTA_BAJO_MD = "(max-width: 767.98px)";
const suscribirBajoMd = (aviso) => {
  const mql = window.matchMedia(CONSULTA_BAJO_MD);
  mql.addEventListener("change", aviso);
  return () => mql.removeEventListener("change", aviso);
};
export function useBajoMd() {
  return useSyncExternalStore(suscribirBajoMd, () => window.matchMedia(CONSULTA_BAJO_MD).matches, () => false);
}
