// Ajusta los posts ya programados en Zernio (PUT /v1/posts/{id}) con la estrategia de horarios de la página:
//   recursos → 09:00 y como post de ENLACE (sin imagen: Facebook arma la vista previa con el og:image de la página y al
//              tocarla abre adamia.com.mx). Requiere que public/og/recursos/ ya esté en producción.
//   ley      → 18:00, con foto (se comparte más) y cierre de venta de ADAMIA en los temas de jornada.
// Uso: node scripts/social/reprogramar.mjs <calendario.json> <_programados.json> [--enlace] [--solo id1,id2] [--dry]
//   --enlace: convierte los recursos en post de enlace (solo cuando public/og/recursos ya esté en producción).
import fs from "node:fs";

const API = "https://zernio.com/api/v1";
const CUENTA = "6b18b7981827e4d804e8c307";
const H = { Authorization: "Bearer proxy-injected", "Content-Type": "application/json" };
const HORA = { recurso: "09:00", ley: "18:00" };
const CTA_JORNADA = "\n\n⏱️ ADAMIA registra la jornada con reconocimiento facial, QR o desde el celular con ubicación. Pide tu demo 👉 https://adamia.com.mx/?utm_source=facebook&utm_medium=social&utm_campaign=ley";
// Tips de jornada (registro electrónico, horas extra, 46 h y descanso semanal): ahí ADAMIA es la solución directa.
const TEMAS_JORNADA = /medios electrónicos|Las horas extra|de 48 a 46 horas|Por cada seis días/;

const args = process.argv.slice(2);
const [entrada, programados] = args;
const solo = args.includes("--solo") ? args[args.indexOf("--solo") + 1].split(",") : null;
const dry = args.includes("--dry");
const enlace = args.includes("--enlace");
// Público: RH y dueños de empresas pequeñas, medianas y grandes.
const audiencia = (t) => t.replace("#Pymes", "#Empresas");
const cal = JSON.parse(fs.readFileSync(entrada, "utf8"));
const ids = Object.fromEntries(JSON.parse(fs.readFileSync(programados, "utf8")).map((p) => [p.id, p.postId]));

const cuentas = await (await fetch(`${API}/accounts`, { headers: H })).json();
const c = (cuentas.accounts ?? cuentas).find((a) => (a._id ?? a.id) === CUENTA);
if (!c || c.platform !== "facebook" || (c.name ?? c.displayName) !== "Adamia.oficial") throw new Error("La cuenta no es Adamia.oficial");

for (const p of cal) {
  if (solo && !solo.includes(p.id)) continue;
  const postId = ids[p.id];
  if (!postId) { console.log("sin id", p.id); continue; }
  const cuerpo = { scheduledFor: `${p.fecha}T${HORA[p.tipo]}:00`, timezone: "America/Mexico_City" };
  cuerpo.content = audiencia(p.content);
  // Sin foto: Facebook arma la vista previa con el og:image. Las guías son artículos del blog (sin og propia): se quedan con foto.
  if (p.tipo === "recurso" && p.recurso !== "guia" && enlace) cuerpo.mediaItems = [];
  if (p.tipo === "ley" && TEMAS_JORNADA.test(p.content)) {
    cuerpo.content = cuerpo.content.replace(/\n\n#LeyFederalDelTrabajo/, `${CTA_JORNADA}\n\n#LeyFederalDelTrabajo`);
  }
  if (dry) { console.log("dry", p.id, cuerpo.scheduledFor, cuerpo.mediaItems ? "enlace" : "foto", cuerpo.content.includes("Pide tu demo") ? "+demo" : ""); continue; }
  const r = await fetch(`${API}/posts/${postId}`, { method: "PUT", headers: H, body: JSON.stringify(cuerpo) });
  const j = await r.json();
  const post = j.post ?? j;
  console.log(r.status, p.id, post.scheduledFor, post.status ?? j.error, (post.mediaItems ?? []).length ? "foto" : "enlace");
}
