// (16/12/2026, INC descargas cortadas: docs/incidentes/INC-descargas-cortadas-app.md) Carga segura de código y registro
// de lo capturado. node --test scripts/test-carga-segura.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ESPERAS_REINTENTO, ErrorCarga, TIPOS_CARGA, archivoDelError, cargarCodigo, cargarConReintento, clasificarErrorCarga, instalarReintentoDeChunks,
  diagnosticarCarga, esErrorDeCarga, mensajeCarga, mensajeDeAccion, registroSoporte, rutaLimpia,
} from "../src/lib/cargaSegura.mjs";
import {
  anotar, claveCampo, crearRegistro, decidirRecarga, estadoCambios, marcarGuardado, olvidarRuta, paraRecuperar,
  puedeRecuperarCampo, rescatar, seAnota, terminarRescate,
} from "../src/lib/capturas/registroCapturas.mjs";

// Error con la forma exacta que arma webpack (.next/static/chunks/webpack-*.js).
const chunk = (tipo, src = "https://adamia.example/_next/static/chunks/6edf0643-9b9c59dd7193032d.js") =>
  Object.assign(new Error(`Loading chunk 10343 failed.\n(${tipo}: ${src})`), { name: "ChunkLoadError", type: tipo, request: src });

test("reconoce los fallos de carga de código y deja pasar los demás", () => {
  assert.equal(esErrorDeCarga(chunk("error")), true);
  assert.equal(esErrorDeCarga(new TypeError("Failed to fetch dynamically imported module: https://x/y.js")), true);
  assert.equal(esErrorDeCarga(new TypeError("Importing a module script failed.")), true);
  assert.equal(esErrorDeCarga(Object.assign(new Error("Loading CSS chunk 5 failed.\n(/_next/static/css/a.css)"), { code: "CSS_CHUNK_LOAD_FAILED" })), true);
  assert.equal(esErrorDeCarga(new TypeError("Cannot read properties of undefined (reading 'map')")), false);
  assert.equal(esErrorDeCarga(Object.assign(new Error("Request failed with status code 500"), { response: { status: 500 } })), false);
  assert.equal(esErrorDeCarga(null), false);
});

test("clasifica: sin red, archivo cortado y versión distinta (404/410)", () => {
  assert.equal(clasificarErrorCarga(chunk("error"), { enLinea: false }), TIPOS_CARGA.SIN_RED);
  assert.equal(clasificarErrorCarga(chunk("missing")), TIPOS_CARGA.CORTADO, "llegó pero incompleto");
  assert.equal(clasificarErrorCarga(chunk("timeout")), TIPOS_CARGA.CORTADO);
  assert.equal(clasificarErrorCarga(chunk("error"), { estado: 404 }), TIPOS_CARGA.VERSION);
  assert.equal(clasificarErrorCarga(chunk("error"), { estado: 410 }), TIPOS_CARGA.VERSION);
  assert.equal(clasificarErrorCarga(chunk("error"), { estado: 200 }), TIPOS_CARGA.CORTADO);
  assert.equal(clasificarErrorCarga(new Error("otra cosa")), TIPOS_CARGA.OTRO);
  assert.equal(archivoDelError(chunk("missing")), "https://adamia.example/_next/static/chunks/6edf0643-9b9c59dd7193032d.js");
  assert.equal(archivoDelError(new Error("Loading chunk 9 failed.\n(error: https://a.b/_next/static/chunks/9-x.js)")), "https://a.b/_next/static/chunks/9-x.js");
});

test("diagnóstico con una sonda HEAD de LECTURA: 404 = versión nueva, 200 = se cortó, sin respuesta = sin red", async () => {
  const pedidas = [];
  const sonda = (estado) => async (url, opciones) => { pedidas.push({ url, ...opciones }); return { status: estado }; };
  assert.equal(await diagnosticarCarga(chunk("error"), { fetchImpl: sonda(404) }), TIPOS_CARGA.VERSION);
  assert.equal(await diagnosticarCarga(chunk("missing"), { fetchImpl: sonda(200) }), TIPOS_CARGA.CORTADO);
  assert.equal(pedidas[0].method, "HEAD");
  assert.equal(pedidas[0].cache, "no-store");
  assert.equal(await diagnosticarCarga(chunk("error"), { fetchImpl: async () => { throw new TypeError("Failed to fetch"); }, enLinea: false }), TIPOS_CARGA.SIN_RED);
  assert.equal(await diagnosticarCarga(chunk("error"), { fetchImpl: async () => { throw new TypeError("Failed to fetch"); } }), TIPOS_CARGA.CORTADO);
  assert.equal(pedidas.length, 2, "sin red no se sondea");
  assert.equal(await diagnosticarCarga(new Error("x"), { fetchImpl: sonda(404) }), TIPOS_CARGA.OTRO);
});

test("reintento: 3 reintentos con espera creciente (0.5, 1.5, 4 s) y solo para errores de carga", async () => {
  assert.deepEqual([...ESPERAS_REINTENTO], [500, 1500, 4000]);
  const esperas = [];
  const dormir = async (ms) => { esperas.push(ms); };
  let n = 0;
  const ok = await cargarConReintento(async () => { n += 1; if (n < 3) throw chunk("error"); return "módulo"; }, { dormir });
  assert.equal(ok, "módulo");
  assert.equal(n, 3);
  assert.deepEqual(esperas, [500, 1500]);

  esperas.length = 0; n = 0;
  await assert.rejects(cargarConReintento(async () => { n += 1; throw chunk("missing"); }, { dormir }), /Loading chunk/);
  assert.equal(n, 4, "1 intento + 3 reintentos");
  assert.deepEqual(esperas, [500, 1500, 4000]);

  esperas.length = 0; n = 0;
  await assert.rejects(cargarConReintento(async () => { n += 1; throw new TypeError("fallo dentro de la librería"); }, { dormir }), /librería/);
  assert.equal(n, 1, "un error que no es de carga no se reintenta");
  assert.deepEqual(esperas, []);
});

test("cargarCodigo: mensaje claro en el lugar y el error original para soporte", async () => {
  const dormir = async () => {};
  const globalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ status: 200 });
  try {
    const e = await cargarCodigo(async () => { throw chunk("missing"); }, { que: "el Excel", dormir }).catch((x) => x);
    assert.ok(e instanceof ErrorCarga);
    assert.equal(e.tipo, TIPOS_CARGA.CORTADO);
    assert.equal(e.message, "No se pudo preparar el Excel. Revisa tu conexión y vuelve a intentarlo.");
    assert.equal(e.causa.name, "ChunkLoadError");
    assert.equal(mensajeDeAccion(e), e.message);
    assert.equal(mensajeDeAccion(new Error("x"), "Genérico."), "Genérico.");
    globalThis.fetch = async () => ({ status: 404 });
    const v = await cargarCodigo(async () => { throw chunk("error"); }, { que: "el PDF", dormir }).catch((x) => x);
    assert.equal(v.tipo, TIPOS_CARGA.VERSION);
    assert.match(v.message, /versión nueva de ADAMIA/);
    // Un error que no es de carga sale tal cual (no se disfraza de «revisa tu conexión»).
    const otro = await cargarCodigo(async () => { throw new RangeError("hoja inválida"); }, { dormir }).catch((x) => x);
    assert.ok(otro instanceof RangeError);
    assert.equal(await cargarCodigo(async () => ({ default: 1 }), { dormir }).then((m) => m.default), 1);
  } finally { globalThis.fetch = globalFetch; }
  assert.equal(mensajeCarga(TIPOS_CARGA.SIN_RED, "el PDF"), "No se pudo preparar el PDF: no hay conexión. Revisa tu internet y vuelve a intentarlo.");
});

test("registro para soporte: ruta limpia, sin tokens, folios, correos ni respuestas", () => {
  assert.equal(rutaLimpia("/panel/permisos/123?empresa=7&token=abc#x"), "/panel/permisos/:id");
  assert.equal(rutaLimpia("/firmar/f3b1c9e2a7d84c0e9b11aa22cc33dd44"), "/firmar/:token");
  assert.equal(rutaLimpia("/firmar/0b3c4d5e-1111-2222-3333-444455556666"), "/firmar/:token");
  assert.equal(rutaLimpia("/x/persona@correo.mx"), "/x/:token");
  assert.equal(rutaLimpia("/panel/checklists/cumplimiento"), "/panel/checklists/cumplimiento");
  const r = registroSoporte({ version: "abc1234", ruta: "/panel/nomina/55?id=1", tipo: TIPOS_CARGA.CORTADO, resultado: "accion_fallida", intentos: 4,
    archivo: "https://adamia.example/_next/static/chunks/6edf0643-9b9c59dd7193032d.js?token=zzz" });
  assert.deepEqual(Object.keys(r).sort(), ["archivo", "evento", "hora", "intentos", "resultado", "ruta", "tipo", "version"]);
  assert.equal(r.ruta, "/panel/nomina/:id");
  assert.equal(r.archivo, "6edf0643-9b9c59dd7193032d.js");
  assert.equal(registroSoporte({ tipo: "x", resultado: "y" }).version, "desconocida");
});

test("campos que se anotan: nada de contraseñas, archivos, tarjetas, códigos ni buscadores", () => {
  assert.equal(seAnota({ tag: "input", tipo: "text" }), true);
  assert.equal(seAnota({ tag: "textarea" }), true);
  assert.equal(seAnota({ tag: "select" }), true);
  for (const tipo of ["password", "file", "hidden", "search", "submit"]) assert.equal(seAnota({ tag: "input", tipo }), false, tipo);
  assert.equal(seAnota({ tag: "input", tipo: "text", autocompletar: "cc-number" }), false);
  assert.equal(seAnota({ tag: "input", tipo: "text", autocompletar: "one-time-code" }), false);
  assert.equal(seAnota({ tag: "input", tipo: "text", rol: "combobox" }), false);
  assert.equal(seAnota({ tag: "input", tipo: "text", sinBorrador: true }), false);
  assert.equal(seAnota({ tag: "input", tipo: "text", enBuscador: true }), false);
  assert.equal(claveCampo({ tag: "input", tipo: "text", etiqueta: "Nombre del checklist" }), "text|Nombre del checklist|0");
  assert.equal(claveCampo({ tag: "input", tipo: "text", id: ":r5:", aria: "Pregunta 1" }), "text|Pregunta 1|0", "el id de React no sirve");
  assert.equal(claveCampo({ tag: "input", tipo: "text", id: "«r5»", nombre: "motivo" }), "text|motivo|0");
  assert.equal(claveCampo({ tag: "input", tipo: "radio", nombre: "turno", valorOpcion: "b", repeticion: 1 }), "radio|turno=b|1");
  assert.equal(claveCampo({ tag: "input", tipo: "text" }), null, "sin forma de reconocerlo no se anota");
});

test("cambios sin guardar: se sabe, no se sabe, guardado confirmado y otro usuario", () => {
  const reg = crearRegistro();
  assert.equal(estadoCambios(reg), "desconocido", "sin montar no se sabe");
  reg.listo = true;
  assert.equal(estadoCambios(reg), "no");
  anotar(reg, { usuario: "Recruiter:1", ruta: "/panel/checklists", empresa: 7, clave: "text|Nombre|0", valor: "Apertura" });
  assert.equal(estadoCambios(reg), "si");
  marcarGuardado(reg, "/panel/checklists");
  assert.equal(estadoCambios(reg), "no", "lo guardado ya no cuenta");
  reg.guardiaConCambios = true;
  assert.equal(estadoCambios(reg), "si", "la guardia de cambios pendientes también cuenta");
  marcarGuardado(reg, "/panel/checklists");
  anotar(reg, { usuario: "Recruiter:1", ruta: "/panel/a", clave: "text|x|0", valor: "1" });
  anotar(reg, { usuario: "Recruiter:2", ruta: "/panel/b", clave: "text|y|0", valor: "2" });
  assert.deepEqual([...reg.rutas.keys()], ["/panel/b"], "al cambiar de usuario se borra lo del anterior");
  assert.equal(reg.usuario, "Recruiter:2");
});

test("rescate y recuperación: misma ruta, mismo usuario, misma empresa, y solo campos vacíos", () => {
  const reg = crearRegistro();
  reg.listo = true;
  const t0 = 1_000_000;
  anotar(reg, { usuario: "U:1", ruta: "/panel/checklists", empresa: 7, clave: "text|Nombre del checklist|0", valor: "Apertura", ahora: t0 });
  anotar(reg, { usuario: "U:1", ruta: "/panel/checklists", empresa: 7, clave: "text|Pregunta 1|0", valor: "¿Cortina?", ahora: t0 });
  // La navegación a /panel/aguinaldos se cayó: se aparta lo de /panel/checklists (la ruta donde estaba).
  assert.equal(rescatar(reg, { rutaActual: "/panel/aguinaldos", rutaAnterior: "/panel/checklists", ahora: t0 + 10 }), true);
  assert.equal(estadoCambios(reg), "si");
  assert.equal(olvidarRuta(reg, "/panel/checklists", t0 + 20), false, "no se olvida lo rescatado");
  assert.deepEqual(paraRecuperar(reg, { usuario: "U:1", ruta: "/panel/aguinaldos", ahora: t0 + 30 }), [], "otra ruta: nada");
  const items = paraRecuperar(reg, { usuario: "U:1", ruta: "/panel/checklists", ahora: t0 + 30 });
  assert.deepEqual(items.map((i) => [i.clave, i.valor, i.empresa]), [["text|Nombre del checklist|0", "Apertura", "7"], ["text|Pregunta 1|0", "¿Cortina?", "7"]]);
  assert.equal(puedeRecuperarCampo({ empresaGuardada: "7", empresaAhora: 7, valorAhora: "" }), true);
  assert.equal(puedeRecuperarCampo({ empresaGuardada: "7", empresaAhora: 8, valorAhora: "" }), false, "otra empresa: no se cruza");
  assert.equal(puedeRecuperarCampo({ empresaGuardada: "7", empresaAhora: 7, valorAhora: "ya escrito" }), false, "no se pisa lo escrito");
  assert.deepEqual(paraRecuperar(reg, { usuario: "U:2", ruta: "/panel/checklists", ahora: t0 + 40 }), [], "otro usuario: nada");
  assert.equal(reg.rescate, null, "y se descarta");
  // Vencido (30 min) tampoco.
  anotar(reg, { usuario: "U:1", ruta: "/panel/x", clave: "text|a|0", valor: "1", ahora: t0 });
  rescatar(reg, { rutaActual: "/panel/x", ahora: t0 });
  assert.deepEqual(paraRecuperar(reg, { usuario: "U:1", ruta: "/panel/x", ahora: t0 + 31 * 60 * 1000 }), []);
  // Después de recuperar se termina: no se vuelve a poner (no hay doble envío por volver a llenar).
  anotar(reg, { usuario: "U:1", ruta: "/panel/y", clave: "text|a|0", valor: "1", ahora: t0 });
  rescatar(reg, { rutaActual: "/panel/y", ahora: t0 });
  terminarRescate(reg);
  assert.deepEqual(paraRecuperar(reg, { usuario: "U:1", ruta: "/panel/y", ahora: t0 + 1 }), []);
});

test("salir con éxito de una ruta olvida lo que quedó ahí; con un error de carga reciente, no", () => {
  const reg = crearRegistro();
  reg.listo = true;
  anotar(reg, { usuario: "U:1", ruta: "/panel/a", clave: "text|a|0", valor: "1", ahora: 0 });
  reg.ultimoError = 10_000;
  assert.equal(olvidarRuta(reg, "/panel/a", 11_000), false);
  assert.equal(olvidarRuta(reg, "/panel/a", 20_000), true);
  assert.equal(estadoCambios(reg), "no");
});

test("recargar sola: solo error de carga, con red, SIN cambios seguros y fuera del candado de 30 s", () => {
  const base = { esCarga: true, enLinea: true, cambios: "no", ultimaRecarga: 0, ahora: 100_000 };
  assert.deepEqual(decidirRecarga(base), { recargar: true, motivo: "sin_cambios" });
  assert.deepEqual(decidirRecarga({ ...base, cambios: "si" }), { recargar: false, motivo: "hay_cambios" });
  assert.deepEqual(decidirRecarga({ ...base, cambios: "desconocido" }), { recargar: false, motivo: "cambios_desconocidos" });
  assert.deepEqual(decidirRecarga({ ...base, enLinea: false }), { recargar: false, motivo: "sin_red" });
  assert.deepEqual(decidirRecarga({ ...base, esCarga: false }), { recargar: false, motivo: "no_es_carga" });
  assert.deepEqual(decidirRecarga({ ...base, ultimaRecarga: 80_000 }), { recargar: false, motivo: "candado" });
  assert.deepEqual(decidirRecarga({ ...base, ultimaRecarga: 60_000 }), { recargar: true, motivo: "sin_cambios" });
});

test("reintento en la capa de webpack: .e se reintenta (0.5, 1.5, 4 s), se instala una vez y avisa el resultado", async () => {
  const esperas = [];
  const dormir = async (ms) => { esperas.push(ms); };
  let pedidas = 0;
  const req = { e(id) { pedidas += 1; return pedidas < 3 ? Promise.reject(chunk("error")) : Promise.resolve(`chunk ${id}`); } };
  const avisos = [];
  assert.equal(instalarReintentoDeChunks(req, { dormir, alResultado: (r) => avisos.push(r) }), true);
  assert.equal(instalarReintentoDeChunks(req, { dormir }), false, "no se envuelve dos veces");
  assert.equal(await req.e(60828), "chunk 60828");
  assert.equal(pedidas, 3);
  assert.deepEqual(esperas, [500, 1500]);
  assert.deepEqual(avisos, [{ resultado: "cargado_tras_reintento", intentos: 3 }]);
  // Siempre cortado: 4 descargas y el error original (React lo recibe una sola vez, ya con los reintentos hechos).
  pedidas = -100; esperas.length = 0;
  await assert.rejects(req.e(1), (e) => e.name === "ChunkLoadError");
  assert.equal(pedidas, -96);
  assert.deepEqual(esperas, [500, 1500, 4000]);
  assert.equal(avisos.at(-1).resultado, "fallo_tras_reintentos");
  assert.equal(instalarReintentoDeChunks(null), false);
  assert.equal(instalarReintentoDeChunks({}), false);
});
