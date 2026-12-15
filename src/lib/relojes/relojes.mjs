// Relojes checadores de la empresa (01/12/2026): reglas y textos sin red ni React. Las usan la pantalla de la empresa
// (Ajustes › Relojes checadores, /panel/integraciones/relojes), el asistente «Agregar reloj» y Dashboard › Checadores.
// Pruebas: node --test scripts/test-relojes.mjs.
//
// Backend (hr360-checkin-backend):
//   ZKTeco    /checador/dispositivos       (tabla checadores; las checadas llegan por ADMS a /iclock con su número de serie;
//                                           último evento y resultado salen de adms_log)
//   Hikvision /hikvision/dispositivos      (tabla hikvision_checadores; las checadas llegan por «HTTP Listening» a
//                                           /hikvision/events con usuario y contraseña del reloj; último evento y su
//                                           resultado salen de hikcentral_eventos)
// Los dos validan la empresa contra la sesión (el Admin de ADAMIA, cualquiera).

export const MARCAS = {
  zkteco: {
    clave: "zkteco",
    nombre: "ZKTeco",
    api: "/checador/dispositivos",
    pista: "Trae el logo ZKTeco al frente o en la etiqueta de atrás (por ejemplo SpeedFace, MB, iFace o K40). Su menú tiene «Comunicación» y «Servidor en la nube» (ADMS).",
    dondeSerie: "En el reloj: Menú › Información del sistema › Información del dispositivo («Número de serie» o «Serial Number»). También viene en la etiqueta de atrás (S/N).",
  },
  hikvision: {
    clave: "hikvision",
    nombre: "Hikvision",
    api: "/hikvision/dispositivos",
    pista: "Trae el logo HIKVISION y su modelo suele empezar con «DS-K» (terminales de rostro, huella o tarjeta). Se configura desde su página web (abriendo la IP del reloj en el navegador).",
    dondeSerie: "En la etiqueta de atrás o en la caja (S/N), o en la página web del reloj › Información del dispositivo («Serial No.»).",
  },
};

/** Número de serie como lo guarda el servidor: sin espacios a los lados y en mayúsculas. */
export const normalizarSerie = (serie) => String(serie ?? "").trim().toUpperCase();

/** Error del número de serie o null. Letras, números y guiones, de 5 a 64 caracteres. */
export function errorSerie(serie) {
  const s = normalizarSerie(serie);
  if (!s) return "Escribe el número de serie del reloj.";
  if (s.length < 5 || s.length > 64) return "El número de serie debe tener de 5 a 64 caracteres.";
  if (!/^[A-Z0-9][A-Z0-9_-]*$/.test(s)) return "Solo letras, números y guiones (sin espacios).";
  return null;
}

/** Error del nombre o null (opcional, hasta 80 caracteres). */
export function errorNombre(nombre) {
  return String(nombre ?? "").trim().length > 80 ? "Usa un nombre de hasta 80 caracteres." : null;
}

/**
 * A dónde manda sus checadas el reloj, sacado de NEXT_PUBLIC_RUTA_BACKEND (p. ej. https://adamia.com.mx/api):
 *   servidor     el nombre del servidor (sin https:// ni ruta): lo escriben los dos relojes.
 *   protocolo    HTTPS o HTTP, y su puerto (el de la URL o 443 / 80): Hikvision (HTTP Listening).
 *   urlEventos   ruta de los eventos Hikvision (/api/hikvision/events).
 * ZKTeco (ADMS) entra por /iclock, fuera de /api; su puerto no está documentado en el repositorio: lo da soporte.
 */
export function destinoServidor(rutaBackend) {
  try {
    const u = new URL(rutaBackend || "https://adamia.com.mx/api");
    const https = u.protocol === "https:";
    return {
      servidor: u.hostname,
      protocolo: https ? "HTTPS" : "HTTP",
      puerto: u.port || (https ? "443" : "80"),
      urlEventos: `${u.pathname.replace(/\/$/, "")}/hikvision/events`,
    };
  } catch {
    return { servidor: "adamia.com.mx", protocolo: "HTTPS", puerto: "443", urlEventos: "/api/hikvision/events" };
  }
}

/**
 * Valores que se escriben en el reloj, en orden, cada uno con su botón «Copiar» (copiable: false = solo se lee).
 * credenciales: { username, password } recién generadas (Hikvision; la contraseña solo se ve una vez).
 */
export function valoresConfiguracion(marca, destino, credenciales = null) {
  if (marca === "zkteco") {
    return [
      { clave: "servidor", etiqueta: "Dirección del servidor", valor: destino.servidor, copiable: true },
      { clave: "puerto", etiqueta: "Puerto del servidor", valor: "El que te indique soporte de ADAMIA", copiable: false },
      { clave: "dominio", etiqueta: "Usar nombre de dominio", valor: /^\d{1,3}(\.\d{1,3}){3}$/.test(destino.servidor) ? "No (es una dirección IP)" : "Sí (activado)", copiable: false },
      { clave: "proxy", etiqueta: "Servidor proxy", valor: "No (apagado)", copiable: false },
    ];
  }
  return [
    { clave: "protocolo", etiqueta: "Protocolo", valor: destino.protocolo, copiable: true },
    { clave: "servidor", etiqueta: "Servidor (IP o dominio)", valor: destino.servidor, copiable: true },
    { clave: "puerto", etiqueta: "Puerto", valor: destino.puerto, copiable: true },
    { clave: "url", etiqueta: "URL", valor: destino.urlEventos, copiable: true },
    { clave: "usuario", etiqueta: "Usuario", valor: credenciales?.username ?? null, copiable: true },
    { clave: "contrasena", etiqueta: "Contraseña", valor: credenciales?.password ?? null, copiable: true },
  ];
}

/** Ruta del menú del reloj (genérica: el firmware puede cambiar nombres). */
export const MENU_CONFIGURAR = {
  zkteco: [
    "En el reloj entra a Menú › Comunicación (Comm.) › Servidor en la nube (Cloud Server Setting o ADMS).",
    "Escribe la dirección y el puerto de abajo, guarda y reinicia el reloj si te lo pide.",
    "Revisa que el reloj tenga internet (cable o Wi-Fi) en Menú › Comunicación › Red.",
  ],
  hikvision: [
    "Abre la página web del reloj (su IP en el navegador) y entra con el usuario administrador del reloj.",
    "Ve a Configuración › Red › Configuración avanzada › HTTP Listening (en algunos firmware: Red › Acceso de dispositivos › HTTP Listening).",
    "Escribe los valores de abajo y guarda.",
    "En Configuración › Evento › Vinculación (Linkage) de los eventos de control de acceso, activa «Notify Surveillance Center» (Notificar al centro de vigilancia). Sin eso el reloj no manda las checadas.",
  ],
};

/** Qué hacer con las personas (paso 4). Solo dice lo que hace el servidor. */
export const PERSONAS = {
  comun: "En el reloj, el «número de usuario» (ID o No. de empleado) de cada persona debe ser IGUAL a su «Código de empleado» en ADAMIA. Si no coincide, la checada llega pero no se registra.",
  zkteco: "ADAMIA manda solo a tus relojes ZKTeco activos a las personas que das de alta, reactivas o a las que les cambias el código o el nombre (si tienen código y Asistencia Automática apagada). Para mandar a las que ya tenías, usa «Enviar empleados al reloj» aquí abajo (o «Sincronizar con reloj» en Empleados). Las huellas o el rostro se registran en el reloj.",
  hikvision: "En los relojes Hikvision das de alta a cada persona en el propio reloj (o en su página web) con su código como número de empleado, y registras ahí su rostro, huella o tarjeta.",
};

/** Causas comunes cuando la checada de prueba no llega (paso 5). */
export const CAUSAS_SIN_CHECADA = {
  zkteco: [
    "El reloj no tiene internet: revisa el cable o el Wi-Fi y que la hora del reloj sea la correcta.",
    "La dirección o el puerto del servidor no son los de arriba (revisa sin espacios).",
    "El número de serie registrado no es el del reloj (Menú › Información del sistema).",
    "El reloj está apagado aquí (interruptor «Activo»).",
    "Algunos relojes mandan las checadas cada pocos minutos: espera un poco y vuelve a intentar.",
  ],
  hikvision: [
    "El reloj no tiene internet o su red bloquea la salida a internet.",
    "Servidor, puerto, protocolo o URL no son los de arriba.",
    "El usuario o la contraseña no son los que generaste (si los perdiste, genera unos nuevos y vuelve a escribirlos).",
    "Falta activar «Notify Surveillance Center» en la vinculación de los eventos de acceso.",
    "El reloj está apagado aquí (interruptor «Activo»).",
  ],
};

// Fecha de un valor del servidor: «AAAA-MM-DD HH:MM[:SS]» sin zona se toma como hora local (así la manda el reloj);
// con zona (ISO con Z), se pasa a la hora del navegador.
function aFecha(valor) {
  if (!valor) return null;
  const s = String(valor);
  const local = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?(?:\.\d+)?$/.exec(s);
  const d = local
    ? new Date(Number(local[1]), Number(local[2]) - 1, Number(local[3]), Number(local[4]), Number(local[5]), Number(local[6] ?? 0))
    : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Hora «10:32» (o null). */
export function horaDe(valor) {
  const d = aFecha(valor);
  return d ? d.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }) : null;
}

/** «01 dic 2026, 10:32» (o null). */
export function fechaHoraDe(valor) {
  const d = aFecha(valor);
  if (!d) return null;
  const fecha = d.toLocaleDateString("es-MX", { day: "2-digit", month: "short", year: "numeric" }).replace(/\./g, "");
  return `${fecha}, ${horaDe(valor)}`;
}

/**
 * Cómo le fue a la última checada de un reloj: { tono: exito | aviso | error | info | neutro, texto, ayuda? }.
 * ZKTeco: adms_log.resultado (ok | empleado_no_encontrado | error). Hikvision: hikcentral_eventos.procesado (0 pendiente,
 * 1 registrado, 2 no registrado) y su detalle.
 */
export function resultadoUltimo(reloj) {
  if (!reloj?.ultimo_evento) {
    return { tono: "aviso", texto: "Nunca ha llegado una checada", ayuda: "Revisa la configuración del reloj y haz una checada de prueba." };
  }
  const noEncontrado = { tono: "error", texto: "Código de empleado no encontrado", ayuda: "El número de usuario del reloj no coincide con el «Código de empleado» de una persona activa en ADAMIA." };
  if (reloj.marca === "zkteco") {
    const r = String(reloj.ultimo_resultado ?? "").toLowerCase();
    if (r === "ok") return { tono: "exito", texto: "Registrada" };
    if (r === "empleado_no_encontrado") return noEncontrado;
    if (r === "error") return { tono: "error", texto: "No se registró", ayuda: "Revisa en la ficha de la persona que «Asistencia Automática» esté apagada." };
    return { tono: "neutro", texto: "Recibida" };
  }
  const p = reloj.ultimo_procesado == null ? null : Number(reloj.ultimo_procesado);
  const detalle = String(reloj.ultimo_detalle ?? "");
  if (p === 1) return { tono: "exito", texto: "Registrada" };
  if (p === 0 || p === null) return { tono: "info", texto: "Recibida, en proceso" };
  if (/^Empleado no encontrado/i.test(detalle)) return noEncontrado;
  if (/asistencia_automatica|asistencia autom/i.test(detalle)) return { tono: "error", texto: "Asistencia Automática encendida", ayuda: "Apágala en la ficha de la persona para tomar sus checadas del reloj." };
  if (/usar_reloj_checador/i.test(detalle)) return { tono: "error", texto: "La persona no usa reloj checador", ayuda: "Revisa con soporte de ADAMIA la forma de checar de la persona." };
  if (/^Empleado con estado/i.test(detalle)) return { tono: "error", texto: "La persona no está activa" };
  if (/^Duplicado/i.test(detalle)) return { tono: "neutro", texto: "Checada repetida (se ignoró)" };
  if (/^(Evento ignorado|Tipo de autenticaci)/i.test(detalle)) return { tono: "neutro", texto: "Evento del reloj sin checada", ayuda: "El reloj mandó un evento que no es una checada válida (por ejemplo, una persona no reconocida)." };
  return { tono: "error", texto: "No se registró" };
}

/** Un renglón de la lista, igual para las dos marcas. */
export function normalizarReloj(fila, marca) {
  const serie = marca === "zkteco" ? fila.sn : fila.device_serial;
  return {
    clave: `${marca}-${fila.id}`,
    marca,
    id: fila.id,
    serie: serie ?? "",
    nombre: (fila.nombre ?? "").trim() || null,
    idEmpresa: Number(fila.id_empresa),
    empresa: fila.nombre_empresa ?? "",
    activo: Boolean(Number(fila.activo)),
    ultimo_evento: fila.ultimo_evento ?? null,
    ultimo_resultado: fila.ultimo_resultado ?? null,
    ultimo_procesado: fila.ultimo_procesado ?? null,
    ultimo_detalle: fila.ultimo_detalle ?? null,
    eventos: fila.eventos == null ? null : Number(fila.eventos),
  };
}

/** Las dos listas del servidor en una, ordenada por nombre (o serie). */
export function unirRelojes(zkteco = [], hikvision = []) {
  const todos = [...zkteco.map((f) => normalizarReloj(f, "zkteco")), ...hikvision.map((f) => normalizarReloj(f, "hikvision"))];
  return todos.sort((a, b) => (a.nombre ?? a.serie).localeCompare(b.nombre ?? b.serie, "es") || a.clave.localeCompare(b.clave));
}

/** ¿Llegó algo nuevo de este reloj desde la foto `antes`? (cambió la fecha del último evento o subió el conteo) */
export function huboChecadaNueva(antes, ahora) {
  if (!ahora?.ultimo_evento) return false;
  if (!antes) return true;
  if (String(ahora.ultimo_evento) !== String(antes.ultimo_evento ?? "")) return true;
  return antes.eventos != null && ahora.eventos != null && ahora.eventos > antes.eventos;
}

// Prueba de checada: cada 5 s, hasta 3 min.
export const PRUEBA = { cadaMs: 5000, maximoMs: 180000 };

/** Pasos del asistente «Agregar reloj». */
export const PASOS = [
  { clave: "marca", texto: "Marca" },
  { clave: "datos", texto: "Número de serie" },
  { clave: "configurar", texto: "Configurar el reloj" },
  { clave: "personas", texto: "Dar de alta a las personas" },
  { clave: "probar", texto: "Probar" },
];

// ─── Detalle del reloj (02/12/2026) ───────────────────────────────────────────────────────────────────────────────────
// /panel/integraciones/relojes/[clave] (clave = «zkteco-5» / «hikvision-3») y /dashboard/checadores/[marca]/[id].
// Backend: GET {api}/:id/detalle → { reloj, conexion, eventos, personas, limite_eventos } (solo lectura).

/** «zkteco-5» → { marca: "zkteco", id: 5 } (o null si no es válida). */
export function leerClave(clave) {
  const m = /^(zkteco|hikvision)-(\d+)$/.exec(String(clave ?? ""));
  return m ? { marca: m[1], id: Number(m[2]) } : null;
}

/** Cada cuánto se vuelve a pedir el detalle mientras está abierto. */
export const REFRESCO_DETALLE_MS = 15000;

/**
 * Estado del reloj según su último evento: Recibiendo checadas (< 24 h) / Sin checadas recientes / Nunca ha mandado.
 * La hora llega sin zona (hora local del reloj), como en horaDe.
 */
export function estadoConexion(ultimoEvento, ahora = new Date()) {
  const d = aFecha(ultimoEvento);
  if (!d) return { clave: "nunca", tono: "aviso", texto: "Nunca ha mandado" };
  if (ahora.getTime() - d.getTime() < 24 * 3600 * 1000) return { clave: "recibiendo", tono: "exito", texto: "Recibiendo checadas" };
  return { clave: "sin_recientes", tono: "aviso", texto: "Sin checadas recientes" };
}

/** Resultado de UNA checada recibida (renglón de «Checadas recibidas»): mismas etiquetas que el último evento. */
export function resultadoEvento(evento, marca) {
  if (marca === "zkteco" && String(evento?.resultado ?? "").toLowerCase() === "ok" && /^Checada repetida/i.test(String(evento?.detalle ?? ""))) {
    return { tono: "neutro", texto: "Checada repetida (se ignoró)" };
  }
  const reloj = marca === "zkteco"
    ? { marca, ultimo_evento: evento?.hora ?? "sin hora", ultimo_resultado: evento?.resultado }
    : { marca, ultimo_evento: evento?.hora ?? "sin hora", ultimo_procesado: evento?.procesado, ultimo_detalle: evento?.detalle };
  return resultadoUltimo(reloj);
}

/** Estado de una persona en el reloj (ZKTeco: según la cola de comandos de ADAMIA; Hikvision: no se puede saber). */
export const ESTADO_EN_RELOJ = {
  enviado: { tono: "exito", texto: "Enviado ✓", ayuda: "El reloj confirmó que recibió a la persona (su número y nombre). El rostro o la huella se registran en el reloj." },
  pendiente: { tono: "info", texto: "Pendiente", ayuda: "En cola: el reloj la toma la próxima vez que se conecte (normalmente en 1 a 2 minutos)." },
  error: { tono: "error", texto: "Error", ayuda: "El reloj no confirmó o rechazó el alta. Vuelve a sincronizar; si se repite, avisa a soporte." },
  no_enviado: { tono: "neutro", texto: "No enviado", ayuda: "ADAMIA no la ha mandado a este reloj. Pudo darse de alta a mano en el reloj: revisa «Última checada aquí»." },
  quitado: { tono: "neutro", texto: "Quitado del reloj", ayuda: "ADAMIA la quitó de este reloj (por ejemplo, al darla de baja)." },
  no_aplica: { tono: "neutro", texto: "No disponible", ayuda: "ADAMIA no puede leer la lista de personas de un reloj Hikvision." },
};
export const estadoEnReloj = (clave) => ESTADO_EN_RELOJ[clave] ?? ESTADO_EN_RELOJ.no_enviado;

/** Filtros de «Personas». */
export const FILTROS_PERSONAS = [
  { id: "todas", texto: "Todas" },
  { id: "sin_checar", texto: "Nunca han checado aquí" },
  { id: "con_error", texto: "Con error" },
];

/** Personas según el filtro (todas | sin_checar | con_error). */
export function filtrarPersonas(lista = [], filtro = "todas") {
  if (filtro === "sin_checar") return lista.filter((p) => !p.ultima_checada);
  if (filtro === "con_error") return lista.filter((p) => p.estado_reloj === "error");
  return lista;
}

/** Texto del resultado de «Enviar empleados al reloj» (POST /checador/empleados/sincronizar-empresa/:idEmpresa). */
export function resumenSincronizacion(r) {
  if (!r) return "Listo.";
  if (!Number(r.checadores)) return "La empresa no tiene relojes ZKTeco activos.";
  const partes = [];
  const n = Number(r.empleadosConComandos ?? 0);
  partes.push(n === 1 ? "1 persona enviada" : `${n} personas enviadas`);
  partes.push(Number(r.checadores) === 1 ? "a 1 reloj" : `a ${r.checadores} relojes`);
  let texto = `${partes.join(" ")}.`;
  if (Number(r.comandosOmitidos)) texto += ` ${r.comandosOmitidos} ya estaban en camino.`;
  if (Number(r.empleadosSinNip)) texto += ` ${r.empleadosSinNip} sin código de empleado (no se mandan).`;
  if (Number(r.asistenciaAutomatica)) texto += ` ${r.asistenciaAutomatica} con Asistencia Automática (no se mandan).`;
  if (Array.isArray(r.errores) && r.errores.length) texto += ` ${r.errores.length} con error.`;
  return texto;
}

/** Texto de la confirmación de «Enviar empleados al reloj» (lo que hace el servidor, sin prometer más). */
export const CONFIRMAR_SINCRONIZAR = "Se envían a TODOS los relojes ZKTeco activos de la empresa (no solo a este). Solo van las personas activas con código de empleado y Asistencia Automática apagada; el reloj las toma en 1 a 2 minutos. El rostro y la huella no se envían: se registran en cada reloj.";

// ─── (10/12/2026) «Hora del reloj» (ZKTeco) ──────────────────────────────────────────────────────────────────────
// Backend: GET {api}/:id/detalle → hora { modo LOCAL|UTC8, zona, zona_nombre, estado, hora_reloj, hora_real,
//   zona_parecida_nombre, modo_sugerido } (estado: sin_checadas | correcta | modo_distinto | otra_zona | rara).
//   PUT {api}/:id/modo-hora { modo } cambia cómo se leen las checadas que lleguen desde ahora.
// Con la primera checada de un reloj nuevo, el servidor deja solo el modo que le toca (services/horaRelojService.js).
export const MODOS_HORA = {
  LOCAL: {
    titulo: "La misma hora que mi celular",
    corto: "Local",
    ayuda: (zona) => `La mayoría de los relojes nuevos (SenseFace, SpeedFace, iFace). Se usa la zona de la empresa${zona ? `: ${zona}` : ""}.`,
  },
  UTC8: {
    titulo: "Una hora muy distinta, unas 14 horas adelante",
    corto: "China (UTC+8)",
    ayuda: () => "Algunos MB360 vienen con la hora de China y no se puede cambiar. ADAMIA la convierte.",
  },
};
export const MENU_FECHA_HORA = "Menú › Sistema › Fecha y hora";

/** Dato de la franja de la ficha: { valor, ayuda }. */
export function datoHoraReloj(hora) {
  if (!hora) return null;
  const valor = hora.modo === "LOCAL" ? `Local · ${hora.zona_nombre ?? hora.zona}` : MODOS_HORA.UTC8.corto;
  const ayuda = {
    sin_checadas: "Se detecta con la primera checada.",
    correcta: "Cuadra con las checadas que llegan.",
  }[hora.estado] ?? "Revisa el aviso de abajo.";
  return { valor, ayuda };
}

/** Aviso de la hora (o null si todo cuadra): { tono, texto, modo_sugerido? }. */
export function avisoHoraReloj(hora) {
  if (!hora || ["correcta", "sin_checadas"].includes(hora.estado)) return null;
  const reloj = horaDe(hora.hora_reloj) ?? "—";
  const real = horaDe(hora.hora_real) ?? "—";
  const lugar = hora.zona_nombre ?? hora.zona;
  if (hora.estado === "modo_distinto") {
    const manda = hora.modo_sugerido === "LOCAL" ? `la hora del lugar (${reloj})` : `la hora de China (${reloj})`;
    return {
      tono: "aviso",
      modo_sugerido: hora.modo_sugerido,
      texto: `Este reloj manda ${manda}, pero ADAMIA la está leyendo como «${MODOS_HORA[hora.modo]?.corto ?? hora.modo}». Por eso sus checadas salen con otra hora. Cámbialo a «${MODOS_HORA[hora.modo_sugerido]?.corto}».`,
    };
  }
  if (hora.estado === "otra_zona") {
    return {
      tono: "aviso",
      texto: `Este reloj marca la hora de ${hora.zona_parecida_nombre} (${reloj}), pero la empresa está en ${lugar} (${real}). Revisa la zona horaria de la empresa en Mi cuenta › Empresa, o ajusta la hora del reloj en ${MENU_FECHA_HORA}.`,
    };
  }
  return {
    tono: "error",
    texto: `La hora del reloj está mal: marca ${reloj} y en ${lugar} son ${real}. Ajusta la fecha y la hora en el reloj (${MENU_FECHA_HORA}) y vuelve a checar.`,
  };
}
