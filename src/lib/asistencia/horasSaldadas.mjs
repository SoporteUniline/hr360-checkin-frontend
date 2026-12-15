// (09/12/2026) «Editado» de Asistencias: un día cuenta como editado si se corrigió a mano (`correccion`), si se corrigió
// alguna checada del reloj (`checadas_corregidas`) o si sus horas por reponer se condonaron o se rebajaron de nómina
// (`horas_saldadas`, lo calcula el backend al armar la lista: services/horasSaldadas.js, reparto FIFO de los cierres de
// la cuenta de horas). Lo usan la columna, el filtro «Editado»/«Sin editar» y Exportar. Probado en
// scripts/test-horas-saldadas.mjs.
import { formatearMinutos } from "./jornada.mjs";
import { rangoNomina } from "./permisoHoras.mjs";

const ETIQUETA = { condonacion: "Horas condonadas", rebaja: "Rebajadas de nómina" };

export const horasSaldadasDe = (registro) =>
  (Array.isArray(registro?.horas_saldadas) ? registro.horas_saldadas : []).filter((s) => ETIQUETA[s?.tipo] && Number(s?.minutos) > 0);

export const esEditado = (registro) =>
  Boolean(Number(registro?.correccion)) || (Number(registro?.checadas_corregidas) || 0) > 0 || horasSaldadasDe(registro).length > 0;

// "2026-12-08 10:00:00" → "08/12/2026"
const fechaDia = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v ?? ""));
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
};

// Partes de la línea: { etiqueta, minutos, por, en, nota, nomina } (textos listos; vacío si no hay dato).
export function partesHorasSaldadas(s) {
  const n = s?.tipo === "rebaja" && s?.nomina?.fecha_inicio && s?.nomina?.fecha_fin ? rangoNomina(s.nomina.fecha_inicio, s.nomina.fecha_fin) : "";
  return {
    etiqueta: ETIQUETA[s?.tipo] ?? "Horas cerradas",
    minutos: formatearMinutos(s?.minutos),
    por: String(s?.por ?? "").trim(),
    en: fechaDia(s?.en),
    nota: String(s?.nota ?? "").trim(),
    nomina: n ? `nómina del ${n}` : "",
  };
}

// «Horas condonadas · 1 h 30 min · Laura Ríos · 08/12/2026 · "acuerdo con su jefe"»
// «Rebajadas de nómina · 45 min · Laura Ríos · 08/12/2026 · nómina del 1 al 15 dic 2026»
export function textoHorasSaldadas(s) {
  const p = partesHorasSaldadas(s);
  return [p.etiqueta, p.minutos, p.por, p.en, p.nomina, p.nota ? `"${p.nota}"` : ""].filter(Boolean).join(" · ");
}

// Para Excel: todas las líneas del día separadas por «; ».
export const resumenHorasSaldadas = (registro) => horasSaldadasDe(registro).map(textoHorasSaldadas).join("; ");
