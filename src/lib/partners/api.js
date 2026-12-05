// Partners · lectura del perfil público desde el SERVIDOR de Next para la página /p/<slug> (docs/ventas-partners.md).
// Caché de 5 minutos. PARTNERS_API_URL (opcional, solo servidor) → si no, BLOG_API_URL → NEXT_PUBLIC_RUTA_BACKEND.
// Si el backend no responde, la página da 404 (no inventa un partner).
const REVALIDAR = 300;
const ESPERA_MS = 4000;
const base = () => String(process.env.PARTNERS_API_URL || process.env.BLOG_API_URL || process.env.NEXT_PUBLIC_RUTA_BACKEND || "").replace(/\/$/, "");

export async function partnerPublico(slug) {
  if (!/^[a-z0-9](?:[a-z0-9-]{0,78}[a-z0-9])?$/.test(String(slug ?? ""))) return null;
  const b = base();
  if (!/^https?:\/\//.test(b)) return null;
  try {
    const r = await fetch(`${b}/checador/partners/publico/${encodeURIComponent(slug)}`, { next: { revalidate: REVALIDAR, tags: ["partners"] }, signal: AbortSignal.timeout(ESPERA_MS), headers: { accept: "application/json" } });
    if (!r.ok) return null;
    const j = await r.json();
    return j?.partner?.slug === slug ? j.partner : null;
  } catch {
    return null;
  }
}
