// Imágenes og 1200×630 de cada recurso con página propia (ebooks, plantillas y «Hazlo con IA") → public/og/recursos/<slug>.jpg.
// Son la vista previa al compartir el enlace: en Facebook, tocar la imagen abre la página.
// Uso: node scripts/social/og.mjs <salida.json>  y luego  render.mjs <salida.json> public/og/recursos 
import fs from "node:fs";
import { RECURSOS } from "../../src/lib/recursos/catalogo.mjs";
import { REC, visualRecurso, eyebrowRec, botonRec } from "./calendario.mjs";

const EXTRA = { "excel-scorecard-de-entrevista": ["<b>Elige</b> al mejor candidato con números", "Criterios con peso, calificación de 1 a 5 y ranking automático."] };
const textos = Object.fromEntries(REC.map(([slug, t, sub]) => [slug, [t, sub]]));
const posts = RECURSOS.filter((r) => r.tipo !== "guia").map((r, i) => {
  const [titulo, sub] = textos[r.slug] ?? EXTRA[r.slug] ?? (() => { throw new Error(`Sin textos para ${r.slug}`); })();
  return { id: r.slug, og: true, layout: i % 3 === 2 ? "azul" : "derecha", eyebrow: eyebrowRec(r), titulo, sub, boton: botonRec(r), url: "", visual: visualRecurso(r) };
});
fs.writeFileSync(process.argv[2], JSON.stringify(posts, null, 1));
console.log(posts.length, "og");
