import { NextResponse } from "next/server";
import { cabeceraVisita, demoCompartida, demoCookie } from "@/lib/demo-compartida.mjs";
import { cookieVisita, datosVisita, mismoOrigen, privado } from "@/lib/demo-servidor.mjs";

export function POST(request) {
  if (!demoCompartida || !mismoOrigen(request)) return new NextResponse(null, { status: 403, headers: privado });
  const actual = datosVisita(request.cookies.get(demoCookie)?.value);
  if (actual && request.headers.get(cabeceraVisita) !== actual.datos.visitaId) return new NextResponse(null, { status: 409, headers: privado });
  return cookieVisita(new NextResponse(null, { status: 204, headers: privado }), request, "", 0);
}
