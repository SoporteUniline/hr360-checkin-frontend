// Permisos por horas: textos para mostrar. El cálculo de lo que faltó y la cuenta de horas los hace el backend
// (services/permisoHoras.js). Probado en scripts/test-permiso-horas.mjs.
import { hora12 } from "../hora12.mjs";
import { formatearMinutos } from "./jornada.mjs";
import { duracionCorta } from "../reloj/aQueSales.mjs";

export const TIPOS_HORAS = [
  { valor: "llega_tarde", texto: "Llega tarde" },
  { valor: "sale_antes", texto: "Sale antes" },
  { valor: "sale_regresa", texto: "Sale y regresa" },
];
export const TRATAMIENTOS = [
  { valor: "repone", texto: "Se repone", ayuda: "Va a su cuenta de horas; lo repone otro día o el mismo día." },
  { valor: "rebaja", texto: "Se rebaja", ayuda: "Queda como permiso con descuento para nómina." },
];
export const TIPOS_CIERRE = [
  { valor: "rebaja", texto: "Rebajar" },
  { valor: "condonacion", texto: "Condonar" },
  { valor: "otro", texto: "Otro" },
];

const textoTipo = (v) => TIPOS_HORAS.find((t) => t.valor === v)?.texto ?? "Permiso";

// «Llega tarde · hasta 11:00 a.m.», «Sale antes · desde 3:00 p.m.», «Sale y regresa · 10:00 a.m. a 12:00 p.m.»
export function horarioPermiso(p) {
  if (!p) return "";
  if (p.tipo_horas === "llega_tarde") return `${textoTipo(p.tipo_horas)} · hasta ${hora12(p.hora_fin)}`;
  if (p.tipo_horas === "sale_antes") return `${textoTipo(p.tipo_horas)} · desde ${hora12(p.hora_inicio)}`;
  return `${textoTipo(p.tipo_horas)} · ${hora12(p.hora_inicio)} a ${hora12(p.hora_fin)}`;
}

// Etiqueta del día en Asistencias: { texto, detalle, tono }.
export function etiquetaPermisoHoras(p) {
  if (!p) return null;
  const base = horarioPermiso(p);
  if (p.estado === "sin_checadas") return { texto: "Permiso por horas", detalle: `${base} · aún sin checadas`, tono: "azul" };
  if (p.estado === "sin_horario") return { texto: "Permiso por horas", detalle: `${base} · sin horario para calcular`, tono: "azul" };
  const min = Number(p.minutos) || 0;
  if (!min) return { texto: "Permiso · cubierto", detalle: `${base} · no faltó tiempo (o lo repuso el mismo día)`, tono: "verde" };
  return p.tratamiento === "rebaja"
    ? { texto: `Permiso · rebaja ${formatearMinutos(min)}`, detalle: `${base} · con descuento`, tono: "ambar" }
    : { texto: `Permiso · por reponer ${formatearMinutos(min)}`, detalle: `${base} · va a su cuenta de horas`, tono: "azul" };
}

// (02/12/2026, maqueta «¿A qué sales?» · Lo que ve RH) «Sale y regresa» cuenta lo que realmente estuvo fuera (backend:
// permiso_horas.huecos / minutos_reales / excedente). En Motivo: «Permiso 10:00–11:00 a.m. · salió 11:15 a.m. a 12:20 p.m.
// (1 h 05 min)» y una etiqueta: ámbar «+5 min más de lo pedido» o verde «Dentro de lo pedido». null si no aplica (otro
// tipo, sin checadas o un servidor sin lo real): entonces se ve la etiqueta de siempre.
const sufijo = (h) => hora12(h).slice(-4);
const sinSufijo = (h) => hora12(h).slice(0, -5);
export function rango12(a, b, separador = "–") {
  if (!a || !b) return "";
  return sufijo(a) === sufijo(b) ? `${sinSufijo(a)}${separador}${hora12(b)}` : `${hora12(a)}${separador}${hora12(b)}`;
}
export function realSaleRegresa(p) {
  if (!p || p.tipo_horas !== "sale_regresa" || p.estado !== "calculado" || p.minutos_reales == null) return null;
  const reales = Number(p.minutos_reales) || 0;
  const medio = (p.huecos ?? []).filter((h) => h.parte === "medio");
  const pedido = `Permiso ${rango12(p.hora_inicio, p.hora_fin)}`;
  let salio;
  if (!reales) salio = "no salió";
  else if (medio.length > 1) salio = `salió ${medio.length} veces (${duracionCorta(reales)})`;
  else if (p.salida_real && p.regreso_real) salio = `salió ${hora12(p.salida_real)} a ${hora12(p.regreso_real)} (${duracionCorta(reales)})`;
  else salio = `fuera ${duracionCorta(reales)}`;
  const excedente = Math.max(0, Number(p.excedente) || 0);
  const etiqueta = !reales ? null : excedente > 0
    ? { texto: `+${duracionCorta(excedente)} más de lo pedido`, tono: "ambar" }
    : { texto: "Dentro de lo pedido", tono: "verde" };
  return { texto: `${pedido} · ${salio}`, etiqueta, conMarca: (p.huecos ?? []).some((h) => h.con_permiso) };
}

// (02/12/2026) Línea del día en la ficha del permiso «Sale y regresa» (maqueta «Lo que ve RH»): lo que pidió (violeta
// punteado), lo que realmente estuvo fuera (violeta lleno) y su comida (naranja), sobre su jornada. `t` = tiempo_real del
// backend ({ horario, comida, huecos }). → { marcas: [{ min, texto }], segmentos: [{ tipo, izq, ancho, texto, titulo }] }
// con izq/ancho en % o null si no hay con qué dibujar.
const aMin = (h) => {
  const r = /^(\d{1,2}):(\d{2})/.exec(String(h ?? ""));
  return r ? Number(r[1]) * 60 + Number(r[2]) : null;
};
const horaCorta = (min) => sinSufijo(`${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`);
export function lineaDiaPermiso(permiso, t) {
  if (!permiso || !t) return null;
  const tramo = (a, b) => {
    const x = aMin(a), y = aMin(b);
    return x == null || y == null ? null : [x, y > x ? y : y + 1440];
  };
  const pedido = tramo(permiso.hora_inicio, permiso.hora_fin);
  const reales = (t.huecos ?? []).map((h) => ({ ...h, t: tramo(h.salida, h.regreso) })).filter((h) => h.t);
  const comida = t.comida ? tramo(t.comida.salida, t.comida.regreso) : null;
  const jornada = tramo(t.horario?.entrada, t.horario?.salida);
  const puntos = [pedido, comida, jornada, ...reales.map((h) => h.t)].filter(Boolean).flat();
  if (!puntos.length) return null;
  const desde = Math.floor(Math.min(...puntos) / 60) * 60;
  const hasta = Math.max(desde + 60, Math.ceil(Math.max(...puntos) / 60) * 60);
  const pct = (m) => Math.round(((m - desde) / (hasta - desde)) * 10000) / 100;
  const seg = (tipo, [a, b], texto, titulo) => ({ tipo, izq: pct(a), ancho: Math.max(0.5, pct(b) - pct(a)), texto, titulo });
  const segmentos = [];
  if (comida) segmentos.push(seg("comida", comida, "Comida", `Comida ${rango12(t.comida.salida, t.comida.regreso)}`));
  if (pedido) segmentos.push(seg("pedido", pedido, `Pidió ${horaCorta(pedido[0])}–${horaCorta(pedido[1])}`, `Pidió ${rango12(permiso.hora_inicio, permiso.hora_fin)}`));
  for (const h of reales) {
    segmentos.push(seg("real", h.t, `Fuera ${duracionCorta(h.minutos ?? h.t[1] - h.t[0])}`,
      `${h.parte === "salida" ? "No regresó" : "Salió"} ${rango12(h.salida, h.regreso, " a ")} (${duracionCorta(h.minutos ?? h.t[1] - h.t[0])})`));
  }
  const marcas = [];
  for (let m = desde; m <= hasta; m += 60) marcas.push({ min: m, texto: horaCorta(m) });
  return { marcas, segmentos };
}

// (02/12/2026) Franja de la ficha del «Sale y regresa» aprobado: Pidió / Salió / Fuera / A su cuenta de horas (o «Se rebaja»).
export function franjaTiempoReal(permiso, t) {
  if (!permiso || !t) return null;
  const pedidos = Number(t.minutos_pedidos) || 0;
  const reales = Number(t.minutos_reales) || 0;
  const medio = (t.huecos ?? []).filter((h) => h.parte === "medio");
  const sinChecadas = t.estado === "sin_checadas";
  const salio = sinChecadas ? "Aún sin checadas" : !reales ? "No salió"
    : medio.length > 1 ? `${medio.length} veces` : t.salida_real && t.regreso_real ? rango12(t.salida_real, t.regreso_real, " a ") : "—";
  const excedente = Math.max(0, Number(t.excedente) || 0);
  return [
    { etiqueta: "Pidió", valor: `${rango12(permiso.hora_inicio, permiso.hora_fin, " a ")}${pedidos ? ` (${duracionCorta(pedidos)})` : ""}`, dato: "pidio" },
    { etiqueta: "Salió", valor: salio, dato: "salio" },
    { etiqueta: "Fuera", valor: sinChecadas ? "—" : `${duracionCorta(reales)}${excedente ? ` · +${duracionCorta(excedente)}` : ""}`, dato: "fuera", destacado: true },
    { etiqueta: permiso.tratamiento === "rebaja" ? "Se rebaja" : "A su cuenta de horas", valor: sinChecadas ? "—" : duracionCorta(t.minutos), dato: "a-su-cuenta", destacado: true },
  ];
}

// (26/11/2026) «Rebajar en nómina»: en qué nómina se descuenta (el backend manda `cierre.nomina` o null).
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const partes = (iso) => { const [a, m, d] = String(iso ?? "").slice(0, 10).split("-").map(Number); return { a, m, d }; };
export function rangoNomina(inicio, fin) {
  const i = partes(inicio), f = partes(fin);
  if (!i.a || !f.a) return "";
  if (i.a === f.a && i.m === f.m) return `${i.d} al ${f.d} ${MESES[f.m - 1]} ${f.a}`;
  return `${i.d} ${MESES[i.m - 1]}${i.a === f.a ? "" : ` ${i.a}`} al ${f.d} ${MESES[f.m - 1]} ${f.a}`;
}
const pesos = (n) => new Intl.NumberFormat("es-MX", { style: "currency", currency: "MXN" }).format(Number(n) || 0);
export function textoNominaCierre(c) {
  if (!c || c.tipo !== "rebaja" || c.borrado_en) return null;
  const n = c.nomina;
  if (!n) return "Se descontará en la próxima nómina";
  const rango = rangoNomina(n.fecha_inicio, n.fecha_fin);
  if (n.estado === "autorizado") return `Descontado en la nómina del ${rango} · ${pesos(n.importe)}`;
  if (n.estado === "por_autorizar") return `En la nómina del ${rango}, por autorizar · ${pesos(n.importe)}`;
  return `Va en la nómina del ${rango} (borrador) · ${pesos(n.importe)}`;
}

// Movimientos de la cuenta, del más reciente al más antiguo: { fecha, texto, minutos (+ debe / − abona), cierre? }.
// Los «Rebajar» traen `nomina` (texto de en qué nómina va) y `bloqueado` (ya no se deshace: nómina por autorizar o autorizada).
export function movimientosCuenta(cuenta) {
  if (!cuenta) return [];
  const cierres = { rebaja: "Rebajado", condonacion: "Condonado", otro: "Cerrado" };
  return [
    // (25/11/2026) Con el motivo del permiso; los días fijados en el reloj no tienen solicitud (origen «reloj»).
    ...(cuenta.cargos ?? []).map((c) => ({
      clave: c.id_solicitud ? `c${c.id_solicitud}` : `a${c.id_asistencia}`, fecha: c.fecha,
      texto: [c.origen === "reloj" ? "Permiso del reloj" : horarioPermiso(c), c.motivo].filter(Boolean).join(" · "), minutos: c.minutos,
      nota: c.estado === "sin_checadas" ? "Aún sin checadas" : c.estado === "sin_horario" ? "Sin horario" : null,
      cargo: c,
    })),
    // Reposición registrada con su horario (origen «registro») o asistencia autorizada como reposición.
    ...(cuenta.reposiciones ?? []).map((r) => (r.origen === "registro"
      ? { clave: `h${r.id_horas_extra}`, fecha: r.fecha, texto: `Reposición · se quedó ${hora12(r.desde)} a ${hora12(r.hasta)}`, minutos: -r.minutos,
        nota: Number(r.registrado) > Number(r.minutos)
          ? `Registró ${formatearMinutos(r.registrado)}; cuenta ${formatearMinutos(r.minutos)} (lo que trabajó de más ese día)` : r.motivo ?? null }
      : { clave: `r${r.id_asistencia}`, fecha: r.fecha, texto: "Reposición", minutos: -r.minutos })),
    ...(cuenta.cierres ?? []).map((c) => ({
      clave: `x${c.id}`, fecha: String(c.creado_en ?? "").slice(0, 10), texto: cierres[c.tipo] ?? "Cerrado",
      minutos: -c.minutos, nota: [c.nota, c.creado_por_nombre && `por ${c.creado_por_nombre}`].filter(Boolean).join(" · ") || null,
      cierre: c, deshecho: Boolean(c.borrado_en), nomina: textoNominaCierre(c), bloqueado: Boolean(!c.borrado_en && c.nomina?.bloqueado),
    })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha));
}
