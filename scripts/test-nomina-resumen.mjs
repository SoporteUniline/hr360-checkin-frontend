// Dashboard de nómina y prenómina (docs/nomina/dashboard.md): reglas puras de src/lib/nomina/resumen.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  barrasDepartamentos, descripcion, dineroCorto, enlaces, escala, filasExcel, filtrarPrenomina, listaAvisos, notaCosto, segmentos, textoDiferencia,
  textoTimbrado, textoVariacion, totalesDe, vistas,
} from "../src/lib/nomina/resumen.mjs";

test("selector de periodo y descripción del encabezado", () => {
  assert.deepEqual(vistas("Quincenal").map((v) => v.texto), ["Esta quincena", "Mes", "Año"]);
  assert.equal(vistas("Semanal")[0].texto, "Esta semana");
  assert.equal(vistas(undefined)[0].texto, "Este periodo");
  const d = { alcance: { texto: "Quincena del 16 al 30 de noviembre" }, tarjetas: { personas: 42 }, departamento: null };
  assert.equal(descripcion(d), "Quincena del 16 al 30 de noviembre · 42 personas · Todos los departamentos");
  assert.equal(descripcion({ ...d, departamento: "Ventas", tarjetas: { personas: 1 } }), "Quincena del 16 al 30 de noviembre · 1 persona · Filtrado: Ventas");
  assert.equal(descripcion({ vacio: true }), "Aún no hay nóminas para mostrar.");
});

test("variación solo con dato real; nota del costo sin nómina formal", () => {
  assert.equal(textoVariacion({ porcentaje: 2.1, contra: "quincena anterior" }), "▲ 2.1 % vs. quincena anterior");
  assert.equal(textoVariacion({ porcentaje: -3, contra: "mes anterior" }), "▼ 3 % vs. mes anterior");
  assert.equal(textoVariacion(null), null);
  assert.match(notaCosto({ costo_base: "percepciones" }), /Solo percepciones/);
  assert.match(notaCosto({ costo_base: "percepciones_e_imss_patronal", percepciones: 19000, imss_patronal: 2700 }), /IMSS patronal \$2,700/);
});

test("timbrados: «—» sin timbrado y sin saldo (adaptador pendiente)", () => {
  assert.deepEqual(textoTimbrado({ timbrado: { disponible: false } }), { valor: "—", de: null, nota: "Timbrado sin configurar" });
  assert.deepEqual(textoTimbrado({ timbrado: { disponible: true, timbrados: 0, recibos: 42, saldo: null } }), { valor: "0", de: "de 42", nota: "Saldo: —" });
  assert.equal(textoTimbrado({ timbrado: { disponible: true, timbrados: 3, recibos: 4, saldo: { disponibles: 380 } } }).nota, "Saldo: 380 timbres");
});

test("escala de la gráfica, montos cortos y barras de departamentos", () => {
  assert.deepEqual(escala([741000, 690000]), { max: 800000, marcas: [0, 200000, 400000, 600000, 800000] });
  assert.deepEqual(escala([0, 0]), { max: 1, marcas: [0] });
  assert.deepEqual([dineroCorto(741000), dineroCorto(1250000), dineroCorto(950)], ["$741 k", "$1.3 M", "$950"]);
  assert.deepEqual(barrasDepartamentos([{ nombre: "A", costo: 312000 }, { nombre: "B", costo: 66000 }, { nombre: "C", costo: 1 }]).map((d) => d.ancho), [100, 21, 2]);
});

test("avisos: primero lo que bloquea (autorizar o timbrar), luego revisar, listo e info", () => {
  const l = listaAvisos({ listo: [{ clave: "l", nivel: "listo" }], revisar: [{ clave: "r", nivel: "revisar" }], bloquea: [{ clave: "t", nivel: "bloquea", bloquea: "timbrar" }, { clave: "a", nivel: "bloquea", bloquea: "autorizar" }], info: [{ clave: "i", nivel: "info" }] });
  assert.deepEqual(l.map((a) => [a.clave, a.etiqueta, a.tono]), [["t", "Bloquea timbrar", "error"], ["a", "Bloquea autorizar", "error"], ["r", "Revisar", "aviso"], ["l", "Listo", "exito"], ["i", "No se timbra", "neutro"]]);
});

test("botones: al flujo de siempre (detalle o timbrado), sin duplicar la lógica", () => {
  assert.deepEqual(enlaces({ id: 7, estado: "borrador" }), { prenomina: "/panel/nomina/7", autorizar: "/panel/nomina/7?paso=autorizar" });
  assert.equal(enlaces({ id: 7, estado: "autorizado" }).autorizar, "/panel/nomina/7/timbrado");
  assert.deepEqual(enlaces(null), { prenomina: null, autorizar: null });
  assert.deepEqual(segmentos([{ clave: "neto", texto: "Neto a empleados", porcentaje: 78 }])[0].color, "#2563eb");
});

test("prenómina: buscador sin acentos, departamento, filtros desde «Antes de autorizar», totales y Excel", () => {
  const filas = [
    { id_recibo: 1, nombre: "José Núñez", puesto: "Operador", departamento: "Producción", percepciones: 6000, deducciones: 150, isr: 400, imss: 150, neto: 5300, diferencia: -50, cambio: 0, avisos: [] },
    { id_recibo: 2, nombre: "Beto Ruiz", puesto: "Vendedor", departamento: "Ventas", percepciones: 8000, deducciones: 0, isr: 700, imss: 200, neto: 7100, diferencia: 1600, cambio: 33.3, cambio_grande: true, avisos: ["Sus percepciones cambiaron +33.3 %"] },
    { id_recibo: 3, nombre: "Carla Díaz", departamento: "Ventas", percepciones: 5000, deducciones: 0, isr: 0, imss: 0, neto: 5000, diferencia: null, nuevo: true, avisos: ["No estaba"] },
  ];
  assert.deepEqual(filtrarPrenomina(filas, { buscar: "jose nunez" }).map((f) => f.id_recibo), [1]);
  assert.deepEqual(filtrarPrenomina(filas, { buscar: "PRODUCCION" }).map((f) => f.id_recibo), [1]);
  assert.deepEqual(filtrarPrenomina(filas, { depto: "Ventas" }).map((f) => f.id_recibo), [2, 3]);
  assert.deepEqual(filtrarPrenomina(filas, { filtro: "cambios" }).map((f) => f.id_recibo), [2]);
  assert.deepEqual(filtrarPrenomina(filas, { filtro: "nuevas" }).map((f) => f.id_recibo), [3]);
  assert.deepEqual(filtrarPrenomina(filas, { filtro: "avisos", depto: "Ventas", buscar: "carla" }).map((f) => f.id_recibo), [3]);
  assert.deepEqual(totalesDe(filas), { personas: 3, percepciones: 19000, deducciones: 150, isr: 1100, imss: 350, neto: 17400 });
  assert.deepEqual(textoDiferencia(filas[2]), { texto: "Nueva", tono: "info" });
  assert.equal(textoDiferencia(filas[1]).tono, "aviso");
  assert.match(textoDiferencia(filas[0]).texto, /^−\$50\.00$/);
  assert.equal(filasExcel(filas)[2].diferencia, "Nueva");
});
