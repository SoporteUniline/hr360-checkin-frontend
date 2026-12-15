// (29/11/2026) % de asistencia (opción A del dueño): descanso y festivo no cuentan; justificadas aparte y no lo bajan.
import test from "node:test";
import assert from "node:assert/strict";
import { grupoDelDia, porcentajeDeFilas } from "../src/lib/asistencia/porcentajeAsistencia.mjs";

const fila = (extra) => ({ asistencia: 0, entrada: null, tipo_registro_clave: null, tipo_registro_nombre: null, ...extra });

test("cada fila cae en su grupo", () => {
  assert.equal(grupoDelDia(fila({ asistencia: 1, entrada: "2027-01-18 08:00:00" })), "trabajaron");
  assert.equal(grupoDelDia(fila({ asistencia: 1 })), "trabajaron", "presente capturado a mano");
  assert.equal(grupoDelDia(fila({ asistencia: 1, tipo_registro_clave: "Día de Descanso", tipo_registro_nombre: "Día de Descanso" })), "descanso");
  assert.equal(grupoDelDia(fila({ asistencia: 1, entrada: "2027-01-24 09:00:00", tipo_registro_nombre: "Día de Descanso" })), "descanso", "descanso trabajado no infla");
  assert.equal(grupoDelDia(fila({ asistencia: 1, tipo_registro_nombre: "Día Festivo Oficial" })), "descanso");
  assert.equal(grupoDelDia(fila({ asistencia: 1, tipo_registro_nombre: "Vacaciones" })), "justificadas");
  assert.equal(grupoDelDia(fila({ tipo_registro_nombre: "Incapacidad por enfermedad general" })), "justificadas");
  assert.equal(grupoDelDia(fila({ tipo_registro_nombre: "Falta injustificada" })), "faltas");
  assert.equal(grupoDelDia(fila({ tipo_registro_clave: "Sin Checar", tipo_registro_nombre: "Sin Checar" })), "faltas");
  assert.equal(grupoDelDia(fila({})), "faltas");
});

test("semana: 5 trabajados, 1 domingo de descanso, 1 falta → 83 % (antes salía inflado)", () => {
  const filas = [
    ...Array.from({ length: 5 }, () => fila({ asistencia: 1, entrada: "x" })),
    fila({ asistencia: 1, tipo_registro_nombre: "Día de Descanso" }),
    fila({}),
  ];
  assert.deepEqual(porcentajeDeFilas(filas), { trabajaron: 5, descanso: 1, justificadas: 0, faltas: 1, porcentaje: 83 });
});

test("solo descanso → sin días laborables (null), nunca dividir entre cero", () => {
  assert.equal(porcentajeDeFilas([fila({ asistencia: 1, tipo_registro_nombre: "Día de Descanso" })]).porcentaje, null);
});
