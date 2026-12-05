// Evento «descarga_ebook» del Pixel de Meta (05/12/2026): solo si la persona aceptó las cookies de publicidad y el Pixel ya
// cargó (GlobalThirdPartyScripts lo carga con ese consentimiento). El sitio no tiene Google Analytics. Nunca rompe nada.
import { leerConsentimiento } from "@/lib/legal/cookies";

export function eventoDescargaEbook(slug) {
  try {
    if (leerConsentimiento() !== "aceptadas" || typeof window.fbq !== "function") return false;
    window.fbq("trackCustom", "descarga_ebook", { slug });
    return true;
  } catch {
    return false;
  }
}
