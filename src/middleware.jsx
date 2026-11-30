import { demoCompartida, demoCookie, inicioDemo, paginaPermitidaDemo, visitaTerminada } from "@/lib/demo-compartida.mjs";
import { cookieVisita, datosVisita, privado, solicitudDemo } from "@/lib/demo-servidor.mjs";
import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { destinoSeguro, urlLogin } from "@/lib/destinoLogin.mjs";
import { RUTA_NEUTRA, rutaMisEncuestas } from "@/lib/clima/pendientes.mjs";
import { demoBasePath, nombreCookieSesion, rutaDeInstancia } from "@/lib/demo-base-path.mjs";
import { LIGA_CORREO, destinoLiga } from "@/lib/comunicados/comunicados.mjs";

//Prueba CI/CD

const accessRules = {
  Admin: ["/dashboard"],
  Recruiter: ["/panel"],
  User: ["/panel", "/home"],
  Empleado: ["/empleado"],
};

const defaultRedirects = {
  Admin: "/dashboard",
  Recruiter: "/panel",
  User: "/panel",
  Empleado: "/empleado",
};

// These public routes were previously outside the middleware matcher.
// Keep their browser behavior when extending native-only restrictions.
const nativeOnlyPublicRoutes = [
  "/signup", "/funcionalidades", "/quienes-somos", "/contacto",
  "/blog-y-noticias", "/bolsa-de-trabajo", "/calculadora-aguinaldos",
  "/capacitacion", "/politicas", "/terminos-condiciones", "/aviso-privacidad",
];

// Las rutas normales conservan el alcance del matcher anterior.
const rutasNormales = /^\/(?:dashboard|panel|home|empleado|mi-espacio|register|contratar-plan|cotiza|alta-empresas|signup|funcionalidades|quienes-somos|contacto|blog-y-noticias|bolsa-de-trabajo|calculadora-aguinaldos|capacitacion|politicas|terminos-condiciones|aviso-privacidad)(?:\/|$)/;

async function middlewareDemo(request) {
  const ruta = request.nextUrl.pathname;
  const redirigir = (destino) => {
    const url = new URL(rutaDeInstancia(destino), request.url);
    const host = request.headers.get("host");
    if (host && /^[a-z0-9.\-]+(?::\d+)?$/i.test(host)) url.host = host;
    return NextResponse.redirect(url, { headers: privado });
  };
  if ((process.env.NODE_ENV === "development" && ruta === "/_next/webpack-hmr") || ruta.startsWith("/_next/static/") || /^\/(?:assets|images|img)\/[\w/.-]+\.(?:png|jpg|jpeg|webp|svg|gif|ico)$/i.test(ruta) || ruta === "/favicon.ico") return NextResponse.next();
  if (ruta === "/" || ruta === "/panel") return redirigir(ruta === "/" ? "/demo" : inicioDemo);
  if (ruta.startsWith("/demo/api/") || ruta === "/demo/entrar" || ruta === "/demo/salir" || ruta === "/demo/identidad" || /^\/internal\/solicitudes-equipo(?:\/\d+)?$/.test(ruta)) return NextResponse.next();

  const respuesta = NextResponse.next();
  respuesta.headers.set("Content-Security-Policy", [
    "default-src 'self'", "script-src 'self' 'unsafe-inline'" + (process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""),
    "style-src 'self' 'unsafe-inline'", "connect-src 'self'", "img-src 'self' data: blob:",
    "font-src 'self' data:", "object-src 'none'", "frame-src 'none'", "frame-ancestors 'none'",
    "form-action 'self'", "base-uri 'none'",
  ].join("; "));
  respuesta.headers.set("Referrer-Policy", "no-referrer");
  respuesta.headers.set("Cache-Control", privado["Cache-Control"]);
  respuesta.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  if (ruta === "/demo") return respuesta;
  if (!paginaPermitidaDemo(ruta)) return new NextResponse("Función no disponible en la demo.", { status: 404, headers: privado });

  const visita = datosVisita(request.cookies.get(demoCookie)?.value);
  if (!visita) return redirigir("/demo?motivo=fin");
  try {
    const verificacion = await solicitudDemo("demo/empleados", { token: visita.token });
    await verificacion.body?.cancel();
    if (verificacion.ok) {
      const empleado = visita.datos.tipo_usuario === "Empleado";
      if (empleado !== ruta.startsWith("/empleado/")) return redirigir(empleado ? "/empleado/panel/inicio" : inicioDemo);
      return respuesta;
    }
    if (visitaTerminada(verificacion.status)) return cookieVisita(redirigir("/demo?motivo=fin"), request, "", 0);
  } catch {
    // Una interrupción del servicio no invalida por sí sola la visita.
  }
  return redirigir("/demo?motivo=servicio");
}

export async function middleware(request) {
  if (demoCompartida) return middlewareDemo(request);
  const ruta = request.nextUrl.pathname;
  if (ruta !== "/" && ruta !== "/login" && ruta !== "/mis-encuestas" && !rutasNormales.test(ruta)) {
    return NextResponse.next();
  }
  const token = request.cookies.get(nombreCookieSesion)?.value;
  const pathname = request.nextUrl.pathname;
  const redirigir = (ruta) => NextResponse.redirect(new URL(rutaDeInstancia(ruta), request.url));
  const userAgent = request.headers.get("user-agent") || "";
  const isNativeApp = userAgent.includes("AdamiaAppNative");
  if (!isNativeApp && nativeOnlyPublicRoutes.some(path => pathname === path || pathname.startsWith(path + "/"))) {
    return NextResponse.next();
  }

  // Reglas de restricción para la app nativa (estricto: solo login directo y módulos internos)
  if (isNativeApp) {
    const blockedForNative = [
      "/",
      "/contratar-plan",
      "/cotiza",
      "/alta-empresas",
      "/register",
      ...nativeOnlyPublicRoutes,
    ];

    const isBlocked =
      pathname === "/" ||
      blockedForNative.some(
        (blocked) => pathname === blocked || pathname.startsWith(blocked + "/"),
      );

    if (isBlocked) {
      return redirigir("/login");
    }

    if (pathname.startsWith("/panel/mi-suscripcion")) {
      return redirigir("/panel");
    }
  }

  // Sin sesión, a una ruta protegida (o a «Mis encuestas», la liga del correo): al login recordando a dónde iba.
  const rutaActual = `${pathname}${request.nextUrl.search}`;
  if (!token) {
    const protectedRoutes = ["/dashboard", "/panel", "/home", "/empleado", RUTA_NEUTRA, LIGA_CORREO].some(
      (path) => pathname.startsWith(path),
    );
    if (protectedRoutes) {
      return redirigir(urlLogin(rutaActual));
    }
    return NextResponse.next();
  }
  //Home
  try {
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    const tipoUsuario = (payload.tipo_usuario || "").trim();
    // console.log("🧠 Tipo de usuario detectado:", tipoUsuario);

    if (pathname === "/login" || pathname === "/register") {
      // Con sesión abierta, el login respeta ?next= (solo ruta interna segura); las reglas de acceso se aplican al llegar.
      const siguiente = pathname === "/login" ? destinoSeguro(request.nextUrl.searchParams.get("next")) : null;
      const redirectTo =
        siguiente || defaultRedirects[tipoUsuario] || (isNativeApp ? "/panel" : "/");
      return redirigir(redirectTo);
    }

    // «Mis encuestas» (liga del correo de Clima): la app del empleado o el panel de RH y dueño.
    if (pathname === RUTA_NEUTRA || pathname === `${RUTA_NEUTRA}/`) {
      const destino = rutaMisEncuestas(tipoUsuario) || defaultRedirects[tipoUsuario] || "/";
      return redirigir(destino);
    }

    // (27/11/2026) Liga de correos y push del Centro de comunicados: /mi-espacio/comunicados/<id>.
    if (pathname.startsWith(LIGA_CORREO)) {
      return redirigir(destinoLiga(pathname, tipoUsuario) || defaultRedirects[tipoUsuario] || "/");
    }

    const allowedPaths = accessRules[tipoUsuario] || [];
    const isAllowed = allowedPaths.some((path) => pathname.startsWith(path));

    if (!isAllowed) {
      const redirectTo =
        defaultRedirects[tipoUsuario] || (isNativeApp ? "/panel" : "/");
      return redirigir(redirectTo);
    }

    const response = NextResponse.next();
    response.headers.set("x-pathname", pathname);
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    response.headers.set('x-adamia-session', Array.from(new Uint8Array(digest), value => value.toString(16).padStart(2, '0')).join(''));
    response.headers.set('Cache-Control', 'private, no-store');
    return response;
  } catch (err) {
    const response = redirigir(urlLogin(rutaActual));
    response.cookies.set(nombreCookieSesion, "", { path: demoBasePath || "/", maxAge: 0 });
    return response;
  }
}

export const config = { matcher: ["/:path*"] };
