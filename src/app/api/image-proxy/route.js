import { NextResponse } from "next/server";
import { MAX_BYTES_IMAGEN, tipoImagen, urlPermitida } from "@/lib/imagenes/proxySeguro.mjs";

// (05/12/2026, auditoría de entradas) Solo imágenes de los hosts de next.config, por https y sin redirecciones; nunca
// HTML ni SVG en el dominio de ADAMIA. Reglas y motivo en src/lib/imagenes/proxySeguro.mjs.
export async function GET(req) {
  const url = urlPermitida(req.nextUrl.searchParams.get("url"));
  if (!url) {
    return NextResponse.json({ error: "URL no permitida" }, { status: 400 });
  }

  let response;
  try {
    response = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(10000) });
  } catch {
    return NextResponse.json({ error: "Failed to fetch image" }, { status: 502 });
  }
  const tipo = tipoImagen(response.headers.get("Content-Type"));
  const largo = Number(response.headers.get("Content-Length") || 0);
  if (!response.ok || !tipo || largo > MAX_BYTES_IMAGEN) {
    try { await response.body?.cancel(); } catch { /* sin cuerpo */ }
    return NextResponse.json({ error: "Failed to fetch image" }, { status: 502 });
  }

  const blob = await response.arrayBuffer();
  if (blob.byteLength > MAX_BYTES_IMAGEN) {
    return NextResponse.json({ error: "Failed to fetch image" }, { status: 502 });
  }

  return new NextResponse(blob, {
    headers: {
      "Content-Type": tipo,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
