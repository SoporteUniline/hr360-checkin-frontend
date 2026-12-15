// Nómina formal (R3+R4): apoyos PUROS de las pantallas (configuración, datos de cada persona, tablas fiscales y desglose
// del recibo). El cálculo vive en el servidor (hr360-checkin-backend/docs/nomina-formal.md); aquí solo se presenta.
// Pruebas: scripts/test-nomina-formal.mjs.
import { dinero } from "./nomina.mjs";

export const CLAVES_FISCALES = Object.freeze(["isr", "imss_obrero"]);
export const esFiscal = (clave) => CLAVES_FISCALES.includes(clave);

// Por qué no se puede encender (en el orden en que hay que resolverlo). Lista vacía = se puede.
export function motivosParaNoEncender(cfg) {
  if (!cfg) return [];
  const motivos = [];
  if (!cfg.tablas?.completas) {
    const n = cfg.tablas?.pendientes?.length ?? 0;
    motivos.push(`Las tablas fiscales de ${cfg.tablas?.anio ?? "este año"} tienen ${n} valor${n === 1 ? "" : "es"} por confirmar. Un administrador de ADAMIA debe revisarlas con un contador.`);
  }
  for (const f of cfg.faltantes?.empresa?.bloquea ?? []) motivos.push(`Falta en la empresa: ${f}.`);
  return motivos;
}

// Renglones del desglose de un recibo formal (datos.fiscal), listos para pintar. Importes ya en pesos.
export function filasDesglose(f) {
  if (!f?.formal || !f.calculado) return [];
  const filas = [
    { clave: "gravado", texto: "Percepciones gravadas", valor: dinero(f.gravado) },
    { clave: "exento", texto: "Percepciones exentas", valor: dinero(f.exento) },
    { clave: "isr_tarifa", texto: `ISR según tarifa${f.tarifa?.texto ? ` (${f.tarifa.texto})` : ""}`, valor: dinero(f.isr_tarifa) },
    { clave: "subsidio", texto: "Subsidio para el empleo aplicado", valor: f.subsidio?.aplicado ? `− ${dinero(f.subsidio.aplicado)}` : dinero(0), nota: notaSubsidio(f) },
    { clave: "isr", texto: "ISR retenido", valor: dinero(f.isr_retenido), fuerte: true },
    { clave: "sbc", texto: "Salario base de cotización (diario)", valor: dinero(f.sbc?.diario), nota: f.sbc?.formula ?? null },
    { clave: "dias", texto: "Días cotizados", valor: String(f.dias_cotizados ?? "—") },
    { clave: "imss", texto: "IMSS (cuota del trabajador)", valor: dinero(f.imss?.obrero), fuerte: true,
      nota: Number(f.imss?.obrero_a_cargo_patron) > 0 ? `Gana el salario mínimo: la paga el patrón (${dinero(f.imss.obrero_a_cargo_patron)}).` : null },
    { clave: "patronal", texto: "IMSS a cargo del patrón (informativo)", valor: dinero(f.imss?.patronal), nota: "Sin INFONAVIT ni impuesto sobre nómina." },
  ];
  return filas;
}

// Conceptos con su parte gravada y exenta (solo los que tienen importe).
export const conceptosGravados = (f) => (f?.conceptos ?? []).filter((c) => Number(c.importe) !== 0);

// Tablas fiscales agrupadas para la pantalla del administrador, en el orden del catálogo.
export function agruparTablas(valores = []) {
  const grupos = [];
  for (const v of valores) {
    let g = grupos.find((x) => x.grupo === v.grupo);
    if (!g) { g = { grupo: v.grupo, valores: [] }; grupos.push(g); }
    g.valores.push(v);
  }
  return grupos.map((g) => ({ ...g, pendientes: g.valores.filter((v) => v.estado !== "confirmado").length }));
}

export const ESTADO_TABLA = {
  confirmado: { texto: "Confirmado", tono: "verde" },
  por_confirmar: { texto: "Por confirmar", tono: "ambar" },
};

// ─── Revisión de la contadora (28/11/2026; backend docs/nomina-formal.md §10) ──────────────────────────────────
// «Exenciones con»: las dos posturas, en palabras neutrales (la elige cada empresa con su contador).
export const BASES_EXENCIONES = Object.freeze([
  { valor: "uma", texto: "UMA (por omisión)",
    explicacion: "Desde la desindexación del salario mínimo (DOF 27/01/2016) muchas referencias de las leyes se leen como UMA. Es la postura conservadora: da menos exento." },
  { valor: "salario_minimo", texto: "Salario mínimo",
    explicacion: "El art. 93 de la LISR dice «salario mínimo general del área geográfica del trabajador». Es el criterio de la revisión técnica de nómina de Uniline: da más exento." },
]);

// «UMA (por omisión), $117.31 diarios». Recibos calculados antes de la revisión no traen la base: null.
export const textoBaseExenciones = (f) => (f?.exenciones_base ? `${f.exenciones_base.texto}, ${dinero(f.exenciones_base.valor_pago)} diarios` : null);

// Tope exento de las horas extra y el descanso trabajado por semana de servicios.
export const filasSemanas = (f) => (f?.semanas_tiempo_extra ?? []).map((w) => ({
  clave: w.lunes, semana: `Semana del ${fechaLarga(w.lunes)}`, importe: dinero(w.importe), tope: dinero(w.tope),
  previo: Number(w.exento_previo) > 0 ? dinero(w.exento_previo) : null, exento: dinero(w.exento),
}));

// Tramos de UMA y salario mínimo cuando el periodo cruza un cambio (con uno solo no se muestra nada).
export const filasTramos = (f) => ((f?.segmentos?.length ?? 0) < 2 ? [] : f.segmentos.map((t) => ({
  clave: t.desde, texto: `Del ${fechaLarga(t.desde)} al ${fechaLarga(t.hasta)} (${t.dias} ${t.dias === 1 ? "día" : "días"}): UMA ${dinero(t.uma)} · salario mínimo ${dinero(t.salario_minimo)}`,
})));

// Por qué el subsidio no aplicó o se limitó (límite del periodo, límite del MES y tope del mes).
export function notaSubsidio(f) {
  const s = f?.subsidio;
  if (!s) return null;
  if (!s.elegible) {
    const mes = s.mes?.gravado_mes;
    if (s.limite_mes != null && mes != null && mes > s.limite_mes) {
      const ajuste = Number(s.ajuste_mes_sugerido) > 0 ? ` En recibos anteriores del mes ya se dieron ${dinero(s.ajuste_mes_sugerido)}: revisa el ajuste con tu contador.` : "";
      return `No aplica: lo gravado del mes (${dinero(mes)}) pasa del límite de ${dinero(s.limite_mes)}.${ajuste}`;
    }
    return "No aplica: lo gravado pasa del límite del periodo.";
  }
  if (Number(s.aplicado) > 0 && Number(s.aplicado) < Number(s.monto_periodo) && Number(s.aplicado) === Number(s.tope_mes_restante)) {
    return `Limitado para no pasar de $535.65 al mes (ya se aplicaron ${dinero(s.mes?.subsidio_previo)} en el mes).`;
  }
  return null;
}

// Aviso de vencimiento de las tablas (GET /tablas-fiscales → vencimientos): lo vencido primero; lo «ok» no se muestra.
export const ESTADO_VENCIMIENTO = Object.freeze({
  vencida: { texto: "Vencida", tono: "error" },
  por_vencer: { texto: "Por vencer", tono: "aviso" },
  cargada_por_confirmar: { texto: "Cargada, por confirmar", tono: "info" },
  ok: { texto: "Al día", tono: "exito" },
});
const ORDEN_VENCIMIENTO = Object.keys(ESTADO_VENCIMIENTO);
export const avisosVencimiento = (lista = []) => (lista ?? []).filter((v) => v.estado !== "ok")
  .sort((a, b) => ORDEN_VENCIMIENTO.indexOf(a.estado) - ORDEN_VENCIMIENTO.indexOf(b.estado) || String(a.falta_desde).localeCompare(String(b.falta_desde)));

// «Confirmado por X el 28/11/2026 · fuente» (desde el código) o «… : nota» (desde el panel).
export function textoConfirmacion(c) {
  if (!c) return null;
  const cuando = c.en ? ` el ${fechaLarga(c.en)}` : "";
  return `Confirmado por ${c.por ?? "—"}${cuando}${c.fuente ? ` · ${c.fuente}` : ""}${c.nota && !c.fuente ? `: ${c.nota}` : ""}`;
}

// Grupos cuyos valores empiezan después del año en curso (p. ej. cesantía y vejez 2027–2030): van aparte.
export function separarFuturos(grupos = [], anio) {
  const futuro = (g) => g.valores.every((v) => String(v.desde ?? "") > `${anio}-12-31`);
  return { actuales: grupos.filter((g) => !futuro(g)), futuros: grupos.filter(futuro) };
}

// Clave SAT de los bonos y descuentos (H-06): opciones para la lista con buscador.
export const opcionesSat = (sat, tipo) => ((tipo === "descuento" ? sat?.deducciones : sat?.percepciones) ?? []).map((o) => ({ value: o.clave, label: `${o.clave} · ${o.texto}` }));

// «038 · Otros ingresos por salarios (por omisión) · Gravado» para la lista y el detalle de un bono o descuento.
export function textoSatConcepto(c, sat) {
  if (!sat?.disponible && !sat?.percepciones) return null;
  const descuento = c?.tipo === "descuento";
  const clave = c?.clave_sat || sat?.por_omision?.[descuento ? "descuento" : "percepcion"];
  const opcion = (descuento ? sat?.deducciones : sat?.percepciones)?.find((o) => o.clave === clave);
  const texto = `${clave}${opcion ? ` · ${opcion.texto}` : ""}${c?.clave_sat ? "" : " (por omisión)"}`;
  return descuento ? texto : `${texto} · ${c?.trato_isr === "exento" ? "Exento según la ley" : "Gravado"}`;
}

// Lo que se manda al guardar un bono o descuento. Sin la migración 20270106, sin clave SAT ni trato del ISR.
export function cuerpoConcepto(f, { idEmpresa, paraTodos = false, sat = null } = {}) {
  const cuerpo = { nombre: f.nombre, tipo: f.tipo, forma: f.forma, condicion: f.condicion, valor: Number(f.valor || 0), activo: Boolean(f.activo), id_empresa: idEmpresa,
    ...(paraTodos ? { para_todos: Boolean(f.para_todos) } : {}) };
  if (sat?.disponible) {
    cuerpo.clave_sat = f.clave_sat ? String(f.clave_sat) : null;
    cuerpo.trato_isr = f.tipo === "descuento" ? "gravado" : f.trato_isr === "exento" ? "exento" : "gravado";
  }
  return cuerpo;
}

export const fechaLarga = (s) => {
  if (!s) return "—";
  const [a, m, d] = String(s).slice(0, 10).split("-");
  return `${d}/${m}/${a}`;
};
export const vigencia = (v) => `${fechaLarga(v.desde)} al ${fechaLarga(v.hasta)}`;

// Totales de la nómina formal en el detalle del periodo (respuesta `fiscal` de GET /periodos/:id).
export function tarjetasFormal(fiscal) {
  if (!fiscal) return [];
  return [
    { titulo: "ISR retenido", valor: dinero(fiscal.isr), nota: Number(fiscal.subsidio) ? `después de ${dinero(fiscal.subsidio)} de subsidio` : null },
    { titulo: "IMSS de los trabajadores", valor: dinero(fiscal.imss_obrero) },
    { titulo: "IMSS a cargo del patrón", valor: dinero(fiscal.imss_patronal), nota: "informativo, sin INFONAVIT" },
  ];
}

// Valor de un campo para el formulario (null/undefined → "").
export const valorCampo = (v) => (v == null ? "" : String(v));
// Solo manda lo que cambió (el servidor valida todo otra vez).
export function cambiosDe(original = {}, borrador = {}) {
  const salida = {};
  for (const [k, v] of Object.entries(borrador)) if (valorCampo(original[k]) !== valorCampo(v)) salida[k] = v === "" ? null : v;
  return salida;
}
