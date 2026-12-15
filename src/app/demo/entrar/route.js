import { demoCompartida, demoCookie, visitaTerminada } from "@/lib/demo-compartida.mjs";
import { cookieVisita, datosVisita, mismoOrigen, solicitudDemo } from "@/lib/demo-servidor.mjs";
import { NextResponse } from "next/server";
import { jwtVerify } from "jose";
import { demoBasePath, nombreCookieSesion, rutaDeInstancia } from "@/lib/demo-base-path.mjs";

const headers = { "Cache-Control": "private, no-store" };

function demoNoDisponible() {
  return new NextResponse("La demo de Adamia no está disponible en este momento.", {
    status: 503,
    headers: { ...headers, "Content-Type": "text/plain; charset=utf-8" },
  });
}

async function entrarEnInstancia(request) {
  const { ADAMIA_DEMO_ORIGIN, ADAMIA_DEMO_PASSWORD, NEXT_PUBLIC_RUTA_BACKEND, JWT_SECRET } = process.env;
  if (!ADAMIA_DEMO_ORIGIN || !ADAMIA_DEMO_PASSWORD || !NEXT_PUBLIC_RUTA_BACKEND || !JWT_SECRET) {
    return demoNoDisponible();
  }

  try {
    const origen = new URL(ADAMIA_DEMO_ORIGIN);
    const host = request.headers.get("host") || new URL(request.url).host;
    if (host !== origen.host) return demoNoDisponible();

    const backend = (process.env.ADAMIA_DEMO_INTERNAL_API || NEXT_PUBLIC_RUTA_BACKEND).replace(/\/$/, "");
    const sesion = await fetch(`${backend}/users/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        correo: "rh@adamia-demo.example",
        contrasenia: ADAMIA_DEMO_PASSWORD,
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!sesion.ok) return demoNoDisponible();

    const { token } = await sesion.json();
    const { payload } = await jwtVerify(token, new TextEncoder().encode(JWT_SECRET), {
      algorithms: ["HS256"],
      requiredClaims: ["exp", "iat"],
      maxTokenAge: "30m",
    });
    if (payload.tipo_usuario !== "Recruiter" || payload.correo !== "rh@adamia-demo.example" ||
        !payload.id_empresa || payload.exp - payload.iat > 1800) {
      return demoNoDisponible();
    }

    const response = NextResponse.redirect(new URL(rutaDeInstancia("/panel"), origen), { headers });
    response.cookies.set(nombreCookieSesion, token, {
      path: demoBasePath || "/",
      sameSite: "lax",
      secure: origen.protocol === "https:",
      expires: new Date(payload.exp * 1000),
    });
    return response;
  } catch {
    return demoNoDisponible();
  }
}

export async function GET(request) {
  if (demoCompartida || process.env.ADAMIA_DEMO_INSTANCE !== "true") return new NextResponse(null, { status: 404 });
  return entrarEnInstancia(request);
}

export async function POST(request) {
  if (!demoCompartida) return new NextResponse(null, { status: 404, headers });
  if (!mismoOrigen(request)) return new NextResponse(null, { status: 403, headers });
  try {
    const previa = datosVisita(request.cookies.get(demoCookie)?.value);
    if (previa) {
      const existente = await solicitudDemo("demo/empleados", { token: previa.token });
      if (existente.ok) return NextResponse.json({ venceEn: new Date(previa.vence) }, { headers });
      if (!visitaTerminada(existente.status)) return demoNoDisponible();
    }
    const visita = await solicitudDemo("demo", { metodo: "POST", timeout: 60000 });
    if (!visita.ok) {
      const retryAfter = visita.headers.get("retry-after");
      return NextResponse.json(
        { message: visita.status === 429 ? "La demo está ocupada. Intenta de nuevo en unos momentos." : "La demo no está disponible temporalmente." },
        { status: visita.status === 429 ? 429 : 503, headers: { ...headers, ...(retryAfter ? { "Retry-After": retryAfter } : {}) } },
      );
    }
    const { token, venceEn } = await visita.json();
    const valor = `${token}|${venceEn}`;
    const sesion = datosVisita(valor);
    if (!sesion) return demoNoDisponible();
    return cookieVisita(NextResponse.json({ venceEn }, { status: 201, headers }), request, valor, sesion.vence);
  } catch {
    return demoNoDisponible();
  }
}
