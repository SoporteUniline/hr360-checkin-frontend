// RSS del blog (/blog/rss.xml): fijos + publicados por el blog automático (docs/blog-automatico.md). Se arma al pedirse;
// la lectura del API va con caché de 1 h, así que no pega al backend en cada visita.
import { connection } from "next/server";
import { SITIO } from "@/lib/blog/articulos";
import { todosLosArticulos } from "@/lib/blog/api";
import { rss } from "@/lib/blog/publico.mjs";

export async function GET() {
  await connection();
  const cuerpo = rss(await todosLosArticulos(), { sitio: SITIO });
  return new Response(cuerpo, {
    headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=900, s-maxage=3600" },
  });
}
