import { NextResponse } from "next/server";
import { cabeceraVisita, demoCompartida, demoCookie } from "@/lib/demo-compartida.mjs";
import { cookieVisita, datosVisita, mismoOrigen, privado, solicitudDemo } from "@/lib/demo-servidor.mjs";

export async function POST(request) {
  const visita = datosVisita(request.cookies.get(demoCookie)?.value);
  if (!demoCompartida || !mismoOrigen(request) || !visita ||
      request.headers.get(cabeceraVisita) !== visita.datos.visitaId) {
    return new NextResponse(null, { status: 403, headers: privado });
  }
  const identidad = (await request.json().catch(() => null))?.identidad;
  if (!["rh", "dueno", "jefe", "empleado"].includes(identidad)) {
    return new NextResponse(null, { status: 400, headers: privado });
  }
  try {
    const upstream = await solicitudDemo("demo/identidad", {
      metodo: "POST", token: visita.token, tipo: "application/json",
      cuerpo: JSON.stringify({ identidad }),
    });
    if (!upstream.ok) return new NextResponse(null, { status: upstream.status, headers: privado });
    const { token, venceEn } = await upstream.json();
    const valor = token + "|" + venceEn;
    const nueva = datosVisita(valor);
    if (!nueva || nueva.vence !== visita.vence || nueva.datos.visitaId !== visita.datos.visitaId ||
        nueva.datos.identidad !== identidad) return new NextResponse(null, { status: 502, headers: privado });
    const destino = nueva.datos.esEmpleado ? "/empleado/panel/inicio" : "/panel/dashboard";
    return cookieVisita(NextResponse.json({ destino }, { headers: privado }), request, valor, nueva.vence);
  } catch {
    return new NextResponse(null, { status: 503, headers: privado });
  }
}
