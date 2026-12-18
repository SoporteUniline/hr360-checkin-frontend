export const demoCompartida = process.env.NEXT_PUBLIC_ADAMIA_DEMO_SHARED === "true";
import { rutaDeInstancia } from "./demo-base-path.mjs";

export const demoApi = rutaDeInstancia("/demo/api");
export const demoCookie = "adamia_visita";
export const inicioDemo = "/panel/dashboard";

export const paginasDemo = new Set([
  "/panel/reloj-demo", "/empleado/reloj-checador", "/empleado/panel/inicio", "/empleado/panel/asistencias",
  "/empleado/panel/solicitudes", "/empleado/panel/solicitudes-equipo", "/empleado/panel/monitor-equipo", "/empleado/panel/mi-equipo",
  inicioDemo, "/panel/empleados", "/panel/registro-asistencia", "/panel/turnos",
  "/panel/contratos", "/panel/catalogos/departamentos", "/panel/catalogos/puestos",
  "/panel/catalogos/estado-civil", "/panel/catalogos/unidades-de-negocio",
  "/panel/catalogos/tipos-registro", "/panel/vacaciones", "/panel/vacaciones/registro",
  "/panel/vacaciones/planeacion", "/panel/permisos", "/panel/festivos", "/panel/vacaciones/por-ley", "/panel/vacaciones/por-periodo",
]);

export function paginaPermitidaDemo(ruta) {
  return paginasDemo.has(ruta) ||
    /^\/panel\/(?:empleados|permisos)\/(?:nuevo|\d+(?:\/editar)?)$/.test(ruta);
}

const catalogos = "(?:departamentos|puestos|estados-civiles|sucursales|tiposPermiso|turnos|contratos|vacaciones-ley|vacaciones-periodo)";
const rutas = {
  GET: [
    /^checador\/(?:mi-equipo\/hoy|reloj\/(?:registros-del-dia(?:-empleado)?|asistencia-por-empleado))$/,
    /^checador\/(?:vacaciones\/(?:reporte|mi-saldo|(?:saldo|cargados|tomados)\/\d+)|solicitudes-permiso(?:\/(?:\d+|por-autorizar|empleado\/\d+))?|holidays\/(?:all|\d+))$/,
    /^demo\/empleados$/,
    new RegExp(`^checador/(?:dashboard|asistencias|motivos-permiso|${catalogos})$`),
    /^checador\/empleados(?:\/(?:\d+(?:\/turno)?|activos|puestos|validar|panel-empleado\/(?:lista|\d+\/detalle)))?$/,
    /^checador\/(?:sucursales|contratos|vacaciones-ley|vacaciones-periodo)\/\d+$/,
    /^checador\/turnos\/\d+(?:\/empleados)?$/,
    /^checador\/asistencias\/\d+\/(?:reloj|cambios)$/,
  ],
  POST: [
    /^checador\/reloj\/registrar$/,
    /^checador\/(?:holidays|solicitudes-permiso(?:\/masivo)?)$/,
    /^demo\/heartbeat$/,
    new RegExp(`^checador/(?:empleados|motivos-permiso|${catalogos})$`),
    /^checador\/(?:turnos\/\d+\/asignar|asistencias\/\d+\/comida|asistencias\/masivo\/(?:estado-dia|horario-normal))$/,
  ],
  PUT: [
    /^checador\/(?:holidays|solicitudes-permiso)\/\d+$/,
    new RegExp(`^checador/(?:empleados|motivos-permiso|${catalogos})/\\d+$`),
    /^checador\/asistencias\/\d+(?:\/(?:reloj|estado-dia|comida\/\d+))?$/,
  ],
  PATCH: [/^checador\/(?:vacaciones\/masivas|solicitudes-permiso\/\d+\/estado)$/, /^checador\/contratos\/\d+\/estatus$/],
  DELETE: [
    /^checador\/(?:holidays|solicitudes-permiso)\/\d+$/,
    new RegExp(`^checador/${catalogos}/\\d+$`),
    /^checador\/(?:empleados\/\d+\/turno|asistencias\/\d+\/comida\/\d+)$/,
  ],
};

export function permiteDemo(metodo, ruta) {
  return Object.hasOwn(rutas, metodo) && rutas[metodo].some((regla) => regla.test(ruta));
}

export function venceDemo(venceEn, exp, ahora = Date.now()) {
  const limite = Math.min(Date.parse(venceEn), exp * 1000);
  return Number.isFinite(limite) && limite > ahora && limite <= ahora + 30 * 60_000 ? limite : null;
}

export const cabeceraVisita = "x-adamia-visita";

export function visitaTerminada(status) {
  return status === 401 || status === 410;
}
