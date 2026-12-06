import { SITIO } from "@/lib/blog/articulos";

// Solo producción se indexa; dev y cualquier otro dominio piden a los buscadores no entrar.
export default function robots() {
  if (SITIO !== "https://adamia.com.mx") return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    // (06/12/2026) /recursos/<slug> (páginas de los ebooks) y /descargas/ebooks/ (PDF, portadas y OG) van explícitos.
    rules: [{ userAgent: "*", allow: ["/", "/recursos/", "/descargas/ebooks/"], disallow: ["/panel", "/empleado", "/dashboard", "/api", "/internal", "/firmar"] }],
    sitemap: `${SITIO}/sitemap.xml`,
  };
}
