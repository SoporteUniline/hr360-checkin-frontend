// Organigrama (OT-005 · R1, 18/12/2026) — reglas puras para armar los árboles en el navegador. Sin React ni red:
// las prueba scripts/test-organigrama.mjs. Todo sale del jefe inmediato (D-008): por persona, por puesto y por
// departamento son tres formas de leer la MISMA cadena de jefes, así nunca se contradicen.

export const PALETA = ["#1e3a8a", "#0d9488", "#db2777", "#ea580c", "#7c3aed", "#2563eb", "#16a34a", "#b45309", "#0891b2", "#be123c"];
export const SIN_DEPARTAMENTO = "Sin departamento";
export const SIN_PUESTO = "Sin puesto";
export const SIN_UNIDAD = "Sin unidad";

// Color estable por nombre (mismo orden del catálogo → mismo color en cada visita).
export function colores(nombres = []) {
  const unicos = [...new Set(nombres.filter(Boolean))];
  return new Map(unicos.map((n, i) => [n, PALETA[i % PALETA.length]]));
}

export const iniciales = (nombre = "") =>
  String(nombre).trim().split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";

const sinAcentos = (t) => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
export const coincide = (busqueda, ...textos) => {
  const q = sinAcentos(busqueda);
  return Boolean(q) && textos.some((t) => sinAcentos(t).includes(q));
};
const porNombre = (a, b) => String(a.nombre ?? "").localeCompare(String(b.nombre ?? ""), "es");

// Personas que están en un círculo de jefes (datos viejos: A → B → A). Se marca en lugar de colgarse.
export function enCirculo(personas) {
  const jefe = new Map(personas.map((p) => [p.id, p.jefe ?? null]));
  const dentro = new Set();
  for (const p of personas) {
    const camino = [];
    const posicion = new Map();
    let actual = p.id;
    while (actual != null && jefe.has(actual) && !posicion.has(actual) && !dentro.has(actual)) {
      posicion.set(actual, camino.length);
      camino.push(actual);
      actual = jefe.get(actual);
    }
    if (actual != null && posicion.has(actual)) camino.slice(posicion.get(actual)).forEach((id) => dentro.add(id));
  }
  return dentro;
}

/**
 * Árbol por persona. `personas`: [{ id, nombre, puesto, departamento, unidad, foto, jefe }] (activos de la empresa).
 * Con `unidad`, solo esa unidad; quien reporta a alguien de otra unidad queda arriba con aviso «otra_unidad».
 * Nodo: { persona, hijos, aviso: null | "sin_jefe_activo" | "otra_unidad" | "circulo", jefeExterno }.
 */
export function arbolPersonas(personas = [], { unidad = "" } = {}) {
  const porId = new Map(personas.map((p) => [p.id, p]));
  const circulo = enCirculo(personas);
  // En cada círculo, el de id menor queda arriba con aviso: rompe el ciclo y RH ve a quién revisar.
  const cabezasCirculo = new Set();
  for (const id of circulo) {
    let menor = id;
    let actual = porId.get(id).jefe;
    while (actual !== id) {
      menor = Math.min(menor, actual);
      actual = porId.get(actual).jefe;
    }
    cabezasCirculo.add(menor);
  }
  const visibles = personas.filter((p) => !unidad || (p.unidad || SIN_UNIDAD) === unidad);
  const enVista = new Set(visibles.map((p) => p.id));
  const nodos = new Map(visibles.map((p) => [p.id, { persona: p, hijos: [], aviso: null, jefeExterno: null }]));
  const raices = [];
  for (const p of visibles) {
    const nodo = nodos.get(p.id);
    if (cabezasCirculo.has(p.id)) nodo.aviso = "circulo";
    else if (p.jefe == null) nodo.aviso = null;
    else if (!porId.has(p.jefe)) nodo.aviso = "sin_jefe_activo";
    else if (!enVista.has(p.jefe)) Object.assign(nodo, { aviso: "otra_unidad", jefeExterno: porId.get(p.jefe) });
    if (nodo.aviso || p.jefe == null) raices.push(nodo);
    else nodos.get(p.jefe).hijos.push(nodo);
  }
  const ordenar = (lista) => lista.sort((a, b) => porNombre(a.persona, b.persona)).forEach((n) => ordenar(n.hijos));
  ordenar(raices);
  // Primero las raíces sin aviso (la cabeza de la empresa), luego las marcadas.
  return raices.sort((a, b) => Number(Boolean(a.aviso)) - Number(Boolean(b.aviso)));
}

export const contar = (nodo) => nodo.hijos.reduce((n, h) => n + 1 + contar(h), 0);

const clavePuesto = (t) => sinAcentos(t || SIN_PUESTO);
const masComun = (lista) => {
  const veces = new Map();
  for (const x of lista) veces.set(x, (veces.get(x) ?? 0) + 1);
  return [...veces.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
};

/**
 * Árbol por puesto: agrupa a quienes tienen el mismo puesto bajo el mismo puesto jefe. Las vacantes abiertas se
 * cuelgan del primer lugar (el más alto) donde existe su puesto; si su puesto aún no existe, van a `vacantesSueltas`.
 * Nodo: { clave, puesto, gente, vacantes, departamento, hijos }.
 */
export function arbolPuestos(personas = [], vacantes = [], { unidad = "", conVacantes = true } = {}) {
  const grupos = new Map();
  const raices = [];
  const recorrer = (nodo, padre) => {
    const p = nodo.persona;
    const clave = `${padre ? `${padre.clave}>` : ""}${clavePuesto(p.puesto)}`;
    let grupo = grupos.get(clave);
    if (!grupo) {
      grupo = { clave, puesto: p.puesto || SIN_PUESTO, gente: [], vacantes: [], departamento: null, hijos: [], _deptos: [] };
      grupos.set(clave, grupo);
      (padre ? padre.hijos : raices).push(grupo);
    }
    grupo.gente.push(p);
    grupo._deptos.push(p.departamento || SIN_DEPARTAMENTO);
    nodo.hijos.forEach((h) => recorrer(h, grupo));
  };
  arbolPersonas(personas, { unidad }).forEach((n) => recorrer(n, null));
  const vacantesSueltas = [];
  if (conVacantes) {
    const porAltura = [];
    const juntar = (lista, nivel) => lista.forEach((g) => { porAltura.push([nivel, g]); juntar(g.hijos, nivel + 1); });
    juntar(raices, 0);
    porAltura.sort((a, b) => a[0] - b[0]);
    for (const v of vacantes.filter((x) => !unidad || x.unidad === unidad)) {
      const lugar = porAltura.find(([, g]) => clavePuesto(g.puesto) === clavePuesto(v.puesto));
      if (lugar) lugar[1].vacantes.push(v);
      else vacantesSueltas.push(v);
    }
  }
  for (const g of grupos.values()) {
    g.departamento = masComun(g._deptos);
    delete g._deptos;
  }
  return { raices, vacantesSueltas };
}

/**
 * Árbol por departamento: responsables = quienes del departamento no le reportan a alguien del mismo departamento.
 * El departamento cuelga del departamento del jefe de su primer responsable. Nodo:
 * { departamento, responsables, gente, hijos }.
 */
export function arbolDepartamentos(personas = [], { unidad = "" } = {}) {
  const info = new Map();
  const padreDe = new Map();
  const recorrer = (nodo, padre, nivel) => {
    const p = nodo.persona;
    const d = p.departamento || SIN_DEPARTAMENTO;
    if (!info.has(d)) info.set(d, { departamento: d, responsables: [], gente: [], hijos: [], _nivel: Infinity, _padre: null });
    const i = info.get(d);
    i.gente.push(p);
    const dPadre = padre ? (padre.departamento || SIN_DEPARTAMENTO) : null;
    if (dPadre !== d) {
      i.responsables.push(p);
      if (nivel < i._nivel) Object.assign(i, { _nivel: nivel, _padre: dPadre });
    }
    nodo.hijos.forEach((h) => recorrer(h, p, nivel + 1));
  };
  arbolPersonas(personas, { unidad }).forEach((n) => recorrer(n, null, 0));
  for (const i of info.values()) padreDe.set(i.departamento, i._padre);
  // Un departamento no puede colgar de sí mismo por un rodeo (Ops → Dir → Ops): sube y, si vuelve, queda arriba.
  const subeASiMismo = (d) => {
    const vistos = new Set();
    let actual = padreDe.get(d);
    while (actual != null && !vistos.has(actual)) {
      if (actual === d) return true;
      vistos.add(actual);
      actual = padreDe.get(actual);
    }
    return false;
  };
  const raices = [];
  const lista = [...info.values()].sort((a, b) => a._nivel - b._nivel || a.departamento.localeCompare(b.departamento, "es"));
  for (const i of lista) {
    if (i._padre != null && subeASiMismo(i.departamento)) i._padre = null;
    padreDe.set(i.departamento, i._padre);
  }
  for (const i of lista) {
    if (i._padre == null || !info.has(i._padre)) raices.push(i);
    else info.get(i._padre).hijos.push(i);
  }
  for (const i of info.values()) { delete i._nivel; delete i._padre; }
  return raices;
}

// Claves de los nodos a plegar al abrir: con mucha gente se muestra hasta el nivel `hasta` (lo demás con «+N»).
export function plegadosIniciales(raices, claveDe, { total = 0, umbral = 60, hasta = 2 } = {}) {
  const plegados = new Set();
  if (total <= umbral) return plegados;
  const bajar = (lista, nivel) => lista.forEach((n) => {
    if (nivel >= hasta && n.hijos.length) plegados.add(claveDe(n));
    else bajar(n.hijos, nivel + 1);
  });
  bajar(raices, 0);
  return plegados;
}

// Claves de los antepasados de los nodos que coinciden con la búsqueda (para desplegarlos y que se vean).
export function rutaHasta(raices, claveDe, esta) {
  const abrir = new Set();
  const bajar = (n, camino) => {
    let hay = esta(n);
    for (const h of n.hijos) if (bajar(h, [...camino, claveDe(n)])) hay = true;
    if (hay) camino.forEach((c) => abrir.add(c));
    return hay;
  };
  raices.forEach((n) => bajar(n, []));
  return abrir;
}

// ¿Poner a `idJefe` como jefe de `idPersona` forma un círculo? (misma regla que el servidor; aquí solo para avisar
// antes de pedir la confirmación).
export function formaCirculo(personas, idPersona, idJefe) {
  if (idJefe == null) return false;
  const jefe = new Map(personas.map((p) => [p.id, p.jefe ?? null]));
  const vistos = new Set();
  let actual = idJefe;
  while (actual != null && !vistos.has(actual)) {
    if (actual === idPersona) return true;
    vistos.add(actual);
    actual = jefe.get(actual) ?? null;
  }
  return false;
}
