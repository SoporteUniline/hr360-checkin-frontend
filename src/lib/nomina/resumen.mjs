// Dashboard de nómina y prenómina (docs/nomina/dashboard.md). Reglas PURAS para la pantalla: textos, escala de la
// gráfica, orden y tono de los avisos, filtro de la prenómina y filas del Excel. Prueba: scripts/test-nomina-resumen.mjs.
// Los números vienen calculados del servidor (GET /checador/nomina/resumen y /periodos/:id/prenomina).

// Colores de la paleta ADAMIA para las gráficas (validados con dataviz/validate_palette contra #FFFFFF: separación para
// daltonismo y visión normal ≥ 15). El azul claro no llega a 3:1 contra el blanco: siempre va con leyenda, valor al
// pasar el mouse y la tabla «Ver como tabla».
export const COLORES = {
  neto: "#2563eb",
  impuestos: "#93B4F7",
  isr: "#93B4F7",
  imss: "#7C3AED",
  prestamos_otros: "#D97706",
  apagado: "#C7D7FB",
  rejilla: "#E6E8F0",
  eje: "#4b5270",
};

const NOMBRE_VISTA = { Quincenal: "Esta quincena", Semanal: "Esta semana", Catorcenal: "Esta catorcena", Mensual: "Este mes", Diario: "Este día" };
export const vistas = (periodicidad) => [
  { valor: "periodo", texto: NOMBRE_VISTA[periodicidad] ?? "Este periodo" },
  { valor: "mes", texto: "Mes" },
  { valor: "anio", texto: "Año" },
];
const ANTERIOR = { periodo: "el periodo anterior", mes: "el mes anterior", anio: "el año anterior" };

export const dinero = (v) => (v == null ? "—" : Number(v).toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0, minimumFractionDigits: 0 }));
export const dineroExacto = (v) => (v == null ? "—" : Number(v).toLocaleString("es-MX", { style: "currency", currency: "MXN" }));
// «$741 k» y «$1.2 M» para el eje y las etiquetas de las barras.
export function dineroCorto(v) {
  const n = Number(v) || 0;
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toLocaleString("es-MX", { maximumFractionDigits: 1 })} M`;
  if (Math.abs(n) >= 1e3) return `$${Math.round(n / 1e3).toLocaleString("es-MX")} k`;
  return `$${Math.round(n).toLocaleString("es-MX")}`;
}
export const personas = (n) => `${Number(n) || 0} ${Number(n) === 1 ? "persona" : "personas"}`;
const numero = (v) => Number(v).toLocaleString("es-MX", { maximumFractionDigits: 1 });

// Línea debajo del título: «Quincena del 16 al 30 de noviembre · 42 personas · Todos los departamentos».
export function descripcion(d) {
  if (!d || d.vacio) return "Aún no hay nóminas para mostrar.";
  return [d.alcance?.texto, personas(d.tarjetas?.personas), d.departamento ? `Filtrado: ${d.departamento}` : "Todos los departamentos"].filter(Boolean).join(" · ");
}

// Variación contra lo anterior: solo con dato real (el servidor manda null si no hay).
export function textoVariacion(v, vista = "periodo") {
  if (!v || !Number.isFinite(Number(v.porcentaje))) return null;
  const p = Number(v.porcentaje);
  const flecha = p > 0 ? "▲" : p < 0 ? "▼" : "=";
  return `${flecha} ${numero(Math.abs(p))} % vs. ${v.contra ?? ANTERIOR[vista]}`;
}

export function notaCosto(t) {
  if (!t) return null;
  return t.costo_base === "percepciones"
    ? "Solo percepciones: sin nómina formal no hay IMSS patronal"
    : `Percepciones ${dinero(t.percepciones)} + IMSS patronal ${dinero(t.imss_patronal)}`;
}

export function textoTimbrado(t) {
  const tim = t?.timbrado;
  if (!tim?.disponible) return { valor: "—", de: null, nota: "Timbrado sin configurar" };
  const saldo = tim.saldo?.disponibles;
  return { valor: String(tim.timbrados ?? 0), de: `de ${tim.recibos ?? 0}`, nota: `Saldo: ${saldo == null ? "—" : `${Number(saldo).toLocaleString("es-MX")} timbres`}` };
}

// Escala «bonita» de la gráfica: un máximo redondo y 4 marcas.
export function escala(valores) {
  const max = Math.max(0, ...valores.map((v) => Number(v) || 0));
  if (!max) return { max: 1, marcas: [0] };
  const paso0 = max / 4;
  const pot = 10 ** Math.floor(Math.log10(paso0));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * pot).find((p) => p >= paso0);
  const tope = paso * Math.ceil(max / paso);
  return { max: tope, marcas: Array.from({ length: Math.round(tope / paso) + 1 }, (_, i) => Math.round(i * paso * 100) / 100) };
}

// Barras de departamentos: ancho relativo al mayor (mínimo visible 2 % si tiene costo).
export function barrasDepartamentos(deptos = []) {
  const max = Math.max(0, ...deptos.map((d) => Number(d.costo) || 0));
  return deptos.map((d) => ({ ...d, ancho: max > 0 ? Math.max(Number(d.costo) > 0 ? 2 : 0, Math.round((Number(d.costo) / max) * 100)) : 0 }));
}

// Composición: segmentos con su porcentaje; los de 0 % no se dibujan pero sí se listan.
export function segmentos(composicion = []) {
  return composicion.map((c) => ({ ...c, color: COLORES[c.clave] ?? COLORES.apagado, texto: c.texto === "Neto a empleados" ? "neto a empleados" : c.texto }));
}

// «Antes de autorizar»: primero lo que bloquea, luego lo que hay que revisar, lo listo y lo informativo.
const NIVEL = {
  bloquea: { orden: 0, tono: "error" },
  revisar: { orden: 1, tono: "aviso", etiqueta: "Revisar" },
  listo: { orden: 2, tono: "exito", etiqueta: "Listo" },
  info: { orden: 3, tono: "neutro", etiqueta: "No se timbra" },
};
export function listaAvisos(antes) {
  if (!antes) return [];
  const todos = [...(antes.bloquea ?? []), ...(antes.revisar ?? []), ...(antes.listo ?? []), ...(antes.info ?? [])];
  return todos
    .map((a) => ({ ...a, tono: NIVEL[a.nivel]?.tono ?? "neutro", etiqueta: a.nivel === "bloquea" ? (a.bloquea === "timbrar" ? "Bloquea timbrar" : "Bloquea autorizar") : NIVEL[a.nivel]?.etiqueta ?? "Info" }))
    .sort((x, y) => (NIVEL[x.nivel]?.orden ?? 9) - (NIVEL[y.nivel]?.orden ?? 9));
}
export const cuentaAvisos = (antes) => ({ bloquea: antes?.bloquea?.length ?? 0, revisar: antes?.revisar?.length ?? 0 });

// A dónde llevan los botones del dashboard: al flujo de siempre (no se duplica la lógica de autorizar ni de timbrar).
export function enlaces(ref) {
  if (!ref?.id) return { prenomina: null, autorizar: null };
  return {
    prenomina: `/panel/nomina/${ref.id}`,
    autorizar: ref.estado === "autorizado" ? `/panel/nomina/${ref.id}/timbrado` : `/panel/nomina/${ref.id}?paso=autorizar`,
  };
}

// ——— Prenómina ———
export const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export const FILTROS_PRENOMINA = {
  cambios: { texto: "Cambiaron más de 15 %", es: (f) => f.cambio_grande },
  nuevas: { texto: "Personas nuevas", es: (f) => f.nuevo },
  avisos: { texto: "Con avisos", es: (f) => (f.avisos ?? []).length > 0 },
};
export function filtrarPrenomina(filas = [], { buscar = "", depto = "", filtro = "" } = {}) {
  const q = sinAcentos(buscar);
  const es = FILTROS_PRENOMINA[filtro]?.es;
  return filas.filter((f) => (!depto || f.departamento === depto) && (!es || es(f))
    && (!q || [f.nombre, f.puesto, f.departamento].some((t) => sinAcentos(t).includes(q))));
}
export function totalesDe(filas = []) {
  const s = (k) => Math.round(filas.reduce((t, f) => t + Math.round((Number(f[k]) || 0) * 100), 0)) / 100;
  return { personas: filas.length, percepciones: s("percepciones"), deducciones: s("deducciones"), isr: s("isr"), imss: s("imss"), neto: s("neto") };
}
export function textoDiferencia(f) {
  if (f.nuevo) return { texto: "Nueva", tono: "info" };
  if (f.diferencia == null) return { texto: "—", tono: null };
  const d = Number(f.diferencia);
  const signo = d > 0 ? "+" : d < 0 ? "−" : "";
  return { texto: `${signo}${dineroExacto(Math.abs(d))}`, tono: f.cambio_grande ? "aviso" : null, cambio: f.cambio };
}
export const COLUMNAS_EXCEL = [
  { header: "Empleado", key: "nombre", width: 34 }, { header: "Puesto", key: "puesto", width: 22 }, { header: "Departamento", key: "departamento", width: 20 },
  { header: "Percepciones", key: "percepciones", width: 14 }, { header: "Deducciones", key: "deducciones", width: 14 }, { header: "ISR", key: "isr", width: 12 },
  { header: "IMSS", key: "imss", width: 12 }, { header: "Neto", key: "neto", width: 14 }, { header: "Neto anterior", key: "anterior_neto", width: 14 },
  { header: "Diferencia", key: "diferencia", width: 14 }, { header: "Avisos", key: "avisos", width: 60 },
];
export const filasExcel = (filas = []) => filas.map((f) => ({
  nombre: f.nombre, puesto: f.puesto ?? "", departamento: f.departamento ?? "", percepciones: f.percepciones, deducciones: f.deducciones, isr: f.isr, imss: f.imss,
  neto: f.neto, anterior_neto: f.anterior_neto ?? "", diferencia: f.nuevo ? "Nueva" : f.diferencia ?? "", avisos: (f.avisos ?? []).join(" · "),
}));
