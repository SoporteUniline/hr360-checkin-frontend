import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const compartida = process.env.ADAMIA_DEMO_SHARED === "true";
if (compartida && process.env.ADAMIA_DEMO_INSTANCE === "true") {
  throw new Error("Selecciona un solo modo de demo.");
}

const require = createRequire(import.meta.url);
const demoBasePath = compartida || process.env.ADAMIA_DEMO_INSTANCE === "true"
  ? process.env.ADAMIA_DEMO_BASE_PATH || ""
  : "";
if (demoBasePath && !/^\/demo\/[a-z0-9-]+$/.test(demoBasePath)) {
  throw new Error("La ruta base de la instancia demo debe tener el formato /demo/<visita>.");
}

// (15/12/2026, «Propuesta ADAMIA», docs/propuesta-adamia.md) pptxgenjs (el .pptx de la presentación, se genera en el
// navegador) trae `import("node:fs")` y `import("node:https")` que SOLO corren en Node; webpack no entiende el esquema
// «node:» al compilar para el navegador y falla. En el navegador se cambian por un módulo vacío (nunca se ejecutan).
function webpackBase(config, { isServer, webpack }) {
  if (!isServer) {
    config.plugins.push(new webpack.NormalModuleReplacementPlugin(/^node:(fs|https)$/, (r) => {
      r.request = "data:text/javascript,export default {};";
    }));
  }
  return config;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  webpack: webpackBase,
  // (06/12/2026) El sitemap y los artículos del blog (tarjeta «Guía gratis relacionada») leen al pedirse los seo.md de
  // los ebooks (src/content/recursos): que viajen con el servidor. Las páginas /recursos/<slug> ya salen al compilar.
  outputFileTracingIncludes: {
    // (06/12/2026) También el Centro de ayuda: sin esto el sitemap de producción salía sin /ayuda (71 en vez de ~270).
    "/sitemap.xml": ["./src/content/recursos/**/*", "./src/content/ayuda/**/*"],
    "/ayuda": ["./src/content/ayuda/**/*"],
    "/blog": ["./src/content/recursos/**/*"],
  },
  ...(compartida ? {
    skipMiddlewareUrlNormalize: true,
    basePath: demoBasePath,
    env: {
      NEXT_PUBLIC_ADAMIA_DEMO_SHARED: "true",
      NEXT_PUBLIC_ADAMIA_DEMO_BASE_PATH: demoBasePath,
      NEXT_PUBLIC_RUTA_BACKEND: demoBasePath + "/demo/api",
    },
    webpack(config, opciones) {
      webpackBase(config, opciones);
      config.resolve.alias["js-cookie$"] = fileURLToPath(new URL("./src/lib/demo-cookies.js", import.meta.url));
      config.resolve.alias["js-cookie-original$"] = require.resolve("js-cookie");
      return config;
    },
  } : {}),
  ...(!compartida && demoBasePath ? {
    basePath: demoBasePath,
    env: { NEXT_PUBLIC_ADAMIA_DEMO_BASE_PATH: demoBasePath },
    webpack(config, opciones) {
      webpackBase(config, opciones);
      config.resolve.alias["js-cookie$"] = fileURLToPath(new URL("./src/lib/demo-cookies.js", import.meta.url));
      config.resolve.alias["js-cookie-original$"] = require.resolve("js-cookie");
      return config;
    },
  } : {}),
  ...(process.env.ADAMIA_DEMO_INSTANCE === "true" && process.env.ADAMIA_DEMO_DIST_DIR
    ? { distDir: process.env.ADAMIA_DEMO_DIST_DIR }
    : {}),
  // El proxy de dev reserva /api/* para el backend anterior. Este alias llega
  // a Next y conserva los handlers y su autenticación en src/app/api.
  async rewrites() {
    const internas = [
      {
        source: "/internal/offline-clock/sync",
        destination: "/api/offline-clock/sync",
      },
      {
        source: "/internal/control-activos/:path*",
        destination: "/api/control-activos/:path*",
      },
      {
        // En dev/prod el proxy manda casi todo /api/* al backend; /internal/* llega a Next.
        source: "/internal/diagnostico/reloj",
        destination: "/api/diagnostico/reloj",
      },
      {
        // «No pudimos cargar tu equipo»: /api/solicitudes-equipo llegaba al backend (HTML «Cannot GET»).
        source: "/internal/solicitudes-equipo/:path*",
        destination: "/api/solicitudes-equipo/:path*",
      },
    ];
    if (compartida) return internas.filter(({ source }) => source.startsWith("/internal/solicitudes-equipo/"));
    if (!demoBasePath) return internas;
    return {
      beforeFiles: [{ source: "/demo", destination: "/demo/entrar" }],
      afterFiles: internas,
      fallback: [],
    };
  },
  images: {
    unoptimized: compartida,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "hr360-redlab.s3.us-west-1.amazonaws.com",
      },
    ],
  },

  // Activos y uniformes es un solo módulo en /panel/activos. Las rutas viejas de los dos
  // módulos redirigen a su equivalente (la consulta, p. ej. ?empresa=, se conserva sola).
  async redirects() {
    if (compartida) return [];
    const viejo = "/panel/:modulo(control-activos|control-uniformes)";
    const a = (source, destination) => ({ source, destination, permanent: false });
    return [
      a("/panel/control-activos/activos/:resto*", "/panel/activos/inventario/:resto*?tipo=activos"),
      a("/panel/control-activos/uniformes/:resto*", "/panel/activos/inventario/:resto*?tipo=uniformes"),
      a("/panel/control-uniformes/prendas/:resto*", "/panel/activos/inventario/:resto*?tipo=uniformes"),
      a("/panel/control-activos/categorias", "/panel/activos/ajustes/categorias?tipo=activos"),
      a("/panel/control-uniformes/categorias", "/panel/activos/ajustes/categorias?tipo=uniformes"),
      a(`${viejo}/entregas/nueva`, "/panel/activos/entregar"),
      a(`${viejo}/devoluciones`, "/panel/activos/recibir"),
      a(`${viejo}/empleados/:resto*`, "/panel/activos/personas/:resto*"),
      a(`${viejo}/mantenimiento`, "/panel/activos/revision"),
      a(`${viejo}/movimientos`, "/panel/activos/historial"),
      a(`${viejo}/:ajuste(ubicaciones|paquetes)`, "/panel/activos/ajustes/:ajuste"),
      a(`${viejo}/:seccion(entregas|resguardos|solicitudes)/:resto*`, "/panel/activos/:seccion/:resto*"),
      a(viejo, "/panel/activos"),
      // Evaluaciones: «Tablero» era el mismo «Resumen»; resultados y planes viven en cada
      // campaña o en «Mis resultados». La entrada del módulo decide la pestaña según el rol.
      a("/panel/evaluaciones/:vista(tablero|resultados|seguimiento)", "/panel/evaluaciones"),
      a("/empleado/panel/evaluaciones/:vista(tablero|resultados|seguimiento)", "/empleado/panel/evaluaciones"),
      // El blog vive en /blog; la página vieja estaba apagada.
      a("/blog-y-noticias", "/blog"),
      // (27/11/2026) La página vieja de capacitación (redirigía al inicio) ahora es el Centro de ayuda.
      { source: "/capacitacion/:resto*", destination: "/ayuda", permanent: true },
    ];
  },

  async headers() {
    return [
      {
        // (05/12/2026, auditoría de entradas) Cabeceras de seguridad en todo el sitio. Van PRIMERO: si una regla de abajo
        // pone la misma cabecera (p. ej. /firmar con X-Frame-Options DENY), gana la de abajo. Sin CSP de scripts por ahora
        // (podría romper el reloj, los mapas o los pagos): la propuesta está en el reporte de la auditoría del backend.
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
      {
        source: '/offline-clock-sw.js',
        headers: [{ key: 'Cache-Control', value: 'no-cache' }],
      },
      {
        source: "/vendor/face-api/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        // Modelos de face-api (unos 7 MB): antes caducaban cada día y la primera apertura del reloj de cada día los
        // volvía a bajar («Preparando reconocimiento facial…» tardaba mucho; el service worker que los guardaba se
        // retiró con el modo sin conexión). No cambian: si algún día cambian, van en otra carpeta (/models-v2).
        source: "/models/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
      {
        source: "/firmar/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, max-age=0",
          },
          {
            key: "Referrer-Policy",
            value: "no-referrer",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "X-Frame-Options",
            value: "DENY",
          },
          {
            key: "Permissions-Policy",
            value: "camera=(self)",
          },
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow, noarchive",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
