#!/usr/bin/env node
// (16/12/2026, INC-013 · descargas cortadas) Verificador de integridad de los estáticos publicados.
//
// El 15/12 nginx respondía HTTP 200 con el Content-Length correcto pero cortaba la descarga en el byte 130,515 de todo
// archivo de más de ~200 KB: el panel fallaba con «ChunkLoadError: Loading chunk 10343 failed» y el health check
// (un curl que solo mira el código HTTP) decía que todo estaba bien. Este script descarga CADA recurso por GET, con y
// sin compresión, y exige: HTTP 200, todos los bytes anunciados, MIME correcto y, con manifiesto, el SHA-256 del
// contenido decodificado igual al de la compilación. Cada fallo se reintenta una vez para separar «intermitente» de
// «persistente». Sale con código ≠ 0 si algo falla.
//
// Uso:
//   node scripts/verificar-estaticos.mjs <base-url> <manifiesto.json>      # modo completo (manifiesto del build)
//   node scripts/verificar-estaticos.mjs <base-url> --sin-manifiesto       # sin manifiesto: parte del runtime webpack
// Opciones: --paginas /,/login  --concurrencia 6  --timeout 60000  --json reporte.json  --detalle
//           --tolerar-intermitentes (un fallo que pasa al reintentar no hace fallar la salida)
//
// Modo sin manifiesto: lee el HTML de las páginas, toma los .js/.css que enlaza y, del runtime webpack
// (`webpack-<hash>.js`), TODAS las rutas de chunks que el navegador puede pedir después (las que se cargan al pulsar,
// como ExcelJS). Compara Content-Length contra bytes recibidos y que identity y gzip den el mismo contenido.
//
// Solo hace GET; no escribe nada en el servidor. Respeta HTTPS_PROXY/NO_PROXY (túnel CONNECT) para correr detrás de
// un proxy; la CA adicional se toma de NODE_EXTRA_CA_CERTS como en cualquier proceso de Node.

import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import path from "node:path";
import tls from "node:tls";
import { pathToFileURL } from "node:url";
import zlib from "node:zlib";

export const CODIFICACIONES = ["identity", "gzip"];

const MIME = {
  js: ["application/javascript", "text/javascript", "application/x-javascript"],
  css: ["text/css"],
  html: ["text/html"],
};

export function tipoDeRuta(ruta) {
  const limpia = ruta.split("?")[0];
  if (limpia.endsWith(".js")) return "js";
  if (limpia.endsWith(".css")) return "css";
  return "html";
}

// ───────────────────────────── red ─────────────────────────────

function proxyPara(url) {
  if (url.protocol !== "https:") return null;
  const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
  if (!proxy) return null;
  const sinProxy = (process.env.NO_PROXY || process.env.no_proxy || "")
    .split(",").map((h) => h.trim().replace(/^\*?\./, "")).filter(Boolean);
  const host = url.hostname;
  if (["localhost", "127.0.0.1", "::1"].includes(host)) return null;
  if (sinProxy.some((h) => h === "*" || host === h || host.endsWith(`.${h}`))) return null;
  return new URL(proxy);
}

function tunel(proxy, url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const cabeceras = { host: `${url.hostname}:${url.port || 443}` };
    if (proxy.username) {
      const credencial = `${decodeURIComponent(proxy.username)}:${decodeURIComponent(proxy.password)}`;
      cabeceras["proxy-authorization"] = `Basic ${Buffer.from(credencial).toString("base64")}`;
    }
    const req = (proxy.protocol === "https:" ? https : http).request({
      host: proxy.hostname,
      port: proxy.port || (proxy.protocol === "https:" ? 443 : 80),
      method: "CONNECT",
      path: `${url.hostname}:${url.port || 443}`,
      headers: cabeceras,
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error("tiempo agotado al abrir el túnel del proxy")));
    req.on("connect", (res, socket) => {
      if (res.statusCode !== 200) {
        socket.destroy();
        reject(new Error(`el proxy rechazó el túnel (HTTP ${res.statusCode})`));
        return;
      }
      socket.on("error", () => {}); // se reemplaza en createConnection; evita un 'error' sin escucha
      resolve(socket);
    });
    req.on("error", reject);
    req.end();
  });
}

/**
 * Descarga una URL una sola vez. Nunca lanza: devuelve lo que pasó.
 * @returns {Promise<{status:number|null, headers:object, crudo:Buffer, completo:boolean, error:string|null,
 *   cuerpo:Buffer|null, errorDecodificacion:string|null, ms:number}>}
 */
export async function descargar(urlTexto, { codificacion = "identity", timeoutMs = 60000 } = {}) {
  const inicio = Date.now();
  const url = new URL(urlTexto);
  const resultado = {
    status: null, headers: {}, crudo: Buffer.alloc(0), completo: false, error: null,
    cuerpo: null, errorDecodificacion: null, ms: 0,
  };
  try {
    const proxy = proxyPara(url);
    const opciones = {
      method: "GET",
      headers: {
        "accept-encoding": codificacion,
        "user-agent": "adamia-verificar-estaticos/1",
        accept: "*/*",
      },
      agent: false,
    };
    if (proxy) {
      const socket = await tunel(proxy, url, timeoutMs);
      // Con `agent` definido Node ignora createConnection: se quita para que la petición vaya por el túnel.
      delete opciones.agent;
      opciones.createConnection = () => {
        const seguro = tls.connect({ socket, servername: url.hostname, ALPNProtocols: ["http/1.1"] });
        // Un corte del túnel llega al socket crudo: se pasa al TLS para que la petición lo reporte (y no truene).
        socket.on("error", (error) => seguro.destroy(error));
        return seguro;
      };
    }
    const modulo = url.protocol === "https:" ? https : http;
    await new Promise((resolve) => {
      const partes = [];
      let terminado = false;
      const fin = (error) => {
        if (terminado) return;
        terminado = true;
        if (error && !resultado.error) resultado.error = error.message || String(error);
        resultado.crudo = Buffer.concat(partes);
        resolve();
      };
      const req = modulo.request(url, opciones, (res) => {
        resultado.status = res.statusCode;
        resultado.headers = res.headers;
        res.on("data", (parte) => partes.push(parte));
        res.on("error", (error) => fin(error));
        res.on("aborted", () => fin(new Error("conexión cortada por el servidor (aborted)")));
        res.on("end", () => {
          resultado.completo = res.complete;
          fin(res.complete ? null : new Error("respuesta incompleta"));
        });
        res.on("close", () => {
          if (!res.complete) fin(new Error("conexión cerrada antes de terminar la respuesta"));
          else fin(null);
        });
      });
      req.setTimeout(timeoutMs, () => req.destroy(new Error(`tiempo agotado (${timeoutMs} ms)`)));
      req.on("error", (error) => fin(error));
      req.end();
    });
  } catch (error) {
    resultado.error = error.message || String(error);
  }
  resultado.ms = Date.now() - inicio;
  if (resultado.status !== null && !resultado.error) {
    const enc = String(resultado.headers["content-encoding"] || "identity").toLowerCase().trim();
    try {
      if (enc === "gzip" || enc === "x-gzip") resultado.cuerpo = zlib.gunzipSync(resultado.crudo);
      else if (enc === "br") resultado.cuerpo = zlib.brotliDecompressSync(resultado.crudo);
      else if (enc === "deflate") resultado.cuerpo = zlib.inflateSync(resultado.crudo);
      else if (enc === "identity" || enc === "") resultado.cuerpo = resultado.crudo;
      else resultado.errorDecodificacion = `Content-Encoding desconocido: ${enc}`;
    } catch (error) {
      resultado.errorDecodificacion = `no se pudo descomprimir (${enc}): ${error.message}`;
    }
  }
  return resultado;
}

// ─────────────────────── evaluación de una descarga ───────────────────────

const sha256 = (buffer) => createHash("sha256").update(buffer).digest("hex");

/**
 * Revisa una descarga contra lo esperado. Devuelve la lista de problemas (vacía = bien).
 * @param {object} d resultado de descargar()
 * @param {{tipo:string, bytes?:number, sha256?:string, codificacion:string}} esperado
 */
export function problemasDe(d, esperado) {
  const problemas = [];
  if (d.status === null) {
    problemas.push(`sin respuesta: ${d.error}`);
    return problemas;
  }
  if (d.status !== 200) problemas.push(`HTTP ${d.status} (se esperaba 200)`);
  const largo = d.headers["content-length"];
  if (largo !== undefined && Number(largo) !== d.crudo.length) {
    problemas.push(`TRUNCADO: Content-Length ${Number(largo)} y llegaron ${d.crudo.length} bytes`);
  } else if (d.error) {
    problemas.push(`descarga interrumpida tras ${d.crudo.length} bytes: ${d.error}`);
  }
  if (d.status !== 200) return problemas;
  const tipoContenido = String(d.headers["content-type"] || "").split(";")[0].trim().toLowerCase();
  const permitidos = MIME[esperado.tipo] || [];
  if (permitidos.length && !permitidos.includes(tipoContenido)) {
    problemas.push(`MIME «${tipoContenido || "(vacío)"}» (se esperaba ${permitidos.join(" o ")})`);
  }
  if (d.errorDecodificacion) problemas.push(d.errorDecodificacion);
  if (d.cuerpo && !d.error) {
    if (esperado.bytes !== undefined && d.cuerpo.length !== esperado.bytes) {
      problemas.push(`tamaño decodificado ${d.cuerpo.length} ≠ ${esperado.bytes} del manifiesto`);
    }
    if (esperado.sha256 && sha256(d.cuerpo) !== esperado.sha256) problemas.push("SHA-256 distinto al del manifiesto");
    if (esperado.tipo === "html" && !/<\/html>\s*$/i.test(d.cuerpo.toString("utf8"))) {
      problemas.push("el HTML no termina en </html> (incompleto)");
    }
  }
  return problemas;
}

// ─────────────────── rutas desde HTML y runtime webpack ───────────────────

export function rutasDesdeHtml(html) {
  const rutas = new Set();
  for (const m of html.matchAll(/\/_next\/static\/[A-Za-z0-9_\-./%@~]+?\.(?:js|css)(?![A-Za-z0-9_])/g)) rutas.add(m[0]);
  return [...rutas];
}

function leerObjeto(texto) {
  // Objeto literal sencillo del runtime: {123:"abc","x":"y"} → Map
  const mapa = new Map();
  for (const m of texto.matchAll(/(?:"([^"]+)"|'([^']+)'|([A-Za-z0-9_$]+))\s*:\s*"([^"]*)"/g)) {
    mapa.set(m[1] ?? m[2] ?? m[3], m[4]);
  }
  return mapa;
}

/**
 * Extrae del runtime webpack de Next.js todas las rutas de chunks JS (función `__webpack_require__.u`) y CSS
 * (`miniCssF`). No ejecuta el código: lo interpreta con expresiones para las formas que genera webpack 5.
 * @returns {string[]} rutas públicas (con el prefijo `publicPath`, normalmente /_next/)
 */
export function rutasDesdeRuntime(codigo) {
  const prefijo = (codigo.match(/\.p\s*=\s*"([^"]*)"/) || [])[1] || "/_next/";
  const relativas = new Set();
  // 1) rutas literales completas: 10343===e?"static/chunks/6edf0643-9b9c59dd7193032d.js"
  for (const m of codigo.matchAll(/"(static\/(?:chunks|css)\/[^"+]+?\.(?:js|css))"/g)) relativas.add(m[1]);
  // 2) id + sufijo: 93192===e?"static/chunks/"+e+"-f955132b47ab2196.js"
  for (const m of codigo.matchAll(/(\d+)\s*===\s*([A-Za-z_$][\w$]*)\s*\?\s*"(static\/chunks\/)"\s*\+\s*\2\s*\+\s*"([^"]+?\.js)"/g)) {
    relativas.add(`${m[3]}${m[1]}${m[4]}`);
  }
  // 3) caso general: "static/chunks/"+(({nombres})[e]||e)+"."+({hashes})[e]+".js"   (nombres es opcional)
  const general = /"(static\/(?:chunks|css)\/)"\s*\+\s*(?:\(\s*\(\s*\{([^}]*)\}\s*\)\s*\[\s*([A-Za-z_$][\w$]*)\s*\]\s*\|\|\s*\3\s*\)|([A-Za-z_$][\w$]*))\s*\+\s*"([^"]*)"\s*\+\s*\(\s*\{([^}]*)\}\s*\)\s*\[\s*[A-Za-z_$][\w$]*\s*\]\s*\+\s*"(\.(?:js|css))"/g;
  for (const m of codigo.matchAll(general)) {
    const [, carpeta, nombresTexto, , , separador, hashesTexto, extension] = m;
    const nombres = leerObjeto(nombresTexto || "");
    for (const [id, hash] of leerObjeto(hashesTexto)) {
      relativas.add(`${carpeta}${nombres.get(id) ?? id}${separador}${hash}${extension}`);
    }
  }
  // 4) CSS solo con hash: "static/css/"+({id:"hash"})[e]+".css"
  for (const m of codigo.matchAll(/"(static\/css\/)"\s*\+\s*\(\s*\{([^}]*)\}\s*\)\s*\[\s*[A-Za-z_$][\w$]*\s*\]\s*\+\s*"\.css"/g)) {
    for (const [, hash] of leerObjeto(m[2])) relativas.add(`${m[1]}${hash}.css`);
  }
  return [...relativas].map((rel) => `${prefijo.replace(/\/?$/, "/")}${rel}`);
}

// ───────────────────────────── orquestación ─────────────────────────────

async function enParalelo(elementos, limite, tarea) {
  const resultados = new Array(elementos.length);
  let siguiente = 0;
  const trabajador = async () => {
    while (siguiente < elementos.length) {
      const i = siguiente++;
      resultados[i] = await tarea(elementos[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, elementos.length) }, trabajador));
  return resultados;
}

/** Descarga y evalúa con un reintento: OK, INTERMITENTE (falló y luego pasó) o PERSISTENTE (falló dos veces). */
async function revisar(base, objetivo, codificacion, opciones) {
  const url = new URL(objetivo.ruta, base).href;
  const esperado = { ...objetivo, codificacion };
  let intento = await descargar(url, { codificacion, timeoutMs: opciones.timeoutMs });
  // El HTML puede redirigir (p. ej. / → /login): se sigue dentro del mismo origen.
  for (let saltos = 0; objetivo.tipo === "html" && [301, 302, 303, 307, 308].includes(intento.status) && saltos < 5; saltos++) {
    const destino = new URL(intento.headers.location, url);
    if (destino.origin !== new URL(base).origin) break;
    intento = await descargar(destino.href, { codificacion, timeoutMs: opciones.timeoutMs });
  }
  const primeros = problemasDe(intento, esperado);
  let estado = "OK";
  let problemas = primeros;
  let final = intento;
  if (primeros.length) {
    final = await descargar(url, { codificacion, timeoutMs: opciones.timeoutMs });
    for (let saltos = 0; objetivo.tipo === "html" && [301, 302, 303, 307, 308].includes(final.status) && saltos < 5; saltos++) {
      final = await descargar(new URL(final.headers.location, url).href, { codificacion, timeoutMs: opciones.timeoutMs });
    }
    const segundos = problemasDe(final, esperado);
    estado = segundos.length ? "PERSISTENTE" : "INTERMITENTE";
    problemas = segundos.length ? segundos : primeros;
  }
  return {
    ruta: objetivo.ruta,
    tipo: objetivo.tipo,
    codificacion,
    estado,
    problemas,
    http: final.status,
    contentLength: final.headers["content-length"] !== undefined ? Number(final.headers["content-length"]) : null,
    recibidos: final.crudo.length,
    decodificados: final.cuerpo ? final.cuerpo.length : null,
    esperados: objetivo.bytes ?? null,
    sha256: final.cuerpo && !final.error ? sha256(final.cuerpo) : null,
    ms: final.ms,
  };
}

/**
 * Verifica un sitio. `manifiesto` null = modo sin manifiesto (descubre rutas desde HTML y runtime webpack).
 * @returns {Promise<{filas:object[], resumen:object, ok:boolean}>}
 */
export async function verificar(base, manifiesto, {
  paginas = ["/", "/login"], concurrencia = 6, timeoutMs = 60000, tolerarIntermitentes = false,
} = {}) {
  const baseUrl = new URL(base.endsWith("/") ? base : `${base}/`);
  const objetivos = paginas.map((ruta) => ({ ruta, tipo: "html" }));
  const avisos = [];
  if (manifiesto) {
    if (!Array.isArray(manifiesto.archivos) || manifiesto.archivos.length === 0) throw new Error("Manifiesto vacío o inválido");
    for (const a of manifiesto.archivos) {
      objetivos.push({ ruta: a.ruta, tipo: tipoDeRuta(a.ruta), bytes: a.bytes, sha256: a.sha256 });
    }
  } else {
    const rutas = new Set();
    let runtime = null;
    for (const pagina of paginas) {
      const d = await descargar(new URL(pagina, baseUrl).href, { timeoutMs });
      let html = d;
      for (let saltos = 0; [301, 302, 303, 307, 308].includes(html.status) && saltos < 5; saltos++) {
        html = await descargar(new URL(html.headers.location, new URL(pagina, baseUrl)).href, { timeoutMs });
      }
      if (!html.cuerpo) { avisos.push(`No se pudo leer ${pagina} para descubrir rutas`); continue; }
      for (const ruta of rutasDesdeHtml(html.cuerpo.toString("utf8"))) {
        rutas.add(ruta);
        if (/\/webpack-[0-9a-f]+\.js$/.test(ruta)) runtime = ruta;
      }
    }
    if (runtime) {
      const d = await descargar(new URL(runtime, baseUrl).href, { timeoutMs });
      const desdeRuntime = d.cuerpo && !d.error ? rutasDesdeRuntime(d.cuerpo.toString("utf8")) : [];
      if (!desdeRuntime.length) avisos.push(`No se pudieron interpretar rutas del runtime ${runtime}`);
      for (const ruta of desdeRuntime) rutas.add(ruta);
    } else {
      avisos.push("No se encontró el runtime webpack en el HTML: solo se revisan los recursos enlazados");
    }
    for (const ruta of [...rutas].sort()) objetivos.push({ ruta, tipo: tipoDeRuta(ruta) });
  }

  const trabajos = objetivos.flatMap((o) => CODIFICACIONES.map((c) => [o, c]));
  const filas = await enParalelo(trabajos, concurrencia, ([o, c]) => revisar(baseUrl, o, c, { timeoutMs }));

  // Sin manifiesto, identity y gzip deben dar el mismo contenido.
  if (!manifiesto) {
    const porRuta = new Map();
    for (const f of filas) porRuta.set(f.ruta, [...(porRuta.get(f.ruta) || []), f]);
    for (const [, grupo] of porRuta) {
      const hashes = new Set(grupo.filter((f) => f.estado !== "PERSISTENTE" && f.sha256 && f.tipo !== "html").map((f) => f.sha256));
      if (hashes.size > 1) {
        for (const f of grupo) { f.estado = "PERSISTENTE"; f.problemas.push("identity y gzip entregan contenido distinto"); }
      }
    }
  }

  const cuenta = (estado) => filas.filter((f) => f.estado === estado).length;
  const resumen = {
    base: baseUrl.href,
    modo: manifiesto ? "manifiesto" : "sin-manifiesto",
    recursos: objetivos.length,
    descargas: filas.length,
    ok: cuenta("OK"),
    intermitentes: cuenta("INTERMITENTE"),
    persistentes: cuenta("PERSISTENTE"),
    bytesRecibidos: filas.reduce((s, f) => s + f.recibidos, 0),
    avisos,
  };
  const ok = resumen.persistentes === 0 && (tolerarIntermitentes || resumen.intermitentes === 0);
  return { filas, resumen, ok };
}

export function tabla(filas) {
  const encabezado = ["ESTADO", "COD", "HTTP", "C-LENGTH", "RECIBIDOS", "ESPERADOS", "RUTA", "MOTIVO"];
  const lineas = filas.map((f) => [
    f.estado, f.codificacion === "identity" ? "id" : f.codificacion, String(f.http ?? "—"),
    String(f.contentLength ?? "—"), String(f.recibidos), String(f.esperados ?? f.decodificados ?? "—"),
    f.ruta, f.problemas.join("; "),
  ]);
  const anchos = encabezado.map((h, i) => Math.max(h.length, ...lineas.map((l) => (i < 6 ? l[i].length : 0))));
  const formato = (l) => l.map((c, i) => (i < 6 ? c.padEnd(anchos[i]) : c)).join("  ").trimEnd();
  return [formato(encabezado), ...lineas.map(formato)].join("\n");
}

async function main(argv) {
  const args = [...argv];
  const opciones = { paginas: ["/", "/login"], concurrencia: 6, timeoutMs: 60000, tolerarIntermitentes: false };
  let sinManifiesto = false;
  let detalle = false;
  let salidaJson = null;
  const posicionales = [];
  while (args.length) {
    const arg = args.shift();
    if (arg === "--sin-manifiesto") sinManifiesto = true;
    else if (arg === "--paginas") opciones.paginas = args.shift().split(",").map((p) => p.trim()).filter(Boolean);
    else if (arg === "--concurrencia") opciones.concurrencia = Math.max(1, Number(args.shift()) || 6);
    else if (arg === "--timeout") opciones.timeoutMs = Math.max(1000, Number(args.shift()) || 60000);
    else if (arg === "--json") salidaJson = args.shift();
    else if (arg === "--detalle") detalle = true;
    else if (arg === "--tolerar-intermitentes") opciones.tolerarIntermitentes = true;
    else posicionales.push(arg);
  }
  if (!posicionales[0] || (!sinManifiesto && !posicionales[1])) {
    console.error("Uso: node scripts/verificar-estaticos.mjs <base-url> <manifiesto.json>\n" +
      "     node scripts/verificar-estaticos.mjs <base-url> --sin-manifiesto");
    return 2;
  }
  const manifiesto = sinManifiesto ? null : JSON.parse(await readFile(posicionales[1], "utf8"));
  const { filas, resumen, ok } = await verificar(posicionales[0], manifiesto, opciones);
  const malas = filas.filter((f) => f.estado !== "OK");
  console.log(`Verificación de estáticos — ${resumen.base} (modo ${resumen.modo})`);
  for (const aviso of resumen.avisos) console.log(`⚠️  ${aviso}`);
  console.log(`Recursos: ${resumen.recursos} · descargas (identity + gzip): ${resumen.descargas} · ` +
    `OK ${resumen.ok} · intermitentes ${resumen.intermitentes} · persistentes ${resumen.persistentes} · ` +
    `bytes recibidos ${resumen.bytesRecibidos}`);
  if (detalle) console.log(tabla(filas));
  else if (malas.length) console.log(tabla(malas));
  if (salidaJson) await writeFile(salidaJson, `${JSON.stringify({ resumen, filas }, null, 2)}\n`);
  if (!ok) {
    console.log("❌ La versión publicada NO entrega sus estáticos completos e íntegros.");
    console.log("   · Si TODOS los archivos grandes se cortan en el mismo byte, sospecha de infraestructura (disco lleno,");
    console.log("     temporales de nginx): un rollback NO lo arregla. Ver docs/incidentes/INC-013-descargas-cortadas.md.");
    console.log("   · Si solo falla esta versión (404/hash distinto), revertir a la última sana con el flujo");
    console.log("     «Rollback — Prod» (usa ~/adamia/rollback-prod.sh en el servidor) y volver a correr este verificador.");
  } else {
    console.log("✅ Todos los recursos llegaron completos, con el MIME y el contenido esperados.");
  }
  return ok ? 0 : 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main(process.argv.slice(2)).then(
    (codigo) => { process.exitCode = codigo; },
    (error) => { console.error(`❌ ${error.stack || error.message}`); process.exitCode = 1; },
  );
}
