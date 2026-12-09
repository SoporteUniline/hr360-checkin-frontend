// Verificación en navegador de Redes sociales (/dashboard/redes, publicación automática en Facebook por Zernio), con el
// backend SIMULADO (nunca se llama a Zernio ni a Facebook), a 1440 y 390:
//  1) Un Recruiter no entra.
//  2) Admin: encabezado, «Facebook · Adamia.oficial», interruptores («Publicación automática en Facebook» encendido y
//     «Publicar ebooks automáticamente» apagado por omisión; cada clic manda solo lo que cambió), franja con publicados,
//     pendientes y fallidos (filtra al hacer clic), tabla con fecha, tipo, título, estado y enlace https al post, menú «⋯»
//     (Reintentar solo en una fallida propia), «Publicar el siguiente ahora» con confirmación en línea y el 409 del día.
//  3) El menú del Super Admin (grupo Marketing) y la paleta de búsqueda llevan a la pantalla.
// Sin desborde horizontal. CAPTURAS=<carpeta> guarda capturas.
// Uso: NEXT_PUBLIC_RUTA_BACKEND=https://api.prueba.invalid/api npx next build && node scripts/verify-redes.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { createRequire } from "node:module";
import crypto from "node:crypto";

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || "playwright");
const NAVEGADOR = "https://api.prueba.invalid";
const libre = async () => { const s = createServer(); await new Promise((r) => s.listen(0, "127.0.0.1", r)); const p = s.address().port; await new Promise((r) => s.close(r)); return p; };
const port = await libre();
const base = `http://127.0.0.1:${port}`;
const secreto = crypto.randomBytes(24).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jwt = (tipo) => {
  const cuerpo = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ tipo_usuario: tipo, exp: Math.floor(Date.now() / 1000) + 3600 })}`;
  return `${cuerpo}.${crypto.createHmac("sha256", secreto).update(cuerpo).digest("base64url")}`;
};
const dormir = (ms) => new Promise((r) => setTimeout(r, ms));
const CAPTURAS = process.env.CAPTURAS || "";
if (CAPTURAS) (await import("node:fs")).mkdirSync(CAPTURAS, { recursive: true });

const next = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  stdio: "ignore", detached: true, env: { ...process.env, JWT_SECRET: secreto },
});

// ── Backend simulado de /api/checador/redes ────────────────────────────────────────────────────────────────────────
const CUENTA = "6b18b7981827e4d804e8c307";
const estado = {};
function reiniciar() {
  Object.assign(estado, {
    ajustes: { disponible: true, activo: true, ebooks: false, dias: [1, 2, 3, 4, 5], hora_inicio: 9, hora_fin: 10 },
    publicaciones: [
      { id: 6, tipo: "otro", referencia: "zernio-g1", titulo: "Tip de ley: ¿cuándo se paga el aguinaldo?", plataforma: "facebook", origen: "gestor", estado: "publicado", url_post: "https://www.facebook.com/adamia.oficial/posts/g1", error: null, intentos: 0, agotada: false, fecha: "2027-01-19 08:00:00" },
      { id: 5, tipo: "ebook", referencia: "nom-035", titulo: "NOM-035 en pymes", plataforma: "facebook", origen: "auto", estado: "fallido", url_post: null, error: "Facebook needs you to confirm your identity before you can publish as this Page.", intentos: 1, agotada: false, fecha: "2027-01-18 09:10:00" },
      { id: 4, tipo: "blog", referencia: "8", titulo: "Vacaciones dignas: cuántos días te tocan por antigüedad en 2027 y cómo calcularlos sin errores", plataforma: "facebook", origen: "auto", estado: "publicado", url_post: "https://www.facebook.com/adamia.oficial/posts/p4", error: null, intentos: 1, agotada: false, fecha: "2027-01-15 09:10:00" },
      { id: 3, tipo: "ebook", referencia: "aguinaldo-ptu", titulo: "Aguinaldo y PTU", plataforma: "facebook", origen: "auto", estado: "pendiente", url_post: null, error: null, intentos: 1, agotada: false, fecha: "2027-01-14 09:10:00" },
      { id: 2, tipo: "ebook", referencia: "vacaciones-dignas", titulo: "Vacaciones dignas", plataforma: "facebook", origen: "auto", estado: "fallido", url_post: null, error: "Zernio respondió 500.", intentos: 3, agotada: true, fecha: "2027-01-13 09:10:00" },
      { id: 1, tipo: "ebook", referencia: "ley-2027", titulo: "Ley 2027 sin sustos", plataforma: "facebook", origen: "auto", estado: "publicado", url_post: "https://www.facebook.com/adamia.oficial/posts/p1", error: null, intentos: 1, agotada: false, fecha: "2027-01-12 09:10:00" },
    ],
    siguiente: { tipo: "blog", reintento: false, referencia: "9", titulo: "Aguinaldo 2026: cómo calcularlo" },
    puts: [], posts: [], hoy: false,
  });
}
reiniciar();
const resumen = () => ({ publicados: estado.publicaciones.filter((p) => p.estado === "publicado").length, pendientes: estado.publicaciones.filter((p) => p.estado === "pendiente").length, fallidos: estado.publicaciones.filter((p) => p.estado === "fallido").length });
const cors = { "Access-Control-Allow-Origin": base, "Access-Control-Allow-Credentials": "true", "Access-Control-Allow-Headers": "authorization,content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS" };

async function contexto(browser, opciones = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, locale: "es-MX", ...opciones });
  await ctx.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === base) return route.continue();
    if (url.origin !== NAVEGADOR) return route.abort();
    const responde = (o) => route.fulfill({ ...o, headers: { ...cors, ...(o.headers ?? {}) } });
    if (req.method() === "OPTIONS") return responde({ status: 204 });
    const p = url.pathname;
    const m = req.method();
    if (p.endsWith("/users/verify/token")) return responde({ json: { user: { id_usuario: 1, tipo_usuario: "Admin", nombre: "Equipo ADAMIA", empresas: [], empresas_detalle: [] } } });
    if (p === "/api/checador/redes" && m === "GET") {
      return responde({ json: { ok: true, configuracion: { llave: true, cron: true, cuenta: { plataforma: "facebook", id: CUENTA, nombre: "Adamia.oficial", es_adamia: true }, max_intentos: 3 }, ajustes: estado.ajustes, disponible: true, publicaciones: estado.publicaciones, resumen: resumen(), siguiente: estado.siguiente } });
    }
    if (p === "/api/checador/redes/ajustes" && m === "PUT") {
      const c = req.postDataJSON();
      estado.puts.push(c);
      Object.assign(estado.ajustes, c);
      return responde({ json: { ok: true, ajustes: estado.ajustes } });
    }
    if (p === "/api/checador/redes/publicar-siguiente" && m === "POST") {
      estado.posts.push("siguiente");
      if (estado.hoy) return responde({ status: 409, json: { ok: false, error: "Hoy ya salió una publicación; para no saturar la página, la siguiente sale mañana.", codigo: "REDES_YA_HOY" } });
      estado.hoy = true;
      estado.publicaciones.unshift({ id: 7, tipo: "blog", referencia: "9", titulo: estado.siguiente.titulo, plataforma: "facebook", origen: "auto", estado: "publicado", url_post: "https://www.facebook.com/adamia.oficial/posts/p7", error: null, intentos: 1, agotada: false, fecha: "2027-01-19 09:15:00" });
      estado.siguiente = null;
      return responde({ json: { ok: true, resultado: { estado: "publicado", id: 7, tipo: "blog", referencia: "9", url: "https://www.facebook.com/adamia.oficial/posts/p7" } } });
    }
    const mm = /^\/api\/checador\/redes\/(\d+)\/reintentar$/.exec(p);
    if (mm && m === "POST") {
      estado.posts.push(`reintentar:${mm[1]}`);
      const f = estado.publicaciones.find((x) => x.id === Number(mm[1]));
      if (!f || f.estado !== "fallido" || f.origen !== "auto") return responde({ status: 409, json: { ok: false, error: "Solo se puede reintentar una publicación fallida." } });
      Object.assign(f, { estado: "publicado", url_post: `https://www.facebook.com/adamia.oficial/posts/r${f.id}`, error: null, intentos: f.intentos + 1, agotada: false });
      return responde({ json: { ok: true, resultado: { estado: "publicado", id: f.id } } });
    }
    return responde({ json: [] });
  });
  return ctx;
}

async function sinDesborde(pg, nombre) {
  const r = await pg.evaluate(() => ({
    ancho: document.documentElement.scrollWidth, vista: window.innerWidth,
    fuera: [...document.querySelectorAll("main *, [data-pagina] *")].filter((n) => n.getClientRects().length && !n.closest("[data-barra-tabla], table, .overflow-x-auto") && n.getBoundingClientRect().right > window.innerWidth + 1).map((n) => `${n.tagName}.${n.className}`.slice(0, 60)).slice(0, 5),
  }));
  assert.ok(r.ancho <= r.vista, `${nombre}: sin desborde horizontal (${r.ancho} > ${r.vista})`);
  assert.deepEqual(r.fuera, [], `${nombre}: nada se sale de la pantalla`);
}
const capturar = async (pg, nombre, opciones = {}) => { if (CAPTURAS) await pg.screenshot({ path: `${CAPTURAS}/${nombre}.png`, ...opciones }); };

let exito = false;
const browser = await chromium.launch();
try {
  for (let i = 0; ; i++) { try { if ((await fetch(base + "/robots.txt")).status) break; } catch {} if (i > 200) throw new Error("Next no arrancó"); await dormir(150); }
  const errores = [];

  // ── 1) Un Recruiter no entra ─────────────────────────────────────────────────────────────────────────────────────
  {
    const ctx = await contexto(browser);
    await ctx.addCookies([{ name: "token", value: jwt("Recruiter"), url: base }]);
    const pg = await ctx.newPage();
    await pg.goto(base + "/dashboard/redes", { waitUntil: "domcontentloaded" });
    await dormir(500);
    assert.doesNotMatch(new URL(pg.url()).pathname, /^\/dashboard/, "un Recruiter no entra a /dashboard/redes");
    await ctx.close();
  }

  // ── 2) Admin ─────────────────────────────────────────────────────────────────────────────────────────────────────
  for (const [ancho, alto, nombre] of [[1440, 900, "1440"], [390, 844, "390"]]) {
    reiniciar();
    const movil = ancho < 500;
    const ctx = await contexto(browser, { viewport: { width: ancho, height: alto }, ...(movil ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.addCookies([{ name: "token", value: jwt("Admin"), url: base }]);
    const pg = await ctx.newPage();
    pg.on("pageerror", (e) => errores.push(e.message));
    await pg.goto(base + "/dashboard/redes", { waitUntil: "domcontentloaded" });
    await pg.getByRole("heading", { name: "Redes sociales", exact: true }).waitFor({ timeout: 20000 });
    await pg.locator("[data-publicacion]").first().waitFor({ timeout: 10000 });
    assert.equal(await pg.locator("[data-cuenta-nombre]").textContent(), "Facebook · Adamia.oficial");
    assert.match(await pg.locator("[data-pagina=redes]").textContent(), /de lunes a viernes, de 9:00 a 10:00/);
    assert.match(await pg.locator("[data-siguiente]").textContent(), /Siguiente: Blog · Aguinaldo 2026: cómo calcularlo/);
    // Franja: 6 publicaciones (3 publicadas, 1 pendiente, 2 fallidas).
    assert.equal((await pg.locator("[data-resumen-franja] .text-\\[38px\\]").textContent()).trim(), "6");
    for (const [s, t, n] of [["publicado", "Publicados", "3"], ["pendiente", "Pendientes", "1"], ["fallido", "Fallidos", "2"]]) assert.equal((await pg.locator(`[data-segmento=${s}]`).textContent()).trim(), `${t} ${n}`, s);
    // Tabla: fecha, tipo, título, estado y enlace al post.
    const fila = (id) => pg.locator(`[data-publicacion="${id}"]`);
    assert.match(await fila(4).textContent(), /15 ene 2027, 9:10/);
    assert.match(await fila(4).textContent(), /Blog/);
    assert.match(await fila(6).textContent(), /Gestor de RS AI/);
    assert.equal(await fila(4).locator("[data-enlace-post]").getAttribute("href"), "https://www.facebook.com/adamia.oficial/posts/p4");
    assert.equal(await fila(4).locator("[data-enlace-post]").getAttribute("target"), "_blank");
    assert.equal(await fila(5).locator("[data-enlace-post]").count(), 0);
    assert.equal(await fila(5).locator("[data-estado]").textContent(), "Fallido · se reintenta");
    assert.equal(await fila(2).locator("[data-estado]").textContent(), "Fallido · sin más intentos");
    assert.deepEqual(await pg.locator("thead th").allTextContents(), ["Fecha", "Tipo", "Título", "Estado", "Post", "Acciones"]);
    await sinDesborde(pg, `/dashboard/redes ${nombre}`);
    await capturar(pg, `redes-lista-${nombre}`, { fullPage: true });

    // Interruptores: encendido / apagado por omisión, y cada clic manda solo lo que cambió.
    const activo = pg.getByRole("switch", { name: /Publicación automática en Facebook/ });
    const ebooks = pg.getByRole("switch", { name: /Publicar ebooks automáticamente/ });
    assert.equal(await activo.getAttribute("aria-checked"), "true");
    assert.equal(await ebooks.getAttribute("aria-checked"), "false");
    await ebooks.click();
    await pg.getByText("Los ebooks se publicarán solos.").waitFor({ timeout: 5000 });
    await activo.click();
    await pg.getByText("Publicación automática apagada.").waitFor({ timeout: 5000 });
    assert.deepEqual(estado.puts, [{ ebooks: true }, { activo: false }]);
    await pg.waitForFunction(() => document.querySelector("[data-interruptor=activo]")?.getAttribute("aria-checked") === "false");
    await activo.click();
    await pg.getByText("Publicación automática encendida.").waitFor({ timeout: 5000 });

    // Filtro por la franja.
    await pg.locator("[data-segmento=fallido]").click();
    assert.equal(await pg.locator("[data-publicacion]").count(), 2);
    await pg.locator("[data-segmento=fallido]").click();
    assert.equal(await pg.locator("[data-publicacion]").count(), 6);

    // Menú «⋯»: Reintentar deshabilitado en una publicada; en una fallida propia, reintenta.
    await fila(4).getByRole("button", { name: /Acciones de/ }).click();
    const menu4 = pg.getByRole("menu", { name: /Vacaciones dignas: cuántos/ });
    const opcion = menu4.getByRole("menuitem", { name: "Reintentar" });
    await opcion.waitFor({ timeout: 5000 });
    assert.equal(await opcion.getAttribute("aria-disabled"), "true");
    assert.ok(await menu4.getByRole("menuitem", { name: "Ver en Facebook" }).isVisible());
    await pg.keyboard.press("Escape");
    await menu4.waitFor({ state: "hidden", timeout: 5000 }).catch(() => {});
    await fila(5).getByRole("button", { name: /Acciones de/ }).click();
    if (!movil) await capturar(pg, `redes-menu-fila-${nombre}`);
    await pg.getByRole("menu", { name: /NOM-035 en pymes/ }).getByRole("menuitem", { name: "Reintentar" }).click();
    await pg.getByText("Se publicó en Facebook.").first().waitFor({ timeout: 5000 });
    assert.ok(estado.posts.includes("reintentar:5"));
    await pg.waitForFunction(() => document.querySelector('[data-publicacion="5"] [data-enlace-post]'));

    // Publicar el siguiente ahora: confirmación en línea; la segunda vez, el 409 del día.
    await pg.locator('[data-accion="publicar-siguiente"]').click();
    await pg.locator("[data-confirmar]").waitFor();
    assert.equal(estado.posts.filter((x) => x === "siguiente").length, 0, "no publica sin confirmar");
    await capturar(pg, `redes-confirmar-${nombre}`);
    await pg.locator('[data-accion="confirmar-publicar"]').click();
    await fila(7).waitFor({ timeout: 5000 });
    assert.match(await pg.locator("[data-siguiente]").textContent(), /Nada pendiente por ahora/);
    assert.equal(await pg.locator('[data-accion="publicar-siguiente"]').isDisabled(), true, "sin siguiente, el botón se apaga");
    estado.siguiente = { tipo: "ebook", reintento: false, referencia: "nom-035", titulo: "NOM-035 en pymes" };
    await pg.reload({ waitUntil: "domcontentloaded" });
    await pg.locator('[data-publicacion="7"]').waitFor({ timeout: 10000 });
    await pg.locator('[data-accion="publicar-siguiente"]').click();
    await pg.locator('[data-accion="confirmar-publicar"]').click();
    await pg.getByText(/Hoy ya salió una publicación/).first().waitFor({ timeout: 5000 });
    await sinDesborde(pg, `/dashboard/redes después ${nombre}`);
    await pg.evaluate(() => window.scrollTo(0, 0));
    await capturar(pg, `redes-despues-${nombre}`, { fullPage: true });

    // ── 3) Menú (Marketing) y paleta ──────────────────────────────────────────────────────────────────────────────
    if (!movil) {
      const grupo = pg.locator("[data-menu-grupo='Marketing']");
      if ((await grupo.getAttribute("aria-expanded")) !== "true") await grupo.click();
      const entrada = pg.getByRole("button", { name: "Redes sociales", exact: true }).first();
      assert.ok(await entrada.isVisible(), "menú: Redes sociales en Marketing");
      await pg.goto(base + "/dashboard", { waitUntil: "domcontentloaded" });
      await pg.locator("[data-menu-grupo]").first().waitFor({ timeout: 15000 });
      await pg.keyboard.press("Control+k");
      const buscar = pg.getByPlaceholder("Buscar páginas, empleados, contratos...");
      await buscar.waitFor({ timeout: 5000 });
      await buscar.fill("facebook");
      await pg.getByRole("option", { name: /Redes sociales/ }).first().click();
      await pg.waitForURL(/\/dashboard\/redes$/, { timeout: 10000 });
      await pg.getByRole("heading", { name: "Redes sociales", exact: true }).waitFor({ timeout: 15000 });
      await capturar(pg, `redes-menu-${nombre}`);
    }
    await ctx.close();
  }
  assert.deepEqual(errores, [], "sin errores de JavaScript en la página");
  exito = true;
  console.log("✔ Redes sociales: lista, interruptores, publicar el siguiente, reintentar, menú y paleta (1440 y 390).");
} finally {
  await browser.close();
  try { process.kill(-next.pid); } catch {}
  if (!exito) process.exitCode = 1;
}
