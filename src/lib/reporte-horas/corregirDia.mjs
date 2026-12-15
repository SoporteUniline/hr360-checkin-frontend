// Corregir un día desde el Reporte de horas (30/11/2026, pedido del dueño): tocar un día de la hoja «día por día» abre
// el reloj del día de esa persona y esa fecha (la misma ventana de Asistencias, el Monitor y Nómina:
// src/app/panel/registro-asistencia/EditarDiaAsistencia.jsx). Aquí solo se arma lo que esa ventana necesita.
// Pruebas: scripts/test-reporte-horas.mjs.
import { diaCorto } from "./reporte.mjs";

const entero = (v) => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : null;
};

/**
 * Persona y fecha para EditarDiaAsistencia: { idEmpresa, idEmpleado, nombre, fecha } o null si falta algo.
 * La empresa sale del empleado del reporte (/horas-ley la manda); si no viene, la de la sesión.
 */
export function diaParaCorregir(reporte, fecha, idEmpresaSesion = null) {
  const empleado = reporte?.empleado ?? {};
  const idEmpleado = entero(empleado.id_empleado);
  const idEmpresa = entero(empleado.id_empresa) ?? entero(idEmpresaSesion);
  const dia = /^\d{4}-\d{2}-\d{2}/.test(String(fecha ?? "")) ? String(fecha).slice(0, 10) : null;
  if (!idEmpleado || !idEmpresa || !dia) return null;
  return { idEmpresa, idEmpleado, nombre: String(empleado.nombre_empleado ?? "").trim(), fecha: dia };
}

/** Nombre del botón para teclado y lector de pantalla: «Corregir Lun 18 ene de Persona Uno Demo». */
export function etiquetaCorregir(fecha, nombre) {
  const quien = String(nombre ?? "").trim();
  return `Corregir ${diaCorto(String(fecha ?? "").slice(0, 10))}${quien ? ` de ${quien}` : ""}`;
}
