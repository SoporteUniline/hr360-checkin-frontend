// Reglas de /api/image-proxy (05/12/2026, auditoría de entradas). Puro; lo prueba scripts/test-seguridad-entradas.mjs.
// Antes la ruta pedía CUALQUIER url (http://169.254.169.254/…, servicios internos del servidor: SSRF) y devolvía la
// respuesta con el Content-Type del otro sitio en el dominio de ADAMIA (un HTML con script corría con la sesión del
// usuario). Ahora: solo https, solo los mismos hosts de imágenes que next.config (images.remotePatterns), sin seguir
// redirecciones, solo imágenes de mapa de bits (no SVG) y hasta 10 MB.

export const HOSTS_IMAGENES = new Set(["images.unsplash.com", "hr360-redlab.s3.us-west-1.amazonaws.com"]);
export const MAX_BYTES_IMAGEN = 10 * 1024 * 1024;
const TIPOS = /^image\/(png|jpe?g|webp|gif|avif)$/;

/** → URL lista para pedir, o null si no se permite. */
export function urlPermitida(texto) {
  let u;
  try {
    u = new URL(String(texto ?? ""));
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || (u.port && u.port !== "443")) return null;
  if (!HOSTS_IMAGENES.has(u.hostname.toLowerCase())) return null;
  return u.toString();
}

/** Content-Type con el que se sirve, o null si no es una imagen permitida. */
export function tipoImagen(contentType) {
  const t = String(contentType ?? "").split(";")[0].trim().toLowerCase();
  return TIPOS.test(t) ? t : null;
}
