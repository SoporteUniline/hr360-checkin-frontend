// Auditoría de entradas (05/12/2026): /api/image-proxy (SSRF y contenido activo), /api/bot (abuso de la IA) y cabeceras.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { urlPermitida, tipoImagen } from "../src/lib/imagenes/proxySeguro.mjs";
import { crearLimitador, recortarEntrada, ipDe, LIMITES_BOT } from "../src/lib/bot/limites.mjs";

test("image-proxy: solo https a los hosts de imágenes de next.config", () => {
  assert.equal(urlPermitida("https://images.unsplash.com/photo-1?w=400"), "https://images.unsplash.com/photo-1?w=400");
  assert.ok(urlPermitida("https://hr360-redlab.s3.us-west-1.amazonaws.com/empleados/1.png"));
  for (const mala of [
    "http://169.254.169.254/latest/meta-data/", "http://localhost:4000/api/users", "https://127.0.0.1/", "file:///etc/passwd",
    "http://images.unsplash.com/x", "https://images.unsplash.com.mal.example/x", "https://user:pw@images.unsplash.com/x",
    "https://images.unsplash.com:8443/x", "https://mal.example/?images.unsplash.com", "javascript:alert(1)", "", null,
  ]) assert.equal(urlPermitida(mala), null, String(mala));
});

test("image-proxy: nunca HTML ni SVG", () => {
  assert.equal(tipoImagen("image/png"), "image/png");
  assert.equal(tipoImagen("image/jpeg; charset=binary"), "image/jpeg");
  for (const t of ["text/html", "image/svg+xml", "application/xml", "", null]) assert.equal(tipoImagen(t), null, String(t));
});

test("image-proxy: la ruta usa las reglas, no sigue redirecciones y manda nosniff", async () => {
  const src = await readFile(new URL("../src/app/api/image-proxy/route.js", import.meta.url), "utf8");
  assert.match(src, /urlPermitida\(/);
  assert.match(src, /redirect: "manual"/);
  assert.match(src, /X-Content-Type-Options/);
  assert.doesNotMatch(src, /response\.headers\.get\("Content-Type"\) \|\|/);
});

test("bot: límite por IP y total", () => {
  const permitir = crearLimitador({ porIp: 3, total: 5, ventanaMs: 1000 });
  assert.deepEqual([1, 2, 3, 4].map(() => permitir("a", 0)), [true, true, true, false]);
  assert.equal(permitir("b", 10), true);
  assert.equal(permitir("c", 10), true);
  assert.equal(permitir("d", 10), false, "tope total aunque cambien de IP");
  assert.equal(permitir("a", 1001), true, "la ventana se reinicia");
  assert.equal(ipDe(new Headers({ "x-real-ip": "1.2.3.4", "x-forwarded-for": "9.9.9.9" })), "1.2.3.4");
  assert.equal(ipDe(new Headers({ "x-forwarded-for": "5.6.7.8, 10.0.0.1" })), "5.6.7.8");
});

test("bot: recorta mensaje, historial y contexto", () => {
  const largo = "x".repeat(10000);
  const r = recortarEntrada({ message: largo, history: Array.from({ length: 30 }, (_, i) => ({ role: i % 2 ? "assistant" : "user", text: largo })), context: "otro" });
  assert.equal(r.message.length, LIMITES_BOT.mensaje);
  assert.equal(r.history.length, LIMITES_BOT.historial);
  assert.ok(r.history.every((h) => h.text.length === LIMITES_BOT.textoHistorial));
  assert.equal(r.context, "sales");
  assert.equal(recortarEntrada({ message: "hola", context: "template" }).context, "template");
  assert.deepEqual(recortarEntrada({ message: 5, history: "no" }), { message: "5", history: [], context: "sales" });
  return readFile(new URL("../src/app/api/bot/route.js", import.meta.url), "utf8").then((src) => {
    assert.match(src, /permitirBot\(ipDe\(req\.headers\)\)/);
    assert.match(src, /recortarEntrada\(await req\.json\(\)\)/);
  });
});

test("next.config: cabeceras de seguridad en todo el sitio (y /firmar conserva las suyas)", async () => {
  const { default: config } = await import("../next.config.mjs");
  const reglas = await config.headers();
  const todo = reglas.find((r) => r.source === "/:path*");
  assert.ok(todo, "regla para todas las rutas");
  assert.equal(reglas.indexOf(todo), 0, "va primero: las reglas de abajo ganan");
  const h = Object.fromEntries(todo.headers.map(({ key, value }) => [key, value]));
  assert.equal(h["X-Content-Type-Options"], "nosniff");
  assert.equal(h["X-Frame-Options"], "SAMEORIGIN");
  assert.match(h["Content-Security-Policy"], /frame-ancestors 'self'/);
  assert.equal(h["Referrer-Policy"], "strict-origin-when-cross-origin");
  assert.match(h["Strict-Transport-Security"], /max-age=31536000/);
  const firmar = reglas.find((r) => r.source === "/firmar/:path*");
  assert.equal(firmar.headers.find((x) => x.key === "X-Frame-Options").value, "DENY");
});
