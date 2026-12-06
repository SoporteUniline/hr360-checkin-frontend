// Eventos al descargar un ebook (05/12/2026; Google Ads 06/12/2026, docs/marketing-rh.md). Solo si la persona
// aceptó las cookies de publicidad:
//  - Pixel de Meta: «descarga_ebook» (GlobalThirdPartyScripts carga el Pixel con ese consentimiento).
//  - Google Ads: gtag('event', 'conversion', { send_to: NEXT_PUBLIC_GADS_CONVERSION }) solo si la variable existe y gtag
//    ya está cargado. Este archivo NO carga gtag ni ningún otro script de terceros. Nunca rompe nada.
import { leerConsentimiento } from "@/lib/legal/cookies";
import { conversionGoogleAds } from "./conversiones.mjs";

export function eventoDescargaEbook(slug) {
  let meta = false;
  try {
    const consentimiento = leerConsentimiento();
    if (consentimiento === "aceptadas" && typeof window.fbq === "function") {
      window.fbq("trackCustom", "descarga_ebook", { slug });
      meta = true;
    }
    // process.env.NEXT_PUBLIC_… escrito completo: Next lo reemplaza al compilar.
    conversionGoogleAds({ destino: process.env.NEXT_PUBLIC_GADS_CONVERSION, consentimiento, gtag: window.gtag });
  } catch {
    // Sin ventana o sin almacenamiento: no pasa nada.
  }
  return meta;
}
