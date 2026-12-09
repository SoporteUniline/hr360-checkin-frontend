// Sube cada imagen a Zernio (presign + PUT) y programa el post en Adamia.oficial (Facebook).
// Uso: node scripts/social/programar.mjs <calendario.json> <carpetaImagenes> [--solo id1,id2]
import fs from "node:fs";
import path from "node:path";

const API = "https://zernio.com/api/v1";
const CUENTA = "6b18b7981827e4d804e8c307";
const H = { Authorization: "Bearer proxy-injected", "Content-Type": "application/json" };
const [, , entrada, carpeta, , solo] = process.argv;
let posts = JSON.parse(fs.readFileSync(entrada, "utf8"));
if (solo) posts = posts.filter((p) => solo.split(",").includes(p.id));

const cuentas = await (await fetch(`${API}/accounts`, { headers: H })).json();
const c = (cuentas.accounts ?? cuentas).find((a) => (a._id ?? a.id) === CUENTA);
if (!c || c.platform !== "facebook" || (c.name ?? c.displayName) !== "Adamia.oficial") throw new Error("La cuenta no es Adamia.oficial");

const salida = [];
for (const p of posts) {
  // Una imagen por post, o varias (carrusel: p.imagenes = ids de las láminas, en orden).
  const urls = [];
  for (const img of p.imagenes ?? [p.id]) {
    const buf = fs.readFileSync(path.join(carpeta, `${img}.png`));
    const pre = await (await fetch(`${API}/media/presign`, { method: "POST", headers: H,
      body: JSON.stringify({ filename: `adamia-${img}.png`, contentType: "image/png", size: buf.length }) })).json();
    const put = await fetch(pre.uploadUrl, { method: "PUT", headers: { "Content-Type": "image/png" }, body: buf });
    if (!put.ok) throw new Error(`PUT ${img}: ${put.status}`);
    urls.push(pre.publicUrl);
  }
  const ext = `gestor-${p.id}`;
  const r = await fetch(`${API}/posts`, { method: "POST", headers: { ...H, "Idempotency-Key": ext }, body: JSON.stringify({
    content: p.content, platforms: [{ platform: "facebook", accountId: CUENTA, ...(p.fbTipo ? { platformSpecificData: { contentType: p.fbTipo } } : {}) }], // fbTipo: "story" | "reel"
    mediaItems: urls.map((url) => ({ type: "image", url })),
    scheduledFor: `${p.fecha}T${p.hora}:00`, timezone: "America/Mexico_City", externalId: ext }) });
  const j = await r.json();
  const post = j.post ?? j;
  console.log(r.status, p.id, post._id, post.scheduledFor, post.status ?? j.error);
  salida.push({ id: p.id, status: r.status, postId: post._id, scheduledFor: post.scheduledFor, estado: post.status, imagenes: urls, error: j.error });
}
fs.writeFileSync(path.join(carpeta, "_programados.json"), JSON.stringify(salida, null, 1));
