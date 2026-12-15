// «Correos y reuniones» (docs/correos-reuniones.md): reglas puras de la pantalla. Uso: node --test scripts/test-correos-reuniones.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import * as C from "../src/lib/correosReuniones/reglas.mjs";

const AHORA = new Date("2026-12-15T18:00:00Z"); // 12:00 en CDMX

test("plantillas de la maqueta: cada tipo con su asunto, {nombre} y la firma de quien envía", () => {
  const demo = C.plantilla("reunion", "demo", "Diego Demo");
  assert.equal(demo.asunto, "Te invito a conocer ADAMIA en una demo de 45 minutos");
  assert.match(demo.mensaje, /^Hola \{nombre\},\n\nGracias por tu interés en ADAMIA/);
  assert.match(demo.mensaje, /Saludos,\nDiego$/);
  assert.equal(C.plantilla("reunion", "seguimiento").asunto, "Seguimiento: ¿cómo vas con la propuesta de ADAMIA?");
  assert.equal(C.plantilla("reunion", "capacitacion").asunto, "Capacitación de ADAMIA para tu equipo de RH");
  assert.equal(C.plantilla("reunion", "otra").asunto, "Reunión con ADAMIA");
  assert.equal(C.plantilla("correo", "demo").asunto, "Documentos de ADAMIA");
  assert.match(C.plantilla("reunion", "otra", "").mensaje, /Equipo ADAMIA$/);
});

test("cambiar de tipo: sin editar se reescribe; editado se pregunta (no se pisa)", () => {
  const demo = C.plantilla("reunion", "demo", "Diego");
  const seg = C.plantilla("reunion", "seguimiento", "Diego");
  assert.deepEqual(C.textosAlCambiar(demo, demo, seg), { ...seg, pregunta: false });
  const editado = { ...demo, mensaje: `${demo.mensaje}\n\nPD: te llamo el lunes.` };
  assert.deepEqual(C.textosAlCambiar(editado, demo, seg), { asunto: editado.asunto, mensaje: editado.mensaje, pregunta: true });
  assert.equal(C.textosAlCambiar({ ...demo, asunto: "Mi asunto" }, demo, seg).pregunta, true, "también el asunto cuenta");
});

test("destinatarios: correo válido, sin repetir, «No contactar» no entra, tope de 10", () => {
  let r = C.agregarDestinatario([], { id: 4, nombre: "Persona Uno Demo", correo: "Uno@Empresa-Demo.mx", empresa: "Empresa Demo" });
  assert.deepEqual(r.lista, [{ correo: "uno@empresa-demo.mx", nombre: "Persona Uno Demo", empresa: "Empresa Demo", prospecto_id: 4 }]);
  r = C.agregarDestinatario(r.lista, { correo: "uno@empresa-demo.mx" });
  assert.equal(r.lista.length, 1);
  assert.equal(r.error, null);
  assert.match(C.agregarDestinatario([], { correo: "no-es-correo" }).error, /no es un correo válido/);
  assert.match(C.agregarDestinatario([], { correo: "x@empresa-demo.mx\nBcc: y@empresa-demo.mx" }).error, /no es un correo válido/);
  assert.match(C.agregarDestinatario([], { correo: "tres@empresa-demo.mx", empresa: "Empresa Tres", no_contactar: true }).error, /Empresa Tres está marcado «No contactar»/);
  const diez = Array.from({ length: 10 }, (_, i) => ({ correo: `p${i}@empresa-demo.mx` }));
  assert.match(C.agregarDestinatario(diez, { correo: "once@empresa-demo.mx" }).error, /Máximo 10/);
  assert.equal(C.textoDestinatario(r.lista[0]), "Persona Uno Demo · uno@empresa-demo.mx");
  assert.deepEqual(C.quitarDestinatario(r.lista, "uno@empresa-demo.mx"), []);
});

test("adjuntos: tipos permitidos, sin repetir, máximo 10 y tope de 20 MB en total", () => {
  const MB = 1024 * 1024;
  const a = (name, size) => ({ name, size });
  let r = C.sumarArchivos([], [a("Presentación ADAMIA.pdf", 2.4 * MB), a("Cotización COT-0042.pdf", 310 * 1024), a("programa.exe", 10), a("vacio.pdf", 0)]);
  assert.deepEqual(r.archivos.map((x) => x.name), ["Presentación ADAMIA.pdf", "Cotización COT-0042.pdf"]);
  assert.deepEqual(r.rechazados.map((x) => x.nombre), ["programa.exe", "vacio.pdf"]);
  r = C.sumarArchivos(r.archivos, [a("Presentación ADAMIA.pdf", 2.4 * MB)]);
  assert.equal(r.archivos.length, 2, "el mismo archivo no se repite");
  const grande = C.sumarArchivos(r.archivos, [a("video.zip", 18 * MB)]);
  assert.equal(grande.archivos.length, 2);
  assert.match(grande.rechazados[0].motivo, /pasaría de 20 MB en total \(20\.7 MB\)/);
  const justo = C.sumarArchivos([], [a("a.pdf", 10 * MB), a("b.pdf", 10 * MB)]);
  assert.equal(justo.archivos.length, 2, "exactamente 20 MB sí cabe");
  const once = C.sumarArchivos([], Array.from({ length: 11 }, (_, i) => a(`${i}.pdf`, 1000 + i)));
  assert.equal(once.archivos.length, 10);
  assert.match(once.rechazados[0].motivo, /ya hay 10 archivos/);
  assert.deepEqual(C.quitarArchivo(r.archivos, 0).map((x) => x.name), ["Cotización COT-0042.pdf"]);
  assert.equal(C.resumenBarra([{}], r.archivos), "1 destinatario · 2 adjuntos (2.7 MB)");
  assert.equal(C.resumenBarra([{}, {}], []), "2 destinatarios · sin adjuntos");
  assert.equal(C.tamanoLegible(317440), "310 KB");
});

test("validación antes de enviar: enlace https, fecha que no pasó, lugar si es presencial", () => {
  const e = { ...C.estadoInicial({ firma: "Diego", ahora: AHORA }), destinatarios: [{ correo: "uno@empresa-demo.mx" }] };
  assert.equal(e.fecha, "2026-12-16", "empieza mañana");
  assert.deepEqual(C.erroresFormulario(e, { ahora: AHORA }), { enlace: "Pega el enlace de la reunión." });
  assert.deepEqual(C.erroresFormulario({ ...e, enlace: "http://zoom.us/j/1" }, { ahora: AHORA }), { enlace: "El enlace debe empezar con https:// (cópialo completo de Zoom, Meet o Teams)." });
  assert.deepEqual(C.erroresFormulario({ ...e, enlace: "https://meet.google.com/abc-defg-hij" }, { ahora: AHORA }), {});
  assert.equal(C.erroresFormulario({ ...e, enlace: "https://meet.google.com/x", fecha: "2026-12-15", hora: "11:00" }, { ahora: AHORA }).fecha, "Esa fecha y hora ya pasaron.");
  assert.deepEqual(C.erroresFormulario({ ...e, donde: "lugar" }, { ahora: AHORA }), { lugar: "Escribe dónde será la reunión." });
  assert.deepEqual(C.erroresFormulario({ ...e, modo: "correo", destinatarios: [] }, { ahora: AHORA }), { destinatarios: "Agrega al menos un destinatario." });
  assert.deepEqual(C.erroresFormulario({ ...e, modo: "correo", destinatarios: [] }, { ahora: AHORA, conDestinatarios: false }), {}, "la prueba no pide destinatarios");
  assert.ok(C.enlaceValido("https://us02web.zoom.us/j/123?pwd=abc"));
  for (const malo of ["javascript:alert(1)", "https://usuario:clave@zoom.us", 'https://zoom.us/"x', "zoom.us/j/1"]) assert.equal(C.enlaceValido(malo), false, malo);
});

test("el cuerpo de la vista previa y el del envío son el mismo (más los adjuntos por nombre)", () => {
  const archivo = { name: "Presentación ADAMIA.pdf", size: 2516582 };
  const e = { ...C.estadoInicial({ firma: "Diego", ahora: AHORA }), enlace: " https://meet.google.com/abc-defg-hij ", lugar: "no se manda", archivos: [archivo],
    destinatarios: [{ correo: "uno@empresa-demo.mx", nombre: "Persona Uno Demo", prospecto_id: 4, empresa: "Empresa Demo" }] };
  const datos = C.datosParaServidor(e);
  assert.deepEqual(datos.reunion, { tipo: "demo", fecha: "2026-12-16", hora: "11:00", minutos: 45, enlace: "https://meet.google.com/abc-defg-hij", lugar: "", calendario: true });
  assert.deepEqual(datos.destinatarios, [{ correo: "uno@empresa-demo.mx", nombre: "Persona Uno Demo", prospecto_id: 4 }]);
  const previa = C.cuerpoVistaPrevia(e);
  assert.deepEqual({ ...previa, adjuntos: undefined }, { ...datos, adjuntos: undefined });
  assert.deepEqual(previa.adjuntos, [{ nombre: "Presentación ADAMIA.pdf", tamano: 2516582 }]);
  class FormularioFalso { constructor() { this.partes = []; } append(...a) { this.partes.push(a); } }
  const f = C.formularioEnvio(e, FormularioFalso);
  assert.deepEqual(JSON.parse(f.partes[0][1]), datos);
  assert.deepEqual(f.partes.slice(1), [["archivos", archivo, "Presentación ADAMIA.pdf"]]);
  assert.equal(C.datosParaServidor({ ...e, modo: "correo" }).reunion, null);
});

test("horas cada 15 minutos (7 a.m. a 9 p.m.), duraciones y textos de «Enviados»", () => {
  assert.deepEqual(C.HORAS[0], { valor: "07:00", texto: "7:00 a.m." });
  assert.deepEqual(C.HORAS.at(-1), { valor: "21:00", texto: "9:00 p.m." });
  assert.ok(C.HORAS.some((h) => h.valor === "12:15" && h.texto === "12:15 p.m."));
  assert.equal(C.duracionLegible(45), "45 min");
  assert.equal(C.duracionLegible(90), "1 h 30 min");
  assert.equal(C.fechaHoraCorta("2026-12-18 11:00:00"), "18 dic 2026, 11:00 a.m.");
  assert.equal(C.nombreTipo({ modo: "reunion", tipo: "capacitacion" }), "Reunión · Capacitación");
  assert.equal(C.nombreTipo({ modo: "correo" }), "Correo con documentos");
  assert.equal(C.resultadoEnvio({ enviados: 1, total_destinatarios: 2, fallidos: 1 }), "1 de 2 enviados · 1 falló");
  assert.equal(C.tonoResultado({ enviados: 0, fallidos: 1 }), "error");
});
