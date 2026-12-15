// (30/11/2026) Asistencias › Registros · «Agrupar por niveles» (pedido del dueño: «primero por año, luego empleado, luego
// tipo y así»). Funciones puras: campos que se pueden elegir, clave y etiqueta de cada fila por campo, armado del árbol
// (hasta 3 niveles), orden de los grupos, % de asistencia por grupo (porcentajeDeFilas, la misma regla del servidor) y
// aplanado del árbol para pintarlo con grupos plegados. Probado en scripts/test-agrupar-niveles.mjs.
//
// La elección se guarda como un arreglo de claves (["anio", "empleado", "tipo"]). Las vistas guardadas antes de esto
// traen un texto («departamento», «situacion»): normalizarNiveles lo convierte en un nivel.
import { porcentajeDeFilas } from "./porcentajeAsistencia.mjs";
import { estadoFila } from "./relojDia.mjs";
import { AGRUPAR_SITUACION, GRUPOS_SITUACION, estadoDeRegistro, situacionDeEstado } from "./situacionHoy.mjs";

export const MAX_NIVELES = 3;
export const ZONA_BASE = "America/Mexico_City";
export const CLAVE_GUARDADA = "adamia-asistencia-agrupar-niveles";

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

/** Campos que se pueden elegir, en el orden en que se ofrecen. `orden`: "fecha" (más reciente primero), "texto" (A→Z) o "fijo". */
export const CAMPOS_AGRUPAR = [
  { clave: "empleado", etiqueta: "Empleado", orden: "texto" },
  { clave: "dia", etiqueta: "Día", orden: "fecha" },
  { clave: "mes", etiqueta: "Mes", orden: "fecha" },
  { clave: "anio", etiqueta: "Año", orden: "fecha" },
  { clave: "anio_mes", etiqueta: "Año-Mes", orden: "fecha" },
  { clave: "unidad", etiqueta: "Unidad de negocio", orden: "texto" },
  { clave: "departamento", etiqueta: "Departamento", orden: "texto" },
  { clave: "tipo", etiqueta: "Tipo de registro", orden: "texto" },
  { clave: "estado", etiqueta: "Estado", orden: "texto" },
  // Solo con el periodo «Hoy» (situacionHoy.mjs).
  { clave: AGRUPAR_SITUACION, etiqueta: "Situación de hoy", orden: "fijo", soloHoy: true },
];
const POR_CLAVE = new Map(CAMPOS_AGRUPAR.map((c) => [c.clave, c]));
export const etiquetaCampo = (clave) => POR_CLAVE.get(clave)?.etiqueta ?? clave;
/** Campos sin porcentaje en su encabezado: por estado o situación el % sale 100 o 0 y no dice nada (igual que antes). */
export const SIN_PORCENTAJE = new Set(["estado", AGRUPAR_SITUACION]);

/** Elección guardada (texto viejo, arreglo, null…) → arreglo válido sin repetidos, máximo 3. */
export function normalizarNiveles(valor) {
  const lista = Array.isArray(valor) ? valor : typeof valor === "string" && valor ? [valor] : [];
  const vistos = new Set();
  const salida = [];
  for (const c of lista) {
    if (!POR_CLAVE.has(c) || vistos.has(c)) continue;
    vistos.add(c);
    salida.push(c);
    if (salida.length === MAX_NIVELES) break;
  }
  return salida;
}

/** Campos que todavía se pueden agregar (sin los ya elegidos; «Situación de hoy» solo con Hoy). */
export function camposDisponibles(niveles, { esHoy = false } = {}) {
  const elegidos = new Set(niveles ?? []);
  return CAMPOS_AGRUPAR.filter((c) => !elegidos.has(c.clave) && (!c.soloHoy || esHoy));
}

// —— Edición de la lista de niveles (devuelven un arreglo nuevo) ——
export const agregarNivel = (niveles, clave) => normalizarNiveles([...(niveles ?? []), clave]);
export const quitarNivel = (niveles, i) => (niveles ?? []).filter((_, j) => j !== i);
export function moverNivel(niveles, i, paso) {
  const lista = [...(niveles ?? [])];
  const j = i + paso;
  if (i < 0 || i >= lista.length || j < 0 || j >= lista.length) return lista;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  return lista;
}

// —— Elección por defecto según el periodo (misma idea que situacionHoy.agruparEfectivo, ahora con niveles) ——
// `eleccion`: undefined = no ha elegido; null = «Sin agrupar»; arreglo = niveles.
/** Niveles que se aplican: con Hoy y sin elección, «Situación de hoy»; fuera de Hoy se quita «Situación de hoy». */
export function nivelesEfectivos(eleccion, esHoy) {
  if (eleccion === undefined) return esHoy ? [AGRUPAR_SITUACION] : [];
  const niveles = normalizarNiveles(eleccion);
  return esHoy ? niveles : niveles.filter((c) => c !== AGRUPAR_SITUACION);
}
/** Al entrar o salir de Hoy: «Sin agrupar» y «Situación de hoy» sola vuelven al valor por defecto; lo demás se conserva. */
export function eleccionNivelesAlCambiarPeriodo(eleccion) {
  if (eleccion == null) return undefined;
  const niveles = normalizarNiveles(eleccion);
  return niveles.length === 0 || (niveles.length === 1 && niveles[0] === AGRUPAR_SITUACION) ? undefined : niveles;
}
/** Lo que se recuerda en el navegador: sin «Situación de hoy» (depende del día); [] = nada que recordar. */
export const nivelesParaRecordar = (niveles) => normalizarNiveles(niveles).filter((c) => c !== AGRUPAR_SITUACION);

// —— Fecha de la fila ——
const formatoDia = new Map();
/** Fecha de la fila (YYYY-MM-DD). «2026-11-23» o «2026-11-23 00:00:00» se toman tal cual; un ISO con hora (la base lo
 *  manda así a veces) se pasa a la hora de CDMX, como hace la columna Fecha (dayjs.tz(fecha, America/Mexico_City)). */
export function fechaDeFila(fila, zona = ZONA_BASE) {
  const v = fila?.fecha;
  if (v == null || v === "") return null;
  const texto = String(v);
  if (/^\d{4}-\d{2}-\d{2}(?:[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)?$/.test(texto)) return texto.slice(0, 10);
  const d = new Date(texto);
  if (Number.isNaN(d.getTime())) return null;
  if (!formatoDia.has(zona)) formatoDia.set(zona, new Intl.DateTimeFormat("en-CA", { timeZone: zona, year: "numeric", month: "2-digit", day: "2-digit" }));
  return formatoDia.get(zona).format(d);
}

const nombreCompleto = (f) => [f?.nombre, f?.apellido_paterno, f?.apellido_materno].filter(Boolean).join(" ").trim();
const SIN_FECHA = { clave: "~sin-fecha", etiqueta: "Sin fecha", vacio: true };

/** Fila + campo → { clave, etiqueta, vacio } (vacio = «Sin …», va al final). ctx: { zona, ahoraMs, cache } para «Situación de hoy». */
export function grupoDeFila(fila, campo, ctx = {}) {
  switch (campo) {
    case "empleado": {
      const nombre = nombreCompleto(fila);
      const id = fila?.id_empleado ?? null;
      if (!nombre && id == null) return { clave: "~sin-empleado", etiqueta: "Sin nombre", vacio: true };
      return { clave: id != null ? `id:${id}` : `n:${nombre}`, etiqueta: nombre || `Empleado ${id}` };
    }
    case "dia": {
      const f = fechaDeFila(fila);
      if (!f) return SIN_FECHA;
      const [a, m, d] = f.split("-").map(Number);
      const semana = DIAS[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
      return { clave: f, etiqueta: `${semana} ${d} de ${MESES[m - 1].toLowerCase()} de ${a}` };
    }
    case "mes":
    case "anio_mes": {
      const f = fechaDeFila(fila);
      if (!f) return SIN_FECHA;
      const [a, m] = f.split("-").map(Number);
      return { clave: f.slice(0, 7), etiqueta: campo === "mes" ? `${MESES[m - 1]} ${a}` : `${a} · ${MESES[m - 1]}` };
    }
    case "anio": {
      const f = fechaDeFila(fila);
      if (!f) return SIN_FECHA;
      return { clave: f.slice(0, 4), etiqueta: f.slice(0, 4) };
    }
    case "unidad": {
      const u = fila?.unidad_negocio || fila?.sucursal || fila?.empresa_nombre;
      return u ? { clave: u, etiqueta: u } : { clave: "~sin-unidad", etiqueta: "Sin unidad", vacio: true };
    }
    case "departamento":
      return fila?.departamento ? { clave: fila.departamento, etiqueta: fila.departamento } : { clave: "~sin-depto", etiqueta: "Sin departamento", vacio: true };
    case "tipo":
      return fila?.tipo_registro_nombre ? { clave: fila.tipo_registro_nombre, etiqueta: fila.tipo_registro_nombre } : { clave: "~sin-tipo", etiqueta: "Sin tipo", vacio: true };
    case "estado": {
      const t = estadoFila(fila).texto;
      return t && t !== "—" ? { clave: t, etiqueta: t } : { clave: "~sin-estado", etiqueta: "Sin estado", vacio: true };
    }
    case AGRUPAR_SITUACION: {
      const cache = ctx.cache ?? (ctx.cache = new Map());
      const clave = situacionDeEstado(estadoDeRegistro(fila, ctx.zona || ZONA_BASE, ctx.ahoraMs ?? Date.now(), cache));
      return { clave, etiqueta: GRUPOS_SITUACION.find((g) => g.clave === clave)?.titulo ?? clave };
    }
    default:
      return { clave: "~", etiqueta: "Sin grupo", vacio: true };
  }
}

const ORDEN_SITUACION = new Map(GRUPOS_SITUACION.map((g, i) => [g.clave, i]));
const comparador = new Intl.Collator("es", { sensitivity: "base", numeric: true });
/** Orden de los grupos de un campo: fechas cronológico (desc por omisión, como la tabla), textos A→Z, «Sin …» al final. */
export function compararGrupos(campo, a, b, { ordenFechas = "desc" } = {}) {
  if (Boolean(a.vacio) !== Boolean(b.vacio)) return a.vacio ? 1 : -1;
  const def = POR_CLAVE.get(campo);
  if (def?.orden === "fecha") return ordenFechas === "asc" ? a.clave.localeCompare(b.clave) : b.clave.localeCompare(a.clave);
  if (def?.orden === "fijo") return (ORDEN_SITUACION.get(a.clave) ?? 99) - (ORDEN_SITUACION.get(b.clave) ?? 99);
  return comparador.compare(a.etiqueta, b.etiqueta) || a.clave.localeCompare(b.clave);
}

/**
 * Filas + niveles → árbol: [{ ruta, nivel, campo, clave, etiqueta, filas, total, porcentaje, hijos }]. `ruta` es única
 * («anio=2026/empleado=id%3A7») y sirve para plegar. Dentro del último nivel las filas conservan el orden en que llegaron.
 * opciones: { ordenFechas: "desc" | "asc", zona, ahoraMs } (zona y ahora solo para «Situación de hoy»).
 */
export function armarArbol(filas, niveles, opciones = {}) {
  const lista = normalizarNiveles(niveles);
  if (!lista.length) return [];
  const ctx = { zona: opciones.zona, ahoraMs: opciones.ahoraMs, cache: new Map() };
  const armar = (subconjunto, nivel, rutaPadre) => {
    const campo = lista[nivel];
    const grupos = new Map();
    for (const fila of subconjunto) {
      const g = grupoDeFila(fila, campo, ctx);
      if (!grupos.has(g.clave)) grupos.set(g.clave, { ...g, filas: [] });
      grupos.get(g.clave).filas.push(fila);
    }
    return [...grupos.values()]
      .sort((a, b) => compararGrupos(campo, a, b, opciones))
      .map((g) => {
        const ruta = `${rutaPadre ? `${rutaPadre}/` : ""}${campo}=${encodeURIComponent(g.clave)}`;
        const { porcentaje } = porcentajeDeFilas(g.filas);
        return {
          ruta, nivel, campo, clave: g.clave, etiqueta: g.etiqueta, filas: g.filas, total: g.filas.length, porcentaje,
          hijos: nivel + 1 < lista.length ? armar(g.filas, nivel + 1, ruta) : null,
        };
      });
  };
  return armar(filas ?? [], 0, "");
}

// (30/11/2026) Colores del Monitor: grupo de «Situación de hoy» → grupo de la Tabla del Monitor (GRUPOS_TABLA de
// vistasMonitor.mjs, misma correspondencia que su DE_MONITOR: comida → En jornada, no laboran → Con permiso / descanso).
// Con ese grupo se pinta el punto del encabezado y el círculo de iniciales (PUNTO_GRUPO / TONO_GRUPO de monitor/comunes.jsx).
export const GRUPO_MONITOR_DE_SITUACION = {
  atencion: "atencion", comida: "jornada", trabajando: "jornada", por_entrar: "proximos", salieron: "salieron", no_laboran: "permiso",
};

/**
 * Árbol + rutas plegadas → renglones a pintar: { tipo: "grupo", grupo, plegado, grupoMonitor } y
 * { tipo: "fila", fila, nivel, grupoMonitor }. `grupoMonitor` (clave del Monitor o null) sale del nivel «Situación de
 * hoy» si está entre los niveles: el encabezado de ese nivel lleva su punto y las filas de adentro su color; con otros
 * campos (Año, Empleado…) es null y el círculo va en gris neutro.
 */
export function aplanarArbol(arbol, plegados = new Set()) {
  const salida = [];
  const recorrer = (grupos, deArriba) => {
    for (const g of grupos) {
      const propio = g.campo === AGRUPAR_SITUACION ? GRUPO_MONITOR_DE_SITUACION[g.clave] ?? null : null;
      const grupoMonitor = propio ?? deArriba;
      const plegado = plegados.has(g.ruta);
      salida.push({ tipo: "grupo", grupo: g, plegado, grupoMonitor: propio });
      if (plegado) continue;
      if (g.hijos) recorrer(g.hijos, grupoMonitor);
      else for (const fila of g.filas) salida.push({ tipo: "fila", fila, nivel: g.nivel + 1, grupoMonitor });
    }
  };
  recorrer(arbol ?? [], null);
  return salida;
}

/** Rutas de todos los grupos de un nivel (0 = el primero): plegarlas deja ver hasta ese nivel. */
export function rutasDelNivel(arbol, nivel) {
  const rutas = new Set();
  const recorrer = (grupos) => {
    for (const g of grupos) {
      if (g.nivel === nivel) rutas.add(g.ruta);
      else if (g.hijos && g.nivel < nivel) recorrer(g.hijos);
    }
  };
  recorrer(arbol ?? []);
  return rutas;
}

/** «3 registros» / «1 registro». */
export const textoRegistros = (n) => `${n} registro${n === 1 ? "" : "s"}`;
/** Texto del % del grupo: «92% asistencia» o «Sin días laborables» (null: nadie tenía que venir). */
export const textoPorcentaje = (porcentaje) => (porcentaje == null ? "Sin días laborables" : `${porcentaje}% asistencia`);
