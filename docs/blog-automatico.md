# Blog automático y SEO del sitio público (04/12/2026)

Pedido del dueño: un artículo nuevo cada lunes sobre la ley laboral y RH en México, con imágenes de Gemini y «bastante
SEO». Reglas, API, estados, migración y variables: `docs/blog-automatico.md` del backend.

## Dónde
| Pieza | Archivo |
|---|---|
| Reglas puras: modelo común, mezcla fijos + base, paginación, texto con formato, JSON-LD, RSS, sitemap, compartir | `src/lib/blog/publico.mjs` |
| Lectura del API desde el servidor (caché 1 h, `BLOG_API_URL` opcional) | `src/lib/blog/api.js` |
| Artículos fijos (sin cambios) | `src/lib/blog/articulos.js` |
| Lista `/blog` (dinámica por `?pagina=`; datos con caché 1 h) | `src/app/(landing)/blog/page.jsx` |
| Artículo `/blog/[slug]` (fijos al compilar; los de la base al pedirse, ISR 1 h) | `src/app/(landing)/blog/[slug]/page.jsx` |
| RSS `/blog/rss.xml` | `src/app/(landing)/blog/rss.xml/route.js` |
| Compartir (WhatsApp, LinkedIn, copiar) | `src/components/landing/blog/Compartir.jsx` |
| Estilos (mismos del blog) | `src/components/landing/home/landing-home.css` («Blog automático») |
| Panel `/dashboard/blog` y `/dashboard/blog/[id]` (Admin; menú y paleta de comandos) | `src/app/dashboard/blog/` |
| Reglas del panel (estados, filtros, PUT con lo que cambió, validación) | `src/lib/blog/panel.mjs` |
| Imagen Open Graph por omisión (1200×630) | `public/og/adamia-og.png` |

## Sitio público
- Si el backend no responde (o no se corrió la migración), `/blog` muestra los 5 artículos fijos; un slug que no es fijo
  da 404. Un slug de la base que no está en `generateStaticParams` se arma al pedirse (`dynamicParams`).
- Artículo: migas, categoría, fecha de publicación y de actualización, minutos de lectura, compartir, portada con
  `width`/`height` (`fetchPriority="high"`; la del cuerpo `loading="lazy"`), «En 30 segundos», índice, secciones (H2/H3,
  listas, pasos, nota, ejemplo), «Cómo te ayuda ADAMIA», CTA a `/precios` y `/contacto`, preguntas, fuentes con
  «Oficial», aviso legal y relacionados. El texto solo enlaza a rutas internas.
- Las imágenes las sirve el backend (`NEXT_PUBLIC_RUTA_BACKEND` + `/checador/blog/publico/imagen/…`); se usa `<img>` (no
  `next/image`) para no abrir `remotePatterns` al dominio del API.

## SEO (cambios)
- `metadataBase` = dominio real (`SITIO`, antes el dominio viejo: los canonical relativos apuntaban a otro dominio).
- `<html lang="es-MX">`; imagen OG por omisión 1200×630 y `twitter: summary_large_image` en el layout; `og:url` ya no se
  hereda del inicio a todas las páginas.
- Inicio: título y descripción propios, canonical y JSON-LD Organization + WebSite.
- Blog: título, descripción, canonical (con `?pagina=`), OG, RSS en `alternates`, JSON-LD Blog. Artículo: título SEO,
  descripción, keywords, canonical, OG `article` (imagen, published/modified time, sección, tags), Twitter, JSON-LD
  BlogPosting + FAQPage + BreadcrumbList.
- Títulos duplicados «… | ADAMIA | ADAMIA» corregidos con `title.absolute` (precios, funciones, legales, nosotros,
  desarrolladores).
- Título, descripción y canonical nuevos en `/cotiza`, `/contacto`, `/calculadora-aguinaldos`, `/alta-empresas`
  (layout, porque son páginas de cliente), `/contratar-plan`, `/politicas`; canonical en `/desarrolladores`.
- OG image en bolsa de trabajo, vacantes y Centro de ayuda (antes sin imagen por tener su propio openGraph).
- `sitemap.xml` con los artículos de la base y su `lastModified`; se arma al pedirse (lectura con caché 1 h).

## Panel
Estándar de listas y fichas: encabezado con «Generar ahora» y «Ver el blog», avisos (sin llave, cron apagado, sin
almacenamiento), franja por estado (filtra), buscador, tabla con barra arriba y acciones; ajustes (requerir aprobación,
día, horas, correos). Ficha: «Publicar ahora» (deshabilitado si no cumple fuentes o hay cambios sin guardar),
«Despublicar/Descartar» con confirmación en línea, franja de datos, avisos (motivo del error, sin imagen, 409),
pestañas Contenido · SEO (contadores 60/155 y vista de Google) · Preguntas (4–6) · Fuentes (verificadas/oficiales y
descartadas con motivo) · Imágenes (generar otra portada). El PUT lleva solo lo que cambió y la revisión leída.

## Pruebas
- `scripts/test-blog.mjs` (línea de pruebas unitarias de `ci-dev.yml`).
- `scripts/verify-blog.mjs` (Playwright, backend simulado, 1440 y 390; paso «Blog automático»).
