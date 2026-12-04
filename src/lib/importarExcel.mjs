// Importar desde Excel (04/12/2026, maqueta aprobada por el dueño): piezas puras de /panel/empleados/importar.
// Convierten la respuesta de la revisión del servidor (empleados nuevos, actualizar empleados o saldos de vacaciones)
// en renglones para la tabla de revisión: estado (ok / aviso / error), mensajes y la celda con el problema.
// Se prueban sin navegador: scripts/test-importar-excel.mjs.

const BASE = "/checador/empleados/importar";

/** Los tres tipos de importación, con sus rutas en el servidor y lo que dice la pantalla. */
export const TIPOS = {
  nuevos: {
    titulo: "Empleados nuevos",
    ayuda: "Alta con horario, sueldo y fotos",
    plantilla: `${BASE}/plantilla`,
    validar: `${BASE}/validar`,
    importar: BASE,
    errores: `${BASE}/errores`,
    nombrePlantilla: "plantilla_importacion_empleados_adamia.xlsx",
    nombreErrores: "empleados_filas_con_error.xlsx",
    paso1: "Trae tus puestos, departamentos, sucursales y turnos en listas.",
    paso2: "El Excel lleno y, si quieres, un ZIP con fotos.",
    fotos: true,
    columnas: [
      { key: "fila", titulo: "Fila" },
      { key: "nombre", titulo: "Nombre" },
      { key: "correo", titulo: "Correo" },
      { key: "puesto", titulo: "Puesto" },
      { key: "horario", titulo: "Horario" },
      { key: "sueldo", titulo: "Sueldo" },
    ],
    hoja: { nombre: "Plantilla-empleados", hojas: ["Instrucciones", "Empleados", "Catálogos"], encabezados: ["Nombre", "Correo", "Puesto ▾"], ejemplo: ["Juan", "juan@empresa.com", "Cajero"] },
    consejos: [
      "Puesto y turno se eligen de una lista con los de tu empresa: no hay que escribirlos.",
      "Las fechas van como 04/03/2024 y las horas como 09:00.",
      "Las 2 filas grises son de ejemplo: bórralas o se ignoran solas.",
    ],
  },
  actualizar: {
    titulo: "Actualizar empleados",
    ayuda: "Cambia sueldo, puesto u horario de muchos",
    plantilla: `${BASE}/actualizar/plantilla`,
    validar: `${BASE}/actualizar/validar`,
    importar: `${BASE}/actualizar`,
    errores: `${BASE}/actualizar/errores`,
    nombrePlantilla: "plantilla_actualizar_empleados_adamia.xlsx",
    nombreErrores: "actualizar_empleados_filas_con_error.xlsx",
    paso1: "Sale con tus empleados actuales ya llenos. Solo cambia lo que quieras.",
    paso2: "El Excel con los cambios. Lo que dejes igual no se toca.",
    fotos: false,
    columnas: [
      { key: "fila", titulo: "Fila" },
      { key: "empleado", titulo: "Empleado" },
      { key: "campo", titulo: "Campo" },
      { key: "antes", titulo: "Antes" },
      { key: "despues", titulo: "Después" },
    ],
    hoja: { nombre: "Plantilla-actualizar", hojas: ["Instrucciones", "Empleados", "Listas"], encabezados: ["ID 🔒", "Nombre 🔒", "Sueldo"], ejemplo: ["15", "Ana López", "9800"] },
    consejos: [
      "El ID ADAMIA identifica a cada persona: esa columna no se cambia.",
      "Deja igual lo que no quieras cambiar; una celda vacía tampoco borra nada.",
      "Antes de guardar ves «antes → después» de cada cambio. Se guarda igual que al editar la ficha.",
    ],
  },
  vacaciones: {
    titulo: "Saldos de vacaciones",
    ayuda: "Días que ya tomaron en su periodo",
    plantilla: `${BASE}/vacaciones/plantilla`,
    validar: `${BASE}/vacaciones/validar`,
    importar: `${BASE}/vacaciones`,
    errores: `${BASE}/vacaciones/errores`,
    nombrePlantilla: "plantilla_saldos_vacaciones_adamia.xlsx",
    nombreErrores: "saldos_vacaciones_filas_con_error.xlsx",
    paso1: "Sale con tus empleados, su antigüedad y sus días del periodo ya llenos.",
    paso2: "El Excel con los días que ya tomó cada quien.",
    fotos: false,
    columnas: [
      { key: "fila", titulo: "Fila" },
      { key: "empleado", titulo: "Empleado" },
      { key: "antiguedad", titulo: "Antigüedad" },
      { key: "dias", titulo: "Días del periodo" },
      { key: "tomados", titulo: "Ya tomados" },
      { key: "guarda", titulo: "Se guarda" },
      { key: "saldo", titulo: "Saldo" },
    ],
    hoja: { nombre: "Plantilla-vacaciones", hojas: ["Instrucciones", "Saldos", "Ley"], encabezados: ["ID 🔒", "Empleado 🔒", "Ya tomados"], ejemplo: ["15", "Ana López", "4"] },
    consejos: [
      "Los días del periodo salen de la antigüedad (vacaciones dignas, art. 76) o de la tabla de tu empresa si da más.",
      "Escribe el TOTAL de días que ya tomó en su periodo actual; solo se guarda la diferencia con lo que ADAMIA ya tiene.",
      "Se guarda como ajuste: el historial de vacaciones no se borra y subir el mismo archivo dos veces no carga nada de más.",
    ],
  },
};

export const FILTROS = [
  { id: "todas", texto: "Todas" },
  { id: "error", texto: "Con error" },
  { id: "aviso", texto: "Con aviso" },
  { id: "ok", texto: "Listas" },
];

const pesos = (v) => {
  const n = Number(String(v ?? "").replace(/[$,\s]/g, ""));
  return String(v ?? "").trim() === "" || !Number.isFinite(n) ? String(v ?? "") : `$${n.toLocaleString("es-MX", { maximumFractionDigits: 2 })}`;
};
const vacio = (v) => (v === null || v === undefined || String(v).trim() === "" ? "—" : String(v));

// Columna del archivo → columna de la tabla de revisión (para marcar la celda con el problema).
const CELDA_NUEVOS = {
  nombre: "nombre", apellido_paterno: "nombre", apellido_materno: "nombre",
  correo: "correo", puesto: "puesto",
  turno: "horario", dias_trabajo: "horario", hora_entrada: "horario", hora_salida: "horario",
  sueldo: "sueldo", porcentaje: "sueldo", forma_pago: "sueldo", periodo_pago: "sueldo",
};

/** Renglones de la revisión de empleados nuevos (uno por fila del Excel). */
export function lineasNuevos(respuesta) {
  return (respuesta?.filas ?? []).map((f) => {
    const d = f.datos ?? {};
    const sueldo = d.sueldo ? `${pesos(d.sueldo)}${d.periodo_pago ? ` ${d.periodo_pago.toLowerCase()}` : ""}` : d.forma_pago || "";
    return {
      clave: `n-${f.fila}`,
      fila: f.fila,
      estado: f.estado,
      mensajes: f.mensajes ?? [],
      celdas: { fila: f.fila, nombre: vacio(d.nombre), correo: vacio(d.correo), puesto: vacio(d.puesto), horario: vacio(d.horario), sueldo: vacio(sueldo) },
      mal: new Set((f.mensajes ?? []).filter((m) => m.tipo === "error").map((m) => CELDA_NUEVOS[m.columna]).filter(Boolean)),
    };
  });
}

const valorCampo = (campo, v) => (["sueldo"].includes(campo) && String(v ?? "").trim() !== "" ? pesos(v) : vacio(v));

/**
 * Renglones de «Actualizar empleados»: uno por CELDA cambiada («antes → después»). Una persona sin cambios pero con
 * error o aviso sale en un renglón. Los mensajes van en el renglón de su campo (si no, en el primero de la persona).
 * Una persona con error no se aplica completa: todos sus renglones salen en rojo.
 */
export function lineasActualizar(respuesta) {
  const lineas = [];
  for (const f of respuesta?.filas ?? []) {
    if (f.estado === "sin_cambios" && !(f.mensajes ?? []).length) continue;
    const estado = f.estado === "sin_cambios" ? "aviso" : f.estado;
    const cambios = f.cambios?.length ? f.cambios : [{ campo: null, etiqueta: "—", antes: "", despues: "" }];
    const mensajes = f.mensajes ?? [];
    const campos = new Set(cambios.map((c) => c.campo));
    // «Días Laborales», horas y turno se muestran juntos; el mensaje de una hora va en la fila de su campo si existe.
    const suyos = (c, i) => mensajes.filter((m) => m.columna === c.campo || (i === 0 && !campos.has(m.columna)));
    cambios.forEach((c, i) => {
      const propios = suyos(c, i);
      lineas.push({
        clave: `a-${f.fila}-${c.campo ?? "x"}`,
        fila: f.fila,
        estado,
        mensajes: propios,
        celdas: { fila: f.fila, empleado: f.nombre || `(ID ${f.id_empleado || "—"})`, campo: c.etiqueta, antes: valorCampo(c.campo, c.antes), despues: valorCampo(c.campo, c.despues) },
        mal: new Set([
          ...(propios.some((m) => m.tipo === "error" && m.columna === "id_empleado") ? ["empleado"] : []),
          ...(propios.some((m) => m.tipo === "error" && m.columna === c.campo && c.campo) ? ["despues"] : []),
          ...(propios.some((m) => m.tipo === "error" && !c.campo && m.columna !== "id_empleado") ? ["campo"] : []),
        ]),
      });
    });
  }
  return lineas;
}

const dias = (n) => `${n} día${Math.abs(n) === 1 ? "" : "s"}`;

/** Renglones de «Saldos de vacaciones» (uno por persona). */
export function lineasVacaciones(respuesta) {
  return (respuesta?.filas ?? []).map((f) => {
    const guarda = f.estado === "error" ? "—" : f.diferencia ? `${f.diferencia > 0 ? "+" : "−"}${dias(Math.abs(f.diferencia))} tomados` : "Sin cambio";
    const mensajes = f.mensajes ?? [];
    const malo = (col) => mensajes.some((m) => m.tipo === "error" && m.columna === col);
    return {
      clave: `v-${f.fila}`,
      fila: f.fila,
      estado: f.estado === "sin_cambios" ? (mensajes.length ? "aviso" : "ok") : f.estado,
      mensajes,
      celdas: {
        fila: f.fila,
        empleado: f.nombre || `(ID ${f.id_empleado || "—"})`,
        antiguedad: vacio(f.antiguedad),
        dias: f.dias_periodo ?? "—",
        tomados: f.tomados ?? (f.valores?.tomados || "—"),
        guarda,
        saldo: f.saldo === null || f.saldo === undefined ? "—" : String(f.saldo).replace("-", "−"),
      },
      mal: new Set([...(malo("tomados") ? ["tomados"] : []), ...(malo("id_empleado") ? ["empleado"] : []), ...(malo("fecha_ingreso") || malo("antiguedad") ? ["antiguedad"] : [])]),
    };
  });
}

export const lineasDe = (tipo, respuesta) => (tipo === "nuevos" ? lineasNuevos : tipo === "actualizar" ? lineasActualizar : lineasVacaciones)(respuesta);

/** Renglones del filtro elegido («todas», «error», «aviso» u «ok»). */
export const filtrar = (lineas, filtro) => (filtro === "todas" ? lineas : lineas.filter((l) => l.estado === filtro));

/**
 * Conteo por FILA del Excel (no por renglón de la tabla): { ok, aviso, error, total, importables, sinCambios }.
 * importables = las que se guardan al confirmar (listas y con aviso; en actualizar y vacaciones, solo las que cambian).
 */
export function conteo(tipo, respuesta) {
  const filas = respuesta?.filas ?? [];
  const c = { ok: 0, aviso: 0, error: 0, sinCambios: 0, total: filas.length };
  for (const f of filas) {
    if (f.estado === "sin_cambios") c.sinCambios += 1;
    else c[f.estado] = (c[f.estado] ?? 0) + 1;
  }
  c.importables = c.ok + c.aviso;
  if (tipo === "nuevos") c.sinCambios = 0;
  return c;
}

/** Texto del botón principal según el tipo y cuántas filas se guardan. */
export function textoImportar(tipo, n) {
  if (tipo === "actualizar") return n === 1 ? "Guardar cambios de 1 empleado" : `Guardar cambios de ${n} empleados`;
  if (tipo === "vacaciones") return n === 1 ? "Guardar 1 saldo" : `Guardar ${n} saldos`;
  return n === 1 ? "Importar 1 fila" : `Importar ${n} filas`;
}

/** Resumen del resultado (la franja verde de «Listo»). */
export function textoResultado(tipo, r) {
  if (!r) return "";
  if (tipo === "nuevos") {
    const quedan = r.omitidos ?? 0;
    return `Listo: se guardaron ${r.insertados ?? 0} de ${r.totalFilas ?? 0} filas.${quedan ? ` Quedan ${quedan} con error para corregir.` : ""}`;
  }
  const quien = tipo === "actualizar" ? "empleados actualizados" : "saldos guardados";
  return `Listo: ${r.aplicados ?? 0} ${quien}.${r.conError ? ` Quedan ${r.conError} con error para corregir.` : ""}${r.sinCambios ? ` ${r.sinCambios} sin cambios.` : ""}`;
}

/** Errores del resultado como [{ fila, texto }] (para la lista debajo de «Listo»). */
export function erroresResultado(tipo, r) {
  if (!r) return [];
  if (tipo === "nuevos") return (r.errores ?? []).map((e) => ({ fila: e.fila, texto: e.motivo }));
  return (r.filas ?? []).filter((f) => f.estado === "error").map((f) => ({ fila: f.fila, texto: `${f.nombre ? `${f.nombre}: ` : ""}${f.mensaje}` }));
}
