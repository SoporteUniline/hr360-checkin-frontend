// Reglas puras de Permisos en el estilo ADAMIA (28/11/2026): tarjetas que filtran, buscador, «Tipo o motivo», dato
// destacado (días hábiles u horas), id del permiso creado, ruta del detalle y a qué campo va cada error de «Guardar».
// Uso: node --test scripts/test-permisos-lista.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  TARJETAS_ESTADO, contarEstados, datoDestacado, folio, hayFiltros, idCreado, lineaUnidad, minutosSaleRegresa, nombreTipo, opcionesTipoMotivo,
  pasaFiltros, tonoEstado,
} from "../src/lib/permisos/detallePermiso.mjs";
import { campoDeError, ordenarErrores, rutaDetallePermiso } from "../src/lib/permisos/paginaPermiso.mjs";
import { calcDiasTotalesYHabiles } from "../src/lib/permisosDias.js";

const P = [
  { id: 1, estado: "Pendiente", empleado_nombre: "Persona Uno Demo", departamento: "Ventas", empresa_nombre: "Comercializadora Demo", id_tipo_permiso: 3, tipo_permiso_nombre: "📝 Falta justificada", motivo_permiso: "Permiso personal" },
  { id: 2, estado: "Aprobado", empleado_nombre: "Persona Dos Demo", departamento: "Almacén", nombre_sucursal: "Sucursal Centro", id_tipo_permiso: 4, tipo_permiso_nombre: "⌚ Entrada tarde", motivo_permiso: "Visita al médico" },
  { id: 3, estado: "Rechazado", empleado_nombre: "Ángel Tres Demo", departamento: "—", empresa_nombre: "Otra Demo", id_tipo_permiso: 3, tipo_permiso_nombre: "📝 Falta justificada", motivo_permiso: "permiso  PERSONAL" },
];

test("tarjetas: Todos, Pendientes, Aprobados y Rechazados con las claves de estadisticas del servidor", () => {
  assert.deepEqual(TARJETAS_ESTADO.map((t) => [t.estado, t.clave, t.texto]), [["", "total", "Todos"], ["Pendiente", "pendientes", "Pendientes"],
    ["Aprobado", "aprobados", "Aprobados"], ["Rechazado", "rechazados", "Rechazados"]]);
  assert.deepEqual(contarEstados(P), { total: 3, pendientes: 1, aprobados: 1, rechazados: 1, cancelados: 0 });
});

test("tono de la etiqueta de estado: ámbar, verde, rojo y gris", () => {
  assert.deepEqual(["Pendiente", "Aprobado", "Rechazado", "Cancelado", null].map(tonoEstado), ["aviso", "exito", "error", "neutro", "neutro"]);
});

test("filtros: estado, buscador (persona, área, unidad o empresa; sin acentos ni mayúsculas) y tipo o motivo", () => {
  const ids = (f) => P.filter((p) => pasaFiltros(p, f)).map((p) => p.id);
  assert.deepEqual(ids({}), [1, 2, 3]);
  assert.deepEqual(ids({ estado: "Pendiente" }), [1]);
  assert.deepEqual(ids({ texto: "angel" }), [3], "sin acento");
  assert.deepEqual(ids({ texto: "demo dos" }), [2], "palabras en cualquier orden");
  assert.deepEqual(ids({ texto: "centro" }), [2], "por unidad");
  assert.deepEqual(ids({ texto: "comercializadora" }), [1], "por empresa");
  assert.deepEqual(ids({ texto: "almacen" }), [2], "por área");
  assert.deepEqual(ids({ tipoMotivo: "t:3" }), [1, 3]);
  assert.deepEqual(ids({ tipoMotivo: "m:permiso personal" }), [1, 3], "el motivo sin importar espacios ni mayúsculas");
  assert.deepEqual(ids({ tipoMotivo: "t:3", estado: "Rechazado" }), [3]);
  assert.equal(hayFiltros({}), false);
  assert.equal(hayFiltros({ texto: "  " }), false);
  assert.equal(hayFiltros({ estado: "Aprobado" }), true);
});

test("opciones de «Tipo o motivo»: tipos y motivos sin repetir ni emoji", () => {
  assert.deepEqual(opcionesTipoMotivo(P), [
    { value: "t:4", label: "Entrada tarde", detalle: "Tipo" }, { value: "t:3", label: "Falta justificada", detalle: "Tipo" },
    { value: "m:permiso personal", label: "permiso  PERSONAL", detalle: "Motivo" }, { value: "m:visita al medico", label: "Visita al médico", detalle: "Motivo" },
  ]);
  assert.equal(nombreTipo(P[0]), "Falta justificada");
});

test("línea chica del empleado: área · unidad o empresa (sin «—»)", () => {
  assert.equal(lineaUnidad(P[0]), "Ventas · Comercializadora Demo");
  assert.equal(lineaUnidad(P[1]), "Almacén · Sucursal Centro");
  assert.equal(lineaUnidad(P[2]), "Otra Demo");
  assert.equal(lineaUnidad({}), "");
});

test("dato destacado: días hábiles con la cuenta de siempre (permisosDias) o las horas", () => {
  // Lunes 7 a domingo 13 de diciembre de 2026, trabaja de lunes a viernes, festivo el 9: 4 hábiles de 7 naturales.
  const dias = calcDiasTotalesYHabiles({ fechaInicio: "2026-12-07", fechaFin: "2026-12-13", festivosSet: new Set(["2026-12-09"]), diasTrabajo: "Lunes,Martes,Miércoles,Jueves,Viernes" });
  assert.deepEqual(dias, { diasTotales: 7, diasHabiles: 4 });
  assert.deepEqual(datoDestacado({ modalidad: "dias" }, dias), { valor: "4", sufijo: "días hábiles", detalle: "de 7 días naturales" });
  assert.deepEqual(datoDestacado({ modalidad: "dias" }, { diasTotales: 1, diasHabiles: 1 }), { valor: "1", sufijo: "día hábil", detalle: "de 1 día natural" });
  assert.equal(datoDestacado({ modalidad: "dias" }, null).valor, "—", "sin fechas");
  assert.deepEqual(datoDestacado({ modalidad: "horas", tipo_horas: "sale_regresa", hora_inicio: "10:00", hora_fin: "12:30" }),
    { valor: "2 h 30 min", sufijo: "de permiso", detalle: "Sale y regresa · 10:00 a.m. a 12:30 p.m." });
  assert.deepEqual(datoDestacado({ modalidad: "horas", tipo_horas: "llega_tarde", hora_fin: "11:00" }), { valor: "hasta 11:00 a.m.", sufijo: null, detalle: "Llega tarde" });
  assert.equal(datoDestacado({ modalidad: "horas" }).valor, "—");
  assert.equal(minutosSaleRegresa({ tipo_horas: "sale_regresa", hora_inicio: "12:00", hora_fin: "10:00" }), null, "regreso antes de salir: no se inventa");
});

test("id del permiso creado (masivo { ids } o uno { id }) y rutas", () => {
  assert.equal(idCreado({ ids: [901] }), 901);
  assert.equal(idCreado({ message: "Solicitud creada", id: 99 }), 99);
  assert.equal(idCreado({ ok: true, creados: 1 }), null);
  assert.equal(idCreado(null), null);
  assert.equal(idCreado({ id: "x1" }), null);
  assert.equal(rutaDetallePermiso(501), "/panel/permisos/501");
  assert.equal(rutaDetallePermiso(501, { volver: "/panel/monitor" }), "/panel/permisos/501?volver=%2Fpanel%2Fmonitor");
  assert.equal(folio(7), "007");
});

test("cada error de «Guardar» va a su campo y se ordenan como la hoja (Persona → Razón → Cuándo)", () => {
  const mensajes = ["Selecciona el tipo de permiso.", "Elige el motivo del permiso.", "La fecha de inicio es obligatoria.", "La fecha fin es obligatoria.",
    "La fecha fin no puede ser anterior a la fecha inicio.", "Indica el día del permiso.", "Elige el tipo de permiso por horas.",
    "Elige si el tiempo se repone o se rebaja.", "Indica desde qué hora.", "Indica hasta qué hora.", "La hora de regreso debe ser después de la de salida.",
    "Selecciona un empleado."];
  assert.deepEqual(mensajes.map(campoDeError), ["permiso-que-paso", "permiso-motivo", "permiso-fecha-inicio", "permiso-fecha-fin", "permiso-fecha-fin",
    "permiso-dia", "permiso-tipo-horas", "permiso-tratamiento", "permiso-hora-desde", "permiso-hora-hasta", "permiso-hora-hasta", "permiso-empleado"]);
  assert.equal(campoDeError("Escribe el folio de la incapacidad."), null);
  assert.deepEqual(ordenarErrores(["Selecciona el tipo de permiso.", "La fecha fin es obligatoria.", "Algo más.", "Selecciona un empleado."]),
    ["Selecciona un empleado.", "Selecciona el tipo de permiso.", "La fecha fin es obligatoria.", "Algo más."]);
});
