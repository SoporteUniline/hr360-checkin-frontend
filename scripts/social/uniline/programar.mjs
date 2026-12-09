// Programa el calendario en Zernio SOLO en Facebook «Uniline Academic». Sin publishNow, sin anuncios.
// Uso: NODE_USE_ENV_PROXY=1 NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt node programar.mjs [ebook | slug1,slug2 | todos]
import fs from "node:fs";
import { calendario } from "./calendario.mjs";
const API = "https://zernio.com/api/v1", CUENTA = "6b18b7981827e4d804e8c305";
const H = { Authorization: "Bearer proxy-injected", "Content-Type": "application/json" };
const DIR = "/tmp/claude-0/s/826247413018/scratchpad/uniline/cal/";
const REG = DIR + "_programados.json";
const reg = fs.existsSync(REG) ? JSON.parse(fs.readFileSync(REG, "utf8")) : {};
const guarda = () => fs.writeFileSync(REG, JSON.stringify(reg, null, 1));

async function verificaCuenta() {
  const j = await (await fetch(`${API}/accounts`, { headers: H })).json();
  const c = (j.accounts ?? j).find((a) => (a._id ?? a.id) === CUENTA);
  if (!c || c.platform !== "facebook" || (c.name ?? c.displayName) !== "Uniline Academic") throw new Error("ALTO: la cuenta no es Facebook «Uniline Academic»");
}
async function sube(ruta, contentType, nombre) {
  const buf = fs.readFileSync(ruta);
  const pre = await (await fetch(`${API}/media/presign`, { method: "POST", headers: H, body: JSON.stringify({ filename: nombre, contentType, size: buf.length }) })).json();
  if (!pre.uploadUrl) throw new Error("presign: " + JSON.stringify(pre));
  const put = await fetch(pre.uploadUrl, { method: "PUT", headers: { "Content-Type": contentType }, body: buf });
  if (!put.ok) throw new Error(`PUT ${nombre}: ${put.status}`);
  return pre.publicUrl;
}

const arg = process.argv[2] ?? "todos";
if (arg === "ebook") {
  const url = await sube(DIR + "ebook/10-cosas-que-le-debes-pedir-a-claude.pdf", "application/pdf", "uniline-10-cosas-que-le-debes-pedir-a-claude.pdf");
  reg._ebook = url; guarda(); console.log("EBOOK", url); process.exit(0);
}
const lista = arg === "todos" ? calendario : calendario.filter((p) => arg.split(",").includes(p.slug));
for (const p of lista) {
  const ext = `gestor-uniline-${p.fecha}-${p.slug}`;
  if (reg[p.slug]?.postId) { console.log("ya programado", p.slug, reg[p.slug].postId); continue; }
  let mediaItems, psd = {};
  if (p.tipo === "reel") {
    const v = await sube(`${DIR}reels/${p.slug}.mp4`, "video/mp4", `uniline-${p.slug}.mp4`);
    const t = await sube(`${DIR}reels/${p.slug}-portada.jpg`, "image/jpeg", `uniline-${p.slug}-portada.jpg`);
    mediaItems = [{ type: "video", url: v, thumbnail: t }];
    psd = { contentType: "reel", title: p.title };
  } else {
    mediaItems = [];
    for (let i = 1; i <= p.n; i++) mediaItems.push({ type: "image", url: await sube(`${DIR}img/${p.fecha}-${p.slug}-${i}.png`, "image/png", `uniline-${p.slug}-${i}.png`) });
  }
  await verificaCuenta();
  const body = { content: p.content, platforms: [{ platform: "facebook", accountId: CUENTA, ...(Object.keys(psd).length ? { platformSpecificData: psd } : {}) }],
    mediaItems, scheduledFor: `${p.fecha}T${p.hora}:00`, timezone: "America/Mexico_City", externalId: ext };
  const r = await fetch(`${API}/posts`, { method: "POST", headers: { ...H, "Idempotency-Key": ext }, body: JSON.stringify(body) });
  const j = await r.json(); const post = j.post ?? j;
  console.log(r.status, p.slug, post._id, post.scheduledFor, post.status ?? JSON.stringify(j).slice(0, 300));
  if (r.ok && post._id) { reg[p.slug] = { postId: post._id, fecha: p.fecha, hora: p.hora, tipo: p.tipo, estado: post.status, scheduledFor: post.scheduledFor, media: mediaItems }; guarda(); }
  else { reg[p.slug] = { error: j, status: r.status }; guarda(); }
}
