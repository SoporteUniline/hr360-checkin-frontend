import { NextResponse } from "next/server";
import { cabeceraVisita, demoCompartida, demoCookie, permiteDemo, visitaTerminada } from "@/lib/demo-compartida.mjs";
import { cookieVisita, datosVisita, mismoOrigen, privado, solicitudDemo } from "@/lib/demo-servidor.mjs";

async function proxy(request, { params }) {
  const metodo = request.method;
  const ruta = (await params).ruta.join("/");
  if (!demoCompartida || !permiteDemo(metodo, ruta)) return new NextResponse(null, { status: 404, headers: privado });
  if (metodo !== "GET" && !mismoOrigen(request)) return new NextResponse(null, { status: 403, headers: privado });

  const visita = datosVisita(request.cookies.get(demoCookie)?.value);
  if (!visita || request.headers.get(cabeceraVisita) !== visita.datos.visitaId) return new NextResponse(null, { status: 401, headers: privado });

  try {
    const tipo = request.headers.get("content-type");
    if (Number(request.headers.get("content-length")) > 32768) return new NextResponse(null, { status: 413, headers: privado });
    const cuerpo = metodo === "GET" || metodo === "DELETE" || ruta === "demo/heartbeat"
      ? undefined : await request.arrayBuffer();
    if (cuerpo?.byteLength > 32768) return new NextResponse(null, { status: 413, headers: privado });

    const upstream = await solicitudDemo(ruta + request.nextUrl.search, {
      metodo, token: visita.token, tipo: cuerpo?.byteLength ? tipo : undefined,
      cuerpo: cuerpo?.byteLength ? cuerpo : undefined,
    });
    const respuesta = new NextResponse(upstream.body, {
      status: upstream.status,
      headers: { ...privado, "Content-Type": upstream.headers.get("content-type") || "application/json" },
    });
    return visitaTerminada(upstream.status) ? cookieVisita(respuesta, request, "", 0) : respuesta;
  } catch {
    return NextResponse.json({ message: "La demo no está disponible temporalmente." }, { status: 503, headers: privado });
  }
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
