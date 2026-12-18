// Qué tipos de registro ofrecer en Asistencias (INC-TIPOS-EMPRESA-001, 18/12/2026). Cada empresa tiene sus propios tipos y
// el servidor solo acepta, para un empleado, los generales y los de SU empresa. Antes la pantalla pedía siempre los de la
// primera empresa del usuario: un tipo de otra empresa no salía en «Qué pasó» (y uno de la primera se ofrecía a todos).
import { listaTipos } from "./quePasoMotivo.mjs";

const empresaValida = (v) => {
  const n = Number(v);
  return v != null && v !== "" && Number.isInteger(n) && n > 0 ? n : null;
};
const esTodas = (v) => String(v ?? "").trim().toLowerCase() === "all";

export function empresaDeSesion(dataUser) {
  return empresaValida(dataUser?.id_empresa) ?? empresaValida(dataUser?.empresas_detalle?.[0]?.id_empresa)
    ?? empresaValida(dataUser?.empresas?.[0]);
}

// Una empresa → sus tipos; «all» → los generales y los de todas las empresas del usuario (cada fila filtra los suyos);
// sin empresa → la de la sesión (como antes).
export function urlTiposPermiso(idEmpresa, dataUser) {
  if (esTodas(idEmpresa)) return "/checador/tiposPermiso?id_empresa=all";
  const empresa = empresaValida(idEmpresa) ?? empresaDeSesion(dataUser);
  return empresa ? `/checador/tiposPermiso?id_empresa=${empresa}` : "/checador/tiposPermiso";
}

// ¿El tipo vale para esa empresa? Los generales (sin empresa o del sistema) valen para todas; los propios, solo para la suya.
const general = (t) => t?.id_empresa == null || t.id_empresa === "" || t.es_base === true || Number(t.id) <= 18;
const valeEn = (t, idEmpresa) => general(t) || Number(t.id_empresa) === idEmpresa;

// Los tipos de la empresa de una fila. Sin empresa en la fila, la lista completa (como antes).
export function tiposDeEmpresa(tipos, idEmpresa) {
  const lista = listaTipos(tipos);
  const empresa = empresaValida(idEmpresa);
  return empresa == null ? lista : lista.filter((t) => valeEn(t, empresa));
}

// Para un cambio a varias filas: solo los tipos que valen en TODAS sus empresas.
export function tiposDeEmpresas(tipos, idsEmpresa = []) {
  const empresas = [...new Set(idsEmpresa.map(empresaValida).filter(Boolean))];
  const lista = listaTipos(tipos);
  return empresas.length ? lista.filter((t) => empresas.every((e) => valeEn(t, e))) : lista;
}
