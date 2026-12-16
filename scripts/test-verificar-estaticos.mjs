// (16/12/2026, INC-013 · descargas cortadas) Pruebas de scripts/verificar-estaticos.mjs y manifiesto-estaticos.mjs con
// un servidor HTTP local que reproduce lo que hizo nginx el 15/12: HTTP 200, Content-Length correcto y conexión cortada
// en el byte 130,515. RED de referencia: el health check anterior (solo código HTTP) daba por buena esa respuesta.
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import zlib from "node:zlib";

import { generarManifiesto } from "./manifiesto-estaticos.mjs";
import { descargar, rutasDesdeHtml, rutasDesdeRuntime, verificar } from "./verificar-estaticos.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const CORTE = 130_515;
const sha = (b) => createHash("sha256").update(b).digest("hex");

// Contenido determinista de 933,108 bytes (el tamaño real del chunk de ExcelJS).
function contenido(semilla, bytes = 933_108) {
  const buf = Buffer.alloc(bytes);
  let x = semilla;
  for (let i = 0; i < bytes; i++) { x = (x * 1103515245 + 12345) >>> 0; buf[i] = 32 + (x % 90); }
  return buf;
}

const GRANDE = contenido(1);
const CHICO = Buffer.from("console.log('ok');\n");
const CSS = Buffer.from("body{color:#111}\n");
const RUNTIME = Buffer.from(
  'c.p="/_next/",c.u=e=>10343===e?"static/chunks/6edf0643-9b9c59dd7193032d.js":93192===e?"static/chunks/"+e+"-f955132b47ab2196.js":' +
  '"static/chunks/"+(({501:"bc98253f"})[e]||e)+"."+({192:"1357efdcb07f5a05",501:"3c33d716791317f2"})[e]+".js",' +
  'c.miniCssF=e=>"static/css/"+({77:"aaaabbbbccccdddd"})[e]+".css",c.g=1',
);
const HTML = (extra = "") => Buffer.from(
  `<!DOCTYPE html><html><head><link rel="stylesheet" href="/_next/static/css/app.css"/></head><body>` +
  `<script src="/_next/static/chunks/webpack-0123abcd.js"></script><script src="/_next/static/chunks/main.js"></script>${extra}` +
  `</body></html>`,
);

let servidor;
let base;
let modo = "sano"; // sano | cortado | hash | 404 | mime | intermitente
let pedidosIntermitente = 0;

function responder(req, res, cuerpo, tipo) {
  const gzip = /\bgzip\b/.test(req.headers["accept-encoding"] || "");
  const datos = gzip ? zlib.gzipSync(cuerpo) : cuerpo;
  const cabeceras = { "content-type": tipo, "content-length": datos.length };
  if (gzip) cabeceras["content-encoding"] = "gzip";
  res.writeHead(200, cabeceras);
  res.end(datos);
}

function cortar(req, res, cuerpo, tipo) {
  // Lo que hacía nginx: 200 + Content-Length completo, y la conexión se cae a los 130,515 bytes.
  res.writeHead(200, { "content-type": tipo, "content-length": cuerpo.length });
  res.write(cuerpo.subarray(0, CORTE), () => setTimeout(() => res.socket.destroy(), 20));
}

before(async () => {
  servidor = http.createServer((req, res) => {
    const ruta = new URL(req.url, "http://x").pathname;
    if (ruta === "/" ) { res.writeHead(307, { location: "/login" }); return res.end(); }
    if (ruta === "/login") return responder(req, res, HTML(), "text/html; charset=utf-8");
    if (ruta === "/_next/static/chunks/webpack-0123abcd.js") return responder(req, res, RUNTIME, "application/javascript");
    if (ruta === "/_next/static/chunks/main.js") return responder(req, res, CHICO, "application/javascript; charset=utf-8");
    if (ruta === "/_next/static/css/app.css") return responder(req, res, CSS, "text/css");
    if (ruta.startsWith("/_next/static/chunks/") || ruta.startsWith("/_next/static/css/")) {
      // Cualquier otro chunk (los del runtime y el «grande»): depende del modo.
      const tipo = ruta.endsWith(".css") ? "text/css" : "application/javascript";
      const esGrande = ruta === "/_next/static/chunks/grande.js" || ruta.includes("6edf0643");
      const cuerpo = esGrande ? GRANDE : CHICO;
      if (!esGrande || modo === "sano") return responder(req, res, cuerpo, tipo);
      if (modo === "cortado") return cortar(req, res, cuerpo, tipo);
      if (modo === "hash") return responder(req, res, contenido(2), tipo);
      if (modo === "404") { res.writeHead(404, { "content-type": "text/html" }); return res.end("<h1>404</h1>"); }
      if (modo === "mime") return responder(req, res, cuerpo, "text/html; charset=utf-8");
      if (modo === "intermitente") {
        pedidosIntermitente += 1;
        return pedidosIntermitente % 2 === 1 ? cortar(req, res, cuerpo, tipo) : responder(req, res, cuerpo, tipo);
      }
    }
    res.writeHead(404); res.end();
  });
  await new Promise((r) => servidor.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${servidor.address().port}`;
});

after(() => new Promise((r) => servidor.close(r)));

const MANIFIESTO = {
  version: 1,
  archivos: [
    { ruta: "/_next/static/chunks/grande.js", bytes: GRANDE.length, sha256: sha(GRANDE), tipo: "application/javascript" },
    { ruta: "/_next/static/chunks/main.js", bytes: CHICO.length, sha256: sha(CHICO), tipo: "application/javascript" },
    { ruta: "/_next/static/css/app.css", bytes: CSS.length, sha256: sha(CSS), tipo: "text/css" },
  ],
};

const fallasDe = (r) => r.filas.filter((f) => f.estado !== "OK");

describe("verificar-estaticos con manifiesto", () => {
  test("todo completo → pasa (HTML de / y /login incluidos, identity y gzip)", async () => {
    modo = "sano";
    const r = await verificar(base, MANIFIESTO, { concurrencia: 6 });
    assert.equal(r.ok, true, JSON.stringify(fallasDe(r), null, 1));
    assert.equal(r.resumen.recursos, 5);
    assert.equal(r.resumen.descargas, 10);
    assert.ok(r.filas.some((f) => f.ruta === "/login" && f.codificacion === "gzip" && f.estado === "OK"));
  });

  test("corte a los 130,515 bytes con Content-Length correcto → falla PERSISTENTE y lo dice", async () => {
    modo = "cortado";
    const r = await verificar(base, MANIFIESTO);
    assert.equal(r.ok, false);
    const malas = fallasDe(r);
    assert.deepEqual(malas.map((f) => f.ruta), ["/_next/static/chunks/grande.js", "/_next/static/chunks/grande.js"]);
    for (const f of malas) {
      assert.equal(f.estado, "PERSISTENTE");
      assert.equal(f.http, 200);
      assert.equal(f.contentLength, 933_108);
      assert.equal(f.recibidos, CORTE);
      assert.match(f.problemas.join(" "), /TRUNCADO: Content-Length 933108 y llegaron 130515 bytes/);
    }
  });

  test("RED de referencia: el health check anterior (solo código HTTP) habría pasado el corte", async () => {
    modo = "cortado";
    const d = await descargar(`${base}/_next/static/chunks/grande.js`);
    assert.equal(d.status, 200); // lo único que miraba curl -w "%{http_code}"
    assert.equal(d.crudo.length, CORTE);
  });

  test("hash distinto → falla", async () => {
    modo = "hash";
    const r = await verificar(base, MANIFIESTO);
    assert.equal(r.ok, false);
    assert.ok(fallasDe(r).every((f) => f.problemas.includes("SHA-256 distinto al del manifiesto")));
    assert.equal(fallasDe(r).length, 2);
  });

  test("404 → falla", async () => {
    modo = "404";
    const r = await verificar(base, MANIFIESTO);
    assert.equal(r.ok, false);
    assert.ok(fallasDe(r).every((f) => f.http === 404 && /HTTP 404/.test(f.problemas[0])));
  });

  test("MIME equivocado (text/html en un .js) → falla", async () => {
    modo = "mime";
    const r = await verificar(base, MANIFIESTO);
    assert.equal(r.ok, false);
    assert.ok(fallasDe(r).every((f) => /MIME «text\/html»/.test(f.problemas.join(" "))));
  });

  test("corte que pasa al reintentar → INTERMITENTE: falla salvo con --tolerar-intermitentes", async () => {
    modo = "intermitente";
    pedidosIntermitente = 0;
    const r = await verificar(base, MANIFIESTO, { concurrencia: 1 });
    assert.equal(r.ok, false);
    assert.ok(fallasDe(r).length > 0 && fallasDe(r).every((f) => f.estado === "INTERMITENTE"));
    pedidosIntermitente = 0;
    const tolerado = await verificar(base, MANIFIESTO, { concurrencia: 1, tolerarIntermitentes: true });
    assert.equal(tolerado.ok, true);
  });
});

describe("verificar-estaticos sin manifiesto (desde el runtime webpack)", () => {
  test("interpreta el runtime: literales, id+sufijo, nombres+hashes y CSS", () => {
    assert.deepEqual(rutasDesdeRuntime(RUNTIME.toString()).sort(), [
      "/_next/static/chunks/192.1357efdcb07f5a05.js",
      "/_next/static/chunks/6edf0643-9b9c59dd7193032d.js",
      "/_next/static/chunks/93192-f955132b47ab2196.js",
      "/_next/static/chunks/bc98253f.3c33d716791317f2.js",
      "/_next/static/css/aaaabbbbccccdddd.css",
    ]);
  });

  test("toma del HTML los .js y .css (también los escapados en el payload RSC)", () => {
    const rutas = rutasDesdeHtml('<script src="/_next/static/chunks/a-1.js"></script>"/_next/static/css/b.css\\"');
    assert.deepEqual(rutas.sort(), ["/_next/static/chunks/a-1.js", "/_next/static/css/b.css"]);
  });

  test("sitio sano → pasa; incluye el chunk de ExcelJS (6edf0643) que solo pide el runtime", async () => {
    modo = "sano";
    const r = await verificar(base, null);
    assert.equal(r.ok, true, JSON.stringify(fallasDe(r), null, 1));
    assert.ok(r.filas.some((f) => f.ruta === "/_next/static/chunks/6edf0643-9b9c59dd7193032d.js"));
  });

  test("corte del chunk de ExcelJS → falla aunque ninguna página lo enlace", async () => {
    modo = "cortado";
    const r = await verificar(base, null);
    assert.equal(r.ok, false);
    const malas = fallasDe(r);
    assert.ok(malas.length >= 1);
    assert.ok(malas.every((f) => f.ruta.includes("6edf0643") && f.recibidos === CORTE));
  });
});

describe("CLI y manifiesto", () => {
  test("manifiesto-estaticos: ruta pública, bytes y SHA-256; rechaza enlaces simbólicos", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "estaticos-"));
    try {
      await mkdir(path.join(dir, "static", "chunks"), { recursive: true });
      await writeFile(path.join(dir, "static", "chunks", "a.js"), CHICO);
      await writeFile(path.join(dir, "static", "chunks", "nota.txt"), "no va");
      await writeFile(path.join(dir, "BUILD_ID"), "abc123\n");
      const m = await generarManifiesto(path.join(dir, "static"));
      assert.equal(m.buildId, "abc123");
      assert.deepEqual(m.archivos, [
        { ruta: "/_next/static/chunks/a.js", bytes: CHICO.length, sha256: sha(CHICO), tipo: "application/javascript" },
      ]);
      await symlink("/etc/passwd", path.join(dir, "static", "chunks", "raro.js"));
      await assert.rejects(generarManifiesto(path.join(dir, "static")), /Enlace simbólico/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("la línea de comandos sale con código 1 ante el corte y 0 con el sitio sano", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "manifiesto-"));
    const archivo = path.join(dir, "m.json");
    await writeFile(archivo, JSON.stringify(MANIFIESTO));
    const correr = () => promisify(execFile)(process.execPath, [path.join(AQUI, "verificar-estaticos.mjs"), base, archivo])
      .then(({ stdout }) => ({ codigo: 0, stdout }), (e) => ({ codigo: e.code, stdout: e.stdout }));
    try {
      modo = "cortado";
      const malo = await correr();
      assert.equal(malo.codigo, 1);
      assert.match(malo.stdout, /TRUNCADO/);
      assert.match(malo.stdout, /rollback-prod\.sh/);
      modo = "sano";
      const bueno = await correr();
      assert.equal(bueno.codigo, 0, bueno.stdout);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
