// «Mi equipo» del jefe (18/12/2026): los cuatro números de la ficha salen del detalle de solo lectura.
import { test } from "node:test";
import assert from "node:assert/strict";
import { kpisFicha, sinAcentos } from "../src/lib/miEquipo/ficha.mjs";

const detalle = {
  vacaciones: { balance: { dias_disponibles: 9 } },
  permisos: { resumen: { pendientes: 1 }, historial: [
    { fecha_inicio: "2026-12-03", estado: "Aprobado" }, { fecha_inicio: "2026-12-22", estado: "Pendiente" },
    { fecha_inicio: "2026-02-10", estado: "Rechazado" }, { fecha_inicio: "2025-07-01", estado: "Aprobado" },
  ] },
  asistencias: { historial: [
    { fecha: "2026-12-15", estado: "Falta" }, { fecha: "2026-12-17", estado: "Completo" }, { fecha: "2026-11-30", estado: "Falta" },
  ] },
};

test("vacaciones, permisos del año (sin rechazados), por autorizar y faltas del mes", () => {
  const k = Object.fromEntries(kpisFicha(detalle, "2026-12-18").map((x) => [x.clave, x.valor]));
  assert.deepEqual(k, { vacaciones: "9 días", permisos: 2, pendientes: 1, faltas: 1 });
});

test("sin datos no truena y un saldo negativo se muestra tal cual (lo revisa RH)", () => {
  assert.deepEqual(kpisFicha(null), []);
  const k = kpisFicha({ vacaciones: { balance: { dias_disponibles: -2 } } }, "2026-12-18");
  assert.equal(k.find((x) => x.clave === "vacaciones").valor, "-2 días");
  assert.equal(k.find((x) => x.clave === "vacaciones").valor === "1 día", false);
  assert.equal(kpisFicha({ vacaciones: { balance: { dias_disponibles: 1 } } }, "2026-12-18")[0].valor, "1 día");
});

test("buscar sin acentos ni mayúsculas", () => {
  assert.equal(sinAcentos("María GÓMEZ"), "maria gomez");
});
