// «Traer personas del reloj» (16/01/2027, maqueta aprobada por el dueño): reglas y textos sin red ni React. Las usan la
// ficha del reloj (DetalleReloj.jsx: botón y estado de la lectura), «Personas del reloj» (PersonasDelReloj.jsx) y
// Empleados › «Por completar» (PorCompletar.jsx). Pruebas: node --test scripts/test-traer-reloj.mjs.
//
// Backend (hr360-checkin-backend, migrations/20270116_checador_usuarios_reloj.sql):
//   GET  /checador/dispositivos/:id/usuarios-reloj        → { migracion, reloj, senal, lectura, resumen, personas }
//   POST /checador/dispositivos/:id/usuarios-reloj/leer   → encola DATA QUERY USERINFO (409 SIN_SENAL, 503 SIN_MIGRACION)
//   POST /checador/dispositivos/:id/usuarios-reloj/crear  { pins, nombres?, departamento? } → { creados, saltados, ids }
//   GET  /checador/empleados/por-completar?empresa=       → { total, empleados: [{ …, falta: ["Puesto", …] }] }
//   GET  /checador/empleados/importar/actualizar/plantilla?id_empresa=&por_completar=1 → la plantilla de «Actualizar»

/** Cada cuánto se vuelve a preguntar mientras se espera la lista del reloj. */
export const SONDEO_MS = 4000;

/** API de las personas de un reloj ZKTeco. */
export const apiPersonasReloj = (id) => `/checador/dispositivos/${id}/usuarios-reloj`;

/** Situaciones de una persona del reloj frente a los empleados de la empresa del reloj. */
export const SITUACIONES = {
  nueva: { texto: "Nueva", tono: "info", color: "#2563eb" },
  ya_esta: { texto: "Ya está", tono: "exito", color: "#16a34a" },
  revisar: { texto: "Revisar", tono: "error", color: "#dc2626" },
};

export const FILTROS_SITUACION = [
  { id: "todas", texto: "Todas" },
  { id: "nueva", texto: "Nuevas" },
  { id: "ya_esta", texto: "Ya están" },
  { id: "revisar", texto: "Revisar" },
];

/**
 * ¿Se puede pedir la lista? { puede, motivo, texto }. Sin la migración, apagado o sin señal reciente no; mientras se
 * espera una lectura tampoco (ya va en camino).
 */
export function puedeTraer(datos) {
  // Sin respuesta (o una que no es la de este servidor): apagado sin avisos.
  if (!datos || typeof datos.migracion !== "boolean") return { puede: false, motivo: "cargando", texto: "Traer personas del reloj" };
  if (datos.migracion === false) return { puede: false, motivo: "sin_migracion", texto: "Traer personas del reloj", ayuda: "Esta función todavía no está activa. Pide a soporte de ADAMIA que la active." };
  if (datos.reloj && datos.reloj.activo === false) return { puede: false, motivo: "apagado", texto: "Traer personas del reloj", ayuda: "El reloj está apagado en ADAMIA." };
  if (!datos.senal?.conectado) return { puede: false, motivo: "sin_senal", texto: "Conecta el reloj primero", ayuda: datos.senal?.ultima ? "El reloj no se ha comunicado con ADAMIA en los últimos minutos." : "El reloj todavía no se ha comunicado con ADAMIA." };
  if (datos.lectura && datos.lectura.terminado === false) return { puede: false, motivo: "en_camino", texto: "Pidiendo la lista…" };
  return { puede: true, motivo: null, texto: datos.lectura?.estado && datos.lectura.estado !== "sin_leer" ? "Volver a leer" : "Traer personas del reloj" };
}

/**
 * Texto del estado de la lectura para la ficha y la pantalla de personas: { tono: espera | exito | aviso | error, titulo,
 * detalle } o null (nunca se ha leído).
 */
export function textoLectura(lectura, total = 0) {
  const e = lectura?.estado;
  if (!e || e === "sin_leer") return null;
  if (e === "esperando" || e === "leyendo") {
    return {
      tono: "espera",
      titulo: "Pidiendo la lista al reloj…",
      detalle: e === "leyendo"
        ? "El reloj ya recibió la petición y está mandando su lista."
        : "El reloj la manda en su siguiente conexión (normalmente menos de 1 minuto). Puedes salir de esta pantalla: la lista queda guardada aquí cuando llegue.",
    };
  }
  if (e === "lista") return { tono: "exito", titulo: total === 1 ? "Llegó la lista: 1 persona en el reloj" : `Llegó la lista: ${total} personas en el reloj`, detalle: "Revísala y crea como empleados a las que falten." };
  if (e === "sin_datos") return { tono: "aviso", titulo: "El reloj respondió, pero no mandó personas", detalle: "Puede que no tenga personas registradas o que su firmware no permita leer la lista desde ADAMIA. Avisa a soporte si sí tiene personas." };
  if (e === "sin_respuesta") return { tono: "aviso", titulo: "El reloj no respondió", detalle: "No tomó la petición en 5 minutos. Revisa que esté prendido y con internet y vuelve a leer." };
  return { tono: "error", titulo: "El reloj no pudo mandar la lista", detalle: lectura?.codigo_retorno != null ? `Respondió con el código ${lectura.codigo_retorno}. Vuelve a intentar; si se repite, avisa a soporte.` : "No confirmó la petición. Vuelve a intentar; si se repite, avisa a soporte." };
}

/** «Rostro · Huella · Tarjeta» (o «Sin registro»). */
export function textoRegistro(registro = {}) {
  const partes = [
    registro.rostro && "Rostro",
    registro.huella && "Huella",
    registro.tarjeta && "Tarjeta",
    registro.contrasena && "Contraseña",
    registro.foto && "Foto",
  ].filter(Boolean);
  return partes.length ? partes.join(" · ") : "Sin registro";
}

const sinAcentos = (s) => String(s ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Personas según el buscador (nombre del reloj, nombre propuesto, empleado o PIN) y la situación. */
export function filtrarPersonasReloj(lista = [], { buscar = "", situacion = "todas" } = {}) {
  const q = sinAcentos(buscar).trim();
  return lista.filter((p) => {
    if (situacion !== "todas" && p.situacion !== situacion) return false;
    if (!q) return true;
    return [p.pin, p.nombre_reloj, p.nombre_propuesto, p.empleado?.nombre].some((v) => sinAcentos(v).includes(q));
  });
}

/** ¿Se puede elegir para crear? «Ya está» no (ya es empleado); «Revisar» sí (se salta si su código está usado). */
export const elegible = (p) => p.situacion !== "ya_esta";

/** PIN de las «Nuevas» (para «Seleccionar las N nuevas»). */
export const pinsNuevas = (lista = []) => lista.filter((p) => p.situacion === "nueva").map((p) => p.pin);

/** Qué dice la columna «Empleado en ADAMIA». */
export function textoEmpleado(p, nombreEscrito = "") {
  if (p.situacion === "ya_esta") {
    const baja = p.empleado?.estado && p.empleado.estado !== "Activo" ? ` (${p.empleado.estado})` : "";
    return `${p.empleado?.nombre ?? "Empleado"}${baja} · código ${p.pin}`;
  }
  if (p.motivo === "nombre_distinto") return `El código ${p.pin} es de ${p.empleado?.nombre ?? "otro empleado"}: nombre distinto`;
  if (p.motivo === "sin_nombre") return nombreEscrito.trim() ? `Se crea: ${nombreEscrito.trim()}` : "El reloj no trae nombre: escríbelo al crear";
  return `Se crea: ${p.nombre_propuesto ?? ""}`;
}

/** Revisión antes de crear: { listos, sinNombre, codigoUsado } con los PIN elegidos. */
export function revisarSeleccion(lista = [], seleccion = [], nombres = {}) {
  const elegidos = new Set(seleccion);
  const r = { listos: 0, sinNombre: [], codigoUsado: 0 };
  for (const p of lista) {
    if (!elegidos.has(p.pin)) continue;
    if (p.motivo === "nombre_distinto") r.codigoUsado += 1;
    else if (p.motivo === "sin_nombre" && !String(nombres[p.pin] ?? "").trim()) r.sinNombre.push(p.pin);
    else r.listos += 1;
  }
  return r;
}

/** «31 empleados creados. 2 se saltaron (código ya usado).» */
export function resumenCreacion(r) {
  if (!r) return "";
  const n = Number(r.creados ?? 0);
  let texto = n === 1 ? "1 empleado creado." : `${n} empleados creados.`;
  const s = r.saltados ?? {};
  const motivos = [
    [Number(s.ya_usados || 0), "código ya usado", "con código ya usado"],
    [Number(s.sin_nombre || 0), "sin nombre", "sin nombre"],
    [Number(s.no_en_reloj || 0), "ya no están en la lista del reloj", "que ya no están en la lista del reloj"],
  ].filter(([k]) => k > 0);
  if (motivos.length) {
    const total = motivos.reduce((a, [k]) => a + k, 0);
    const porque = motivos.length === 1 ? motivos[0][1] : motivos.map(([k, , texto]) => `${k} ${texto}`).join(", ");
    texto += ` ${total === 1 ? "1 se saltó" : `${total} se saltaron`} (${porque}).`;
  }
  return texto;
}

/** Mensaje de un error del servidor al leer o crear. */
export function mensajeError(e, porDefecto) {
  return e?.response?.data?.error || porDefecto;
}

/** Ruta de «Personas del reloj» y de Empleados › Por completar. */
export const rutaPersonasReloj = (base, clave) => `${base}/${clave}/personas`;
export const rutaPorCompletar = (idEmpresa) => `/panel/empleados?vista=por-completar${idEmpresa ? `&empresa=${encodeURIComponent(idEmpresa)}` : ""}`;
