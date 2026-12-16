// redes-zernio · Supabase Edge Function (proyecto «hades»): contesta AL INSTANTE comentarios y Messenger de
// Adamia.oficial, Mamu ERP y Uniline Academic con el webhook de Zernio (comment.received, message.received).
// - Seguridad: no confía en el aviso; vuelve a leer el comentario/conversación con la API de Zernio y solo contesta si
//   existe, es de alguien que no es la página y la página aún no respondió. Idempotency-Key por comentario/mensaje.
// - Las palabras de campaña (LEY, CLAUDE, guías…) las contestan las automatizaciones nativas de Zernio: aquí se saltan.
// - Redacta con Gemini (GEMINI_API_KEY del proyecto) y contesta con ZERNIO_API_KEY. Nada con costo, no borra nada.
// La revisión de cada hora (tarea programada) queda como respaldo.
const ZERNIO = "https://zernio.com/api/v1";
const ZKEY = Deno.env.get("ZERNIO_API_KEY") ?? "";
const GKEY = Deno.env.get("GEMINI_API_KEY") ?? "";
const MODELO = Deno.env.get("REDES_MODELO") ?? "gemini-3.6-flash";

const CUENTAS: Record<string, { marca: string; nombre: string; reglas: string }> = {
  "6b18b7981827e4d804e8c307": { marca: "ADAMIA", nombre: "Adamia.oficial", reglas: `ADAMIA: software de Recursos Humanos para empresas pequeñas, medianas y grandes (asistencia y checador con rostro/QR/GPS, nómina, vacaciones, expediente, firma de documentos).
- Empieza con «¡Hola! Te atiende Alonso León de ADAMIA 👋».
- Llévalos a WhatsApp +52 317 128 8029 → https://wa.me/523171288029 («por aquí te ayudamos con todo»).
- Precio si preguntan: $60 MXN por empleado activo al mes + IVA, y nosotros cargamos a todos sus trabajadores.` },
  "6b18b7981827e4d804e8c306": { marca: "Mamux", nombre: "Mamu ERP", reglas: `Mamux: ERP para distribución y venta en ruta (app de ruta que funciona sin internet, preventa y venta, inventario por almacén y camioneta, cobranza, facturación SAT CFDI 4.0, GPS de vendedores, panel web y reportes).
- Invítalos a crear su cuenta y probarlo gratis: https://mamu.mx/registro-empresa
- Precio si preguntan: $450 MXN por usuario al mes + IVA (1 a 9 usuarios; $399 de 10 a 24 y $349 desde 25), todo el ERP incluido. Siempre invítalos a crear su cuenta.` },
  "6b18b7981827e4d804e8c305": { marca: "Uniline", nombre: "Uniline Academic", reglas: `Uniline: software a la medida, automatización y agentes de IA (https://www.uniline.mx). Conectamos su WhatsApp a HADES, nuestra IA; la entrenamos con su negocio; la evalúan antes de atender a sus clientes; responde, cotiza, agenda y toma pedidos 24/7. ERPs, apps, portales, SaaS, Power BI, migración desde Excel/AppSheet; «Live en 4 semanas», plan y precio en 48 h.
- Empresas: diagnóstico gratis https://www.uniline.mx/diagnostico (4 minutos, PDF por WhatsApp) o WhatsApp https://wa.me/5213171035768. Precio: depende del proyecto; ofrece el diagnóstico. No des cifras.
- Si quiere APRENDER (curso, Claude, vibe coding, agentes): https://uniline.online/curso/agentes-ia-skills — «De Cero a Experto: Crea Agentes de IA con Skills Personalizados». Preventa $399 MXN hasta que abre el 21 de diciembre de 2026 (después $799; después de esa fecha no menciones preventa); hay clase gratis.` },
};

const zj = async (ruta: string, init: RequestInit = {}) => {
  const r = await fetch(ZERNIO + ruta, { ...init, headers: { Authorization: `Bearer ${ZKEY}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });
  const t = await r.text(); let j: any = null; try { j = JSON.parse(t); } catch { j = { raw: t }; }
  return { ok: r.ok, status: r.status, j };
};
const norm = (s: string) => (s ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

// ¿Lo atiende una automatización nativa de Zernio (palabra clave)? Entonces no contestamos aquí.
async function esDeCampaña(accountId: string, texto: string, postId?: string | null, platformPostId?: string) {
  const { j } = await zj(`/comment-automations`);
  const lista: any[] = j?.automations ?? j?.data ?? (Array.isArray(j) ? j : []);
  const t = ` ${norm(texto).replace(/[^a-z0-9ñ]+/g, " ")} `;
  return lista.some((a) => a.isActive !== false && a.accountId === accountId &&
    (!a.postId && !a.platformPostId || a.postId === postId || a.platformPostId === platformPostId) &&
    (a.keywords ?? []).some((k: string) => t.includes(` ${norm(k)} `)));
}

async function redactar(c: { marca: string; nombre: string; reglas: string }, tipo: string, autor: string, texto: string, contexto: string) {
  const sistema = `Eres el community manager de la página de Facebook «${c.nombre}». Contesta en español de México, CORTO (2-3 líneas, máx. ~280 caracteres), con súper buen copy, acorde a lo que la persona dijo y con un emoji como máximo. No inventes funciones, precios ni datos legales; si no estás seguro, invita al contacto. Nunca mandes ligas de Google Drive.
${c.reglas}
Responde SOLO un JSON: {"ignorar": boolean (true si es spam, ofensa, sin sentido o no requiere respuesta), "publico": "respuesta pública al comentario" (solo comentarios; SIEMPRE con valor real visible para todos: responde la duda en público, da el precio si lo piden y pon la liga/CTA de la marca; nunca solo «te mandé inbox»; esto genera tráfico y audiencia), "privado": "mensaje privado o null" (en comentarios solo si muestra interés: precio, info, demo, curso o dudas del producto; en Messenger siempre)}`;
  const usuario = `Tipo: ${tipo}\nAutor: ${autor}\nTexto: «${texto}»\nContexto: ${contexto}`.slice(0, 4000);
  const r = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", {
    method: "POST", headers: { Authorization: `Bearer ${GKEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ model: MODELO, response_format: { type: "json_object" }, messages: [{ role: "system", content: sistema }, { role: "user", content: usuario }] }),
  });
  const j = await r.json();
  const s = j?.choices?.[0]?.message?.content ?? "{}";
  try { return JSON.parse(s.replace(/^```json\s*|```$/g, "")); } catch { return { ignorar: true, error: s.slice(0, 200) }; }
}

async function comentario(p: any) {
  const c = p.comment ?? {}; const accountId = p.account?.id ?? p.account?.accountId ?? p.account?._id;
  const cta = CUENTAS[accountId];
  if (!cta || c.platform !== "facebook") return "cuenta o plataforma ajena";
  if (c.author?.isOwnAccount || c.isReply) return "propio o respuesta";
  if (await esDeCampaña(accountId, c.text, c.postId, c.platformPostId)) return "campaña (automatización de Zernio)";
  // Verificar con la API: el comentario existe y la página no ha respondido.
  const lista = await zj(`/inbox/comments/${encodeURIComponent(c.platformPostId)}?accountId=${accountId}&limit=100`);
  const real = (lista.j?.comments ?? []).find((x: any) => x.id === c.id);
  if (!real) return "no verificado";
  if ((real.replies ?? []).some((x: any) => x.from?.name === cta.nombre || x.from?.isOwner)) return "ya respondido";
  const post = lista.j?.post?.text ?? "";
  const r = await redactar(cta, "comentario en una publicación", real.from?.name ?? "", real.message ?? c.text, `Publicación: ${String(post).slice(0, 600)}`);
  if (r.ignorar || !r.publico) return "ignorado: " + JSON.stringify(r).slice(0, 120);
  if (r.privado) await zj(`/inbox/comments/${encodeURIComponent(c.platformPostId)}/${encodeURIComponent(c.id)}/private-reply`, { method: "POST", headers: { "Idempotency-Key": `dm-${c.id}` }, body: JSON.stringify({ accountId, message: r.privado }) });
  const pub = await zj(`/inbox/comments/${encodeURIComponent(c.platformPostId)}`, { method: "POST", headers: { "Idempotency-Key": `resp-${c.id}` }, body: JSON.stringify({ accountId, commentId: c.id, message: r.publico }) });
  return `contestado ${pub.status}${r.privado ? " + privado" : ""}`;
}

async function mensaje(p: any) {
  const m = p.message ?? {}; const accountId = p.account?.id ?? p.account?.accountId ?? p.account?._id;
  const cta = CUENTAS[accountId];
  if (!cta || m.platform !== "facebook" || m.direction !== "incoming" || p.metadata?.standby || m.metadata?.standby) return "ajeno o no entrante";
  if (await esDeCampaña(accountId, m.text ?? "")) return "campaña (automatización de Zernio)";
  const h = await zj(`/inbox/conversations/${m.conversationId}/messages?accountId=${accountId}&limit=10&sortOrder=desc`);
  const ms: any[] = h.j?.messages ?? h.j?.data ?? [];
  if (!ms.length || ms[0].direction === "outgoing" || ms[0].isFromMe) return "ya respondido o no verificado";
  const historia = ms.slice(0, 6).reverse().map((x) => `${x.direction === "outgoing" || x.isFromMe ? "Página" : "Cliente"}: ${x.message ?? x.text ?? "[adjunto]"}`).join("\n");
  const r = await redactar(cta, "mensaje de Messenger", m.sender?.name ?? "", m.text ?? "[adjunto]", `Conversación reciente:\n${historia}`);
  if (r.ignorar || !r.privado) return "ignorado";
  const s = await zj(`/inbox/conversations/${m.conversationId}/messages`, { method: "POST", headers: { "Idempotency-Key": `msg-${m.id}` }, body: JSON.stringify({ accountId, message: r.privado }) });
  return `contestado ${s.status}`;
}

declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };
const procesar = async (p: any) => {
  let res = "evento ignorado";
  try {
    if (p.event === "comment.received") res = await comentario(p);
    else if (p.event === "message.received") res = await mensaje(p);
  } catch (e) { res = "error: " + String(e).slice(0, 200); }
  console.log(JSON.stringify({ evento: p.event, id: p.id, res }));
};

// Responde 200 al instante (Zernio no reintenta) y redacta/contesta en segundo plano.
Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  let p: any; try { p = await req.json(); } catch { return new Response("json", { status: 400 }); }
  if (p.test || p.event === "webhook.test") {
    const z = await zj(`/comment-automations`);
    const g = await fetch("https://generativelanguage.googleapis.com/v1beta/openai/chat/completions", { method: "POST", headers: { Authorization: `Bearer ${GKEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ model: MODELO, messages: [{ role: "user", content: "di ok" }] }) });
    const res = `prueba: zernio ${z.status} (${ZKEY ? "llave" : "SIN llave"}), gemini ${g.status}`;
    console.log(JSON.stringify({ evento: p.event, id: p.id, res }));
    return new Response(JSON.stringify({ ok: true, res }), { headers: { "Content-Type": "application/json" } });
  }
  EdgeRuntime.waitUntil(procesar(p));
  return new Response(JSON.stringify({ ok: true, res: "recibido" }), { headers: { "Content-Type": "application/json" } });
});
