// Conversión de Google Ads al descargar un ebook (06/12/2026, docs/marketing-rh.md). Pura: la prueba
// scripts/test-ebooks-seo.mjs la revisa sin navegador. Solo llama a gtag si:
//   1) hay destino (NEXT_PUBLIC_GADS_CONVERSION, formato «AW-123456789/AbCdEf»),
//   2) la persona aceptó las cookies de publicidad («aceptadas»), y
//   3) gtag YA está cargado en la página. Este sitio no carga gtag: si nadie lo carga (con consentimiento), no hace nada.
// Nunca lanza.
export const RE_DESTINO_GADS = /^AW-\d{6,15}\/[\w-]{4,64}$/;

export function conversionGoogleAds({ destino, consentimiento, gtag }) {
  const d = String(destino ?? "").trim();
  if (!RE_DESTINO_GADS.test(d) || consentimiento !== "aceptadas" || typeof gtag !== "function") return false;
  try {
    gtag("event", "conversion", { send_to: d });
    return true;
  } catch {
    return false;
  }
}
