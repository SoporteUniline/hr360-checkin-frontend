// Precios de ADAMIA (03/12/2026): reglas de presentación de src/lib/precios/precios.mjs.
// Sin respuesta del servidor o con datos raros, las páginas públicas muestran $60 / $15 de hoy.
// Uso: node --test scripts/test-precios.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  PRECIOS_OMISION, calcularMensual, describirCupon, dinero, ejemploCupon, enlaceContratar, normalizarPublico, textoBeneficio,
  textoCobro, textoDuracion, textoPara, validarCupon,
} from "../src/lib/precios/precios.mjs";

test("sin servidor o con datos raros: $60 y $15 de hoy", () => {
  for (const d of [null, undefined, "x", {}, { precio_activo: "abc", precio_archivado: -3 }]) {
    const p = normalizarPublico(d);
    assert.equal(p.precio_activo, 60);
    assert.equal(p.precio_archivado, 15);
    assert.deepEqual(p.modulos, []);
    assert.equal(p.cupon, null);
  }
  assert.equal(normalizarPublico({ precio_activo: 0, precio_archivado: 0 }).precio_activo, 0, "0 es un precio válido");
  assert.equal(PRECIOS_OMISION.precio_activo, 60);
});

test("un módulo con cobro desconocido o precio 0 se trata como incluido", () => {
  const p = normalizarPublico({ precio_activo: 60, precio_archivado: 15, modulos: [
    { clave: "nomina", nombre: "Nómina", cobro: "por_empleado", precio: 20 },
    { clave: "tareas", nombre: "Tareas", cobro: "raro", precio: 300 },
    { clave: "activos", nombre: "Activos", cobro: "fijo_mensual", precio: 0 },
  ] });
  assert.deepEqual(p.modulos.map((m) => [m.clave, m.cobro, m.precio]), [["nomina", "por_empleado", 20], ["tareas", "incluido", 0], ["activos", "incluido", 0]]);
});

test("calculadora: activos × precio + archivados × precio + módulos elegidos", () => {
  const precios = normalizarPublico({ precio_activo: 60, precio_archivado: 15, modulos: [
    { clave: "nomina", nombre: "Nómina", cobro: "por_empleado", precio: 20 },
    { clave: "reclutamiento", nombre: "Reclutamiento", cobro: "fijo_mensual", precio: 900 },
    { clave: "asistencias", nombre: "Asistencias", cobro: "incluido", precio: 0 },
  ] });
  assert.equal(calcularMensual({ activos: 25, archivados: 5, precios }).total, 1575);
  assert.equal(calcularMensual({ activos: 25, archivados: 5, elegidos: ["nomina", "asistencias"], precios }).total, 1575 + 500);
  assert.equal(calcularMensual({ activos: 25, archivados: 5, elegidos: ["reclutamiento"], precios }).total, 1575 + 900);
  assert.equal(calcularMensual({ activos: -3, archivados: "x", precios: PRECIOS_OMISION }).total, 0);
  assert.equal(calcularMensual({ activos: 22, archivados: 7 }).total, 1425);
});

test("textos de cupones (lista, banner, contratar)", () => {
  const l10 = { codigo: "LANZAMIENTO10", tipo: "precio_por_empleado", valor: 10, meses: 2, duracion: "meses" };
  assert.equal(describirCupon(l10), "$10 por empleado los primeros 2 meses");
  assert.equal(describirCupon({ tipo: "porcentaje", valor: 30, meses: 3 }), "30 % de descuento los primeros 3 meses");
  assert.equal(describirCupon({ tipo: "meses_gratis", meses: 1 }), "1 mes gratis");
  assert.equal(describirCupon({ tipo: "monto_fijo", valor: 500, duracion: "una_factura" }), "$500 de descuento en tu primera factura");
  assert.equal(textoBeneficio({ tipo: "meses_gratis", aplica_a: "modulo", modulo: "nomina" }, "Nómina"), "Nómina gratis");
  assert.equal(textoBeneficio({ precio_por_empleado: 10 }), "$10 por empleado", "los de siempre no traen tipo");
  assert.equal(textoDuracion({ meses_duracion: 2 }), "2 meses");
  assert.equal(textoDuracion({ duracion: "siempre" }), "Para siempre");
  assert.equal(textoPara({ para: "empresa", empresa_nombre: "FercomAM" }), "Solo FercomAM");
  assert.equal(textoPara({}), "Empresas nuevas");
  assert.equal(textoCobro("por_empleado", 20), "$20.00 / empleado");
  assert.equal(textoCobro("incluido", 0), "Incluido");
  assert.equal(enlaceContratar(l10), "/contratar-plan?cupon=LANZAMIENTO10");
  assert.equal(enlaceContratar(null), "/contratar-plan");
  assert.equal(dinero(1425), "$1,425.00");
});

test("ejemplo y validación del formulario de cupón", () => {
  const f = { codigo: "diciembre15", tipo: "precio_por_empleado", valor: "15", duracion: "meses", meses_duracion: "1", aplica_a: "base", para: "nuevas", usos_maximos: "100", fecha_limite: "2026-12-31" };
  const ej = ejemploCupon(f);
  assert.deepEqual([ej.paga, ej.normal, ej.cuando], [330, 1320, "el primer mes"]);
  const v = validarCupon(f);
  assert.equal(v.datos.codigo, "DICIEMBRE15");
  assert.equal(v.datos.precio_por_empleado, 15);
  assert.equal(v.datos.usos_maximos, 100);
  assert.match(validarCupon({ ...f, codigo: "DIC 15" }).error, /sin espacios/);
  assert.match(validarCupon({ ...f, tipo: "porcentaje", valor: "130" }).error, /1 a 100/);
  assert.match(validarCupon({ ...f, para: "empresa", id_empresa: "" }).error, /empresa/);
  assert.equal(validarCupon({ ...f, para: "empresa", id_empresa: "7", mostrar_en_web: true }).datos.mostrar_en_web, false);
  assert.equal(ejemploCupon({ tipo: "meses_gratis", duracion: "meses", meses_duracion: "3" }).paga, 0);
});
