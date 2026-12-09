// Uso: node programar.mjs <id> [--ahora]   (varias ids separadas por coma)
import fs from "node:fs";
import { POSTS, HORA } from "./posts.mjs";
const API = "https://zernio.com/api/v1";
const CUENTA = "6b18b7981827e4d804e8c306";
const H = { Authorization: "Bearer proxy-injected", "Content-Type": "application/json" };
const ids = process.argv[2].split(",");
const ahora = process.argv.includes("--ahora");
const LOG = "programados.json";
const log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, "utf8")) : {};

async function verificar() {
  const j = await (await fetch(`${API}/accounts`, { headers: H })).json();
  const c = (j.accounts ?? j).find((a) => a._id === CUENTA);
  if (!c || c.platform !== "facebook" || (c.name ?? c.displayName) !== "Mamu ERP") throw new Error("La cuenta no es Mamu ERP / facebook");
}
async function subir(file, tipo) {
  const buf = fs.readFileSync(file);
  const pre = await (await fetch(`${API}/media/presign`, { method: "POST", headers: H,
    body: JSON.stringify({ filename: `mamux-${file.split("/").pop()}`, contentType: tipo, size: buf.length }) })).json();
  const put = await fetch(pre.uploadUrl, { method: "PUT", headers: { "Content-Type": tipo }, body: buf });
  if (!put.ok) throw new Error(`PUT ${file}: ${put.status}`);
  return pre.publicUrl;
}
for (const id of ids) {
  const p = POSTS.find((x) => x.id === id);
  if (!p) throw new Error("no existe " + id);
  let mediaItems, psd;
  if (p.formato === "reel") {
    const v = await subir(`out/${p.id}.mp4`, "video/mp4");
    const t = await subir(`out/${p.id}-portada.png`, "image/png");
    mediaItems = [{ type: "video", url: v, thumbnail: t }];
    psd = { contentType: "reel", title: p.tituloReel ?? p.tema };
  } else {
    const n = p.slides.length;
    mediaItems = [];
    for (let i = 1; i <= n; i++) mediaItems.push({ type: "image", url: await subir(`out/${p.id}${n > 1 ? `-${i}` : ""}.png`, "image/png") });
  }
  const ext = `gestor-mamux-${p.id}`;
  const body = { content: p.content, platforms: [{ platform: "facebook", accountId: CUENTA, ...(psd ? { platformSpecificData: psd } : {}) }], mediaItems, externalId: ext };
  if (ahora) body.publishNow = true;
  else Object.assign(body, { scheduledFor: `${p.fecha}T${p.hora ?? HORA}:00`, timezone: "America/Mexico_City" });
  await verificar(); // justo antes de cada POST
  const r = await fetch(`${API}/posts`, { method: "POST", headers: { ...H, "Idempotency-Key": ext }, body: JSON.stringify(body) });
  const j = await r.json();
  const post = j.post ?? j;
  console.log(r.status, p.id, post._id, post.scheduledFor, post.status ?? JSON.stringify(j).slice(0, 400));
  log[p.id] = { status: r.status, postId: post._id, scheduledFor: post.scheduledFor, estado: post.status, error: j.error, platforms: post.platforms?.map((x) => ({ status: x.status, url: x.platformPostUrl })) };
  fs.writeFileSync(LOG, JSON.stringify(log, null, 1));
}
